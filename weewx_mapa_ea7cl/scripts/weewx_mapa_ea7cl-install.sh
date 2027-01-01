#!/bin/bash
# Instala o actualiza weewx_mapa_ea7cl (EA7CL): icono de la estación meteorológica en el mapa.
# Uso:  sudo bash ~/weewx_mapa_ea7cl-install.sh   (con weewx_mapa_ea7cl.js y meteo_copia.py en la misma carpeta)
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
SRC=$(cd "$(dirname "$0")" && pwd)
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/map}
C=${C:-/home/ea7cl/meteo_copia.py}
B=/var/backups/weewx_mapa_ea7cl/$(date +%Y%m%d-%H%M%S); mkdir -p "$B"
[ -d "$D" ] && cp -a "$D" "$B/map"
[ -f "$C" ] && cp -a "$C" "$B/"
echo "Copia de seguridad: $B"

mkdir -p "$D/weewx_mapa_ea7cl"
install -m 644 "$SRC/weewx_mapa_ea7cl.js" "$D/weewx_mapa_ea7cl/"
if ! grep -qs "^[[:space:]]*Plugins\.load('weewx_mapa_ea7cl')" "$D/init.js"; then
    [ -s "$D/init.js" ] && [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    echo "Plugins.load('weewx_mapa_ea7cl');   // EA7CL: icono de la estación meteorológica" >> "$D/init.js"
    chmod 644 "$D/init.js"
fi

# los datos los escribe el programa del letrero (meteo_letrero), que tiene que estar instalado
if [ -f "$C" ] && [ -f "$SRC/meteo_copia.py" ]; then
    [ "$SRC/meteo_copia.py" -ef "$C" ] || cat "$SRC/meteo_copia.py" > "$C"
    python3 -I "$C" || echo "Aviso: ahora no se ha podido leer el tiempo de weewx"
else
    echo "Aviso: falta meteo_letrero; sin él el icono sale sin datos"
fi
echo "Listo. Ctrl+F5 en el mapa."
