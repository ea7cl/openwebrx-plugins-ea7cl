#!/bin/bash
# Instala arreglo_cierre (EA7CL): arregla los oyentes fantasma de OpenWebRX+ 1.2.132.
# Uso: sudo bash arreglo_cierre-install.sh
set -e
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo con sudo"; exit 1; }
DIR=$(cd "$(dirname "$0")" && pwd)
CON=/usr/lib/python3/dist-packages/owrx/connection.py
COPIAS=/var/backups/arreglo-cierre
install -m 755 "$DIR/arreglo_cierre.py" /usr/local/sbin/arreglo_cierre
if arreglo_cierre estado | grep -q "^puesto"; then
    echo "Ya estaba puesto. No se cambia nada."
    exit 0
fi
mkdir -p "$COPIAS"
cp -a "$CON" "$COPIAS/connection.py.antes-$(date +%Y%m%d-%H%M)"
arreglo_cierre aplicar          # si no encaja con esta versión, sale sin tocar nada
systemctl restart openwebrx
sleep 8
systemctl is-active --quiet openwebrx && echo "Listo: arreglo puesto y OpenWebRX en marcha." \
    || { echo "OpenWebRX no arranca: quítalo con  sudo bash $DIR/arreglo_cierre-uninstall.sh"; exit 1; }
