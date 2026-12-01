# Historial de arreglo_cierre

## v1.0 — 01-dic-2026
- Arregla los oyentes fantasma de OpenWebRX+ 1.2.132 (OpenWebRX llega a 60 oyentes falsos y rechaza a
  todos): `Client.send` y `mp_send` solo cierran la conexión, como en la 1.2.130.
- Programa `arreglo_cierre aplicar|quitar|estado`, instalador y desinstalador; pruebas en `pruebas/`.
- Instalado en la Pi y en el servidor (Ubuntu) el 01-12-2026. Subido a GitHub el mismo día.
