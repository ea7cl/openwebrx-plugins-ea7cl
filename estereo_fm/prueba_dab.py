"""Prueba de la cadena DAB estéreo de OpenWebRX+ 1.2.132 sin emisora DAB.

Se pone un "dablin" falso delante en el PATH (solo para esta prueba) que ignora la entrada y saca
48 kHz estéreo como Dablin 1.14/1.15 (float de 32 bits, L,R,L,R…): L = tono de 1000 Hz,
R = tono de 2500 Hz. Se comprueba que la cadena Dablin declara la salida como lo que de verdad
saca dablin y que L y R llegan separados y limpios (con la 1.2.132 sin arreglar, la salida se lee
como 16 bits y sale ruido).

Uso (en la máquina con OpenWebRX, desde la carpeta del paquete):  python3 prueba_dab.py [1.16]
Con el argumento 1.16 el dablin falso imita a Dablin 1.16 (estéreo en 16 bits).
"""
import os
import stat
import sys
import tempfile
import threading
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
V116 = len(sys.argv) > 1 and sys.argv[1] == "1.16"

FALSO = r'''#!/usr/bin/env python3
import sys, threading, time
import numpy as np
V116 = %s
if "-h" in sys.argv:
    print("DABlin v%s - capital DAB experience"); sys.exit(0)
def tragar():
    while sys.stdin.buffer.read(65536):
        pass
threading.Thread(target=tragar, daemon=True).start()
fs, n, k = 48000, 4800, 0
while True:
    t = (np.arange(n) + k) / fs
    s = np.empty(2 * n, np.float32)
    s[0::2] = 0.4 * np.sin(2 * np.pi * 1000 * t)
    s[1::2] = 0.2 * np.sin(2 * np.pi * 2500 * t)
    if V116:
        s = (s * 32767).astype(np.int16)
    try:
        sys.stdout.buffer.write(s.tobytes()); sys.stdout.buffer.flush()
    except BrokenPipeError:
        break
    k += n
    time.sleep(n / fs)
''' % (V116, "1.16.1" if V116 else "1.14.0")

carpeta = tempfile.mkdtemp(prefix="dablin_falso_")
ruta = os.path.join(carpeta, "dablin")
with open(ruta, "w") as f:
    f.write(FALSO)
os.chmod(ruta, stat.S_IRWXU)
os.environ["PATH"] = carpeta + os.pathsep + os.environ["PATH"]

from pycsdr.modules import Buffer
from pycsdr.types import Format
import csdr.chain.dablin as modulo
from csdr.chain.demodulator import HdStereo
import owrx_estereo.enganche as oe

if "owrx_estereo" not in getattr(modulo.DablinModule, "__module__", "") and \
        not getattr(modulo.Dablin, "__module__", "").startswith("owrx_estereo"):
    oe.aplicar_dablin(vars(modulo))       # si dablin.py aún no está parcheado, se aplica aquí
Dablin = modulo.Dablin

cadena = Dablin()
esperado = Format.COMPLEX_SHORT if V116 else Format.COMPLEX_FLOAT
print("dablin falso:", "1.16 (16 bits)" if V116 else "1.14 (float)")
print("HdStereo:", isinstance(cadena, HdStereo))
print("trabajadores:", [type(w).__name__ for w in cadena.workers])
print("salida declarada:", cadena.getOutputFormat(), "· esperada:", esperado)
assert isinstance(cadena, HdStereo), "no es HdStereo"
assert cadena.getOutputFormat() == esperado, "la salida no coincide con lo que saca dablin"

ent, sal = Buffer(Format.COMPLEX_FLOAT), Buffer(cadena.getOutputFormat())
cadena.setReader(ent.getReader())
cadena.setWriter(sal)
recibido = bytearray()


def leer():
    r = sal.getReader()
    while True:
        d = r.read()
        if d is None:
            break
        recibido.extend(d.tobytes())


threading.Thread(target=leer, daemon=True).start()
ruido = (np.random.randn(20480) + 1j * np.random.randn(20480)).astype(np.complex64) * 0.01
for _ in range(30):                      # 3 s
    ent.write(ruido.tobytes())
    time.sleep(0.1)
time.sleep(0.5)
cadena.stop()

if V116:
    s = np.frombuffer(bytes(recibido[: len(recibido) // 4 * 4]), np.int16).astype(float) / 32767
else:
    s = np.frombuffer(bytes(recibido[: len(recibido) // 8 * 8]), np.float32).astype(float)
L, R = s[0::2], s[1::2]
print("recibido: %.2f s de estéreo" % (len(L) / 48000))
assert len(L) > 48000, "llega muy poco audio"


def tono(x):
    f = np.abs(np.fft.rfft(x[-32768:] * np.hanning(32768)))
    return np.fft.rfftfreq(32768, 1 / 48000)[np.argmax(f)]


fl, fr = tono(L), tono(R)
print("L: %.0f Hz (pico %.2f) · R: %.0f Hz (pico %.2f)" % (fl, np.abs(L).max(), fr, np.abs(R).max()))
assert abs(fl - 1000) < 20 and abs(fr - 2500) < 20, "L y R no son los que manda dablin"
assert 0.35 < np.abs(L).max() < 0.45 and 0.15 < np.abs(R).max() < 0.25, "niveles raros (¿formato mal leído?)"
print("OK: el DAB llega en estéreo, con L y R separados y a su nivel")
