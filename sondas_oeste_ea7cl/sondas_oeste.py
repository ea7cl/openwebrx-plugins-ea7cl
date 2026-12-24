#!/usr/bin/env python3
# sondas_oeste 0.4 (EA7CL) - Aviso de radiosondas de la zona suroeste de Espana.
# Cron lo lanza cada minuto. Fuera de horario solo escribe el horario tipico, sin
# usar internet. En horario de vuelo se queda abierto con UNA conexion al canal en
# directo de SondeHub (MQTT) y sigue a la sonda y a su trayectoria prevista.
# Tambien escucha el MQTT local de OpenWebRX+ para saber si este receptor la recibe.
# Normas de SondeHub: no consultar la API a menudo. Aqui, una vez por lanzamiento.
# Necesita python3-paho-mqtt (OpenWebRX+ ya lo usa).
import fcntl, json, math, os, sys, threading, time, urllib.request, uuid
from datetime import datetime, timedelta, timezone

# ---------------- AJUSTES ----------------
RX = (36.72, -4.42, 50)          # receptor: latitud, longitud, altura (m); aqui, Malaga ciudad
ELEV_MIN = 3.0                   # grados sobre el horizonte para empezar a oirla
KM_BUENA = 205                   # hasta aqui, recepcion probable
KM_DUDOSA = 260                  # hasta aqui, recepcion dudosa; mas lejos, muy dificil
HORAS = 48                       # horas de prevision
ADELANTO = 46                    # minutos que se sueltan antes de las 00 y 12 UTC
TIPICO = (50, 140)               # minutos tras la suelta en que se suele oir
SITIOS = [('08383', 'Huelva', 402.5, 37.278397, -6.911768)]  # codigo, nombre, MHz, lat, lon
ZONA = (35.0, 39.6, -10.5, -4.8)  # lat min/max, lon min/max
ANTES, DESPUES, TOPE = 10, 192, 270  # minutos: abrir, cerrar, y cerrar si aun vuela
CONSULTA = 12                    # minuto tras la suelta de la unica consulta a la API
DESTINO = '/usr/lib/python3/dist-packages/htdocs/plugins/receiver/sondas_oeste_ea7cl/datos.json'
CACHE = '/var/lib/sondas_oeste/cache.json'
API = 'https://api.v2.sondehub.org/sondes?lat=37.2&lon=-7.4&distance=400000&last=600'
CANAL = 'ws-reader.v2.sondehub.org'
OWRX = '/var/lib/openwebrx/settings.json'  # de aqui salen los datos del MQTT local
# -----------------------------------------


def iso(t):
    return t.strftime('%Y-%m-%dT%H:%M:%SZ')


def lee_iso(s):
    return datetime.strptime(s[:19], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=timezone.utc)


def utc():
    return datetime.now(timezone.utc)


def geometria(lat, lon, alt):
    """Distancia (km) y elevacion (grados) vistas desde el receptor."""
    r = math.radians
    a = math.sin(r(lat - RX[0]) / 2) ** 2 + math.cos(r(RX[0])) * math.cos(r(lat)) * math.sin(r(lon - RX[1]) / 2) ** 2
    d = max(0.1, 12742 * math.asin(math.sqrt(a)))
    return d, math.degrees(math.atan((alt - RX[2]) / 1000 / d - d / (2 * 8495)))


def nivel(km):
    return 'buena' if km <= KM_BUENA else 'dudosa' if km <= KM_DUDOSA else 'dificil'


def lanzamientos(ahora, viejos):
    """Horario tipico; lo que ya tiene datos de una sonda real se conserva."""
    base = ahora.replace(hour=0, minute=0, second=0, microsecond=0)
    antes = {(v['cod'], v['lanza']): v for v in viejos if not v.get('estimado')}
    sal = []
    for s in SITIOS:
        for n in range(-1, HORAS // 12 + 3):
            t = base + timedelta(hours=12 * n) - timedelta(minutes=ADELANTO)
            if not ahora - timedelta(minutes=TOPE) < t < ahora + timedelta(hours=HORAS):
                continue
            sal.append(antes.get((s[0], iso(t))) or {
                'cod': s[0], 'sitio': s[1], 'mhz': s[2], 'lanza': iso(t), 'estimado': True, 'nivel': 'dudosa',
                'desde': iso(t + timedelta(minutes=TIPICO[0])), 'hasta': iso(t + timedelta(minutes=TIPICO[1])),
                'fin': iso(t + timedelta(minutes=165)), 'cae': None, 'elev': None, 'km': None})
    return sorted(sal, key=lambda e: e['lanza'])


def en_zona(x):
    try:
        return ZONA[0] <= float(x['lat']) <= ZONA[1] and ZONA[2] <= float(x['lon']) <= ZONA[3]
    except (KeyError, TypeError, ValueError):
        return False


def ficha(x, sitio_antes=None):
    """Datos de una sonda para la web, o None si el mensaje no vale."""
    try:
        la, lo, al = float(x['lat']), float(x['lon']), float(x['alt'])
        lee_iso(x['datetime'])
        f = x.get('frequency') or x.get('tx_frequency')
        f = float(f) if f else None
        serie = str(x['serial'])
    except (KeyError, TypeError, ValueError):
        return None
    km, el = geometria(la, lo, al)
    sitio = sitio_antes or next((s[1] for s in SITIOS if f and abs(f - s[2]) < 0.03), None)
    return {'id': serie, 'tipo': x.get('subtype') or x.get('type'), 'mhz': round(f, 3) if f else None,
            'sitio': sitio, 'lat': round(la, 3), 'lon': round(lo, 3), 'alt': round(al),
            'vv': round(x['vel_v'], 1) if isinstance(x.get('vel_v'), (int, float)) else None,
            'km': round(km), 'elev': round(el, 1), 'visto': x['datetime'][:19] + 'Z',
            'nivel': nivel(km), 'oye': el >= ELEV_MIN and km <= KM_DUDOSA}


def aplica_prevision(l, puntos, ahora):
    """Pone en el lanzamiento las horas que salen de la trayectoria prevista."""
    pts = [(p['time'], p['lat'], (p['lon'] + 180) % 360 - 180) + geometria(p['lat'], p['lon'], p['alt']) for p in puntos]
    if not pts:
        return
    h = lambda s: iso(datetime.fromtimestamp(s, timezone.utc))
    oye = [p for p in pts if p[4] >= ELEV_MIN and p[3] <= KM_DUDOSA]
    l.pop('estimado', None)
    l['fin'], l['cae'] = h(pts[-1][0]), [round(pts[-1][1], 2), round(pts[-1][2], 2)]
    if oye:
        km = min(p[3] for p in oye)
        if l.get('oida'):
            km = min(km, l.get('km') or km)
            l['desde'] = min(l['desde'] or h(oye[0][0]), h(oye[0][0]))
        else:
            l['desde'] = h(oye[0][0])
        l.update(hasta=h(oye[-1][0]), km=round(km), nivel=nivel(km), elev=round(max(p[4] for p in pts), 1))
    elif l.get('oida'):
        l['hasta'] = min(l['hasta'] or iso(ahora), iso(ahora))   # ya baja: deja de oirse
    else:
        l.update(desde=None, hasta=None, nivel='dificil', km=round(min(p[3] for p in pts)))


def guarda(ruta, d):
    tmp = ruta + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, ruta)


def escribe(c, ahora):
    guarda(CACHE, c)
    guarda(DESTINO, {'hecho': iso(ahora), 'vuelo_ok': c.get('vuelo_ok'), 'radio': c.get('radio', False),
                     'vuelo': c.get('vuelo', []), 'lanz': c['lanz']})


class Vuelo:
    """Una conexion al canal en directo mientras dura un lanzamiento."""

    def __init__(self, c, l):
        import paho.mqtt.client as mqtt
        self.c, self.l = c, l
        self.cerrojo, self.unido = threading.Lock(), False
        self.sondas = {f['id']: f for f in c.get('vuelo', [])}   # numero de serie -> ficha; al reiniciar sigue con ellas
        self.recibida = {}    # numero de serie -> ultima vez que la decodifico este receptor
        self.radio_unida, self.r = False, None
        self.sabe = c.get('consulta') == l['lanza'] and c.get('consulta_ok', False)
        self.m = mqtt.Client('sondas_oeste-' + uuid.uuid4().hex[:12], transport='websockets')
        self.m.ws_set_options(path='/')
        self.m.tls_set()
        self.m.reconnect_delay_set(10, 300)
        self.m.on_connect, self.m.on_disconnect, self.m.on_message = self.al_unir, self.al_cortar, self.al_llegar
        self.m.connect_async(CANAL, 443, 25)     # el canal corta a los 60 s sin trafico
        self.m.loop_start()
        self.abre_radio(mqtt)

    def abre_radio(self, mqtt):
        """MQTT local de OpenWebRX+. Si no esta activado, el aviso nunca dira que se recibe."""
        try:
            with open(OWRX, encoding='utf-8') as f:
                a = json.load(f)
            if not a.get('mqtt_enabled'):
                return
            sitio, _, puerto = str(a.get('mqtt_host') or 'localhost').partition(':')
            self.tema = (a.get('mqtt_topic') or 'openwebrx') + '/SONDE'
            self.r = mqtt.Client('sondas_oeste-radio-' + uuid.uuid4().hex[:8])
            if a.get('mqtt_user') and a.get('mqtt_password'):
                self.r.username_pw_set(a['mqtt_user'], a['mqtt_password'])
            if a.get('mqtt_use_ssl'):
                self.r.tls_set()
            self.r.reconnect_delay_set(10, 300)
            self.r.on_connect, self.r.on_disconnect, self.r.on_message = self.radio_une, self.radio_corta, self.al_recibir
            self.r.connect_async(sitio, int(puerto or (8883 if a.get('mqtt_use_ssl') else 1883)), 60)
            self.r.loop_start()
        except (OSError, ValueError, AttributeError) as x:
            print('radio', repr(x), file=sys.stderr)

    def radio_une(self, r, _u, _f, rc):
        self.radio_unida = rc == 0
        if self.radio_unida:
            r.subscribe(self.tema)

    def radio_corta(self, *_):
        self.radio_unida = False

    def al_recibir(self, _r, _u, msg):
        """OpenWebRX+ ha decodificado una sonda."""
        try:
            d = json.loads(msg.payload)
            serie, ya = str(d['source']), iso(utc())
            with self.cerrojo:
                self.recibida[serie] = ya
            self.apunta({'serial': serie, 'lat': d.get('lat'), 'lon': d.get('lon'), 'alt': d.get('altitude'), 'datetime': ya,
                         'vel_v': d.get('vspeed'), 'type': d.get('device'), 'frequency': (d.get('freq') or 0) / 1e6})
        except (KeyError, TypeError, ValueError, AttributeError) as x:
            print('radio', repr(x), file=sys.stderr)

    def al_unir(self, m, _u, _f, rc):
        self.unido = rc == 0
        if self.unido:
            with self.cerrojo:
                series = list(self.sondas)
            m.subscribe([('sondes-new/#', 0)] + [(t + s, 0) for s in series for t in ('sondes/', 'prediction/')])

    def al_cortar(self, *_):
        self.unido = False

    def apunta(self, x):
        """Llega una posicion. Solo interesan las de la zona."""
        s = str(x.get('serial', ''))
        nueva = s not in self.sondas
        if not s or any(k in s for k in '/#+') or (nueva and not en_zona(x)):
            return
        f = ficha(x, None if nueva else self.sondas[s]['sitio'])
        if not f or (utc() - lee_iso(f['visto'])).total_seconds() > 600:
            return
        if not nueva and f['visto'] < self.sondas[s]['visto']:
            return
        with self.cerrojo:
            self.sondas[s] = f
            if f['sitio'] == self.l['sitio'] and f['oye']:
                self.l['oida'] = True
        if nueva and self.unido:
            self.m.subscribe([('sondes/' + s, 0), ('prediction/' + s, 0)])

    def al_llegar(self, _m, _u, msg):
        try:
            tema, serie = msg.topic.split('/', 1)
            d = json.loads(msg.payload)
            if tema == 'prediction':
                f = self.sondas.get(serie)
                if f and f['sitio'] == self.l['sitio']:
                    p = d['data'] if isinstance(d['data'], list) else json.loads(d['data'])
                    with self.cerrojo:
                        aplica_prevision(self.l, p, utc())
            else:
                for x in d if isinstance(d, list) else [d]:
                    self.apunta(x)
        except (KeyError, TypeError, ValueError, AttributeError) as x:
            print('mensaje', msg.topic, repr(x), file=sys.stderr)

    def consulta_unica(self):
        """Una sola vez por lanzamiento: sondas que ya volaban antes de conectar."""
        self.c['consulta'], self.c['consulta_ok'] = self.l['lanza'], False
        guarda(CACHE, self.c)        # antes de preguntar: si algo falla no se repite
        try:
            r = urllib.request.Request(API, headers={'User-Agent': 'sondas_oeste/0.4 (OpenWebRX+ plugin)'})
            with urllib.request.urlopen(r, timeout=20) as f:
                for x in json.load(f).values():
                    self.apunta(x)
            self.sabe = self.c['consulta_ok'] = True
        except Exception as x:
            print('consulta', x, file=sys.stderr)

    def paso(self, ahora):
        t = lee_iso(self.l['lanza'])
        if ahora >= t + timedelta(minutes=CONSULTA) and self.c.get('consulta') != self.l['lanza']:
            self.consulta_unica()
        with self.cerrojo:
            v = [dict(f, rx=self.recibida.get(f['id'])) for f in self.sondas.values()
                 if (ahora - lee_iso(f['visto'])).total_seconds() <= 420 and (f['sitio'] or f['oye'] or f['id'] in self.recibida)]
            self.c['radio'] = self.radio_unida
            self.c['vuelo'] = sorted(v, key=lambda f: f['km'])
            # sin conexion o sin haber podido mirar, la web se fia del horario tipico
            if self.unido and (self.sabe or v):
                self.c['vuelo_ok'] = iso(ahora)
            self.c['lanz'] = [self.l if q['lanza'] == self.l['lanza'] and q['cod'] == self.l['cod'] else q
                              for q in lanzamientos(ahora, self.c['lanz'])]
            escribe(self.c, ahora)
        mio = any(f['sitio'] == self.l['sitio'] for f in v)
        return ahora < t + timedelta(minutes=TOPE if mio else DESPUES)

    def cierra(self):
        self.m.disconnect()
        self.m.loop_stop()
        if self.r:
            self.r.disconnect()
            self.r.loop_stop()


def main():
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    cerrojo = open(CACHE + '.lock', 'a+')
    try:
        fcntl.flock(cerrojo, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        if '--ya' in sys.argv:
            print('Ya esta en marcha, siguiendo un lanzamiento.')
        return
    cerrojo.truncate(0)
    cerrojo.write(str(os.getpid()))       # para que el instalador pueda pararlo
    cerrojo.flush()
    try:
        with open(CACHE, encoding='utf-8') as f:
            c = json.load(f)
    except (OSError, ValueError):
        c = {}
    ahora = utc()
    c['lanz'] = lanzamientos(ahora, c.get('lanz', []))
    c['vuelo'] = [f for f in c.get('vuelo', []) if (ahora - lee_iso(f['visto'])).total_seconds() <= 420]
    escribe(c, ahora)
    if '--ya' in sys.argv:
        for l in c['lanz']:
            print(' ', l['lanza'][:16], 'UTC', l['sitio'], l['mhz'], 'MHz, se oiria', (l['desde'] or '--')[11:16], '-', (l['hasta'] or '--')[11:16], 'UTC')
        return
    l = next((q for q in c['lanz'] if timedelta(minutes=-ANTES) <= ahora - lee_iso(q['lanza']) < timedelta(minutes=DESPUES)), None)
    if not l:
        return
    v = Vuelo(c, l)
    try:
        while v.paso(utc()):
            time.sleep(20)
    finally:
        v.cierra()


if __name__ == '__main__':
    main()
