#!/bin/bash
# Instala o quita sondas_oeste 0.5 (EA7CL).
#   sudo bash instalar_sondas_oeste.sh          -> instalar
#   sudo bash instalar_sondas_oeste.sh quitar   -> quitar
set -e
PL="/usr/lib/python3/dist-packages/htdocs/plugins/receiver"
INI="$PL/init.js"; MIO="$PL/sondas_oeste_ea7cl"
PROG="/usr/local/sbin/sondas_oeste.py"; CRON="/etc/cron.d/sondas_oeste"; VAR="/var/lib/sondas_oeste"
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo como root (sudo)."; exit 1; }
[ -f "$INI" ] || { echo "No encuentro $INI"; exit 1; }
B="/var/backups/sondas-oeste/$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"; cp -p "$INI" "$B/"
for f in "$PROG" "$CRON" "$MIO/sondas_oeste_ea7cl.js"; do if [ -f "$f" ]; then cp -p "$f" "$B/$(basename "$f").anterior"; fi; done
rm -f "$CRON"
# parar el programa si esta siguiendo una sonda (solo el nuestro)
P="$(cat "$VAR/cache.json.lock" 2>/dev/null || true)"
if [ -n "$P" ] && grep -qa sondas_oeste.py "/proc/$P/cmdline" 2>/dev/null; then kill "$P"; sleep 1; fi
sed -i "/Plugins\.load('sondas_oeste_ea7cl')/d" "$INI"
if [ "$1" = quitar ]; then
  rm -f "$PROG" "$MIO/sondas_oeste_ea7cl.js" "$MIO/datos.json" "$VAR/cache.json" "$VAR/cache.json.lock"
  rmdir "$MIO" "$VAR" 2>/dev/null || true
  echo "Quitado. Copia de lo que habia en $B"; exit 0
fi
python3 -c 'import paho.mqtt.client' || { echo "Falta python3-paho-mqtt."; exit 1; }
mkdir -p "$MIO"
cat > "$PROG" <<'FIN_PY_EA7CL'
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
FIN_PY_EA7CL
cat > "$MIO/sondas_oeste_ea7cl.js" <<'FIN_JS_EA7CL'
/*
 * sondas_oeste_ea7cl 0.5 (EA7CL) - OpenWebRX+
 *
 * Perfil RadioSonda "apagado" cuando no puede llegar ninguna sonda de la zona
 * suroeste de España (Huelva) y una línea bajo la lista de perfiles con la próxima.
 * Al pulsarla sintoniza la sonda que toca; la flecha abre ahí mismo los próximos pases.
 *
 * Lee datos.json, que escribe /usr/local/sbin/sondas_oeste.py en el servidor.
 * Si esta página está decodificando la sonda, usa esos datos: los mismos que el radar.
 */
Plugins.sondas_oeste_ea7cl = Plugins.sondas_oeste_ea7cl || {};
Plugins.sondas_oeste_ea7cl._version = 0.5;
Plugins.sondas_oeste_ea7cl.no_css = true;

Plugins.sondas_oeste_ea7cl.init = function () {
	'use strict';
	var P = Plugins.sondas_oeste_ea7cl;
	var PERFIL = /radio\s*sonda/i;        // nombre del perfil que se apaga y se enciende
	var URL_DATOS = 'static/plugins/receiver/sondas_oeste_ea7cl/datos.json';
	var datos = null, letrero = null, abierta = false, visto = '', propia = null, pedido = 0;

	function ingles() { try { return /en/i.test(localStorage.getItem('ea7_idioma') || ''); } catch (e) { return false; } }
	function T(es, en) { return ingles() ? en : es; }
	function ms(s) { return s ? Date.parse(s) : NaN; }
	function ahora() { return P._ahora || Date.now(); }     // P._ahora: solo para pruebas
	function hora(s) { return new Date(ms(s)).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }
	function dia(s) {
		var a = new Date(ahora()), b = new Date(ms(s));
		a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
		var n = Math.round((b - a) / 864e5);
		return n === 0 ? T('hoy', 'today') : n === 1 ? T('mañana', 'tomorrow') : n === -1 ? T('ayer', 'yesterday') :
			b.toLocaleDateString(T('es-ES', 'en-GB'), { weekday: 'short', day: 'numeric' });
	}
	function D(n) { var s = n.toFixed(1); return ingles() ? s : s.replace('.', ','); }
	function limpia(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

	// este receptor la ha decodificado hace menos de 4 minutos
	function recibe(x) { return !!x.rx && ahora() - ms(x.rx) < 4 * 6e4; }

	// Distancia desde la posición del receptor puesta en OpenWebRX+: la misma cuenta que hace el radar.
	function km(x) {
		var r = null, R = Math.PI / 180;
		try { r = Utils.getReceiverPos(); } catch (e) { }
		if (!r || !isFinite(r.lat) || !isFinite(r.lon) || !isFinite(x.lat) || !isFinite(x.lon)) return x.km;
		var h = Math.pow(Math.sin((x.lat - r.lat) * R / 2), 2) +
			Math.cos(r.lat * R) * Math.cos(x.lat * R) * Math.pow(Math.sin((x.lon - r.lon) * R / 2), 2);
		return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(h))));
	}
	function altura(x) { return (x.vv < 0 ? '↓' : '↑') + Math.round(x.alt) + ' m'; }

	// Lo que decodifica esta misma página, trama a trama (de aquí saca también sus datos el radar).
	function llega(m) {
		if (!m || m.mode !== 'SONDE' || [m.lat, m.lon, m.altitude].some(function (n) { return typeof n !== 'number' || !isFinite(n); }) || (!m.lat && !m.lon)) return;
		var t = new Date(ahora()).toISOString();
		propia = { id: String(m.source || 'SONDA'), lat: +m.lat, lon: +m.lon, alt: +m.altitude, vv: +m.vspeed || 0,
			mhz: m.freq ? m.freq / 1e6 : null, visto: t, rx: t, mia: true };
	}
	// Sondas en el aire. La que decodifica esta página manda sobre la misma sonda vista por internet.
	function vuelos() {
		var t = ahora(), L = (datos && datos.vuelo || []).filter(function (x) { return t - ms(x.visto) < 7 * 6e4; });
		if (!propia || !recibe(propia)) return L;
		var x = L.filter(function (q) { return q.id === propia.id; })[0] || {};
		return [Object.assign({}, x, propia, { mhz: propia.mhz || x.mhz })].concat(L.filter(function (q) { return q !== x; }));
	}

	// si: este receptor la está recibiendo · pronto: en el aire, al alcance o no · no: nada posible · sd: sin datos
	function estado() {
		var t = ahora();
		var v = vuelos();
		var oye = v.filter(function (x) { return x.oye; })[0];
		var rec = v.filter(recibe)[0];
		if (rec && rec.mia) return { e: 'si', v: rec };
		if (!datos || t - ms(datos.hecho) > 15 * 6e4) return { e: 'sd' };
		if (rec) return { e: 'si', v: rec };
		if (oye) return { e: 'pronto', v: oye };
		var L = (datos.lanz || []).filter(function (l) { return l.desde && l.nivel !== 'dificil'; });
		var dentro = L.filter(function (l) { return t >= ms(l.desde) && t <= ms(l.hasta); })[0];
		var sube = L.filter(function (l) { return t >= ms(l.lanza) && t < ms(l.desde); })[0];
		var l = dentro || sube;
		var prox = L.filter(function (q) { return q !== l && ms(q.desde) > t; })[0];
		if (l) {
			// si SondeHub responde, manda lo que se ve de verdad en el aire
			var fresco = t - ms(datos.vuelo_ok) < 5 * 6e4;
			var x = v.filter(function (q) { return q.sitio === l.sitio; })[0];
			if (x) { if (!(x.vv < 0)) return { e: 'pronto', l: l }; }              // sube, aún baja o lejos
			else if (!fresco || t - ms(l.lanza) < 35 * 6e4) return { e: 'pronto', l: l, posible: !!dentro };
			// aquí: ya cayendo sin alcance, o no se ha soltado
		}
		return { e: 'no', l: prox };
	}

	// [texto de la línea, etiqueta junto al nombre del perfil]
	function textos(s) {
		if (s.e === 'sd') return [T('Sin datos de sondas', 'No sonde data'), ''];
		var q = s.v && (s.e === 'si' ? T('Recibiendo', 'Receiving') : T('Al alcance', 'In range'));
		var min = s.v && s.e === 'si' ? Math.floor((ahora() - ms(s.v.rx)) / 6e4) : 0;      // sin tramas desde hace 1 minuto o más
		if (s.v) return ['<b>' + (min ? T('Hace ' + min + ' min', min + ' min ago') : q) + '</b> · ' + km(s.v) + ' km · ' + altura(s.v), q.toLowerCase()];
		if (s.posible) return ['<b>' + T('Posible sonda', 'Possible sonde') + '</b> · ' + T('hasta ', 'until ') + hora(s.l.hasta), T('posible', 'possible')];
		if (s.e === 'pronto') return ms(s.l.desde) > ahora() ?
			['<b>' + T('Subiendo', 'Rising') + '</b> · ' + T('se oirá ', 'expected ') + hora(s.l.desde), hora(s.l.desde)] :
			['<b>' + T('Subiendo', 'Rising') + '</b> · ' + T('aún lejos', 'still far'), T('subiendo', 'rising')];
		return [T('Sin sonda', 'No sonde') + ' · ' + (s.l ? T('próxima ', 'next ') + dia(s.l.desde) + ' ' + hora(s.l.desde) : T('ninguna en 48 h', 'none in 48 h')),
			s.l ? hora(s.l.desde) : T('sin sonda', 'no sonde')];
	}
	// frecuencia que toca escuchar: la sonda que se oye o sube; si no, la próxima
	function toca(s) {
		var l = s.l || (datos && datos.lanz || [])[0];
		var x = s.v || (s.e === 'pronto' && l && vuelos().filter(function (q) { return q.sitio === l.sitio; })[0]);
		return x && x.mhz ? Math.round(x.mhz * 100) / 100 : l ? l.mhz : null;
	}
	function sintoniza(mhz) {
		if (!mhz || typeof UI === 'undefined') return;
		UI.setModulation('sonde-rs41', 'nfm');
		UI.setFrequency(Math.round(mhz * 1e6), false);
	}

	// --- perfil apagado o encendido (solo cambia el color y la etiqueta, no el nombre) ---
	function perfil(s, tx) {
		var sel = document.getElementById('openwebrx-sdr-profiles-listbox');
		if (!sel) return false;
		var color = { no: '#7d868c', sd: '', pronto: '#ffc14d', si: '#4dff88' }[s.e], dentro = false;
		Array.prototype.forEach.call(sel.options, function (o) {
			if (!PERFIL.test(o.text)) return;
			var et = o.text.trim() + (tx[1] ? ' · ' + tx[1] : '');
			if (o.getAttribute('label') !== et) o.setAttribute('label', et);
			if (color) o.style.setProperty('color', color, 'important'); else o.style.removeProperty('color');
			if (o.selected) dentro = true;
		});
		if (dentro && color) { sel.style.setProperty('color', color, 'important'); sel.dataset.ea7Sonda = '1'; }
		else if (sel.dataset.ea7Sonda) { sel.style.removeProperty('color'); delete sel.dataset.ea7Sonda; }
		return dentro;
	}

	// --- una línea debajo de la lista de perfiles; la lista se abre ahí mismo ---
	function pinta() {
		var s = estado(), tx = textos(s), dentro = perfil(s, tx);
		var sel = document.getElementById('openwebrx-sdr-profiles-listbox');
		if (!dentro) { if (letrero) { letrero.remove(); letrero = null; visto = ''; } return; }
		var linea = sel.closest('.openwebrx-panel-line') || sel;
		if (!letrero || letrero.previousElementSibling !== linea) {
			if (!letrero) {
				letrero = document.createElement('div');
				letrero.id = 'ea7-sondas';
				letrero.addEventListener('click', function (e) {
					e.stopPropagation();
					var b = e.target.closest('button');
					if (!b) return;
					if (b.className === 'ver') { abierta = !abierta; visto = ''; pinta(); }
					else sintoniza(+b.dataset.mhz);
				});
			}
			linea.insertAdjacentElement('afterend', letrero);
			visto = '';
		}
		var f = toca(s);
		var h = '<div class="fila"><button type="button" class="ir" data-mhz="' + (f || '') + '" title="' + T('Sintonizar la sonda', 'Tune to the sonde') + '"><i></i><span>' + tx[0] + '</span>' + (f ? '<em>' + D(f) + '</em>' : '') + '</button>' +
			'<button type="button" class="ver" aria-expanded="' + abierta + '" title="' + T('Próximos pases', 'Next passes') + '">' + (abierta ? '▴' : '▾') + '</button></div>' + (abierta ? pases() : '');
		if (h !== visto) {
			visto = h;
			letrero.className = s.e;
			var n = document.createElement('div');
			n.innerHTML = h;
			if (!iguala(letrero, n)) letrero.innerHTML = h;
		}
	}
	// Cambia solo los textos y atributos distintos: así un clic no se pierde si los datos llegan mientras se pulsa.
	function iguala(a, b) {
		if (a.childNodes.length !== b.childNodes.length) return false;
		return Array.prototype.every.call(b.childNodes, function (n, i) {
			var v = a.childNodes[i];
			if (v.nodeName !== n.nodeName) return false;
			if (n.nodeType === 3) { if (v.data !== n.data) v.data = n.data; return true; }
			Array.prototype.forEach.call(n.attributes, function (t) { if (v.getAttribute(t.name) !== t.value) v.setAttribute(t.name, t.value); });
			return iguala(v, n);
		});
	}

	function pases() {
		var t = ahora(), h = '<div class="pases">';
		vuelos().forEach(function (x) {
			h += '<p><a target="_blank" rel="noopener" href="https://sondehub.org/' + encodeURIComponent(x.id) + '">' + limpia(x.id) + '</a> ' + km(x) + ' km ' + altura(x) + ' · <b class="' +
				(recibe(x) ? 'buena' : x.oye ? 'dudosa' : 'dificil') + '">' + (recibe(x) ? T('recibiendo', 'receiving') : x.oye ? T('al alcance', 'in range') : T('fuera de alcance', 'out of reach')) + '</b></p>';
		});
		var n = { buena: T('Probable', 'Likely'), dudosa: T('Dudosa', 'Doubtful'), dificil: T('No llega', 'Too far') };
		h += '<table><tr><th>' + [T('Sale', 'Launch'), T('Se oiría', 'Audible'), T('Recepción', 'Reception')].join('</th><th>') + '</th></tr>';
		(datos ? datos.lanz : []).filter(function (l) { return ms(l.fin) > t; }).forEach(function (l) {
			h += '<tr class="' + l.nivel + '"><td>' + dia(l.lanza) + ' ' + hora(l.lanza) + '</td><td>' + (l.desde ? hora(l.desde) + '–' + hora(l.hasta) : '—') +
				'</td><td><b class="' + (l.estimado ? '' : l.nivel) + '">' + (l.estimado ? T('Hora típica', 'Typical time') : n[l.nivel]) + '</b></td></tr>';
		});
		return h + '</table><small>Huelva · ' + T('horas aproximadas; se afinan con la sonda en el aire', 'approximate; refined once the sonde is up') +
			' · <a target="_blank" rel="noopener" href="https://sondehub.org/#!mt=Mapnik&mz=7&qm=12h&mc=37.2,-6.8">' + T('Mapa', 'Map') + '</a></small></div>';
	}

	var css = document.createElement('style');
	css.textContent =
		'#ea7-sondas{box-sizing:border-box;width:100%;margin:3px 0 4px;border:1px solid #46525a;border-radius:3px;background:#0c1216;color:#c3ccd1;font:12px/16px "DejaVu Sans",Verdana,Geneva,sans-serif;text-align:left}' +
		'#ea7-sondas .fila{display:flex}#ea7-sondas button{all:unset;box-sizing:border-box;cursor:pointer;padding:3px 7px}' +
		'#ea7-sondas button:hover{background:#ffffff1c}#ea7-sondas button:focus-visible{outline:2px solid #fff}' +
		'#ea7-sondas .ir{flex:1;min-width:0;display:flex;align-items:center;gap:7px}#ea7-sondas .ver{flex:none;width:26px;text-align:center;border-left:1px solid #46525a}' +
		'#ea7-sondas i{flex:none;width:9px;height:9px;border-radius:50%;background:#5d686f}' +
		'#ea7-sondas span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ea7-sondas em{flex:none;font-style:normal;font-weight:bold}' +
		'#ea7-sondas.pronto{border-color:#a87a1e}#ea7-sondas.pronto .fila{color:#ffc14d}#ea7-sondas.pronto i{background:#ffb020}' +
		'#ea7-sondas.si{border-color:#2f9d55}#ea7-sondas.si .fila{color:#4dff88}#ea7-sondas.si i{background:#3dff7c;box-shadow:0 0 6px #3dff7c}' +
		'#ea7-sondas .pases{padding:4px 7px 5px;border-top:1px solid #2b373d;color:#e3ecef}#ea7-sondas p{margin:0 0 3px}' +
		'#ea7-sondas table{width:100%;color:inherit;font:inherit;border-collapse:collapse}#ea7-sondas th{color:#9fb0b7;font-size:11px;font-weight:normal;text-align:left}' +
		'#ea7-sondas td,#ea7-sondas th{padding:2px 4px 2px 0;white-space:nowrap}#ea7-sondas tr.dificil td{color:#8f9ca2}' +
		'#ea7-sondas b.buena{color:#4dff88}#ea7-sondas b.dudosa{color:#ffc14d}#ea7-sondas b.dificil{color:#9aa6ab;font-weight:normal}#ea7-sondas td b{font-weight:normal}' +
		'#ea7-sondas small{display:block;margin-top:3px;font-size:11px;line-height:14px;color:#9fb0b7}#ea7-sondas a{color:#6fdcf2}';
	document.head.appendChild(css);

	function pide() {
		if (P._prueba || document.hidden) return;
		// con una sonda en el aire, cada 20 s (el servidor los renueva a ese ritmo); si no, cada minuto
		if (Date.now() - pedido < (datos && (datos.vuelo || []).length ? 15e3 : 55e3)) return;
		pedido = Date.now();
		fetch(URL_DATOS + '?t=' + Math.floor(Date.now() / 1e4)).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
			.then(function (d) { datos = d; pinta(); }).catch(function () { });
	}
	if (typeof PacketMessagePanel === 'function') {
		var original = PacketMessagePanel.prototype.pushMessage;
		PacketMessagePanel.prototype.pushMessage = function (m) {
			try { llega(m); } catch (e) { console.error('sondas_oeste_ea7cl', e); }
			return original.apply(this, arguments);
		};
	}
	P.llega = llega;               // para las pruebas
	P.pon = function (d, t) { P._prueba = true; datos = d; P._ahora = t || 0; pinta(); };   // para las pruebas
	document.addEventListener('visibilitychange', pide);
	setInterval(pide, 20000);
	setInterval(pinta, 2000);      // por si se cambia de perfil o se rehace la lista
	pide();
	pinta();
	return true;
};
FIN_JS_EA7CL
chmod 755 "$PROG" "$MIO"; chmod 644 "$MIO/sondas_oeste_ea7cl.js"
python3 "$PROG" --ya
[ -z "$(tail -c1 "$INI")" ] || echo >> "$INI"
echo "Plugins.load('sondas_oeste_ea7cl');   // EA7CL: aviso de radiosondas, zona suroeste de España" >> "$INI"
printf '%s\n' '# EA7CL: aviso de radiosondas, zona suroeste de Espana' '* * * * * root /usr/bin/python3 /usr/local/sbin/sondas_oeste.py >/dev/null 2>&1' > "$CRON"
chmod 644 "$CRON"
echo "Instalado. Copia de lo que habia en $B. En el navegador, Ctrl+F5."
