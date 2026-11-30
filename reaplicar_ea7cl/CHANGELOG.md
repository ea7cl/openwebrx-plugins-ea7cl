# Historial de reaplicar_ea7cl

## v1.1 — 30-nov-2026
- Cambios guardados de OpenWebRX+ **1.2.132** (`cambios-1.2.132/`: 17 parches y el fondo). El de
  `direwolf.py` ya no hace falta: la 1.2.132 lo trae de serie. Los 17 encajan en una 1.2.132 limpia.
- El instalador elige solo los cambios de la 1.2.130 o de la 1.2.132 según la versión instalada.
- `guardar` omite también los trozos de tetra-mejorado.


## v1.0 — 21-nov-2026
- `guardar`, `estado` y `aplicar`. Tras cada `apt`, pone los cambios propios que falten y reinicia OpenWebRX.
- Omite los trozos de fm-calidad, am-calidad y owrx-estereo, que tienen su propio aviso de apt.
- Cambios guardados de OpenWebRX+ 1.2.130 (18 parches y el fondo) y `sessionstats.py`.
- Instalado en el servidor el 21-11-2026. Subido a GitHub el 22-11-2026 con instalador y desinstalador.
