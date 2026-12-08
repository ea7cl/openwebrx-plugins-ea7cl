#!/bin/bash
# volver-atras.sh 1.1 (EA7CL, 08-12-2026)
# Deja el Ubuntu como estaba cuando se hizo la copia con guardar-copia.sh:
#   quita Ubuntu Pro, devuelve la configuracion de apt y reinstala las versiones
#   de paquetes guardadas.
# Uso:
#   sudo bash volver-atras.sh [carpeta] --simular   (no cambia nada: hazlo primero)
#   sudo bash volver-atras.sh [carpeta]             (lo hace de verdad)
# Carpeta por defecto: /var/backups/ubuntu-pro
set -u
D=/var/backups/ubuntu-pro; SIM=0
for a in "$@"; do
  if [ "$a" = "--simular" ]; then SIM=1; else D=$a; fi
done
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo con sudo."; exit 1; }
cd "$D" 2>/dev/null || { echo "No existe la copia $D"; exit 1; }
F=$(cat FECHA 2>/dev/null || echo "dia de la copia")

echo "== 1. Comprobando que la copia esta entera"
[ -s paquetes/SHA256SUMS ] || { echo "Falta paquetes/SHA256SUMS: copia incompleta, no sigo."; exit 1; }
( cd paquetes && sha256sum --quiet -c SHA256SUMS ) || { echo "COPIA ROTA: no sigo."; exit 1; }
echo "   copia correcta ($(ls paquetes/*.deb | wc -l) paquetes, del $F)"

echo "== 2. Quitar Ubuntu Pro"
if grep -q '"attached": true' pro-estado-antes.json 2>/dev/null; then
  echo "   Pro ya estaba activado al hacer la copia: lo dejo activado"
elif pro status --format json 2>/dev/null | grep -q '"attached": true'; then
  if [ $SIM = 1 ]; then echo "   (simulado) pro detach"; else pro detach --assume-yes; fi
else
  echo "   Pro no esta activado: nada que quitar"
fi

echo "== 3. Devolver la configuracion de apt"
for x in sources.list.d apt.conf.d preferences.d; do
  if [ $SIM = 1 ]; then
    diff -rq "config/$x" "/etc/apt/$x" >/dev/null && echo "   $x: igual que en la copia" || echo "   (simulado) se devolveria $x"
  else
    rm -rf "/etc/apt/$x" && cp -a "config/$x" "/etc/apt/$x"
  fi
done
[ $SIM = 1 ] || { cp -a config/sources.list /etc/apt/sources.list; apt-get update -qq; }

echo "== 4. Volver a las versiones de la copia"
if [ $SIM = 1 ]; then
  apt-get -s install --allow-downgrades --no-install-recommends ./paquetes/*.deb | grep -E "^(Inst|Remv)|actualizados|upgraded" | tail -8
else
  apt-get install -y --allow-downgrades --no-install-recommends ./paquetes/*.deb
  # instalar desde .deb los marca como «manuales»: dejar las marcas como estaban
  for d in paquetes/*.deb; do dpkg-deb -f "$d" Package; done | grep -xF -f auto-antes.txt | xargs -r apt-mark auto >/dev/null
fi

echo "== 5. Paquetes que siguen distintos de la copia"
T=$(mktemp -d /dev/shm/volver.XXXX)
dpkg-query -W -f='${Package}=${Version}\n' | sort > "$T/ahora"
sort versiones-antes.txt | comm -13 - "$T/ahora" > "$T/dif"
if [ -s "$T/dif" ]; then sed 's/^/   /' "$T/dif"; else echo "   ninguno: todo igual que el $F"; fi
rm -rf "$T"

if [ $SIM = 1 ]; then echo "== SIMULACION TERMINADA: no se ha cambiado nada."
else echo "== HECHO. Reinicia OpenWebRX+ con: sudo systemctl restart openwebrx"; fi
