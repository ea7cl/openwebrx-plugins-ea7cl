#!/bin/bash
# COPIA COMPLETA DEL SERVIDOR SDR DE EA7CL (OpenWebRX+)
#   sudo bash ESTE_ARCHIVO --comprobar     mira si la copia esta bien; no cambia nada
#   sudo bash ESTE_ARCHIVO --sacar CARPETA saca los archivos a una carpeta; no instala
#   sudo bash ESTE_ARCHIVO                 reinstala el servidor en un Ubuntu 22.04
set -uo pipefail
YO=$(readlink -f "$0")
INI=$(( $(grep -a -n -m1 '^__CARGA__$' "$YO" | cut -d: -f1) + 1 ))
carga() { tail -n +$INI "$YO"; }
fin() { echo; echo "ERROR: $*"; exit 1; }
paso() { echo; echo ">>> $*"; }
info() { carga | tar xzO "restauracion-ea7cl/info/$1" 2>/dev/null; }

echo "Comprobando la copia..."
carga | gzip -t 2>/dev/null || fin "el archivo esta danado o incompleto. Usa la copia de otro dia."
echo "Copia correcta. Fecha: $(info fecha.txt). OpenWebRX+ $(info version.txt)"
case "${1:-}" in
--comprobar) echo "Archivos: $(carga | tar tz | wc -l). No se ha cambiado nada."; exit 0;;
--sacar) [ -n "${2:-}" ] || fin "falta la carpeta"; mkdir -p "$2"; carga | tar xz -C "$2" || fin "no se pudo sacar"; echo "Sacado en $2"; exit 0;;
"") ;;
*) fin "opcion desconocida: $1";;
esac

[ "$(id -u)" = 0 ] || fin "hay que ponerlo con sudo delante: sudo bash $0"
. /etc/os-release
[ "${VERSION_ID:-}" = 22.04 ] && [ "$(uname -m)" = x86_64 ] || fin "hace falta Ubuntu 22.04 de 64 bits; esto es ${PRETTY_NAME:-otro sistema}."
id ea7cl >/dev/null 2>&1 || fin "falta el usuario ea7cl. Crealo (sudo adduser ea7cl) y repite."
apt-get --version >/dev/null && getent hosts archive.ubuntu.com >/dev/null || fin "no hay internet."
echo
echo "Se va a instalar el servidor SDR en este ordenador ($(hostname))."
echo "Si el servidor viejo sigue encendido, apagalo antes."
if [ "${SI:-}" != 1 ]; then read -r -p "Escribe SI para seguir: " r; [ "$r" = SI ] || fin "cancelado, no se ha cambiado nada."; fi

exec > >(tee -a /var/log/restaurar-servidor.log) 2>&1
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1
APT="apt-get -y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold"
T=$(mktemp -d); chmod 755 "$T"; trap 'rm -rf "$T"' EXIT
carga | tar xz -C "$T" || fin "no se pudo abrir la copia (falta espacio?)"
R=$T/restauracion-ea7cl

paso "1/5 Repositorios"
cp -a "$T"/etc/apt/sources.list.d/. /etc/apt/sources.list.d/
cp -a "$T"/etc/apt/trusted.gpg.d/. /etc/apt/trusted.gpg.d/
cp -a "$T"/usr/share/keyrings/. /usr/share/keyrings/
apt-get -y install software-properties-common >/dev/null 2>&1; add-apt-repository -y universe >/dev/null 2>&1
apt-get update || echo "AVISO: algun repositorio no responde; se sigue con los paquetes guardados"

# El modulo de SDRplay no se instala si su controlador no esta ya puesto
carga | tar xz -C / --no-overwrite-dir usr/local opt/sdrplay_api etc/ld.so.conf.d/sdrplay.conf || fin "no se pudo poner el controlador de SDRplay"
ldconfig; dpkg --configure -a >/dev/null 2>&1

paso "2/5 Programas de SDR"
$APT install "$R"/paquetes/*.deb $(grep -v '^$' "$R/info/sin-deb.txt") || fin "no se pudieron instalar los programas. Mira /var/log/restaurar-servidor.log"

paso "3/5 Programas de Ubuntu"
L=$(while read -r p; do apt-cache show "$p" >/dev/null 2>&1 && echo "$p"; done < "$R/info/ubuntu.txt")
$APT install $L || for p in $L; do $APT install "$p" >/dev/null 2>&1 || echo "AVISO: no se instalo $p"; done

paso "4/5 Tu configuracion y tus complementos"
systemctl stop openwebrx sdrplay nginx codecserver mosquitto 2>/dev/null
M=/usr/lib/x86_64-linux-gnu/SoapySDR      # modulos que el servidor tiene quitados a proposito
while read -r f; do f=${f#"$M"/}; [ -n "$f" ] && [ -e "$M/$f" ] && rm -f "/usr/lib/x86_64-linux-gnu/SoapySDR/${f:?}"; done < "$R/info/quitados.txt"
carga | tar xz -C / --exclude=restauracion-ea7cl --no-overwrite-dir || fin "no se pudo copiar la configuracion"
grep -qE '^etc/nginx(/sites-enabled(/default)?)?$' "$R/info/archivos.txt" && [ ! -e "$T/etc/nginx/sites-enabled/default" ] && rm -f /etc/nginx/sites-enabled/default   # pagina de muestra
[ -d /var/lib/private ] && chmod 700 /var/lib/private
find /usr/lib/python3/dist-packages/owrx* /usr/lib/python3/dist-packages/csdr -name __pycache__ -prune -exec rm -rf {} + 2>/dev/null
ldconfig; systemd-sysusers 2>/dev/null
N=$(cat "$R/info/nombre.txt"); echo "$N" > /etc/hostname; hostname "$N" 2>/dev/null
if grep -q '^127\.0\.1\.1' /etc/hosts; then sed -i "s/^127\.0\.1\.1.*/127.0.1.1\t$N/" /etc/hosts; else printf '127.0.1.1\t%s\n' "$N" >> /etc/hosts; fi
Z=$(cat "$R/info/zona.txt"); [ -e "/usr/share/zoneinfo/$Z" ] && ln -sf "/usr/share/zoneinfo/$Z" /etc/localtime && echo "$Z" > /etc/timezone
locale-gen es_ES.UTF-8 >/dev/null 2>&1; systemd-hwdb update 2>/dev/null
udevadm control --reload 2>/dev/null; udevadm trigger 2>/dev/null
if [ -f /etc/default/grub ]; then
  g=$(cat "$R/info/grub.txt"); sed -i "s|^GRUB_CMDLINE_LINUX_DEFAULT=.*|$g|" /etc/default/grub; update-grub >/dev/null 2>&1
fi

paso "5/5 Arranque de los servicios (puede tardar unos minutos)"
systemctl daemon-reload 2>/dev/null
while read -r u; do [ "$(systemctl is-enabled "$u" 2>/dev/null)" = enabled ] && systemctl disable "$u" >/dev/null 2>&1; done < "$R/info/apagados.txt"
while read -r u; do systemctl enable "$u" >/dev/null 2>&1 || echo "AVISO: no se activo $u"; done < "$R/info/activos.txt"
ufw --force enable >/dev/null 2>&1
systemctl restart cron sdrplay codecserver mosquitto nginx 2>/dev/null; systemctl restart openwebrx
systemctl start avisos-telegram certbot.timer apt-daily.timer apt-daily-upgrade.timer 2>/dev/null
for i in $(seq 1 150); do curl -s -o /dev/null http://127.0.0.1:8073/ && OK=1 && break; sleep 2; done
echo
if [ "${OK:-}" = 1 ]; then echo "LISTO: OpenWebRX+ responde."; else echo "AVISO: OpenWebRX+ aun no responde. Mira: journalctl -u openwebrx -n 50"; fi
HTTPS=$(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:8443/)
if [ "$HTTPS" = 200 ]; then echo "LISTO: el https funciona (puerto 8443)."; else echo "AVISO: el https no responde (codigo $HTTPS). Mira: journalctl -u nginx -n 50"; fi
echo "Falta por tu parte:"
echo " - Reiniciar el ordenador una vez."
echo " - Que el router le de la misma IP que tenia:"; grep UP "$R/info/red.txt" | sed 's/^/     /'
echo "   (IP de este ordenador ahora: $(hostname -I))"
echo " - El disco de copias (/mnt/copias) no se toca; como estaba: /var/log/restaurar-fstab.txt"
cp "$R/info/fstab.txt" /var/log/restaurar-fstab.txt
exit 0
__CARGA__
