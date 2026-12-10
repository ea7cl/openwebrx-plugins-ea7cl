#!/bin/bash
# Vuelve a la versión de compact_analog_modes que había antes de la primera instalación EA7CL
# (la copia más antigua de /var/backups/compact-modos/). Guarda antes la que está puesta.
# Uso:  sudo bash ~/compact_analog_modes-uninstall.sh
set -e
if [ "$(id -u)" -ne 0 ]; then echo "Hay que ejecutarlo con sudo" >&2; exit 1; fi
D=${D:-/usr/lib/python3/dist-packages/htdocs/plugins/receiver}
BKROOT=${BKROOT:-/var/backups/compact-modos}
F="$D/compact_analog_modes/compact_analog_modes.js"
ORIG=$(ls -1d "$BKROOT"/*/ 2>/dev/null | sort | head -1)
[ -n "$ORIG" ] && [ -f "$ORIG/compact_analog_modes.js" ] || { echo "No hay copia en $BKROOT/" >&2; exit 1; }
BK=$BKROOT/$(date +%Y%m%d-%H%M%S)-quitada
mkdir -p "$BK"
cp -p "$F" "$BK/"
install -m 644 -o root -g root "$ORIG/compact_analog_modes.js" "$F"
echo "Puesta otra vez: ${ORIG}compact_analog_modes.js (la quitada queda en $BK)"
echo "Listo. Ctrl+F5 en el navegador."
