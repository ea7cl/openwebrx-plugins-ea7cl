#!/bin/bash
# Desinstala el plugin idioma_ea7cl (EA7CL): web en español con botón ES/EN.
# No borra nada: guarda init.js y la carpeta del plugin en /home/ea7cl/desinstalado-idioma_ea7cl-FECHA.
# Uso:  sudo bash ~/idioma_ea7cl-uninstall.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
TS=$(date +%Y-%m-%d-%H%M)
BK=${BK:-/home/ea7cl/desinstalado-idioma_ea7cl-$TS}

mkdir -p "$BK"
cp -a "$D/init.js" "$BK/init.js"
echo "Copia de seguridad: $BK/init.js"

sed -i -E "/^[[:space:]]*(\/\/[[:space:]]*)?Plugins\.load\('idioma_ea7cl'\);/d" "$D/init.js"
echo "Quitada de init.js la carga de idioma_ea7cl"

if [ -d "$D/idioma_ea7cl" ]; then
    mv "$D/idioma_ea7cl" "$BK/idioma_ea7cl"
    echo "Carpeta del plugin movida a $BK/idioma_ea7cl"
fi

echo
echo "Desinstalado. Ctrl+F5 en el navegador."
echo "Para volver a ponerlo tal como estaba:"
echo "  sudo cp -a $BK/init.js $D/init.js && sudo mv $BK/idioma_ea7cl $D/"
