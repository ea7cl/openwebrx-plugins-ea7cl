#!/bin/bash
# guardar-copia.sh 1.0 (EA7CL, 08-12-2026)
# Guarda lo necesario para volver atras ANTES de activar Ubuntu Pro o de instalar
# sus actualizaciones. Solo descarga y copia archivos: no instala ni cambia nada.
#   - las versiones ACTUALES de los paquetes que Ubuntu Pro (o apt) actualizaria
#   - la configuracion de apt y de Pro
#   - la lista de versiones de todos los paquetes y las marcas «automatico»
# Uso: sudo bash guardar-copia.sh [carpeta]       (por defecto /var/backups/ubuntu-pro)
# No pisa una copia que ya exista: para hacer otra, dale otra carpeta.
set -u
D=${1:-/var/backups/ubuntu-pro}
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo con sudo."; exit 1; }
command -v pro >/dev/null || { echo "Falta el programa «pro» (paquete ubuntu-advantage-tools)."; exit 1; }
[ -e "$D/paquetes/SHA256SUMS" ] && { echo "Ya hay una copia en $D: no la piso. Usa otra carpeta."; exit 1; }
mkdir -p "$D/paquetes" "$D/config" || exit 1
cd "$D" || exit 1

echo "== 1. Paquetes que cambiarian"
apt-get update -qq
{
  # los que ofrece Ubuntu Pro (activado o no)
  pro security-status --format json 2>/dev/null | python3 -c '
import json, sys
for p in json.load(sys.stdin).get("packages", []):
    if p.get("status") in ("pending_attach", "pending_enable", "upgrade_available"):
        print(p["package"])'
  # y los que apt ya actualizaria ahora
  apt-get -s upgrade 2>/dev/null | awk '/^Inst /{print $2}'
} | sort -u > lista.txt
echo "   $(wc -l < lista.txt) paquetes"

echo "== 2. Descargando sus versiones de AHORA"
LISTA=""
while read -r p; do
  v=$(dpkg-query -W -f='${Version}' "$p" 2>/dev/null) || continue
  [ -n "$v" ] && LISTA="$LISTA $p=$v"
done < lista.txt
if [ -n "$LISTA" ]; then
  ( cd paquetes && apt-get download $LISTA 2>&1 | grep -E "^(E|W: Can|W: No)" )
fi
n=$(ls paquetes/*.deb 2>/dev/null | wc -l)
echo "   descargados: $n de $(wc -l < lista.txt)"
[ "$n" -lt "$(wc -l < lista.txt)" ] && echo "   OJO: alguno no esta en los repositorios; no se podra volver atras con ese."
( cd paquetes && sha256sum *.deb > SHA256SUMS 2>/dev/null || : > SHA256SUMS )

echo "== 3. Configuracion y versiones"
cp -a /etc/apt/sources.list /etc/apt/sources.list.d /etc/apt/apt.conf.d /etc/apt/preferences.d config/
[ -d /etc/ubuntu-advantage ] && cp -a /etc/ubuntu-advantage config/
dpkg-query -W -f='${Package}=${Version}\n' > versiones-antes.txt
dpkg --get-selections > selecciones-antes.txt
apt-mark showauto > auto-antes.txt
pro status --format json > pro-estado-antes.json 2>/dev/null
date '+%d-%m-%Y %H:%M' > FECHA
chmod -R go-w "$D"

echo "== Copia guardada en $D ($(du -sh . | cut -f1)), fecha $(cat FECHA)."
echo "   Para volver atras: sudo bash volver-atras.sh $D --simular   (y luego sin --simular)"
