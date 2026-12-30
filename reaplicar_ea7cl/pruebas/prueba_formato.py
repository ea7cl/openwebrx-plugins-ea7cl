"""¿Sigue saliendo audio al pasar de FM estéreo (float) a DAB (16 bits) y al revés? Sin receptores.
Uso: python3 prueba_formato.py [arreglo] [ruta con csdr y owrx de otra versión]"""
import sys, time, threading, logging
if len(sys.argv) > 2: sys.path.insert(0, sys.argv[2])
import csdr.chain as cc
from csdr.chain.clientaudio import ClientAudioChain
from owrx_estereo.audio_cliente import arreglar_cadena_vacia
from pycsdr.modules import Buffer
from pycsdr.types import Format
arreglar_cadena_vacia()
if len(sys.argv) > 1 and sys.argv[1] == "arreglo":
    def replace(self, index, newWorker):
        if index >= len(self.workers): raise IndexError("Index {} does not exist".format(index))
        self.workers[index].stop(); self.workers[index] = newWorker; error = None
        if index == 0:
            if self.reader is not None:
                try: newWorker.setReader(self.reader)
                except ValueError as e: error = e
        else:
            try: self._connect(self.workers[index - 1], newWorker)
            except ValueError as e: error = e
        if index == len(self.workers) - 1:
            if self.writer is not None: newWorker.setWriter(self.writer)
        else:
            try: self._connect(newWorker, self.workers[index + 1])
            except ValueError as e: error = e
        if error is not None: raise error
    cc.Chain.replace = replace
F, S = Format.COMPLEX_FLOAT, Format.COMPLEX_SHORT
def caso(comp, a, b):
    ch = ClientAudioChain(a, 48000, 48000, comp, False, 0); out = Buffer(ch.getOutputFormat()); ch.setWriter(out); rd = out.getReader(); n = [0]
    def lee():
        while True:
            d = rd.read()
            if d is None: return
            n[0] += len(bytes(d))
    threading.Thread(target=lee, daemon=True).start()
    def mete(f):
        n[0] = 0; tam = 8 if f == F else 4
        for i in range(30): buf[0].write(bytes(tam * 960)); time.sleep(0.01)
        time.sleep(0.1); return n[0]
    buf = [Buffer(a)]; ch.setReader(buf[0].getReader()); r1 = mete(a); aviso = ""
    try: ch.setFormat(b)
    except ValueError as e: aviso = "ValueError"
    buf[0] = Buffer(b); ch.setReader(buf[0].getReader()); r2 = mete(b); rd.stop(); ch.stop()
    print("%-5s %s->%s antes %6d después %6d %s %s" % (comp, "FM" if a == F else "DAB", "FM" if b == F else "DAB", r1, r2, aviso, "OK" if r2 else "SIN AUDIO"), flush=True)
for c in ("none", "adpcm"):
    caso(c, F, S); caso(c, S, F)
