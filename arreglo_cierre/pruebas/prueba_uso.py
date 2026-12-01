"""Prueba de uso normal de OpenWebRX (EA7CL): oyentes que escuchan, cambian de modo y de perfil
y se van (unos bien, con cierre normal, y otros de golpe). Comprueba en cada paso que llega
cascada y audio, y al final que no queda ningún oyente fantasma. No suena nada.

Uso:  python3 prueba_uso.py [puerto] [vueltas]
"""
import base64
import json
import os
import random
import socket
import struct
import subprocess
import sys
import time
import urllib.request

PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8074
VUELTAS = int(sys.argv[2]) if len(sys.argv) > 2 else 6
PERFILES = ["rtlsdr|70cm", "rtlsdr|2m", "rtlsdr|349928fe-7d1e-4e15-9558-79401a951b6d", "rtlsdr|am"]
MODOS = {"rtlsdr|70cm": ["nfm", "am", "usb"], "rtlsdr|2m": ["nfm", "usb"],
         "rtlsdr|349928fe-7d1e-4e15-9558-79401a951b6d": ["wfm", "bcfm"], "rtlsdr|am": ["am", "lsb"]}


class Oyente:
    def __init__(self, ip):
        self.s = socket.create_connection(("127.0.0.1", PUERTO), timeout=10)
        self.s.sendall(("GET /ws/ HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                        "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\nX-Forwarded-For: %s\r\n\r\n"
                        % (base64.b64encode(os.urandom(16)).decode(), ip)).encode())
        r = b""
        while b"\r\n\r\n" not in r:
            r += self.s.recv(1)
        assert b" 101 " in r.split(b"\r\n")[0]
        self.s.settimeout(1)
        self.enviar("SERVER DE CLIENT client=openwebrx.js type=receiver")
        self.enviar(json.dumps({"type": "connectionproperties",
                                "params": {"output_rate": 12000, "hd_output_rate": 48000}}))

    def enviar(self, texto, op=0x81):
        d = texto.encode() if isinstance(texto, str) else texto
        m = os.urandom(4)
        cab = bytes([op, 0x80 | len(d)]) if len(d) < 126 else bytes([op, 0xFE]) + struct.pack(">H", len(d))
        self.s.sendall(cab + m + bytes(b ^ m[i % 4] for i, b in enumerate(d)))

    def _rx(self, n):
        b = b""
        while len(b) < n:
            c = self.s.recv(n - len(b))
            if not c:
                raise EOFError
            b += c
        return b

    def escuchar(self, seg):
        """Cuenta mensajes de cascada (1) y de audio (2, 4) durante seg segundos."""
        tipos, fin, rechazo = {}, time.time() + seg, False
        while time.time() < fin:
            try:
                h = self._rx(2)
            except socket.timeout:
                continue
            n = h[1] & 127
            if n == 126:
                n = struct.unpack(">H", self._rx(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._rx(8))[0]
            d = self._rx(n)
            if h[0] & 15 == 1 and b'"backoff"' in d:
                rechazo = True
            if h[0] & 15 == 2 and d:
                tipos[d[0]] = tipos.get(d[0], 0) + 1
        return tipos, rechazo

    def modo(self, mod):
        self.enviar(json.dumps({"type": "dspcontrol", "params": {"mod": mod, "offset_freq": 0,
                                                                  "squelch_level": -150}}))
        self.enviar(json.dumps({"type": "dspcontrol", "action": "start"}))

    def perfil(self, p):
        self.enviar(json.dumps({"type": "selectprofile", "params": {"profile": p}}))

    def salir_bien(self):
        self.enviar(b"", op=0x88)          # trama de cierre de websocket
        time.sleep(0.3)
        self.s.close()

    def salir_de_golpe(self):
        self.s.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, struct.pack("ii", 1, 0))
        self.s.close()


def usuarios():
    with urllib.request.urlopen("http://127.0.0.1:%d/metrics.json" % PUERTO, timeout=10) as r:
        return json.load(r)["openwebrx"]["users"]


def reales():
    o = subprocess.run(["ss", "-tnH", "state", "established", "( sport = :%d )" % PUERTO],
                       capture_output=True, text=True).stdout
    return len([l for l in o.splitlines() if l.strip()])


fallos = 0
for v in range(VUELTAS):
    o = Oyente("198.19.%d.%d" % (v, random.randint(1, 254)))
    tipos, rech = o.escuchar(4)
    linea = ["vuelta %d" % (v + 1), "entra: cascada %d" % tipos.get(1, 0)]
    if rech or not tipos.get(1):
        fallos += 1
        linea.append("FALLO al entrar")
    for p in random.sample(PERFILES, 2):
        o.perfil(p)
        time.sleep(1.5)
        for mod in MODOS[p]:
            o.modo(mod)
            tipos, rech = o.escuchar(3)
            audio = tipos.get(2, 0) + tipos.get(4, 0) + tipos.get(6, 0)   # 6 = estéreo
            ok = tipos.get(1, 0) > 0 and audio > 0 and not rech
            fallos += 0 if ok else 1
            linea.append("%s %s: cascada %d audio %d%s" % (p.split("|")[1][:6], mod, tipos.get(1, 0), audio,
                                                            "" if ok else " FALLO"))
    if v % 2:
        o.salir_de_golpe()
        linea.append("sale de golpe")
    else:
        o.salir_bien()
        linea.append("sale bien")
    print(" · ".join(linea))
time.sleep(10)
u, r = usuarios(), reales()
print("al final: OpenWebRX cuenta %d oyentes, conexiones reales %d" % (u, r))
if u > r:
    fallos += 1
print("OK: uso normal sin fallos" if fallos == 0 else "FALLOS: %d" % fallos)
sys.exit(0 if fallos == 0 else 1)
