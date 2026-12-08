#!/bin/bash
# Instala o actualiza el plugin cabecera_info_ea7cl (EA7CL): pestaña «▼ Info» para desplegar la cabecera.
# Copiar antes al servidor:
#   scp cabecera_info_ea7cl/cabecera_info_ea7cl.js cabecera_info_ea7cl/cabecera_info_ea7cl.css \
#       cabecera_info_ea7cl/scripts/cabecera_info_ea7cl-install.sh cabecera_info_ea7cl/scripts/cabecera_info_ea7cl-uninstall.sh openwebrx:~/
# Uso:  sudo bash ~/cabecera_info_ea7cl-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
SRC=${SRC:-/home/ea7cl}
P=cabecera_info_ea7cl
TS=$(date +%Y-%m-%d-%H%M)

for f in "$SRC/$P.js" "$SRC/$P.css"; do
    [ -f "$f" ] || { echo "Falta $f (cópialo antes con scp)" >&2; exit 1; }
done

cp -a "$D/init.js" "$D/init.js.bak-$TS"
echo "Copia de seguridad: $D/init.js.bak-$TS"

if [ -d "$D/$P" ]; then
    cp -a "$D/$P" "$SRC/$P.bak-$TS"
    echo "Copia de seguridad: $SRC/$P.bak-$TS"
fi

mkdir -p "$D/$P"
install -m 644 "$SRC/$P.js" "$D/$P/$P.js"
install -m 644 "$SRC/$P.css" "$D/$P/$P.css"
echo "Plugin copiado: $D/$P/"

LINEA="Plugins.load('$P');   // EA7CL: pestaña «Info» para desplegar la cabecera"
if grep -qE "^[[:space:]]*Plugins\.load\('$P'\);" "$D/init.js"; then
    echo "init.js ya cargaba $P, no se toca"
else
    # que el archivo acabe en salto de línea antes de añadir
    [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    printf "%s\n" "$LINEA" >> "$D/init.js"
    echo "Añadida al final de init.js: $LINEA"
fi

echo
echo "Listo. Ctrl+F5 en el navegador (no hace falta reiniciar OpenWebRX+)."
echo "Para quitarlo: sudo bash ~/$P-uninstall.sh"
