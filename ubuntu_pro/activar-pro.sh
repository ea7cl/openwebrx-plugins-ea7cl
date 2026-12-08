#!/bin/bash
# activar-pro.sh 1.0 (EA7CL, 08-12-2026)
# Activa Ubuntu Pro SOLO con esm-infra (parches de la parte principal de Ubuntu hasta 2032).
# No instala nada: deja ver lo que habria pendiente. Sin livepatch, fips ni realtime.
# El token se pide sin que se vea en pantalla y no se guarda en ningun archivo propio.
# Antes hay que hacer la copia con guardar-copia.sh.
# Uso: sudo bash activar-pro.sh [carpeta de la copia]   (por defecto /var/backups/ubuntu-pro)
set -u
D=${1:-/var/backups/ubuntu-pro}
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo con sudo."; exit 1; }
[ -s "$D/paquetes/SHA256SUMS" ] || { echo "Falta la copia para volver atras en $D (usa guardar-copia.sh): no sigo."; exit 1; }
if pro status --format json 2>/dev/null | grep -q '"attached": true'; then
  echo "Ubuntu Pro ya estaba activado."; pro status; exit 0
fi

echo "Pega tu token de Ubuntu Pro (no se vera al pegarlo) y pulsa Intro:"
read -rs T; echo
T=$(echo "$T" | tr -d '[:space:]')
[ ${#T} -ge 20 ] || { echo "Eso no parece un token. No he cambiado nada."; exit 1; }

echo "== Conectando con Ubuntu Pro (sin activar servicios)..."
pro attach "$T" --no-auto-enable || { unset T; echo "No se pudo activar. No se ha instalado nada."; exit 1; }
unset T

echo "== Activando solo esm-infra..."
pro enable esm-infra --assume-yes

echo "== Estado:"
pro status
echo "== Lo que se instalaria (SIMULADO, no se instala nada):"
apt-get update -qq
apt-get -s upgrade | grep -E "^Inst" || echo "   nada pendiente"
echo "== Hecho. No se ha instalado ningun paquete."
