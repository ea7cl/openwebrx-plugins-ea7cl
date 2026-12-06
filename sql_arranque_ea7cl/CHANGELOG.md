# Historial de sql_arranque_ea7cl

## v0.2 — 06-dic-2026
- En AM el SQL cerrado del servidor no manda ceros sino un valor fijo pequeño: ahora también cuenta como silencio (24 muestras iguales de valor ≤ 64). Antes, en AM, se quedaba esperando sin soltarse a su tiempo (no sonaba ruido).
- Probado en DUAL (MAIN y SUB), en NFM y AM, y en la página real del servidor. Instalado en el servidor `openwebrx` el 06-12-2026.

## v0.1 — 06-dic-2026
- Primera versión: silencia el ruido del arranque con SQL hasta que el SQL del servidor cierra (máximo 0,4 s). Sin SQL no toca nada.
