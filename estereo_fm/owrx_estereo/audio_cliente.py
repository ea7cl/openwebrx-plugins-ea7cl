"""Audio que no llega al oyente cuando OpenWebRX no tiene nada que convertir.

Con la compresión de audio quitada («none»), si un modo ya entrega el audio en 16 bits y a la
frecuencia del oyente (DAB con Dablin 1.16, DRM), la cadena ClientAudioChain se queda vacía y una
cadena vacía no pasa el audio: silencio. La 1.2.133 solo evita el error, no el silencio.
Aquí la conversión nunca queda vacía: pasa a float y vuelve a 16 bits (no cambia el sonido)."""

import logging

logger = logging.getLogger("owrx_estereo")


def arreglar_cadena_vacia():
    from csdr.chain import clientaudio as ca
    from pycsdr.modules import Convert
    from pycsdr.types import Format

    if getattr(ca.Converter, "_oe_vacia", False):
        return
    original = ca.Converter.__init__

    def __init__(self, format, *args, **kwargs):
        original(self, format, *args, **kwargs)
        if self.empty():
            medio = Format.COMPLEX_FLOAT if ca.isStereo(format) else Format.FLOAT
            self.append(Convert(format, medio))
            self.append(Convert(medio, format))

    ca.Converter.__init__ = __init__       # se cambia el método y no la clase: OpenWebRX la busca con isinstance
    ca.Converter._oe_vacia = True
    logger.info("owrx-estereo: arreglado el silencio de DAB y DRM sin compresión de audio")
