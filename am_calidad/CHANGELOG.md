# am_calidad (am-calidad) · cambios

## OpenWebRX+ 1.2.135 · 2026-12-30
- 1.2.135 añadida a las versiones probadas (Pi y Ubuntu). El complemento no cambia.

## OpenWebRX+ 1.2.134 · 2026-12-23
- 1.2.134 añadida a las versiones probadas (Pi y Ubuntu). Probado con la AM. El complemento no cambia.

## 1.2 · 2026-12-03
- El mismo arreglo de caídas (SEGV) que fm_calidad 1.4. El sonido no cambia.
- Instalada en el receptor de EA7CL el 03-12-2026 a las 18:57.

## 1.1 · 2026-12-01
- Arreglo de oyentes fantasma: la cadena de cada oyente nacía con la pieza original y nada más
  entrar se le cambiaban 2 piezas (audio y ganancia) con la cadena ya en marcha. Al parar una pieza, csdr
  podía quedarse esperando para siempre (1 de cada pocos miles de entradas): el oyente no se borraba
  nunca y ocupaba una plaza.
  Ahora la cadena del oyente nace ya con el audio nuevo (0 cambios de piezas al entrar).
  Los servicios de fondo siguen con la cadena original. El sonido no cambia.
- Probado en la Pi: 2000 entradas simuladas sin ningún cambio de piezas; tono de 1 kHz correcto;
  uso normal en NFM, AM, USB, LSB, WFM y BCFM; 2 tandas de 1000 oyentes que se van de golpe sin
  fantasmas y sin hilos de más. Instalada en el receptor de EA7CL el 01-12-2026 a las 17:33.

## 1.2.132 · 2026-11-30
- Probado en OpenWebRX+ 1.2.132: añadida a las versiones probadas (sin otros cambios).


## 1.0 · 2026-11-21
- AM de cada oyente sin decodificador con AGC por portadora: baja la ganancia en el acto al abrir
  el squelch con una portadora fuerte (se acaba el golpe saturado) y no bombea con la voz.
- Paso banda de audio: paso alto de 250 Hz (quita graves y continua) y paso bajo según la
  frecuencia: 3500 Hz desde 30 MHz (Airband), 4500 Hz en onda corta, 5000 Hz en onda media/larga.
- Limitador blando con tope 0,75 (−2,5 dBFS) y quitacontinua lento final.
- Con decodificador (ACARS…) y en los servicios de fondo, la cadena original intacta. La SAM no se toca.
- Instalador con copia de seguridad, `deshacer` byte a byte y reaplicado tras apt en versiones
  probadas (1.2.130). Convive con fm_calidad.
- Probada en la Raspberry Pi de pruebas e instalada en el receptor de EA7CL.
