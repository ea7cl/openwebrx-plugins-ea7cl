#!/bin/bash
# Quita arreglo_cierre (EA7CL): deja connection.py como viene en el paquete.
# Uso: sudo bash arreglo_cierre-uninstall.sh
set -e
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo con sudo"; exit 1; }
DIR=$(cd "$(dirname "$0")" && pwd)
CON=/usr/lib/python3/dist-packages/owrx/connection.py
mkdir -p /var/backups/arreglo-cierre
cp -a "$CON" "/var/backups/arreglo-cierre/connection.py.con-arreglo-$(date +%Y%m%d-%H%M)"
python3 "$DIR/arreglo_cierre.py" quitar
systemctl restart openwebrx
sleep 8
systemctl is-active --quiet openwebrx && echo "Quitado y OpenWebRX en marcha. Para volver a ponerlo: sudo bash $DIR/arreglo_cierre-install.sh"
