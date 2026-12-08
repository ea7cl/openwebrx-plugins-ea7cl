#!/bin/bash
# Instala o actualiza el plugin scan_recordado (ventana MEM recordada por navegador y SCAN con pausa de 5 s).
# Desde la 1.3 lleva dentro la pausa del SCAN: si estaba el plugin aparte scan_pausa_ea7cl, lo quita
# (su línea de init.js y su carpeta, que se guarda en la copia).
# Copias de todo lo que se cambia en /var/backups/scan_recordado/FECHA (nada en la carpeta de plugins).
# Copiar antes al servidor:
#   scp scan_recordado/scan_recordado.js scan_recordado/scripts/scan-recordado-install.sh scan_recordado/servidor/* openwebrx:~/
# Uso:  sudo bash ~/scan-recordado-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
H=${H:-/home/ea7cl}
SRC=${SRC:-$H/scan_recordado.js}
SD=${SD:-/etc/systemd/system}
TS=$(date +%Y%m%d-%H%M%S)
BK=${BK:-/var/backups/scan_recordado/$TS}
U=scan-recordado-memorias

[ -f "$SRC" ] || { echo "Falta $SRC (cópialo antes con scp)" >&2; exit 1; }

mkdir -p "$BK"
cp -a "$D/init.js" "$BK/init.js"
[ -f "$D/scan_recordado/scan_recordado.js" ] && cp -a "$D/scan_recordado/scan_recordado.js" "$BK/"
echo "Copia de lo que había: $BK"

mkdir -p "$D/scan_recordado"
install -m 644 "$SRC" "$D/scan_recordado/scan_recordado.js"
echo "Plugin copiado: $D/scan_recordado/scan_recordado.js"

if grep -q "^[[:space:]]*Plugins.load('scan_recordado')" "$D/init.js"; then
    echo "init.js ya cargaba scan_recordado, no se toca esa línea"
else
    # necesita utils: va justo debajo de toggle_scannable, dentro del bloque
    # que espera a que utils esté cargado
    LINEA='^[[:space:]]*Plugins.load(.*toggle_scannable'
    if ! grep -q "$LINEA" "$D/init.js"; then
        echo "ERROR: init.js no carga toggle_scannable; no se toca init.js" >&2
        exit 1
    fi
    sed -i "0,/$LINEA/{/$LINEA/a Plugins.load('scan_recordado');   // EA7CL: memorias recordadas y SCAN con pausa
}" "$D/init.js"
    echo "Añadida a init.js, debajo de toggle_scannable: Plugins.load('scan_recordado');"
fi

# la pausa ya va dentro: fuera el plugin aparte scan_pausa_ea7cl, si estaba
if grep -qE "^[[:space:]]*(//[[:space:]]*)?Plugins\.load\('scan_pausa_ea7cl'\);" "$D/init.js"; then
    sed -i -E "/^[[:space:]]*(\/\/[[:space:]]*)?Plugins\.load\('scan_pausa_ea7cl'\);/d" "$D/init.js"
    echo "Quitada de init.js la carga de scan_pausa_ea7cl (la pausa va ahora dentro de scan_recordado)"
fi
if [ -d "$D/scan_pausa_ea7cl" ]; then
    mv "$D/scan_pausa_ea7cl" "$BK/"
    echo "Carpeta scan_pausa_ea7cl guardada en $BK/scan_pausa_ea7cl"
fi

if [ -f "$H/gen_memorias.py" ]; then
    chmod 755 "$H/gen_memorias.py"
    [ -f "$H/$U.path" ] && install -m 644 "$H/$U.path" "$H/$U.service" "$SD/" && rm -f "$H/$U.path" "$H/$U.service"
    systemctl daemon-reload
    systemctl enable --now "$U.path" >/dev/null 2>&1
    python3 -I "$H/gen_memorias.py"
    echo "Vigilante activo: $U.path (regenera $D/scan_recordado/memorias.json)"
fi
rm -f "$SRC"

echo
echo "Listo. Ctrl+F5 en el navegador (no hace falta reiniciar OpenWebRX+)."
echo "Para volver atrás:"
echo "  sudo cp -a $BK/init.js $D/init.js"
[ -f "$BK/scan_recordado.js" ] && echo "  sudo cp -a $BK/scan_recordado.js $D/scan_recordado/"
[ -d "$BK/scan_pausa_ea7cl" ] && echo "  sudo mv $BK/scan_pausa_ea7cl $D/"
exit 0
