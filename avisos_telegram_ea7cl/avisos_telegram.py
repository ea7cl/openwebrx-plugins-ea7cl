#!/usr/bin/env python3
# avisos_telegram_ea7cl 0.3 - EA7CL, 09-12-2026
# Lee lo que OpenWebRX publica por MQTT (mosquitto local) y manda avisos a Telegram.
# Dos destinos: "privado" (solo el dueño) y "grupo" (público). Las IP nunca van al grupo.
# Ajustes: /etc/avisos-telegram/ajustes.json   Clave del bot: /etc/avisos-telegram/secreto.json
import fnmatch, json, os, queue, sys, threading, time, urllib.parse, urllib.request
from datetime import datetime
import paho.mqtt.client as mqtt

VERSION = "0.3"
DIR = os.environ.get("AVISOS_DIR", "/etc/avisos-telegram")

# Para cada aviso: "privado", "grupo", "los_dos" o "no"
DESTINOS_POR_DEFECTO = {
    "reinicio": "los_dos",      # el servidor arranca (caída, reinicio, actualización)
    "chat": "privado",          # mensajes del chat de la web (con IP solo en privado)
    "cada_conexion": "no",      # cada oyente que entra (con IP solo en privado)
    "oyentes": "privado",       # se llega a "oyentes_desde" oyentes a la vez
    "emergencia_aerea": "grupo",  # squawk 7500/7600/7700 o emergencia declarada
    "vigilados": "grupo",       # algo de la lista "vigilar"
    "resumen": "privado",       # resumen del día
}
AJUSTES_POR_DEFECTO = {
    "mqtt_host": "localhost",
    "mqtt_puerto": 1883,
    "mqtt_tema": "openwebrx",
    "nombre_servidor": "OpenWebRX",
    "oyentes_desde": 0,              # 0 = no avisar
    "vigilar": [],                   # indicativos, vuelos, ICAO, barcos... admite * (EA7*)
    "minutos_entre_repetidos": 60,   # no repetir el mismo aviso antes de esto
    "minutos_vigilados": None,       # lo mismo para los vigilados (None = como el anterior)
    "resumen_diario": "22:00",       # hora del resumen del día ("" = no)
}

# "comment" al final: en AIS lleva "NOMBRE, INDICATIVO, dest. DESTINO" (vigilar *MELILLA*)
CAMPOS_VIGILADOS = ("callsign", "source", "object", "item", "aircraft", "flight", "icao",
                    "name", "shipname", "mmsi", "callee", "station", "comment")
SQUAWKS = {"7500": "secuestro", "7600": "fallo de radio", "7700": "emergencia"}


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


class Avisos:
    def __init__(self, ajustes, destinos, tg, privado, grupo):
        self.a = ajustes
        self.dest = destinos
        self.tg = tg
        self.privado = privado
        self.grupo = grupo
        self.ultimos = {}
        self.cerrojo = threading.Lock()
        self.vigilar = [v.strip().upper() for v in ajustes["vigilar"] if v.strip()]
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
        return False

    def quiere(self, tipo):
        return self.dest.get(tipo, "no") != "no"

    def aviso(self, tipo, texto_grupo, texto_privado=None):
        """texto_privado: versión con datos privados (IP); al grupo va siempre texto_grupo."""
        d = self.dest.get(tipo, "no")
        cab = "%s · %s\n" % (self.a["nombre_servidor"], datetime.now().strftime("%d-%m %H:%M"))
        if d in ("privado", "los_dos") and self.privado:
            self.tg.enviar(self.privado, cab + (texto_privado or texto_grupo))
        if d in ("grupo", "los_dos") and self.grupo:
            if texto_grupo:
                self.tg.enviar(self.grupo, cab + texto_grupo)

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

    def decodificado(self, modo, d):
        self.r["modos"][modo] = self.r["modos"].get(modo, 0) + 1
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
                        if not self.repetido("vig:%s:%s" % (modo, clave), self.a.get("minutos_vigilados")):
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
    av = Avisos(ajustes, destinos, tg, secreto.get("chat_id"), secreto.get("chat_id_grupo"))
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
        if h:
            ahora = datetime.now()
            if ahora.strftime("%H:%M") >= h and hecho_hoy != ahora.date():
                av.resumen()
                hecho_hoy = ahora.date()


if __name__ == "__main__":
    main()
