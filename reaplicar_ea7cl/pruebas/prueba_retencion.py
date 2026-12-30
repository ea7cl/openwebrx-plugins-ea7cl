"""Cambia de modo como OpenWebRX (ClientDemodulatorChain) SIN limpieza automatica de Python y cuenta los programas que quedan.
Asi cualquier retencion se ve siempre. Uso: PYTHONPATH=<copia> prueba_retencion.py"""
import gc, os, subprocess, time, threading, numpy as np
from pathlib import Path
from owrx.config.core import CoreConfig
CoreConfig.load(Path("/etc/openwebrx/openwebrx.conf"))
from pycsdr.modules import Buffer
from pycsdr.types import Format, AgcProfile
import csdr.chain, owrx.dsp as dsp
from csdr.chain.analog import NFm, BCFm
from csdr.chain.drm import Drm
from csdr.chain.dablin import Dablin
gc.collect(); gc.disable()
def hijos(): return subprocess.run(["ps", "--ppid", str(os.getpid()), "-o", "comm="], capture_output=True, text=True).stdout.replace("ps\n", "").split()
class R:
    def onSecondaryDspRateChange(self, r): pass
    def onSecondaryDspBandwidthChange(self, b): pass
c = dsp.ClientDemodulatorChain(NFm(12000, AgcProfile("Slow")), 2400000, 12000, 48000, "none", False, 0, R())
ent = Buffer(Format.COMPLEX_FLOAT); c.setReader(ent.getReader()); sal = Buffer(c.getOutputFormat()); c.setWriter(sal)
fin = [False]
z = (np.random.randn(24000) + 1j * np.random.randn(24000)).astype(np.complex64) * .05
def meter():
    while not fin[0]: ent.write(z.tobytes()); time.sleep(.05)
threading.Thread(target=meter, daemon=True).start()
print("cadena de", csdr.chain.__file__)
def pon(n, f):
    global sal
    err = ""
    c.stopDemodulator()
    try: c.setDemodulator(f())
    except Exception as e: err = type(e).__name__
    sal = Buffer(c.getOutputFormat()); c.setWriter(sal); time.sleep(3); print("  %-12s abiertos: %s %s" % (n, hijos(), err))
nfm = lambda: NFm(12000, AgcProfile("Slow")); bc = lambda: BCFm(48000, 50e-6, False)
for n, f in (("DRM", Drm), ("FM estrecha", nfm), ("DRM", Drm), ("FM estereo", bc), ("DAB", lambda: Dablin(48000)), ("FM estereo", bc), ("FM estrecha", nfm)): pon(n, f)
fin[0] = True; c.stop(); del c; time.sleep(1); q = hijos(); gc.collect(); time.sleep(1); print("al final %s; tras limpieza forzada %s" % (q, hijos()), "BIEN" if not q else "FUGA")
os._exit(0)
