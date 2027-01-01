# weewx_mapa_ea7cl — la estación meteorológica en el mapa (EA7CL)

Plugin de **mapa** para OpenWebRX+ (mapa Leaflet), versión **0.1**. Instalado en el servidor `openwebrx` el 01-ene-2027.

## Qué hace

- Pone junto a la marca del receptor un icono «WX» con la temperatura de la estación.
- Al pulsarlo sale una ventana con los datos de weewx: temperatura, sensación, humedad, rocío, presión y su cambio
  en 3 h, viento, racha, UV, radiación, lluvia (ahora, hoy, mes, año), máximas y mínimas con su hora y el sol.
- Se renueva cada minuto, también con la ventana abierta. Con 15 minutos sin datos nuevos el icono se pone gris y avisa.
- Español, o inglés si el oyente lo eligió con el botón de `idioma_ea7cl`.

## Cómo funciona

- Necesita [`meteo_letrero`](../meteo_letrero/): su tarea de cada minuto (`meteo_copia.py`) lee la portada de weewx y
  escribe `datos.json`; el mapa usa la parte `mas`. En weewx no se toca nada.
- Un dato que no aparezca en la portada no sale en la ventana.
- Ajustes al principio del plugin: `POSICION` (null = la del receptor), `LUGAR`, `WEB`, `DATOS` y `VIEJO`.
- Usa `static/gfx/wx.png` como dibujo del icono. No vale para el mapa de Google.
- No hay que reiniciar OpenWebRX.

## Instalar

```bash
scp weewx_mapa_ea7cl/weewx_mapa_ea7cl.js weewx_mapa_ea7cl/scripts/*.sh meteo_letrero/servidor/meteo_copia.py openwebrx:~/
ssh -t openwebrx 'sudo bash ~/weewx_mapa_ea7cl-install.sh'
```

## Desinstalar

```bash
ssh -t openwebrx 'sudo bash ~/weewx_mapa_ea7cl-uninstall.sh'
```
