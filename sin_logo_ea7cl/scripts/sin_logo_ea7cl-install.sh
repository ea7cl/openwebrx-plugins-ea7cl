#!/bin/bash
# Instala o actualiza el plugin sin_logo_ea7cl (EA7CL): quita el logo OpenWebRX de la cabecera.
# Copiar antes al servidor:  scp sin_logo_ea7cl/sin_logo_ea7cl.js sin_logo_ea7cl/sin_logo_ea7cl.css sin_logo_ea7cl/scripts/sin_logo_ea7cl-install.sh sin_logo_ea7cl/scripts/sin_logo_ea7cl-uninstall.sh openwebrx:~/
# Uso:  sudo bash ~/sin_logo_ea7cl-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
SRC=${SRC:-/home/ea7cl}
TS=$(date +%Y-%m-%d-%H%M)

for f in sin_logo_ea7cl.js sin_logo_ea7cl.css; do
    [ -f "$SRC/$f" ] || { echo "Falta $SRC/$f: cópialo antes al servidor" >&2; exit 1; }
done

cp -a "$D/init.js" "$D/init.js.bak-$TS"
echo "Copia de seguridad: $D/init.js.bak-$TS"

mkdir -p "$D/sin_logo_ea7cl"
for f in sin_logo_ea7cl.js sin_logo_ea7cl.css; do
    if [ -f "$D/sin_logo_ea7cl/$f" ]; then
        cp -a "$D/sin_logo_ea7cl/$f" "$SRC/$f.bak-$TS"
        echo "Copia de seguridad: $SRC/$f.bak-$TS"
    fi
    install -m 644 "$SRC/$f" "$D/sin_logo_ea7cl/$f"
    echo "Plugin copiado: $D/sin_logo_ea7cl/$f"
done

LINEA="Plugins.load('sin_logo_ea7cl');   // EA7CL: sin logo OpenWebRX en la cabecera (volver: ?logo o comentar esta línea)"
if grep -qE "^[[:space:]]*Plugins\.load\('sin_logo_ea7cl'\);" "$D/init.js"; then
    echo "init.js ya cargaba sin_logo_ea7cl, no se toca"
else
    # que el archivo acabe en salto de línea antes de añadir
    [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    printf "%s\n" "$LINEA" >> "$D/init.js"
    echo "Añadida al final de init.js: $LINEA"
fi

echo
echo "Listo. Ctrl+F5 en el navegador (el servidor deja que el navegador guarde los plugins hasta una hora)."
echo "Para quitarlo: sudo bash ~/sin_logo_ea7cl-uninstall.sh"
