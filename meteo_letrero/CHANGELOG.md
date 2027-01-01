# Historial de meteo_letrero

## Servidor — 01-ene-2027 (el plugin sigue en la 0.8)
- `servidor/meteo_copia.py` añade a `datos.json` la parte `mas` con 22 datos de la portada de weewx, para el icono del mapa (weewx_mapa_ea7cl). El letrero no cambia.

## v0.8 — 31-dic-2026
- Detrás de la lluvia de hoy sale la del año: «☔ Lluvia hoy 0,0 mm (año 327,2 mm)». `servidor/meteo_copia.py` la lee de la página principal de weewx (fila «Lluvia total este año»). Si no la encuentra, el letrero sale como antes.
- Con el letrero quieto en una pantalla estrecha no se muestra, igual que las máximas y la racha.
- Para verlo en inglés hace falta idioma_ea7cl 0.7. Probado en la Pi e instalado también en el Ubuntu.

## v0.7 — 7-nov-2026
- Ya no sale en la consola del navegador el error de `resize_scale` ("Cannot read properties
  of undefined (reading 'style')") al abrir el receptor. El letrero pedía recolocar la
  pantalla antes de que OpenWebRX hubiera montado la cascada y su escala; ahora espera a que
  esté montada. No cambia nada de lo que se ve.

## v0.6 — 3-nov-2026
- Guardado en el repositorio tal como funciona en el servidor, con instalador y desinstalador.
