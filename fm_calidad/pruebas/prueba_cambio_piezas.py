"""Prueba de atasco al cambiar piezas de la cadena de audio (EA7CL, fm_calidad / am_calidad).

Monta muchas cadenas NFm y Am como las de un oyente (con búfer de entrada y de salida) y hace lo
mismo que al entrar un oyente: crear la cadena y ponerla en alta calidad. Cada vuelta tiene 5 s;
si no termina, es el atasco (el hilo se queda esperando para siempre en csdr).
No suena nada y no toca OpenWebRX en marcha.

Uso:  python3 prueba_cambio_piezas.py [vueltas] [con_datos 0|1] [cambios|nacer]
      nacer: solo lo que pasa al entrar un oyente (en la 1.3 no cambia ninguna pieza)
      NUEVO=/ruta: probar una carpeta con owrx_fmcalidad/owrx_amcalidad sin instalarla
"""
import os
import sys
import threading
import time

sys.path.insert(0, "/usr/lib/python3/dist-packages")
if os.environ.get("NUEVO"):
    sys.path.insert(0, os.environ["NUEVO"])     # probar una versión sin instalarla
import csdr.chain.analog as analog          # noqa: E402  (ya trae los enganches de fm/am_calidad)
from pycsdr.modules import Buffer           # noqa: E402
from pycsdr.types import Format             # noqa: E402

VUELTAS = int(sys.argv[1]) if len(sys.argv) > 1 else 200
CON_DATOS = (sys.argv[2] == "1") if len(sys.argv) > 2 else False
MODO = sys.argv[3] if len(sys.argv) > 3 else "cambios"   # nacer: solo lo que pasa al entrar un oyente
NFm, Am = analog.NFm, analog.Am
CAMBIOS_PIEZAS = [0]
_replace_orig = analog.BaseDemodulatorChain.replace


def _replace_contado(self, *a, **k):
    CAMBIOS_PIEZAS[0] += 1
    return _replace_orig(self, *a, **k)


analog.BaseDemodulatorChain.replace = _replace_contado
print("NFm:", getattr(NFm, "_fmcalidad", False) and "fm_calidad" or "original",
      "· Am:", getattr(Am, "_amcalidad", False) and "am_calidad" or "original",
      "· con datos" if CON_DATOS else "· sin datos")


def para_oyente(si):
    for nombre in ("owrx_fmcalidad.nfm", "owrx_amcalidad.am"):
        m = sys.modules.get(nombre)
        if m is not None and hasattr(m, "PARA_OYENTE"):
            m.PARA_OYENTE.activo = si


def una_vuelta(tipo):
    entrada, salida = Buffer(Format.COMPLEX_FLOAT), Buffer(Format.FLOAT)
    lector = salida.getReader()
    para_oyente(True)
    c = NFm(12000) if tipo == "nfm" else Am()
    para_oyente(False)
    c.setReader(entrada.getReader())
    c.setWriter(salida)
    parar = threading.Event()
    if CON_DATOS:
        def alimentar():
            ruido = os.urandom(8 * 256)
            while not parar.is_set():
                try:
                    entrada.write(ruido)
                except Exception:
                    break
                time.sleep(0.002)
        threading.Thread(target=alimentar, daemon=True).start()
    time.sleep(0.01)
    if MODO == "nacer":
        if tipo == "nfm":
            c.setIfRate(48000)      # lo que hace fm_calidad tras crear la cadena del oyente
        else:
            c.setAltaCalidad(True)  # lo que hace am_calidad
    elif tipo == "nfm":
        c.setIfRate(48000)          # lo que hace fm_calidad al entrar un oyente
        c.setSampleRate(48000)      # oyente con audio HD
        c.setSampleRate(12000)
        c.setIfRate(12000)          # con decodificador secundario
        c.setIfRate(48000)
    else:
        c.setAltaCalidad(True)      # lo que hace am_calidad al entrar un oyente
        c.setSampleRate(48000)
        c.setAltaCalidad(False)
        c.setAltaCalidad(True)
    parar.set()
    c.stop()
    del lector


atascos = 0
t0 = time.time()
for v in range(VUELTAS):
    tipo = "nfm" if v % 2 == 0 else "am"
    h = threading.Thread(target=una_vuelta, args=(tipo,), daemon=True)
    h.start()
    h.join(5)
    if h.is_alive():
        atascos += 1
        print("  vuelta %d (%s): ATASCADA" % (v + 1, tipo))
        if atascos >= 5:
            break
print("%d vueltas en %.0f s · piezas cambiadas: %d · atascos: %d" % (v + 1, time.time() - t0, CAMBIOS_PIEZAS[0], atascos))
print("OK: sin atascos" if atascos == 0 else "FALLO: se atasca al cambiar piezas")
os._exit(0 if atascos == 0 else 1)
