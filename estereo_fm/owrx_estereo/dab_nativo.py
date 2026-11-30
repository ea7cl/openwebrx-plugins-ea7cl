"""DAB en estéreo para OpenWebRX+ 1.2.130 o posterior (las que ya traen estéreo propio, HdStereo).

La cadena Dablin original termina en Downmix (mezcla a mono). Aquí se cambia por un módulo que
deja pasar el estéreo de dablin tal cual (L,R,L,R… en float = el formato "complejo" que OpenWebRX
usa para el estéreo) y la cadena se marca como HdStereo. A partir de ahí todo es de OpenWebRX:
remuestreo de dos canales, ADPCM estéreo, mensaje de audio estéreo y reproducción en la página.
"""

import numpy as np
from pycsdr.types import Format

from csdr.module import ThreadModule


class AEstereo(ThreadModule):
    """FLOAT intercalado L,R → COMPLEX_FLOAT (mismos bytes; solo se cuida de no partir un par)."""

    def getInputFormat(self) -> Format:
        return Format.FLOAT

    def getOutputFormat(self) -> Format:
        return Format.COMPLEX_FLOAT

    def run(self):
        resto = b""
        while self.doRun:
            data = self.reader.read()
            if data is None:
                self.doRun = False
                break
            datos = resto + data.tobytes()
            entero = len(datos) // 8 * 8          # pares L,R completos (2 floats = 8 bytes)
            resto = datos[entero:]
            if not entero:
                continue
            writer = self.writer                  # OpenWebRX puede quitarlo un momento al recablear
            if writer is None:
                continue
            try:
                writer.write(np.frombuffer(datos[:entero], np.float32).tobytes())
            except Exception:
                continue


_VERSION_DABLIN = None


def version_dablin():
    """Versión del dablin instalado, como tupla (1, 14). (0, 0) si no se sabe."""
    global _VERSION_DABLIN
    if _VERSION_DABLIN is None:
        import re
        import subprocess
        try:
            r = subprocess.run(["dablin", "-h"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                               stdin=subprocess.DEVNULL, timeout=10)
            m = re.search(rb"DABlin v(\d+)\.(\d+)", r.stdout)
            _VERSION_DABLIN = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
        except Exception:
            _VERSION_DABLIN = (0, 0)
    return _VERSION_DABLIN


def arreglar_dablin_132(g):
    """OpenWebRX+ 1.2.132 declara que dablin saca estéreo en 16 bits (COMPLEX_SHORT), cosa que
    solo hace Dablin 1.16 o posterior. Dablin 1.14 y 1.15 (los de Debian y Ubuntu) sacan estéreo
    en float: leído como 16 bits sale ruido. El pycsdr del repositorio (0.18.45) no deja declarar
    un programa externo con salida COMPLEX_FLOAT, así que, como en la 1.2.130, dablin se declara
    FLOAT y detrás va AEstereo, que lo entrega como estéreo (COMPLEX_FLOAT) a OpenWebRX.
    Con Dablin 1.16 o posterior no se toca nada."""
    if version_dablin() >= (1, 16):
        return
    from pycsdr.modules import ExecModule

    DablinModuleOriginal = g["DablinModule"]
    DablinOriginal = g["Dablin"]

    class DablinModuleFloat(DablinModuleOriginal):
        def __init__(self):
            self.serviceId = 0
            ExecModule.__init__(self, Format.CHAR, Format.FLOAT, self._buildArgs())

    class DablinEstereo(DablinOriginal):
        def __init__(self, outputRate: int = 48000):
            super().__init__(outputRate)
            self.append(AEstereo())

    for c in (DablinModuleFloat, DablinEstereo):
        c.__name__ = c.__qualname__ = c.__name__.replace("Float", "").replace("Estereo", "")
    g["DablinModule"] = DablinModuleFloat
    g["Dablin"] = DablinEstereo


def clase_dablin_nativa(DablinOriginal, HdStereo):
    class DablinEstereo(DablinOriginal, HdStereo):
        def __init__(self, outputRate: int = 48000):
            super().__init__(outputRate)
            self.replace(len(self.workers) - 1, AEstereo())     # el Downmix del final

    DablinEstereo.__name__ = "Dablin"
    DablinEstereo.__qualname__ = "Dablin"
    return DablinEstereo
