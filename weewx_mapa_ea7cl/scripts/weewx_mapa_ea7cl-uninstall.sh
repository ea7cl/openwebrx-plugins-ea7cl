#!/bin/bash
# Quita weewx_mapa_ea7cl (EA7CL). No borra nada: lo aparta. El letrero sigue funcionando.
# Uso:  sudo bash ~/weewx_mapa_ea7cl-uninstall.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/map}
A=/home/ea7cl/desinstalado-weewx_mapa_ea7cl-$(date +%Y%m%d-%H%M%S); mkdir -p "$A"
[ -f "$D/init.js" ] && cp -a "$D/init.js" "$A/" && sed -i "/^[[:space:]]*Plugins\.load('weewx_mapa_ea7cl')/d" "$D/init.js"
[ -d "$D/weewx_mapa_ea7cl" ] && mv "$D/weewx_mapa_ea7cl" "$A/"
echo "Quitado. Guardado en $A"
echo "Para volver a ponerlo: sudo cp -a $A/weewx_mapa_ea7cl $D/ && sudo cp -a $A/init.js $D/"
