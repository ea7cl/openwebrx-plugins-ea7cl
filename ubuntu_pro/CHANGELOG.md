# Historial de ubuntu_pro

## v1.0 — 08-dic-2026
- `guardar-copia.sh`: copia para volver atrás, con las versiones actuales de los paquetes que cambiarían (según `pro security-status` y `apt-get -s upgrade`), la configuración de apt y de Pro, las versiones y las marcas «automático». No pisa una copia existente.
- `activar-pro.sh`: activa Ubuntu Pro solo con esm-infra (`--no-auto-enable`), pide el token sin que se vea y no instala nada.
- `volver-atras.sh` 1.1: acepta otra carpeta de copia, lee su fecha y no quita Pro si ya estaba activado al hacer la copia. Probado con `--simular`.
- Activado en el servidor `openwebrx` el 08-12-2026 a las 13:07. A las 13:10 se instalaron las 5 actualizaciones de esm-infra (jquery-ui, pmix, pip, scipy). `reaplicar_ea7cl` reinició OpenWebRX+ unos 15 s; todo comprobado después.
