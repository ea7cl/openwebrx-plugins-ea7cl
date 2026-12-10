#!/bin/bash
# Instala la versión EA7CL de compact_analog_modes (vuelve a compactar los modos al reconectar).
# Copiar antes al servidor:  scp compact_analog_modes/compact_analog_modes.js compact_analog_modes/scripts/*.sh openwebrx:~/
# Uso:  sudo bash ~/compact_analog_modes-install.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
BKROOT=${BKROOT:-/var/backups/compact-modos}
SRC=${SRC:-/home/ea7cl}
F="$D/compact_analog_modes/compact_analog_modes.js"
[ -f "$SRC/compact_analog_modes.js" ] || { echo "Falta $SRC/compact_analog_modes.js: cópialo antes al servidor" >&2; exit 1; }
mkdir -p "$D/compact_analog_modes"
if [ -f "$F" ]; then
    BK=$BKROOT/$(date +%Y%m%d-%H%M%S)
    mkdir -p "$BK"
    cp -p "$F" "$BK/"
    echo "Copia de seguridad: $BK/compact_analog_modes.js"
fi
install -m 644 -o root -g root "$SRC/compact_analog_modes.js" "$F"
echo "Instalado: $F"
grep -q "Plugins.load('compact_analog_modes')" "$D/init.js" || echo "Ojo: init.js no carga compact_analog_modes (añade: Plugins.load('compact_analog_modes');)"
echo "Listo. Ctrl+F5 en el navegador."
