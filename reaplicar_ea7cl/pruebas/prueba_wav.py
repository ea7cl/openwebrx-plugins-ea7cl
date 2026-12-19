"""El audio que recibe cada WAV de Q65 debe ser idéntico al que entra."""
import sys, os, time
sys.path.insert(0, "/usr/lib/python3/dist-packages")
from pathlib import Path
from owrx.config.core import CoreConfig
os.makedirs("datos", exist_ok=True); open("datos/settings.json","w").write('{"version": 8}')
open("prueba.conf","w").write("[core]\ndata_directory=%s/datos\ntemporary_directory=%s/datos\n" % (os.getcwd(), os.getcwd()))
CoreConfig.load(Path("prueba.conf"))
import owrx.audio.chopper as ch
from owrx.wsjt import WsjtParser
from pycsdr.modules import Buffer
from pycsdr.types import Format
rec = {}
class W:
    def __init__(s, *a): rec[id(s)] = b""; s.k = id(s); VIVOS.append(s)
    def start(s): pass
    def stop(s): pass
    def write(s, d): rec[s.k] += d
VIVOS = []; ch.AudioWriter = W
c = ch.AudioChopper("q65", WsjtParser()); e, s = Buffer(Format.SHORT), Buffer(Format.CHAR)
c.setReader(e.getReader()); c.setWriter(s); time.sleep(.3); todo = b""
for i in range(400):
    d = os.urandom(2 * 480); todo += d; e.write(d); time.sleep(.003)
time.sleep(.3); c.stop(); c.join(3)
print("WAV:", len(rec), "· bytes:", len(todo), "· idénticos:", all(v == todo for v in rec.values()), "· hilo cerrado:", not c.is_alive(), flush=True); os._exit(0)
