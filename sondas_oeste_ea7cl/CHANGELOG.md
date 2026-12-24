# Historial de sondas_oeste_ea7cl

## v0.4 — 24-dic-2026
- El verde pasa a significar «Recibiendo»: este receptor la ha decodificado. Antes solo indicaba que estaba al alcance por
  distancia y altura, y la noche del 24 salió en verde una sonda que llegaba demasiado floja. Eso es ahora ámbar, «Al alcance».
- Si el programa se reinicia a medio vuelo sigue con la misma sonda, sin repetir la consulta a SondeHub.
- Probada en la Pi con una sonda real en el aire y una recepción simulada; el verde con una recepción real, sin ver todavía.

## v0.3 — 24-dic-2026
- Una sola línea bajo la lista de perfiles; los pases se despliegan ahí mismo y no tapan la frecuencia. Al pulsarla sintoniza.
- El instalador guarda también los archivos anteriores, no solo `init.js`.
- Probada con una RS41 real de Huelva (Y2813367): detectada a las 00:22, hora prevista de recepción hacia la 01:00 y al
  alcance (3° sobre el horizonte) a esa hora. También en DUAL y en inglés.
- Instalada en la Pi de pruebas el 23-12-2026 a las 23:47 y en el servidor el 24-12-2026 a la 01:05, con la vuelta atrás probada.

## v0.2 — 23-dic-2026
- Usa el canal en directo de SondeHub en vez de consultar su API cada minuto. Solo en la Pi.

## v0.1 — 23-dic-2026
- Retirada: SondeHub limita la previsión (error 403) y pide no hacer consultas repetidas.
