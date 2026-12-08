# Historial de reaplicar_ea7cl

## v1.4 — 08-dic-2026
- Se quita `foto_fondo_ea7cl` (de la v1.3). En su lugar, la actualización automática de Ubuntu (que lanza
  reaplicar) pasa a las 04:00 y la descarga a las 03:00, antes del apagado de las 04:50 (`apt-hora/`). El cron
  de la foto vuelve al `cp` de siempre y la foto de día ya no se pisa.
- Instalado en el Ubuntu el 08-12-2026 (copias en `/var/backups/foto-fondo/`).

## v1.3 — 08-dic-2026
- Nuevo `foto_fondo_ea7cl`: el cron lo usa para poner la foto de fondo de día y de noche. Copia la foto en
  OpenWebRX y en la copia guardada de reaplicar_ea7cl. Con un `cp` normal, la actualización de `apt` de la
  mañana volvía a poner la foto vieja. El instalador lo pone en `/usr/local/sbin/`.
- Instalado en el Ubuntu el 08-12-2026 (crontab de antes en `/var/backups/foto-fondo/`).

## v1.2 — 06-dic-2026
- Cambios guardados de OpenWebRX+ **1.2.133** (`cambios-1.2.133/`: 18 parches y el fondo); los 18 encajan
  en un 1.2.133 limpio. El instalador los usa en la 1.2.133 y siguientes.
- Nuevos textos en español: «Búfer de audio» (lleno/vacío), «Batería/Cargando», flechas «Bajar/Subir
  sintonía» y botón «Archivos».
- Se guardan también `robots.txt` y el arreglo_cierre de `connection.py`, que no tienen aviso de apt propio.
- No se guardan los trozos de tetra-mejorado ni de la lista de oyentes: tienen su propio aviso de apt.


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
