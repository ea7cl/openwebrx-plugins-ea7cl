# Se ejecuta EN el Ubuntu (por ssh, como root) y manda la copia por la salida.
# Version 2 (15-12-2026): detecta sola los archivos propios, igual que la copia semanal (copia-owrx).
# No deja nada en el disco del servidor: lo temporal va a memoria y se borra al acabar.
set -uo pipefail
shopt -s nullglob dotglob
export LC_ALL=C
renice -n 15 $$ >/dev/null
T=$(mktemp -d /dev/shm/copia-pc.XXXXXX); trap 'rm -rf "$T"' EXIT
R=$T/restauracion-ea7cl; mkdir -p $R/paquetes $R/info
H=home/ea7cl

# 1) Programas que no son de Ubuntu: su .deb (el que haya guardado; si no, se rehace)
{ apt-cache policy $(dpkg-query -W -f='${binary:Package} ') 2>/dev/null |
    awk '/^[a-z0-9]/{sub(/:$/,"",$1);p=$1} /\*\*\*/{getline; if ($0 ~ /luarvique|openwebrx\.de/) print p}'
  apt list --installed 2>/dev/null | grep installed,local | cut -d/ -f1 |
    grep -vE '^(anydesk|teamviewer|libuhd|uhd|python3-uhd|limesuite)'
} | sed 's/:.*//' | sort -u > $R/info/propios.txt
for d in /home/ea7cl/owrx-personalizado/paquetes/*.deb /var/cache/apt/archives/*.deb /home/ea7cl/*.deb /home/ea7cl/Descargas/*.deb; do
  echo "$(dpkg-deb -f "$d" Package 2>/dev/null)|$(dpkg-deb -f "$d" Version 2>/dev/null)|$(dpkg-deb -f "$d" Architecture 2>/dev/null)|$d"
done > $T/indice
: > $R/info/sin-deb.txt
while read -r p; do
  v=$(dpkg-query -W -f='${Version}' "$p" 2>/dev/null); a=$(dpkg-query -W -f='${Architecture}' "$p" 2>/dev/null)
  f=$(grep -F "$p|$v|$a|" $T/indice | grep "^$(printf %s "$p" | sed 's/[.+]/\\&/g')|" | head -1 | cut -d'|' -f4)
  if [ -n "$f" ]; then cp "$f" "$R/paquetes/${p}_$a.deb"
  elif (cd $R/paquetes && dpkg-repack "$p" >/dev/null 2>&1); then :
  else echo "$p" >> $R/info/sin-deb.txt; fi
done < $R/info/propios.txt

# 2) Datos para rehacer el sistema
falta() { echo "FALTA: $*" >&2; exit 3; }
apt-mark showmanual | grep -vE '^(linux-|grub|shim|anydesk|teamviewer|uhd|python3-uhd|limesuite)' | grep -vxF -f $R/info/propios.txt > $R/info/ubuntu.txt
dpkg-query -W libad9361-0 >/dev/null 2>&1 && echo libad9361-0 >> $R/info/ubuntu.txt   # la usa SatDump y su .deb no la pide
{ systemctl list-unit-files --state=enabled --no-pager --plain --no-legend | awk '{print $1}' |
    grep -E '^(openwebrx|codecserver|nginx|mosquitto|sdrplay|certbot|ufw|cron|ssh)\b'
  for u in /etc/systemd/system/*; do [ -f "$u" ] && [ ! -L "$u" ] && u=${u##*/} &&
    [ "$(systemctl is-enabled "$u" 2>/dev/null)" = enabled ] && echo "$u"; done
} | grep -vE '^(snap|var-snap|anydesk|teamviewer)' | sort -u > "$R/info/activos.txt"
systemctl list-unit-files --state=disabled --type=service,timer --no-pager --plain --no-legend | awk '{print $1}' |
  grep -vE '@|^(snap|anydesk|teamviewer|systemd-|console-|debug-|acpid|upower|rtkit|copia-)' > "$R/info/apagados.txt"
grep ^GRUB_CMDLINE_LINUX_DEFAULT /etc/default/grub > "$R/info/grub.txt"
date '+%d-%m-%Y %H:%M' > "$R/info/fecha.txt"
dpkg-query -W -f='${Version}' openwebrx > "$R/info/version.txt"
cat /etc/hostname > "$R/info/nombre.txt"; cat /etc/timezone > "$R/info/zona.txt"
ip -br a > "$R/info/red.txt"; lsblk -f > "$R/info/discos.txt"; cp /etc/fstab "$R/info/fstab.txt"
ufw status verbose > "$R/info/ufw.txt" 2>&1
dpkg --verify > $T/verify 2>/dev/null
awk '$1=="missing" && $NF ~ /^\/usr\/lib\/x86_64-linux-gnu\/SoapySDR\// {print $NF}' $T/verify > "$R/info/quitados.txt"

[ -s $T/verify ] && [ -s $R/info/activos.txt ] || falta "los datos del sistema"

# 3) Lista de archivos (solo los que existan)
cat /var/lib/dpkg/info/*.list | sed -E 's#^/(bin|sbin|lib|lib32|lib64|libx32)/#/usr/\1/#' | sort -u > "$T/duenos"
sueltos() { find "$@" 2>/dev/null | sort -u | comm -23 - "$T/duenos" | sed 's#^/##'; }
cd /
{ printf '%s\n' var/lib/openwebrx var/lib/parse2ban var/lib/owrx-actualizacion var/lib/mosquitto var/lib/private/avisos-telegram \
    etc/openwebrx usr/local usr/lib/python3/dist-packages/{owrx,htdocs,csdr} usr/lib/python3/dist-packages/owrx_* \
    etc/parse2ban* etc/ufw etc/nginx etc/letsencrypt etc/owrx-https \
    etc/mosquitto etc/codecserver etc/rsyslog.d etc/ld.so.conf.d/sdrplay.conf etc/hosts.allow etc/hosts.deny \
    etc/modprobe.d etc/udev/hwdb.d etc/sysusers.d etc/sysctl.conf etc/sysctl.d etc/sudoers.d etc/ssh/sshd_config etc/ssh/sshd_config.d \
    etc/NetworkManager/system-connections var/spool/cron/crontabs etc/default/locale etc/default/keyboard \
    etc/apt/apt.conf.d/{99,20auto-upgrades,50unattended-upgrades}* \
    usr/share/keyrings/openwebrx.gpg etc/apt/trusted.gpg.d/openwebrx-plus.gpg \
    $H/*.sh $H/*.py $H/*.conf $H/*.json $H/*.js $H/*.txt $H/redes_bloqueadas $H/parches-ea7cl $H/parse2ban \
    $H/.ssh/authorized_keys $H/.bashrc $H/copias/foto* $H/owrx-personalizado/*.sh
  for d in opt/*; do case $d in opt/teamviewer|opt/anydesk) ;; *) echo "$d";; esac; done
  grep -lE 'luarvique|openwebrx\.de' etc/apt/sources.list.d/*
  # Detectado solo: lo que no es de ningun programa de Ubuntu, para que lo nuevo entre sin tocar esta lista
  sueltos /etc -mindepth 1 -maxdepth 1 -type d | grep -vE '^etc/(anydesk|teamviewer|libreoffice|ssl|xml|sgml|lighttpd)$'
  sueltos /etc/cron.d /etc/cron.daily /etc/cron.weekly /etc/cron.hourly /etc/logrotate.d -type f
  find etc/udev/rules.d -type f ! -name '*snap*'
  find etc/systemd/system -maxdepth 1 \( -type f -o -lname /dev/null \) ! -name '*snap*' ! -name 'anydesk*' ! -name 'teamviewer*'
  find etc/systemd/system -maxdepth 1 -type d -name '*.*.d' ! -name '*snap*'
  sueltos /usr/bin /usr/sbin /usr/lib/satdump /usr/lib/x86_64-linux-gnu/SoapySDR /usr/lib/python3/dist-packages -type f ! -path '*/__pycache__/*' | grep -vE '/dist-packages/(owrx|htdocs|csdr)'
  sueltos /usr/lib/x86_64-linux-gnu -maxdepth 1 -type f -name '*.so*'
  # Archivos de programas que se cambiaron a mano
  awk '$1 ~ /5/ {print $NF}' "$T/verify" | grep -E '^/(etc|usr/lib|lib)/' | grep -vE '/lib/modules/|anydesk|teamviewer|/cmake/' | sed -E 's#^/lib/#/usr/lib/#; s#^/##'
} | while IFS= read -r f; do { [ -e "$f" ] || [ -L "$f" ]; } && printf '%s\n' "$f"; done | sort -u |
  awk '{p=$0; while (match(p,/\/[^\/]*$/)) {p=substr(p,1,RSTART-1); if (p in v) next} v[$0]=1; print}' > "$T/lista"
cp "$T/lista" "$R/info/archivos.txt"
for f in var/lib/openwebrx etc/nginx etc/letsencrypt etc/owrx-https usr/local usr/lib/python3/dist-packages/htdocs; do
  grep -qxF "$f" "$T/lista" || falta "$f"
done

tar cz --exclude=__pycache__ --exclude="$H/copia owrx" --ignore-failed-read --warning=no-file-changed --warning=no-file-ignored \
    -C "$T" restauracion-ea7cl -C / -T $T/lista | tee >(sha256sum | cut -d' ' -f1 | sed 's/^/SHA256 /' >&2)
[ $? -le 1 ] || falta "no se pudieron leer todos los archivos"
echo "PAQUETES $(ls $R/paquetes | wc -l) SIN_DEB $(wc -l < $R/info/sin-deb.txt)" >&2
sleep 1
