#!/bin/bash
# Desinstala el plugin cabecera_info_ea7cl (EA7CL): pestaña «▼ Info» para desplegar la cabecera.
# No borra nada: guarda init.js y la carpeta del plugin en /home/ea7cl/desinstalado-cabecera_info_ea7cl-FECHA.
# Uso:  sudo bash ~/cabecera_info_ea7cl-uninstall.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
P=cabecera_info_ea7cl
TS=$(date +%Y-%m-%d-%H%M)
BK=${BK:-/home/ea7cl/desinstalado-$P-$TS}

mkdir -p "$BK"
cp -a "$D/init.js" "$BK/init.js"
echo "Copia de seguridad: $BK/init.js"

sed -i -E "/^[[:space:]]*(\/\/[[:space:]]*)?Plugins\.load\('$P'\);/d" "$D/init.js"
echo "Quitada de init.js la carga de $P"

if [ -d "$D/$P" ]; then
    mv "$D/$P" "$BK/$P"
    echo "Carpeta del plugin movida a $BK/$P"
fi

echo
echo "Desinstalado. Ctrl+F5 en el navegador."
echo "Para volver a ponerlo tal como estaba:"
echo "  sudo cp -a $BK/init.js $D/init.js && sudo mv $BK/$P $D/"
