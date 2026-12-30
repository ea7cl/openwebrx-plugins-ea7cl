# fm_calidad (fm-calidad) · cambios

## OpenWebRX+ 1.2.135 · 2026-12-30
- 1.2.135 añadida a las versiones probadas (Pi y Ubuntu). Probado con la FM. El complemento no cambia.

## OpenWebRX+ 1.2.134 · 2026-12-23
- 1.2.134 añadida a las versiones probadas (Pi y Ubuntu). Probado con la FM. El complemento no cambia.

## 1.4 · 2026-12-03
- Arreglo de caídas de OpenWebRX (SEGV): si se cerraba la cadena de un oyente mientras se procesaba su audio,
  csdr borraba la memoria que se estaba leyendo y se caía todo el receptor. `pruebas/prueba_segv.py` lo provoca:
  la 1.3 muere siempre; la 1.4 aguanta. El sonido no cambia.
- Instalada en el receptor de EA7CL el 03-12-2026 a las 18:57.

## 1.3 · 2026-12-01
- Arreglo de oyentes fantasma: la cadena de cada oyente nacía con la pieza original y nada más
  entrar se le cambiaban 3 piezas (de-énfasis, diezmado y audio) con la cadena ya en marcha. Al parar una pieza, csdr
  podía quedarse esperando para siempre (1 de cada pocos miles de entradas): el oyente no se borraba
  nunca y ocupaba una plaza. OpenWebRX crea siempre una FM al entrar cualquier oyente, también en AM o
  banda lateral. Ahora la cadena del oyente nace ya en alta calidad (0 cambios de piezas al entrar).
  Los servicios de fondo siguen con la cadena original. El sonido no cambia.
- Probado en la Pi: 2000 entradas simuladas sin ningún cambio de piezas; tono de 1 kHz correcto;
  uso normal en NFM, AM, USB, LSB, WFM y BCFM; 2 tandas de 1000 oyentes que se van de golpe sin
  fantasmas y sin hilos de más. Instalada en el receptor de EA7CL el 01-12-2026 a las 17:33.

## 1.2.132 · 2026-11-30
- Probado en OpenWebRX+ 1.2.132: añadida a las versiones probadas (sin otros cambios).


## 1.2 · 2026-11-21
- Arreglo: al parar la cadena de un oyente (cambio de perfil o de modo, oyente que se va) el hilo
  del audio NFM podía escribir cuando OpenWebRX ya había quitado la salida y dejaba en el registro
  `AttributeError: 'NoneType' object has no attribute 'write'`. No cortaba nada. Ahora termina sin
  error. El sonido no cambia.
- Probada en la Pi e instalada en el receptor de EA7CL.

## 1.1 · 2026-11-21
- Paso alto del audio a 290 Hz (antes 200) con filtro de 511 coeficientes: los subtonos CTCSS
  hasta 210 Hz quedan por debajo de −78 dB (antes de −5 a −67 dB).
- Margen de picos: nivelador a 0,5 que baja de golpe y limitador blando con tope 0,75 (−2,5 dBFS);
  antes llegaba a 1,0 y había muestras saturadas.
- Probada en la Pi e instalada en el receptor de EA7CL.

## 1.0 · 2026-11-21
- La FM estrecha (NFM) de cada oyente sin decodificador se demodula a 48 kHz en vez de a 12 kHz
  y luego se baja a los 12 kHz de siempre: no se deforma con 5 kHz de desviación ni en los agudos.
- De-énfasis a 48 kHz, paso banda de audio de 200 a 4000 Hz (CTCSS y soplido fuera).
- Nivelador suave por tramos de 20 ms en lugar del AGC de csdr (que distorsionaba), con
  limitador blando.
- Filtro FM por defecto ±6 kHz (antes ±4 kHz); en la web se puede abrir hasta ±12,5 kHz.
- Con decodificador (packet, POCSAG, AIS…) y en los servicios de fondo, la cadena original intacta.
- Instalador con copia de seguridad, `deshacer` byte a byte y reaplicado tras apt en versiones
  probadas (1.2.130).
- Probada en la Raspberry Pi de pruebas e instalada en el receptor de EA7CL.
