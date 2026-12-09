#!/usr/bin/env python3
# avisos_telegram_ea7cl 0.6 - EA7CL, 09-12-2026
# Lee lo que OpenWebRX publica por MQTT (mosquitto local) y manda avisos a Telegram
# y, si se quiere, al chat de la propia web de OpenWebRX.
# Destinos: "privado" (solo el dueño), "grupo" (Telegram público) y "web" (chat de la web).
# Las IP nunca van al grupo ni a la web.
# Ajustes: /etc/avisos-telegram/ajustes.json   Clave del bot: /etc/avisos-telegram/secreto.json
import fnmatch, json, os, queue, signal, sys, threading, time, urllib.parse, urllib.request
from datetime import datetime
import paho.mqtt.client as mqtt

VERSION = "0.6"
DIR = os.environ.get("AVISOS_DIR", "/etc/avisos-telegram")

# Para cada aviso: "privado", "grupo", "web", "los_dos" (privado+grupo), "no",
# o una lista, por ejemplo ["grupo", "web"]
DESTINOS_POR_DEFECTO = {
    "reinicio": "los_dos",        # el servidor arranca (caída, reinicio, actualización)
    "chat": "privado",            # mensajes del chat de la web (con IP solo en privado)
    "cada_conexion": "no",        # cada oyente que entra (con IP solo en privado)
    "oyentes": "privado",         # se llega a "oyentes_desde" oyentes a la vez
    "emergencia_aerea": "grupo",  # squawk 7500/7600/7700 o emergencia declarada
    "vigilados": "grupo",         # algo de la lista "vigilar" (indicativos, barcos...)
    "rutas": "grupo",             # vuelos de las rutas de "rutas" (AGP-MAD...)
    "duenos": "grupo",            # aviones cuyo dueño está en "duenos" (INFOCA...)
    "meshtastic": "no",           # mensajes de texto públicos de Meshtastic
    "escuchas": "privado",        # alguien escucha en una banda de "bandas_escuchadas" (2 m...)
    "resumen": "privado",         # resumen del día
}
AJUSTES_POR_DEFECTO = {
    "mqtt_host": "localhost",
    "mqtt_puerto": 1883,
    "mqtt_tema": "openwebrx",
    "nombre_servidor": "OpenWebRX",
    "nombre_en_web": "Avisos",       # nombre con que salen los avisos en el chat de la web
    "tema_web": "radio",             # en la web sale como "Avisos@radio"
    "oyentes_desde": 0,              # 0 = no avisar
    "vigilar": [],                   # indicativos, vuelos, ICAO, barcos... admite * (EA7*)
    "rutas": [],                     # vuelos por ruta, códigos IATA u OACI: "AGP-MAD", "LEMG-*"
    "duenos": [],                    # dueño registrado del avión: "*INFOCA*"
    "consultar_aviones": True,       # preguntar ruta y dueño a api.adsbdb.com (sin datos tuyos)
    "minutos_entre_repetidos": 60,   # no repetir el mismo aviso antes de esto
    "minutos_vigilados": None,       # lo mismo para los vigilados (None = como el anterior)
    "minutos_barcos": None,          # barcos vigilados (None = como minutos_vigilados)
    "minutos_vuelos": None,          # vuelos por ruta y aviones por dueño (None = como minutos_vigilados)
    "resumen_diario": "22:00",       # hora del resumen del día ("" = no)
    # bandas en las que avisar cuando haya oyentes: {"nombre": [desde_Hz, hasta_Hz]}
    "bandas_escuchadas": {},
    "metricas_url": "http://127.0.0.1:8073/metrics.json",  # lista de oyentes SIN IP (owrx_oyentes)
    "minutos_escuchas": 30,          # no repetir la misma frecuencia antes de esto
    "minutos_entre_escuchas": 5,     # como mucho un aviso de escuchas cada tanto
}

# "comment" al final: en AIS lleva "NOMBRE, INDICATIVO, dest. DESTINO" (vigilar *MELILLA*)
CAMPOS_VIGILADOS = ("callsign", "source", "object", "item", "aircraft", "flight", "icao",
                    "name", "shipname", "mmsi", "callee", "station", "comment")
SQUAWKS = {"7500": "secuestro", "7600": "fallo de radio", "7700": "emergencia"}
MODOS_AVION = ("ADSB", "UAT", "VDL2", "ACARS", "HFDL")
MESH_A_TODOS = 0xFFFFFFFF


def leer_json(ruta, defecto=None):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return defecto


def leer_secreto():
    cred = os.environ.get("CREDENTIALS_DIRECTORY")
    return leer_json(os.path.join(cred, "secreto") if cred else os.path.join(DIR, "secreto.json"))


def log(*a):
    print(*a, flush=True)


def lista_destinos(d):
    if isinstance(d, list):
        return d
    return {"los_dos": ["privado", "grupo"], "no": []}.get(d, [d])


class Telegram:
    def __init__(self, token):
        base = os.environ.get("AVISOS_TG_URL", "https://api.telegram.org")  # otra solo para pruebas
        self.url = "%s/bot%s/sendMessage" % (base, token)
        self.cola = queue.Queue(maxsize=200)
        threading.Thread(target=self._bucle, daemon=True).start()

    def enviar(self, chat_id, texto):
        try:
            self.cola.put_nowait((chat_id, texto))
        except queue.Full:
            log("Cola de Telegram llena, aviso perdido")

    def _bucle(self):
        while True:
            chat_id, texto = self.cola.get()
            for intento in range(5):
                try:
                    datos = urllib.parse.urlencode({
                        "chat_id": chat_id, "text": texto[:4000],
                        "disable_web_page_preview": "true"}).encode()
                    urllib.request.urlopen(self.url, datos, timeout=20).read()
                    break
                except Exception as e:
                    # sin el token en el registro
                    log("Fallo al enviar a Telegram (intento %d): %s" % (intento + 1, type(e).__name__))
                    time.sleep(5 * (intento + 1))
            time.sleep(3)  # Telegram no quiere más de ~20 mensajes por minuto


class Consultas:
    """Ruta de un vuelo y dueño de un avión, preguntados a api.adsbdb.com (gratis y público).
    Solo se envía el indicativo del vuelo o el código del avión. Con memoria de 12 horas
    y como mucho una pregunta por segundo."""
    URL = os.environ.get("AVISOS_ADSBDB_URL", "https://api.adsbdb.com/v0")

    def __init__(self):
        self.memoria = {}
        self.pendientes = {}
        self.cerrojo = threading.Lock()
        self.cola = queue.Queue(maxsize=500)
        threading.Thread(target=self._bucle, daemon=True).start()

    def pedir(self, tipo, clave, cb):
        """Llama a cb(resultado) ahora si ya se sabe, o cuando llegue la respuesta."""
        k = (tipo, clave)
        with self.cerrojo:
            m = self.memoria.get(k)
            if m and time.time() - m[0] < 12 * 3600:
                hecho = m[1]
            else:
                hecho = None
                if k in self.pendientes:
                    self.pendientes[k].append(cb)
                    return
                try:
                    self.cola.put_nowait(k)
                except queue.Full:
                    return
                self.pendientes[k] = [cb]
                return
        cb(hecho)

    def _bucle(self):
        while True:
            tipo, clave = self.cola.get()
            res = {}
            try:
                url = "%s/%s/%s" % (self.URL, "callsign" if tipo == "ruta" else "aircraft",
                                    urllib.parse.quote(clave))
                pet = urllib.request.Request(url, headers={"User-Agent": "avisos-telegram/" + VERSION})
                with urllib.request.urlopen(pet, timeout=15) as r:
                    j = json.load(r).get("response") or {}
                res = (j.get("flightroute") if tipo == "ruta" else j.get("aircraft")) or {}
            except urllib.error.HTTPError as e:
                if e.code == 429:   # demasiadas preguntas: esperar
                    time.sleep(60)
                # 404 = no lo conocen: se recuerda como vacío
            except Exception as e:
                log("Consulta de %s %s fallida: %s" % (tipo, clave, type(e).__name__))
            with self.cerrojo:
                self.memoria[(tipo, clave)] = (time.time(), res)
                cbs = self.pendientes.pop((tipo, clave), [])
                if len(self.memoria) > 20000:
                    self.memoria.clear()
            for cb in cbs:
                try:
                    cb(res)
                except Exception as e:
                    log("Fallo al tratar la consulta: %s" % e)
            time.sleep(1.1)


class Avisos:
    def __init__(self, ajustes, destinos, tg, privado, grupo, consultas=None):
        self.a = ajustes
        self.dest = destinos
        self.tg = tg
        self.privado = privado
        self.grupo = grupo
        self.consultas = consultas
        self.mqtt = None
        self.ultimos = {}
        self.cerrojo = threading.RLock()
        self.vigilar = [v.strip().upper() for v in ajustes["vigilar"] if v.strip()]
        self.rutas = [v.strip().upper() for v in ajustes["rutas"] if v.strip()]
        self.duenos = [v.strip().upper() for v in ajustes["duenos"] if v.strip()]
        self.nodos = {}
        self.reiniciar_resumen()

    def reiniciar_resumen(self):
        self.r = {"conexiones": 0, "ips": set(), "max_oyentes": 0, "chat": 0,
                  "reinicios": 0, "modos": {}}

    def repetido(self, clave, minutos=None):
        ahora = time.time()
        if minutos is None:
            minutos = self.a["minutos_entre_repetidos"]
        if ahora - self.ultimos.get(clave, 0) < minutos * 60:
            return True
        self.ultimos[clave] = ahora
        self.cambiado = True
        if len(self.ultimos) > 50000:
            self.ultimos.clear()
        return False

    # --- recordar a quién ya se avisó aunque el servicio se reinicie ---
    def cargar_recordados(self, ruta):
        self.ruta_recordados = ruta
        self.cambiado = False
        datos = leer_json(ruta, {}) if ruta else {}
        limite = time.time() - 3 * 86400
        self.ultimos.update({k: v for k, v in (datos or {}).items()
                             if isinstance(v, (int, float)) and v > limite})

    def guardar_recordados(self):
        if not getattr(self, "ruta_recordados", None) or not getattr(self, "cambiado", False):
            return
        with self.cerrojo:
            limite = time.time() - 3 * 86400
            datos = {k: v for k, v in self.ultimos.items() if v > limite}
            self.cambiado = False
        try:
            tmp = self.ruta_recordados + ".tmp"
            with open(tmp, "w") as f:
                json.dump(datos, f)
            os.replace(tmp, self.ruta_recordados)
        except Exception as e:
            log("No puedo guardar lo recordado: %s" % e)

    def minutos_vig(self, tipo=None):
        """Cadencia: barcos y vuelos pueden tener la suya; si no, minutos_vigilados."""
        propio = {"barco": "minutos_barcos", "vuelo": "minutos_vuelos"}.get(tipo)
        if propio and self.a.get(propio) is not None:
            return self.a[propio]
        return self.a.get("minutos_vigilados")

    def quiere(self, tipo):
        return bool(lista_destinos(self.dest.get(tipo, "no")))

    def aviso(self, tipo, texto_publico, texto_privado=None):
        """texto_privado: versión con datos privados (IP); al grupo y a la web va texto_publico."""
        cab = "%s · %s\n" % (self.a["nombre_servidor"], datetime.now().strftime("%d-%m %H:%M"))
        for d in lista_destinos(self.dest.get(tipo, "no")):
            if d == "privado" and self.privado:
                self.tg.enviar(self.privado, cab + (texto_privado or texto_publico))
            elif d == "grupo" and self.grupo and texto_publico:
                self.tg.enviar(self.grupo, cab + texto_publico)
            elif d == "web" and texto_publico:
                self.a_la_web(texto_publico)

    def a_la_web(self, texto):
        """Lo escribe en el chat de la web: OpenWebRX reenvía los mensajes de chat de MQTT."""
        if not self.mqtt:
            return
        # el chat de la web no muestra saltos de línea ni enlaces largos bien
        lineas = [l for l in texto.split("\n") if not l.startswith("http")]
        self.mqtt.publish("%s/CLIENT" % self.a["tema_web"], json.dumps({
            "mode": "CLIENT", "state": "ChatMessage",
            "name": self.a["nombre_en_web"], "message": " · ".join(lineas)}))

    def mensaje(self, modo, d):
        with self.cerrojo:
            if modo == "RX":
                self.rx(d)
            elif modo == "CLIENT":
                self.cliente(d)
            else:
                self.decodificado(modo, d)

    def rx(self, d):
        if d.get("state") == "ServerStarted":
            self.r["reinicios"] += 1
            self.aviso("reinicio", "🔄 El servidor ha arrancado (%s)" % d.get("version", "?"))

    def cliente(self, d):
        estado = d.get("state")
        n = d.get("clients", 0)
        ip = d.get("ip") or "?"
        if estado == "Conectado":
            self.r["conexiones"] += 1
            self.r["ips"].add(ip)
            self.r["max_oyentes"] = max(self.r["max_oyentes"], n)
            self.aviso("cada_conexion", "👤 Entra un oyente. Ahora hay %d" % n,
                       "👤 Entra un oyente (%s). Ahora hay %d" % (ip, n))
            u = self.a["oyentes_desde"]
            if u and n >= u and self.quiere("oyentes") and not self.repetido("oyentes"):
                self.aviso("oyentes", "👥 Hay %d oyentes conectados a la vez" % n)
        elif estado == "ChatMessage":
            self.r["chat"] += 1
            nombre, texto = d.get("name", "?"), d.get("message", "")
            self.aviso("chat", "💬 Chat — %s:\n%s" % (nombre, texto),
                       "💬 Chat — %s (%s):\n%s" % (nombre, ip, texto))

    # ---------- Meshtastic ----------
    def meshtastic(self, d):
        src = d.get("src")
        datos = d.get("data") if isinstance(d.get("data"), dict) else {}
        if d.get("type") == "NODEINFO_APP" and src is not None:
            nombre = datos.get("long_name") or datos.get("short_name")
            if nombre:
                self.nodos[src] = nombre
            return
        if d.get("type") != "TEXT_MESSAGE_APP" or not d.get("message"):
            return
        if d.get("dst") != MESH_A_TODOS:   # mensajes entre dos personas: nunca
            return
        texto = str(d["message"]).strip()
        # el mismo mensaje llega varias veces por los repetidores
        if self.repetido("mesh:%s:%s" % (src, texto), 30):
            return
        quien = self.nodos.get(src) or ("!%08x" % src if isinstance(src, int) else "?")
        self.aviso("meshtastic", "📻 Meshtastic · %s: %s" % (quien, texto))

    # ---------- aviones: ruta y dueño ----------
    def avion(self, modo, d):
        if not self.consultas or not self.a.get("consultar_aviones", True):
            return
        vuelo = str(d.get("flight") or "").strip().upper().replace(" ", "")
        icao = str(d.get("icao") or "").strip().upper()
        if self.rutas and vuelo and self.quiere("rutas") and \
                ("ruta:" + vuelo) not in self.ultimos:
            self.consultas.pedir("ruta", vuelo, lambda r, d=dict(d): self._con_ruta(modo, vuelo, d, r))
        if self.duenos and icao and self.quiere("duenos") and ("dueno:" + icao) not in self.ultimos:
            self.consultas.pedir("dueno", icao, lambda r, d=dict(d): self._con_dueno(modo, icao, d, r))

    def _enlace(self, d):
        if d.get("icao"):
            return "\nhttps://globe.adsbexchange.com/?icao=%s" % str(d["icao"]).lower()
        return ""

    def _con_ruta(self, modo, vuelo, d, r):
        if not r:
            return
        o, s = r.get("origin") or {}, r.get("destination") or {}
        posibles = {"%s-%s" % (o.get("iata_code", ""), s.get("iata_code", "")),
                    "%s-%s" % (o.get("icao_code", ""), s.get("icao_code", ""))}
        if not any(fnmatch.fnmatchcase(p.upper(), pat) for p in posibles for pat in self.rutas):
            return
        with self.cerrojo:
            if self.repetido("ruta:" + vuelo, self.minutos_vig("vuelo")):
                return
            linea = (r.get("airline") or {}).get("name")
            texto = "✈️ Vuelo %s%s: %s → %s" % (
                vuelo, " (%s)" % linea if linea else "",
                o.get("municipality") or o.get("iata_code") or "?",
                s.get("municipality") or s.get("iata_code") or "?")
            if d.get("aircraft"):
                texto += " · %s" % d["aircraft"]
            if isinstance(d.get("altitude"), (int, float)):
                texto += " · %d m" % round(d["altitude"] * 0.3048)
            self.aviso("rutas", texto + self._enlace(d))

    def _con_dueno(self, modo, icao, d, r):
        dueno = str((r or {}).get("registered_owner") or "").upper()
        if not dueno or not any(fnmatch.fnmatchcase(dueno, p) for p in self.duenos):
            return
        with self.cerrojo:
            if self.repetido("dueno:" + icao, self.minutos_vig("vuelo")):
                return
            texto = "🚁 %s de %s" % (r.get("registration") or icao, r.get("registered_owner"))
            if r.get("type"):
                texto += " (%s)" % r["type"]
            if d.get("flight"):
                texto += " · vuelo %s" % str(d["flight"]).strip()
            self.aviso("duenos", texto + self._enlace(d))

    # ---------- todo lo decodificado ----------
    def decodificado(self, modo, d):
        self.r["modos"][modo] = self.r["modos"].get(modo, 0) + 1
        if modo == "Meshtastic":
            self.meshtastic(d)
            return
        frec = ""
        if isinstance(d.get("freq"), (int, float)):
            frec = " en %.3f MHz" % (d["freq"] / 1e6)
        # emergencias de aviones
        sq = str(d.get("squawk", ""))
        emer = d.get("emergency")
        if self.quiere("emergencia_aerea") and (sq in SQUAWKS or emer):
            quien = d.get("flight") or d.get("aircraft") or d.get("icao") or "?"
            motivo = SQUAWKS.get(sq) or str(emer)
            if not self.repetido("emer:" + str(quien)):
                pos = ""
                if "lat" in d and "lon" in d:
                    pos = "\nhttps://www.openstreetmap.org/?mlat=%s&mlon=%s&zoom=9" % (d["lat"], d["lon"])
                self.aviso("emergencia_aerea", "🚨 %s: avión %s, squawk %s (%s)%s"
                           % (modo, quien, sq or "-", motivo, pos))
            return  # ya avisado como emergencia: no repetir como vigilado
        if modo in MODOS_AVION:
            self.avion(modo, d)
        # lista de vigilancia
        if self.vigilar and self.quiere("vigilados"):
            for campo in CAMPOS_VIGILADOS:
                v = d.get(campo)
                if v is None:
                    continue
                v = str(v).strip().upper()
                if v == modo.upper():  # en AIS "source" vale "AIS": el barco va en "object"
                    continue
                for patron in self.vigilar:
                    if fnmatch.fnmatchcase(v, patron):
                        # un barco se reconoce por su MMSI aunque cambie el texto
                        clave = d.get("object") if modo == "AIS" and d.get("object") else v
                        if not self.repetido("vig:%s:%s" % (modo, clave),
                                                self.minutos_vig("barco" if modo == "AIS" else None)):
                            if modo == "AIS":
                                texto = "🚢 Barco vigilado: %s%s" % (d.get("comment") or v, frec)
                                if d.get("country"):
                                    texto += "\nBandera: %s" % d["country"]
                                if d.get("object"):
                                    texto += "\nhttps://www.marinetraffic.com/es/ais/details/ships/mmsi:%s" % d["object"]
                            else:
                                extra = ""
                                if d.get("locator"):
                                    extra += " desde %s" % d["locator"]
                                if d.get("msg"):
                                    extra += "\n%s" % d["msg"]
                                elif d.get("comment") and campo != "comment":
                                    extra += "\n%s" % d["comment"]
                                texto = "🔔 %s: %s%s%s" % (modo, v, frec, extra)
                            self.aviso("vigilados", texto)
                        return

    # ---------- oyentes en bandas vigiladas (2 m...) ----------
    def mirar_escuchas(self):
        bandas = self.a.get("bandas_escuchadas") or {}
        if not bandas or not self.quiere("escuchas"):
            return
        try:
            with urllib.request.urlopen(self.a["metricas_url"], timeout=10) as r:
                oyentes = json.load(r).get("openwebrx", {}).get("oyentes", []) or []
        except Exception as e:
            log("No puedo leer la lista de oyentes: %s" % type(e).__name__)
            return
        ahora = []
        for o in oyentes:
            f = o.get("frec")
            if not isinstance(f, (int, float)):
                continue
            for nombre, (desde, hasta) in bandas.items():
                if desde <= f <= hasta:
                    ahora.append((nombre, f, o))
        if not ahora:
            return
        with self.cerrojo:
            nuevas = [x for x in ahora
                      if "escucha:%d" % round(x[1] / 5000) not in self.ultimos
                      or time.time() - self.ultimos["escucha:%d" % round(x[1] / 5000)]
                      >= self.a["minutos_escuchas"] * 60]
            if not nuevas or self.repetido("escuchas", self.a["minutos_entre_escuchas"]):
                return
            for x in ahora:   # todas las que se ven ahora quedan avisadas
                self.ultimos["escucha:%d" % round(x[1] / 5000)] = time.time()
            lineas = []
            for nombre, f, o in sorted(ahora, key=lambda x: x[1]):
                det = [str(o.get("modo") or "").upper()]
                if o.get("pais"):
                    det.append(o["pais"])
                if isinstance(o.get("segundos"), (int, float)):
                    det.append("%d min" % (o["segundos"] // 60))
                lineas.append("%.4f MHz (%s) %s" % (f / 1e6, nombre, " · ".join(d for d in det if d)))
            n = len(ahora)
            self.aviso("escuchas", ("🎧 %s escuchando:" + chr(10) + "%s")
                       % ("1 oyente" if n == 1 else "%d oyentes" % n, chr(10).join(lineas)))

    def resumen(self):
        with self.cerrojo:
            r = self.r
            modos = ", ".join("%s %d" % (k, v) for k, v in sorted(r["modos"].items(),
                                                                 key=lambda x: -x[1])) or "ninguno"
            self.aviso("resumen",
                       "📊 Resumen del día\nConexiones: %d (%d oyentes distintos)\nMáximo a la vez: %d\n"
                       "Mensajes de chat: %d\nArranques del servidor: %d\nDecodificados: %s"
                       % (r["conexiones"], len(r["ips"]), r["max_oyentes"], r["chat"],
                          r["reinicios"], modos))
            self.reiniciar_resumen()


def main():
    ajustes = dict(AJUSTES_POR_DEFECTO)
    leidos = leer_json(os.path.join(DIR, "ajustes.json"), {}) or {}
    destinos = dict(DESTINOS_POR_DEFECTO)
    destinos.update(leidos.pop("destinos", {}) or {})
    ajustes.update(leidos)
    secreto = leer_secreto()
    if not secreto or not secreto.get("token") or not (secreto.get("chat_id") or secreto.get("chat_id_grupo")):
        log("Falta el bot de Telegram: ejecuta  sudo avisos-telegram-configurar")
        sys.exit(1)

    tg = Telegram(secreto["token"])
    consultas = Consultas() if ajustes.get("consultar_aviones", True) else None
    av = Avisos(ajustes, destinos, tg, secreto.get("chat_id"), secreto.get("chat_id_grupo"), consultas)
    tema = ajustes["mqtt_tema"].rstrip("/")

    def al_conectar(c, u, f, rc):
        log("Conectado a MQTT (%s), rc=%s" % (ajustes["mqtt_host"], rc))
        c.subscribe(tema + "/#")

    def al_mensaje(c, u, m):
        try:
            modo = m.topic[len(tema) + 1:] if m.topic.startswith(tema + "/") else m.topic
            d = json.loads(m.payload.decode("utf-8", "replace"))
            if isinstance(d, dict):
                av.mensaje(d.get("mode", modo), d)
        except Exception as e:
            log("Mensaje MQTT no válido en %s: %s" % (m.topic, e))

    c = mqtt.Client(client_id="avisos-telegram")
    c.on_connect = al_conectar
    c.on_message = al_mensaje
    c.reconnect_delay_set(2, 60)
    av.mqtt = c
    # recordar avisos ya dados entre reinicios (systemd da STATE_DIRECTORY)
    estado = os.environ.get("STATE_DIRECTORY") or os.environ.get("AVISOS_ESTADO")
    av.cargar_recordados(os.path.join(estado.split(":")[0], "recordados.json") if estado else None)

    def al_parar(*_):
        av.guardar_recordados()
        os._exit(0)
    signal.signal(signal.SIGTERM, al_parar)
    while True:
        try:
            c.connect(ajustes["mqtt_host"], int(ajustes["mqtt_puerto"]))
            break
        except Exception as e:
            log("No conecto con MQTT (%s), reintento en 10 s" % e)
            time.sleep(10)
    c.loop_start()

    log("avisos_telegram_ea7cl %s en marcha (privado: %s, grupo: %s)"
        % (VERSION, "sí" if secreto.get("chat_id") else "no", "sí" if secreto.get("chat_id_grupo") else "no"))
    h = ajustes.get("resumen_diario")
    ahora = datetime.now()
    # si arranca después de la hora del resumen, el de hoy queda para mañana
    hecho_hoy = ahora.date() if h and ahora.strftime("%H:%M") >= h else None
    while True:
        time.sleep(20)
        av.mirar_escuchas()
        av.guardar_recordados()
        if h:
            ahora = datetime.now()
            if ahora.strftime("%H:%M") >= h and hecho_hoy != ahora.date():
                av.resumen()
                hecho_hoy = ahora.date()


if __name__ == "__main__":
    main()
