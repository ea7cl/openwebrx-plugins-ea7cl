#!/bin/bash
# Instala o actualiza el plugin radar_sondas_ea7cl (EA7CL): radar de radiosondas en los modos Sonde.
# Copiar antes al servidor:  scp radar_sondas_ea7cl/radar_sondas_ea7cl.js radar_sondas_ea7cl/radar_sondas_ea7cl.css radar_sondas_ea7cl/scripts/radar_sondas_ea7cl-install.sh radar_sondas_ea7cl/scripts/radar_sondas_ea7cl-uninstall.sh openwebrx:~/
# Uso:  sudo bash ~/radar_sondas_ea7cl-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
SRC=${SRC:-/home/ea7cl}
TS=$(date +%Y-%m-%d-%H%M)

for f in radar_sondas_ea7cl.js radar_sondas_ea7cl.css; do
    [ -f "$SRC/$f" ] || { echo "Falta $SRC/$f: cópialo antes al servidor" >&2; exit 1; }
done

cp -a "$D/init.js" "$D/init.js.bak-$TS"
echo "Copia de seguridad: $D/init.js.bak-$TS"

mkdir -p "$D/radar_sondas_ea7cl"
for f in radar_sondas_ea7cl.js radar_sondas_ea7cl.css; do
    if [ -f "$D/radar_sondas_ea7cl/$f" ]; then
        cp -a "$D/radar_sondas_ea7cl/$f" "$SRC/$f.bak-$TS"
        echo "Copia de seguridad: $SRC/$f.bak-$TS"
    fi
    install -m 644 "$SRC/$f" "$D/radar_sondas_ea7cl/$f"
    echo "Plugin copiado: $D/radar_sondas_ea7cl/$f"
done

LINEA="Plugins.load('radar_sondas_ea7cl');   // EA7CL: radar de radiosondas en los modos Sonde"
if grep -qE "^[[:space:]]*Plugins\.load\('radar_sondas_ea7cl'\);" "$D/init.js"; then
    echo "init.js ya cargaba radar_sondas_ea7cl, no se toca"
else
    # que el archivo acabe en salto de línea antes de añadir
    [ -n "$(tail -c1 "$D/init.js")" ] && echo >> "$D/init.js"
    printf "%s\n" "$LINEA" >> "$D/init.js"
    echo "Añadida al final de init.js: $LINEA"
fi

echo
echo "Listo. Ctrl+F5 en el navegador (el servidor deja que el navegador guarde los plugins hasta una hora)."
echo "Para quitarlo: sudo bash ~/radar_sondas_ea7cl-uninstall.sh"
