"""Prueba de oyentes fantasma en OpenWebRX (EA7CL).

Lanza muchos oyentes falsos que entran y se van de golpe (cierre brusco, RST) en momentos al azar,
justo mientras OpenWebRX les prepara el receptor. Al final compara los oyentes que cuenta OpenWebRX
(/metrics.json) con las conexiones reales y comprueba que un oyente nuevo entra y recibe cascada.
No suena nada.

Uso:  python3 prueba_fantasmas.py [puerto] [oyentes] [a_la_vez]
"""
import base64
import json
import os
import random
import socket
import struct
import subprocess
import sys
import threading
import time
import urllib.request

PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8074
TOTAL = int(sys.argv[2]) if len(sys.argv) > 2 else 300
A_LA_VEZ = int(sys.argv[3]) if len(sys.argv) > 3 else 8


def conectar(xff=None):
    s = socket.create_connection(("127.0.0.1", PUERTO), timeout=10)
    s.sendall(("GET /ws/ HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n%s\r\n"
               % (base64.b64encode(os.urandom(16)).decode(),
                  ("X-Forwarded-For: %s\r\n" % xff) if xff else "")).encode())
    r = b""
    while b"\r\n\r\n" not in r:
        c = s.recv(1)
        if not c:
            raise EOFError
        r += c
    return s


def enviar(s, texto):
    d = texto.encode()
    m = os.urandom(4)
    cab = bytes([0x81, 0x80 | len(d)]) if len(d) < 126 else bytes([0x81, 0xFE]) + struct.pack(">H", len(d))
    s.sendall(cab + m + bytes(b ^ m[i % 4] for i, b in enumerate(d)))


def brusco(s):
    s.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, struct.pack("ii", 1, 0))   # RST al cerrar
    s.close()


def oyente_que_se_va():
    try:
        s = conectar("198.18.%d.%d" % (random.randint(0, 255), random.randint(1, 254)))   # IP distinta: sin alarma de robot
        enviar(s, "SERVER DE CLIENT client=openwebrx.js type=receiver")
        enviar(s, json.dumps({"type": "connectionproperties",
                              "params": {"output_rate": 12000, "hd_output_rate": 48000}}))
        time.sleep(random.choice([0, 0, 0.001, 0.005, 0.02, 0.05, 0.1, 0.2, 0.5, 1.0]))
        brusco(s)
    except Exception:
        pass


def usuarios():
    with urllib.request.urlopen("http://127.0.0.1:%d/metrics.json" % PUERTO, timeout=10) as r:
        return json.load(r)["openwebrx"]["users"]


def reales():
    o = subprocess.run(["ss", "-tnH", "state", "established", "( sport = :%d )" % PUERTO],
                       capture_output=True, text=True).stdout
    return len([l for l in o.splitlines() if l.strip()])


def oyente_normal():
    """Un oyente nuevo: ¿lo acepta y le llega cascada?"""
    s = conectar()
    s.settimeout(2)
    enviar(s, "SERVER DE CLIENT client=openwebrx.js type=receiver")
    cascada, rechazo, fin = 0, False, time.time() + 10

    def rx(n):
        b = b""
        while len(b) < n:
            c = s.recv(n - len(b))
            if not c:
                raise EOFError
            b += c
        return b
    try:
        while time.time() < fin:
            try:
                h = rx(2)
            except socket.timeout:
                continue
            n = h[1] & 127
            if n == 126:
                n = struct.unpack(">H", rx(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", rx(8))[0]
            d = rx(n)
            if h[0] & 15 == 1 and b'"backoff"' in d:
                rechazo = True
                break
            if h[0] & 15 == 2 and d[:1] == b"\x01":
                cascada += 1
    except EOFError:
        pass
    s.close()
    return rechazo, cascada


print("antes: OpenWebRX cuenta %d oyentes, conexiones reales %d" % (usuarios(), reales()))
hechos = 0
t0 = time.time()
while hechos < TOTAL:
    tanda = [threading.Thread(target=oyente_que_se_va) for _ in range(min(A_LA_VEZ, TOTAL - hechos))]
    for t in tanda:
        t.start()
    for t in tanda:
        t.join(15)
    hechos += len(tanda)
    if hechos % 50 == 0:
        print("  %d oyentes lanzados (%.0f s) · cuenta %d · reales %d" % (hechos, time.time() - t0, usuarios(), reales()))
print("esperando 20 s a que OpenWebRX termine de cerrar…")
time.sleep(20)
u, r = usuarios(), reales()
print("después: OpenWebRX cuenta %d oyentes, conexiones reales %d" % (u, r))
rechazo, cascada = oyente_normal()
print("oyente nuevo:", "RECHAZADO" if rechazo else "aceptado", "· cascada %d trozos" % cascada)
ok = u <= r and not rechazo and cascada > 0
print("OK: sin oyentes fantasma" if ok else "FALLO: quedan %d oyentes fantasma" % max(u - r, 0))
sys.exit(0 if ok else 1)
