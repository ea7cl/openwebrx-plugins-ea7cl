#!/bin/bash
# Instala o actualiza el plugin sql_arranque_ea7cl (EA7CL): sin soplido de ruido al arrancar con SQL.
# Copiar antes al servidor:  scp sql_arranque_ea7cl/sql_arranque_ea7cl.js sql_arranque_ea7cl/scripts/sql_arranque_ea7cl-install.sh sql_arranque_ea7cl/scripts/sql_arranque_ea7cl-uninstall.sh openwebrx:~/
# Uso:  sudo bash ~/sql_arranque_ea7cl-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
SRC=${SRC:-/home/ea7cl}
TS=$(date +%Y-%m-%d-%H%M)

for f in sql_arranque_ea7cl.js; do
    [ -f "$SRC/$f" ] || { echo "Falta $SRC/$f: cópialo antes al servidor" >&2; exit 1; }
done

cp -a "$D/init.js" "$D/init.js.bak-$TS"
echo "Copia de seguridad: $D/init.js.bak-$TS"

mkdir -p "$D/sql_arranque_ea7cl"
for f in sql_arranque_ea7cl.js; do
    if [ -f "$D/sql_arranque_ea7cl/$f" ]; then
        cp -a "$D/sql_arranque_ea7cl/$f" "$SRC/$f.bak-$TS"
        echo "Copia de seguridad: $SRC/$f.bak-$TS"
    fi
    install -m 644 "$SRC/$f" "$D/sql_arranque_ea7cl/$f"
    echo "Plugin copiado: $D/sql_arranque_ea7cl/$f"
done

LINEA="Plugins.load('sql_arranque_ea7cl');   // EA7CL: sin soplido de ruido al arrancar con SQL"
if grep -qE "^[[:space:]]*Plugins\.load\('sql_arranque_ea7cl'\);" "$D/init.js"; then
    echo "init.js ya cargaba sql_arranque_ea7cl, no se toca"
else
    # que el archivo acabe en salto de línea antes de añadir
    [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    printf "%s\n" "$LINEA" >> "$D/init.js"
    echo "Añadida al final de init.js: $LINEA"
fi

echo
echo "Listo. Ctrl+F5 en el navegador (el servidor deja que el navegador guarde los plugins hasta una hora)."
echo "Para quitarlo: sudo bash ~/sql_arranque_ea7cl-uninstall.sh"
