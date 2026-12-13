# Historial de rig_fil_ea7cl

## v0.1 — 16-nov-2026
- Letreros FIL y TS del panel rig como botones con desplegable; restaurar filtro de fábrica; el segundo clic cierra.
- FIL y TS más juntos y cifra roja más pequeña.
- Instalado en el servidor `openwebrx`, con instalador y desinstalador.

## v0.2 — 20-nov-2026
- Ya no se apaga con el doble receptor 2.x, que no trae desplegable propio: FIL y TS funcionan en la pantalla normal, en el MAIN y en el SUB.

## v0.3 — 21-nov-2026
- Banda aérea (118-137 MHz) en AM: ancho normal ±4 kHz (canales de 8,33 kHz).

## v0.4 — 22-nov-2026
- FIL con **anchos fijos** por modo, como la tecla FIL/WIDTH de un transceptor: USB/LSB 1,8-4 kHz
  (se queda quieto el corte bajo), CW 100-1200 Hz (centrado), AM/SAM 3-12 kHz, NFM 6-20 kHz.
  Se guardan por modo, igual que al arrastrar el filtro.
- Letrero **BAJO** (corte bajo del filtro, solo en LSB/USB) en el sitio de TS: 50…1000 Hz en pasos de 50,
  subir/bajar 50 Hz y «Estándar SSB (300 Hz)». Al cambiarlo, el filtro conserva el ancho.
- El letrero **TS** ya no sale (el panel ya tiene la tecla TS), ni en la pantalla normal ni en el doble receptor.
- Al cargar la página ya no se pisa el filtro que OpenWebRX recuerda para el modo.
- El desplegable se abre hacia arriba si por debajo no cabe (panel abajo en el doble receptor).
- Instalado en el servidor `openwebrx` el 22-nov-2026, idéntico al de este repositorio (SHA-256).

## v0.5 — 23-nov-2026
- El letrero **BAJO** pasa a ser **SHIFT** (IF SHIFT, como en un transceptor, a petición de un oyente):
  mueve el filtro entero a un lado y a otro sin cambiar el ancho; 0 = posición de fábrica del modo.
  Botones −1000 … +1000 Hz y ±50 Hz. En USB/LSB, + = más agudo; también en AM, SAM y NFM; en CW no.
- Los anchos fijos de FIL conservan el SHIFT puesto.
- Instalado en el servidor `openwebrx` el 23-nov-2026, idéntico al de este repositorio (SHA-256).

## v0.6 — 13-dic-2026
- El letrero del modo ya no se parte en dos líneas con nombres largos (MESHTASTIC-NARROW): los de más de
  10 letras van en letra más pequeña. Con los visores cerrados y la frecuencia del ratón en esa línea no cabía
  todo, el panel crecía y, con cada reajuste de rig_skin, temblaba 2-3 segundos entre dos anchos (662 y 668 px).
- Probado con el SUB del doble receptor en 869 MHz Meshtastic: 43 movimientos del panel en 12 reajustes antes,
  0 en 14 después. Los 71 modos del receptor caben en una línea.
- Instalado en la Pi de pruebas (22:01) y en el servidor `openwebrx` (22:02) el 13-dic-2026.
