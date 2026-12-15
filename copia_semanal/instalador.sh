#!/bin/bash
# COPIA COMPLETA E INSTALABLE DEL SERVIDOR OPENWEBRX+ DE EA7CL
#   sudo bash ESTE_ARCHIVO                 instala el servidor entero en un Ubuntu 22.04
#   bash ESTE_ARCHIVO --comprobar          mira si la copia esta bien; no cambia nada
#   bash ESTE_ARCHIVO --sacar CARPETA      saca los archivos a una carpeta; no instala
HUELLA=0000
set -uo pipefail
YO=$(readlink -f "$0")
INI=$(( $(grep -a -n -m1 '^__CARGA__$' "$YO" | cut -d: -f1) + 1 ))
carga() { tail -n +$INI "$YO"; }
fin() { echo; echo "ERROR: $*"; exit 1; }
paso() { echo; echo ">>> $*"; }
info() { carga | tar xO "carga/info/$1" 2>/dev/null; }

echo "Comprobando la copia (puede tardar un minuto)..."
[ "$(carga | sha256sum | cut -d' ' -f1)" = "$HUELLA" ] || fin "el archivo esta danado o incompleto. Usa la copia de otra semana."
echo "Copia correcta. Fecha: $(info fecha.txt). OpenWebRX+ $(info version.txt)"
case "${1:-}" in
--comprobar) echo "No se ha cambiado nada."; exit 0;;
--sacar) [ -n "${2:-}" ] || fin "falta la carpeta"; mkdir -p "$2" && carga | tar x -C "$2" || fin "no se pudo sacar"; echo "Sacado en $2"; exit 0;;
"") ;;
*) fin "opcion desconocida: $1";;
esac

[ "$(id -u)" = 0 ] || fin "hay que ponerlo con sudo delante: sudo bash $(basename "$0")"
. /etc/os-release
[ "${VERSION_ID:-}" = 22.04 ] && [ "${ID:-}" = ubuntu ] && [ "$(uname -m)" = x86_64 ] ||
  fin "hace falta Ubuntu 22.04 de 64 bits y esto es ${PRETTY_NAME:-otro sistema}. Instala Ubuntu 22.04 y repite."
L=$(df --output=avail -BG / | tail -1 | tr -dc 0-9); [ "$L" -ge 15 ] || fin "hacen falta 15 GB libres y solo hay $L."
echo
echo "Se va a instalar el servidor OpenWebRX+ en este ordenador ($(hostname))."
echo "No hace falta internet. Si el servidor viejo sigue encendido, apagalo antes."
if [ "${SI:-}" != 1 ]; then read -r -p "Escribe SI y pulsa Intro para seguir: " r; [ "${r^^}" = SI ] || fin "cancelado, no se ha cambiado nada."; fi
if ! id ea7cl >/dev/null 2>&1; then
  echo "Falta el usuario ea7cl: se crea ahora."
  if [ "${SI:-}" = 1 ]; then adduser --disabled-password --gecos "" ea7cl; else echo "Escribe la contrasena que quieras para el:"; adduser --gecos "" ea7cl; fi || fin "no se pudo crear el usuario"
  usermod -aG sudo ea7cl
fi

exec > >(tee -a /var/log/instalar-owrx.log) 2>&1
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1
T=$(mktemp -d /var/tmp/instalar-owrx.XXXXXX) || fin "no se pudo crear la carpeta de trabajo"
chmod 755 "$T"; trap 'rm -rf "${T:?}"' EXIT
paso "1/5 Abriendo la copia"
carga | tar x -C "$T" || fin "no se pudo abrir la copia"
R=$T/carga; I=$R/info
echo "deb [trusted=yes] file:$R/paquetes ./" > "$T/copia.list"
OPC="-y -q -o DPkg::Lock::Timeout=900 -o APT::Sandbox::User=root -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold --allow-downgrades"
SOLO="-o Dir::Etc::sourcelist=$T/copia.list -o Dir::Etc::sourceparts=/dev/null -o Dir::State::lists=$T/listas"
mkdir -p "$T/listas/partial"
# Que las actualizaciones automaticas no se crucen durante la instalacion
systemctl stop apt-daily.timer apt-daily-upgrade.timer unattended-upgrades 2>/dev/null
apt-get -qq $SOLO update || fin "no se pudo leer la lista de programas de la copia"

# Los modulos de SDRplay no se instalan si su controlador no esta ya puesto
tar xzf "$R/sistema.tar.gz" -C / --no-overwrite-dir usr/local opt/sdrplay_api etc/ld.so.conf.d/sdrplay.conf || fin "no se pudo poner el controlador de SDRplay"
ldconfig; dpkg --configure -a >/dev/null 2>&1

paso "2/5 Programas ($(grep -c . "$I/programas.txt") principales y todo lo que necesitan). Es lo mas largo"
if ! apt-get $OPC $SOLO install $(cat "$I/programas.txt"); then
  echo "AVISO: no ha bastado con la copia; se prueba tambien con internet."
  dpkg --configure -a; cp "$T/copia.list" /etc/apt/sources.list.d/copia-owrx-temporal.list
  apt-get update; apt-get $OPC install $(cat "$I/programas.txt"); rc=$?
  rm -f /etc/apt/sources.list.d/copia-owrx-temporal.list
  [ $rc = 0 ] || fin "no se pudieron instalar los programas. Mira /var/log/instalar-owrx.log"
fi
# Los programas basicos que ya trae Ubuntu, a la misma version que tenia tu servidor
apt-get $OPC $SOLO --with-new-pkgs upgrade || echo "AVISO: algun programa basico se queda en la version de este Ubuntu; no pasa nada."
dpkg-query -W -f='OpenWebRX+ ${Version} instalado\n' openwebrx || fin "OpenWebRX+ no ha quedado instalado"

paso "3/5 Tu configuracion, el https y tus complementos"
systemctl stop openwebrx sdrplay nginx codecserver mosquitto 2>/dev/null
M=/usr/lib/x86_64-linux-gnu/SoapySDR      # modulos que tu servidor tiene quitados a proposito
while read -r f; do f=${f#"$M"/}; [ -n "$f" ] && [ -e "$M/$f" ] && rm -f "/usr/lib/x86_64-linux-gnu/SoapySDR/${f:?}"; done < "$I/quitados.txt"
tar xzf "$R/sistema.tar.gz" -C / --no-overwrite-dir || fin "no se pudo copiar la configuracion"
tar tzf "$R/sistema.tar.gz" | grep -qx 'etc/nginx/sites-enabled/default' || rm -f /etc/nginx/sites-enabled/default   # pagina de muestra
[ -d /var/lib/private ] && chmod 700 /var/lib/private
find /usr/lib/python3/dist-packages/owrx* /usr/lib/python3/dist-packages/csdr -path '*/__pycache__/*' -name '*.pyc' -delete 2>/dev/null
ldconfig; systemd-sysusers 2>/dev/null
N=$(cat "$I/nombre.txt"); echo "$N" > /etc/hostname; hostname "$N" 2>/dev/null
if grep -q '^127\.0\.1\.1' /etc/hosts; then sed -i "s/^127\.0\.1\.1.*/127.0.1.1\t$N/" /etc/hosts; else printf '127.0.1.1\t%s\n' "$N" >> /etc/hosts; fi
Z=$(cat "$I/zona.txt"); [ -e "/usr/share/zoneinfo/$Z" ] && ln -sf "/usr/share/zoneinfo/$Z" /etc/localtime && echo "$Z" > /etc/timezone
locale-gen es_ES.UTF-8 >/dev/null 2>&1
systemd-hwdb update 2>/dev/null; udevadm control --reload 2>/dev/null; udevadm trigger 2>/dev/null
if [ -f /etc/default/grub ]; then
  g=$(cat "$I/grub.txt"); sed -i "s|^GRUB_CMDLINE_LINUX_DEFAULT=.*|$g|" /etc/default/grub; update-grub >/dev/null 2>&1
fi

paso "4/5 Discos de copias (solo si son los mismos discos)"
while read -r dev pto resto; do
  case "$dev $pto" in UUID=*" /mnt/"*) ;; *) continue;; esac
  blkid -U "${dev#UUID=}" >/dev/null 2>&1 || { echo "El disco de $pto no esta en este ordenador; no pasa nada."; continue; }
  grep -q "$dev" /etc/fstab || { mkdir -p "$pto"; echo "$dev $pto $resto" >> /etc/fstab; mount "$pto" && echo "Puesto $pto"; }
done < "$I/fstab.txt"

paso "5/5 Arranque de los servicios (unos minutos)"
systemctl daemon-reload
while read -r u; do [ "$(systemctl is-enabled "$u" 2>/dev/null)" = enabled ] && systemctl disable "$u" >/dev/null 2>&1; done < "$I/apagados.txt"
while read -r u; do systemctl enable "$u" >/dev/null 2>&1 || echo "AVISO: no se activo $u"; done < "$I/activos.txt"
ufw --force enable >/dev/null 2>&1
systemctl restart cron sdrplay codecserver mosquitto nginx 2>/dev/null; systemctl restart openwebrx
systemctl start avisos-telegram certbot.timer apt-daily.timer apt-daily-upgrade.timer 2>/dev/null
for i in $(seq 1 150); do curl -s -o /dev/null http://127.0.0.1:8073/ && OK=1 && break; sleep 2; done
HTTPS=$(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:8443/)
# Si la copia es vieja y el certificado https esta a punto de caducar, se renueva ya
for c in /etc/letsencrypt/live/*/cert.pem; do openssl x509 -checkend 2592000 -noout -in "$c" >/dev/null 2>&1 || { echo "Renovando el certificado https..."; timeout 600 certbot renew -q || echo "AVISO: el https se renovara solo cuando haya internet."; }; done
echo
echo "=============================================================="
if [ "${OK:-}" = 1 ]; then echo "LISTO: OpenWebRX+ funciona."; else echo "AVISO: OpenWebRX+ aun no responde. Mira: journalctl -u openwebrx -n 50"; fi
if [ "$HTTPS" = 200 ]; then echo "LISTO: el https funciona (puerto 8443)."; else echo "AVISO: el https no responde (codigo $HTTPS). Mira: journalctl -u nginx -n 50"; fi
echo "Falta por tu parte:"
echo " 1. Reiniciar el ordenador una vez."
echo " 2. En el router: dar a este ordenador la IP 192.168.1.115 y, si es un router nuevo, abrir los puertos 8073 y 8443."
echo "    (IP de este ordenador ahora: $(hostname -I))"
echo " 3. Si es otro ordenador: se apaga solo a las 04:50 cada dia. En su BIOS hay que"
echo "    programar el encendido a las 05:11, o quitar esa linea con: sudo crontab -e"
echo "=============================================================="
exit 0
__CARGA__
