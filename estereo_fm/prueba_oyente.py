"""Prueba de punta a punta como un oyente: se conecta al OpenWebRX local por WebSocket, sintoniza un
perfil DAB (o DRM), elige la primera emisora y analiza el audio estéreo que llega (mensajes 0x06),
descomprimiéndolo igual que la página (IMA ADPCM con palabra SYNC). No suena nada.

Uso:  python3 prueba_oyente.py "rtlsdr|<id del perfil>" [dab|drm] [segundos] [puerto]
"""
import base64
import json
import os
import socket
import struct
import sys
import time

import numpy as np

PERFIL = sys.argv[1]
MODO = sys.argv[2] if len(sys.argv) > 2 else "dab"
SEG = float(sys.argv[3]) if len(sys.argv) > 3 else 40
PUERTO = int(sys.argv[4]) if len(sys.argv) > 4 else 8074

IDX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8]
ST = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97,
      107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796,
      876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428,
      4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350,
      22385, 24623, 27086, 29794, 32767]


class Canal:
    def __init__(self):
        self.si = self.pred = self.step = 0

    def nib(self, n):
        self.si = min(max(self.si + IDX[n], 0), 88)
        d = self.step >> 3
        if n & 1: d += self.step >> 2
        if n & 2: d += self.step >> 1
        if n & 4: d += self.step
        if n & 8: d = -d
        self.pred = min(max(self.pred + d, -32768), 32767)
        self.step = ST[self.si]
        return self.pred


class Estereo:                       # copia de ImaAdpcmCodec.decodeStereoWithSync (AudioEngine.js)
    def __init__(self):
        self.a, self.b = Canal(), Canal()
        self.fase = self.sinc = self.cont = 0
        self.buf = bytearray()

    def decode(self, data):
        L, R = [], []
        i = 0
        while i < len(data):
            x = data[i]
            if self.fase == 0:
                if x != b"SYNC"[self.sinc]:
                    self.sinc = 0
                else:
                    self.sinc += 1
                if self.sinc == 4:
                    self.buf = bytearray(); self.fase = 1
            elif self.fase == 1:
                self.buf.append(x)
                if len(self.buf) == 8:
                    s = struct.unpack("<4h", bytes(self.buf))
                    self.a.si, self.a.pred, self.b.si, self.b.pred = s
                    self.cont = 1000; self.fase = 2
            else:
                L += [self.a.nib(x & 15), self.a.nib(x >> 4)]
                i += 1
                if i < len(data):
                    y = data[i]
                    R += [self.b.nib(y & 15), self.b.nib(y >> 4)]
                if self.cont == 0:
                    self.sinc = 0; self.fase = 0
                self.cont -= 1
            i += 1
        n = min(len(L), len(R))
        return L[:n], R[:n]


def ws_conectar():
    s = socket.create_connection(("127.0.0.1", PUERTO), timeout=10)
    clave = base64.b64encode(os.urandom(16)).decode()
    s.sendall(("GET /ws/ HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n" % clave).encode())
    r = b""
    while b"\r\n\r\n" not in r:
        r += s.recv(1)
    assert b" 101 " in r.split(b"\r\n")[0], r
    return s


def enviar(s, texto):
    d = texto.encode()
    m = os.urandom(4)
    cab = bytes([0x81])
    if len(d) < 126:
        cab += bytes([0x80 | len(d)])
    else:
        cab += bytes([0x80 | 126]) + struct.pack(">H", len(d))
    s.sendall(cab + m + bytes(b ^ m[i % 4] for i, b in enumerate(d)))


def leer_exacto(s, n):
    b = b""
    while len(b) < n:
        c = s.recv(n - len(b))
        if not c:
            raise EOFError
        b += c
    return b


def recibir(s):
    h = leer_exacto(s, 2)
    op, n = h[0] & 15, h[1] & 127
    if n == 126:
        n = struct.unpack(">H", leer_exacto(s, 2))[0]
    elif n == 127:
        n = struct.unpack(">Q", leer_exacto(s, 8))[0]
    return op, leer_exacto(s, n)


ANCHO = {"dab": 800000, "bcfm": 75000}.get(MODO, 5000)      # con ±5 kHz el DAB no engancha
s = ws_conectar()
enviar(s, "SERVER DE CLIENT client=openwebrx.js type=receiver")
enviar(s, json.dumps({"type": "connectionproperties", "params": {"output_rate": 12000, "hd_output_rate": 48000}}))
enviar(s, json.dumps({"type": "selectprofile", "params": {"profile": PERFIL}}))
time.sleep(2)
enviar(s, json.dumps({"type": "dspcontrol", "params": {"mod": MODO, "offset_freq": 0, "low_cut": -ANCHO,
                                                        "high_cut": ANCHO, "squelch_level": -150}}))
enviar(s, json.dumps({"type": "dspcontrol", "action": "start"}))
SIN_COMPRIMIR = len(sys.argv) > 5 and sys.argv[5] == "none"      # audio_compression = none: PCM de 16 bits L,R,L,R
dec = Estereo()
pcm = bytearray()
L, R, tipos, elegida, fin = [], [], {}, None, time.time() + SEG
s.settimeout(2)
while time.time() < fin:
    try:
        op, d = recibir(s)
    except socket.timeout:
        continue
    if op == 1:
        try:
            m = json.loads(d)
        except Exception:
            continue
        v = m.get("value") if isinstance(m, dict) else None
        if m.get("type") == "metadata" and isinstance(v, dict) and v.get("programmes") and elegida is None:
            elegida = sorted(v["programmes"].items())[0]
            print("emisora elegida:", elegida[1], elegida[0])
            enviar(s, json.dumps({"type": "dspcontrol", "params": {"audio_service_id": int(elegida[0])}}))
        if m.get("type") == "metadata" and isinstance(v, dict) and v.get("ensemble_label"):
            pass
    elif op == 2 and d:
        tipos[d[0]] = tipos.get(d[0], 0) + len(d)
        if d[0] == 0x06 and SIN_COMPRIMIR:
            pcm += d[1:]
        elif d[0] == 0x06:
            l, r = dec.decode(d[1:])
            L += l; R += r
s.close()
if SIN_COMPRIMIR:
    q = np.frombuffer(bytes(pcm[: len(pcm) // 4 * 4]), "<i2"); L, R = q[0::2], q[1::2]
print("bytes por tipo de mensaje:", {hex(k): v for k, v in tipos.items()})
L, R = np.array(L, float) / 32768, np.array(R, float) / 32768
print("audio estéreo recibido: %.1f s" % (len(L) / 48000))
assert len(L) > 48000 * 5, "llega poco o ningún audio estéreo"
L, R = L[-48000 * 10:], R[-48000 * 10:]
rms = lambda x: float(np.sqrt(np.mean(x ** 2)))


def planitud(x):                       # 1 = ruido blanco; la música da valores bajos
    f = np.abs(np.fft.rfft(x[: 2 ** 18] * np.hanning(len(x[: 2 ** 18])))) + 1e-12
    return float(np.exp(np.mean(np.log(f))) / np.mean(f))


print("nivel L %.3f · R %.3f · correlación L/R %.2f · L−R %.3f" % (rms(L), rms(R), np.corrcoef(L, R)[0, 1], rms(L - R)))
def tono(x):
    f = np.abs(np.fft.rfft(x[-32768:] * np.hanning(32768)))
    return float(np.fft.rfftfreq(32768, 1 / 48000)[np.argmax(f)])


print("tono dominante L %.0f Hz · R %.0f Hz" % (tono(L), tono(R)))
print("planitud espectral L %.3f · R %.3f (ruido ≈ 0,5-0,6; audio real < 0,2)" % (planitud(L), planitud(R)))
ok = rms(L) > 0.005 and planitud(L) < 0.25 and planitud(R) < 0.25
print("OK: llega audio real en estéreo" if ok else "FALLO: parece ruido o silencio")
sys.exit(0 if ok else 1)
