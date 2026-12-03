"""Cierra la cadena justo mientras el módulo procesa el audio (EA7CL).
Uso: prueba_segv.py CARPETA_CON_EL_PAQUETE fm|am . Con el fallo, el proceso muere (SEGV)."""
import sys, time, gc
sys.path.insert(0, sys.argv[1])
sys.path.insert(1, "/usr/lib/python3/dist-packages")
from pycsdr.modules import Buffer
from pycsdr.types import Format
if sys.argv[2] == "fm":
    import owrx_fmcalidad.nfm as m
else:
    import owrx_amcalidad.am as m
from csdr.module import ThreadModule
C = [v for v in vars(m).values() if isinstance(v, type) and issubclass(v, ThreadModule) and v is not ThreadModule and v.__module__ == m.__name__][0]
import inspect
def crear():
    n = [p for p in list(inspect.signature(C.__init__).parameters.values())[1:] if p.default is p.empty and p.kind == p.POSITIONAL_OR_KEYWORD]
    return C(*[48000] * len(n))
for i in range(30):
    o = crear()
    orig = o.procesar
    def lento(x, orig=orig):
        time.sleep(0.05)
        return orig(x)
    o.procesar = lento
    e, s = Buffer(Format.FLOAT), Buffer(Format.FLOAT)
    o.setReader(e.getReader()); o.setWriter(s)
    time.sleep(0.02)
    e.write(b"\0" * 40000); del e
    time.sleep(0.02)
    o.stop(); gc.collect()
    time.sleep(0.06)
print("OK", m.__file__, C.__name__)
