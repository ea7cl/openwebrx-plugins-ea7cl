#!/bin/bash
# Instala dw_perfiles_ea7cl y profile_jump 0.5 en un OpenWebRX+ (EA7CL)
# Uso: sudo bash instalar.sh CARPETA_CON_LOS_ARCHIVOS        (instala)
#      sudo bash instalar.sh deshacer /var/backups/dw-perfiles/FECHA   (vuelve atrás)
set -e
R=/usr/lib/python3/dist-packages/htdocs/plugins/receiver
LINEA="Plugins.load('dw_perfiles_ea7cl');   // EA7CL: DW de rig entre perfiles de SDR distintos"

if [ "$1" = deshacer ]; then
  C="$2"; [ -f "$C/profile_jump.js" ] && [ -f "$C/init.js" ] || { echo "No veo la copia en $C"; exit 1; }
  cp -p "$C/profile_jump.js" "$R/profile_jump/profile_jump.js"
  cp -p "$C/init.js" "$R/init.js"
  rm -rf "$R/dw_perfiles_ea7cl"
  echo "Vuelto atrás desde $C"
  exit 0
fi

F="$1"
[ -f "$F/dw_perfiles_ea7cl.js" ] && [ -f "$F/profile_jump.js" ] || { echo "Faltan archivos en $F"; exit 1; }
C=/var/backups/dw-perfiles/$(date +%Y%m%d-%H%M%S)
mkdir -p "$C"
cp -p "$R/profile_jump/profile_jump.js" "$R/init.js" "$C/"
[ -d "$R/dw_perfiles_ea7cl" ] && cp -rp "$R/dw_perfiles_ea7cl" "$C/"
echo "Copia de antes: $C"

install -d -m 755 "$R/dw_perfiles_ea7cl"
install -m 644 "$F/dw_perfiles_ea7cl.js" "$R/dw_perfiles_ea7cl/dw_perfiles_ea7cl.js"
install -m 644 "$F/profile_jump.js" "$R/profile_jump/profile_jump.js"
if ! grep -q "Plugins.load('dw_perfiles_ea7cl')" "$R/init.js"; then
  if grep -q "^Plugins.load('profile_jump');" "$R/init.js"; then
    sed -i "/^Plugins.load('profile_jump');/a $LINEA" "$R/init.js"
  else
    printf '%s\n' "$LINEA" >> "$R/init.js"
  fi
fi
grep -n "profile_jump\|dw_perfiles" "$R/init.js"
echo "Instalado. Para volver atrás: sudo bash $0 deshacer $C"
