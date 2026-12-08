#!/bin/bash
# Instala o actualiza el plugin idioma_ea7cl (EA7CL): web en español por defecto con botón ES/EN.
# Copiar antes al servidor:  scp idioma_ea7cl/idioma_ea7cl.js idioma_ea7cl/scripts/idioma_ea7cl-install.sh idioma_ea7cl/scripts/idioma_ea7cl-uninstall.sh openwebrx:~/
# Uso:  sudo bash ~/idioma_ea7cl-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
SRC=${SRC:-/home/ea7cl}
TS=$(date +%Y-%m-%d-%H%M)

for f in idioma_ea7cl.js; do
    [ -f "$SRC/$f" ] || { echo "Falta $SRC/$f: cópialo antes al servidor" >&2; exit 1; }
done

cp -a "$D/init.js" "$D/init.js.bak-$TS"
echo "Copia de seguridad: $D/init.js.bak-$TS"

mkdir -p "$D/idioma_ea7cl"
for f in idioma_ea7cl.js; do
    if [ -f "$D/idioma_ea7cl/$f" ]; then
        cp -a "$D/idioma_ea7cl/$f" "$SRC/$f.bak-$TS"
        echo "Copia de seguridad: $SRC/$f.bak-$TS"
    fi
    install -m 644 "$SRC/$f" "$D/idioma_ea7cl/$f"
    echo "Plugin copiado: $D/idioma_ea7cl/$f"
done

LINEA="Plugins.load('idioma_ea7cl');   // EA7CL: web en español con botón ES/EN"
if grep -qE "^[[:space:]]*Plugins\.load\('idioma_ea7cl'\);" "$D/init.js"; then
    echo "init.js ya cargaba idioma_ea7cl, no se toca"
elif grep -qE "^[[:space:]]*Plugins\.load\('rig_skin_es'\);" "$D/init.js"; then
    # justo detrás de rig_skin_es, al que deja quieto en inglés
    awk -v l="$LINEA" '{print} !hecho && /^[[:space:]]*Plugins\.load\(.rig_skin_es.\);/ {print l; hecho=1}' \
        "$D/init.js" > "$D/init.js.nuevo-$TS"
    cat "$D/init.js.nuevo-$TS" > "$D/init.js" && rm -f "$D/init.js.nuevo-$TS"
    echo "Añadida detrás de rig_skin_es: $LINEA"
else
    [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    printf "%s\n" "$LINEA" >> "$D/init.js"
    echo "Añadida al final de init.js: $LINEA"
fi

echo
echo "Listo. Ctrl+F5 en el navegador (el servidor deja que el navegador guarde los plugins hasta una hora)."
echo "Para quitarlo: sudo bash ~/idioma_ea7cl-uninstall.sh"
