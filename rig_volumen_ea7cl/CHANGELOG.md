# Historial de rig_volumen_ea7cl

## v0.7.1 — 06-dic-2026
- Al mover la barra BAL sale encima, durante 1,2 s, una etiqueta con el valor («Balance: L 100 % · R 60 %» o «Balance: centro»), igual que en el doble receptor.
- Instalada en el servidor `openwebrx` el 06-12-2026 y comprobada en la página real, con y sin `?dual`.

## v0.7 — 06-dic-2026
- Barra BAL (balance L/R) a la mitad de la línea de VOL, en el receptor simple y en la página `?dual` fuera de DUAL. En DUAL se aparta y manda el balance de cada receptor del doble receptor.
- Probada con un tono medido antes de los altavoces: valores exactos, sin duplicar el sonido, con el Audio DSP encendido, cambiado y apagado, y entrando y saliendo de DUAL. No llegó a instalarse sola (se instaló la 0.7.1).


## v0.6 — 16-nov-2026
- Todo el volumen en este plugin: rueda del ratón propia (antes, la de OpenWebRX) en la barra VOL y en la de CONTROLES.
- Arreglo: en MUTE, la barra de CONTROLES no seguía a la VOL. Ahora las dos van siempre iguales y al momento.
- Probado en simulación y en la página real del servidor; instalado en el servidor `openwebrx`.

## v0.5 — 15-nov-2026
- Rueda del ratón de 1 en 1 (con `step="1"`, la de OpenWebRX). No llegó a instalarse.

## v0.4 — 15-nov-2026
- MUTE sin mover la barra (también en CONTROLES): al quitar el MUTE vuelve el volumen que había. No llegó a instalarse.

## v0.3 — nov-2026
- Rueda del ratón propia sobre la fila del volumen, de 5 en 5. Estuvo instalada en el servidor hasta el 16-nov-2026.

## v0.2 — 3-nov-2026
- Guardado en el repositorio tal como funciona en el servidor, con instalador y desinstalador.
