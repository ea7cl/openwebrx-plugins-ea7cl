#!/bin/bash
# COPIA SEMANAL COMPLETA DEL SERVIDOR OPENWEBRX+ DE EA7CL  (version 1.0, 15-12-2026)
# Crea UN archivo instalable con configuracion, https, complementos y todos los programas (.deb).
# La lanza copia-owrx.timer los domingos. A mano:  sudo copia-owrx
# No para ni cambia nada de OpenWebRX+: solo lee.
set -uo pipefail
shopt -s nullglob dotglob
export LC_ALL=C
NOMBRE="copia owrx"
DESTINO1="/home/ea7cl/$NOMBRE"          # disco de Ubuntu
MONTAJE2=/mnt/ssd-samsung               # SSD Samsung de 500 GB
DESTINO2="$MONTAJE2/$NOMBRE"
GUARDAR=4
CAB=/usr/local/share/copia-owrx/instalador.sh
LEEME=/usr/local/share/copia-owrx/LEEME.txt
CACHE=/var/cache/copia-owrx/debs
H=home/ea7cl
# EXC: no van en la copia (el nucleo lo pone el propio Ubuntu). ARRANQUE: van, pero no se piden
EXC='^(linux-(image|headers|modules|generic|hwe|tools|cloud|buildinfo|objects|signatures)|anydesk|teamviewer|firefox$|chromium-browser$)'
ARRANQUE='^(grub|shim|os-prober$)'

[ "$(id -u)" = 0 ] || { echo "Hay que ponerlo con sudo: sudo copia-owrx"; exit 1; }
renice -n 19 $$ >/dev/null; ionice -c3 -p $$
exec 9>/run/copia-owrx.lock; flock -n 9 || { echo "Ya hay una copia en marcha."; exit 1; }
mkdir -p "$CACHE" "$DESTINO1"; chmod 700 /var/cache/copia-owrx
chown ea7cl:ea7cl "$DESTINO1"; chmod 700 "$DESTINO1"
apunta() { local l="[$(date '+%d-%m-%Y %H:%M')] $*"; echo "$l"; echo "$l" >> "$DESTINO1/registro.txt"; chown ea7cl:ea7cl "$DESTINO1/registro.txt"; }
fallo() { apunta "ERROR: $*. Se mantienen las copias anteriores."; exit 1; }
[ -s "$CAB" ] && [ -s "$LEEME" ] || fallo "falta $CAB o $LEEME"
[ "$(df --output=avail -BG "$DESTINO1" | tail -1 | tr -dc 0-9)" -ge 10 ] || fallo "quedan menos de 10 GB libres en el disco de Ubuntu"

T=$(mktemp -d /var/cache/copia-owrx/trabajo.XXXXXX) || fallo "no se pudo crear la carpeta de trabajo"
trap 'rm -rf "${T:?}"; rm -f "${DESTINO1:?}/.en-curso.run"' EXIT
R=$T/carga; mkdir -p "$R/paquetes" "$R/info"

# ---------- 1) Todos los programas instalados, en su .deb ----------
python3 - "$EXC" > "$T/lista-debs" <<'PY' || fallo "no se pudo leer la lista de programas"
import apt, re, sys
exc = re.compile(sys.argv[1])
for p in apt.Cache():
    if p.is_installed and not exc.match(p.name):
        v = p.installed
        print(p.shortname, v.version, v.architecture, 'si' if v.downloadable else 'no')
PY
[ "$(wc -l < "$T/lista-debs")" -gt 500 ] || fallo "la lista de programas sale incompleta"
nom() { echo "$1_${2//:/%3a}_$3.deb"; }
pedir=()
while read -r p v a d; do
  [ "$d" = si ] && [ ! -s "$CACHE/$(nom "$p" "$v" "$a")" ] && pedir+=("$p=$v")
done < "$T/lista-debs"
if [ ${#pedir[@]} -gt 0 ]; then
  echo "Descargando ${#pedir[@]} programas..."
  ( cd "$CACHE" && printf '%s\n' "${pedir[@]}" | xargs -n 60 apt-get -o APT::Sandbox::User=root -o Acquire::Retries=3 -qq download ) 2>&1 | tail -5
fi
# Los que no estan en internet: el .deb guardado o, si no hay, se rehace
for d in /home/ea7cl/owrx-personalizado/paquetes/*.deb /var/cache/apt/archives/*.deb /home/ea7cl/*.deb /home/ea7cl/Descargas/*.deb; do
  echo "$(dpkg-deb -f "$d" Package 2>/dev/null)|$(dpkg-deb -f "$d" Version 2>/dev/null)|$(dpkg-deb -f "$d" Architecture 2>/dev/null)|$d"
done > "$T/indice"
: > "$R/info/sin-deb.txt"
while read -r p v a d; do
  n=$(nom "$p" "$v" "$a")
  if [ ! -s "$CACHE/$n" ]; then
    f=$(awk -F'|' -v p="$p" -v v="$v" -v a="$a" '$1==p && $2==v && $3==a {print $4; exit}' "$T/indice")
    if [ -n "$f" ]; then cp "$f" "$CACHE/$n"
    else mkdir -p "$T/re"; (cd "$T/re" && dpkg-repack "$p" >/dev/null 2>&1); mv "$T"/re/*.deb "$CACHE/$n" 2>/dev/null; fi
  fi
  if [ -s "$CACHE/$n" ] && dpkg-deb -I "$CACHE/$n" >/dev/null 2>&1; then ln "$CACHE/$n" "$R/paquetes/$n"
  else rm -f "${CACHE:?}/${n:?}"; echo "$p $v" >> "$R/info/sin-deb.txt"; fi
done < "$T/lista-debs"
[ -s "$R/info/sin-deb.txt" ] && fallo "faltan programas: $(tr '\n' ';' < "$R/info/sin-deb.txt")"
for f in "$CACHE"/*.deb; do n=${f##*/}; [ -e "$R/paquetes/$n" ] || rm -f "${CACHE:?}/${n:?}"; done   # versiones viejas
(cd "$R/paquetes" && apt-ftparchive packages . > Packages 2>/dev/null) || fallo "no se pudo hacer el indice de programas"

# ---------- 2) Datos para rehacer el sistema ----------
apt-mark showmanual | sed 's/:.*//' | grep -vE "$EXC" | grep -vE "$ARRANQUE" | sort -u > "$R/info/programas.txt"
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
dpkg --verify > "$T/verify" 2>/dev/null
awk '$1=="missing" && $NF ~ /^\/usr\/lib\/x86_64-linux-gnu\/SoapySDR\// {print $NF}' "$T/verify" > "$R/info/quitados.txt"

# Prueba: simula instalarlo todo en un Ubuntu vacio y sin internet. Si falta una libreria, aqui se ve.
mkdir -p "$T/apt/listas/partial"; : > "$T/apt/status"; echo "deb [trusted=yes] file:$R/paquetes ./" > "$T/apt/copia.list"
A="-o Dir::Etc::sourcelist=$T/apt/copia.list -o Dir::Etc::sourceparts=/dev/null -o Dir::State::lists=$T/apt/listas -o Dir::State::status=$T/apt/status -o Dir::Cache::pkgcache= -o Dir::Cache::srcpkgcache= -o APT::Sandbox::User=root"
apt-get $A -qq update >/dev/null 2>&1
apt-get $A -s install $(cat "$R/info/programas.txt") > "$T/simula" 2>&1 || fallo "la copia no se basta sola: $(grep -E 'Depends|^E:' "$T/simula" | head -3 | tr '\n' ' ')"
grep -q '^Inst openwebrx ' "$T/simula" || fallo "la simulacion no instala OpenWebRX+"
echo "Simulacion sin internet correcta: $(grep -c ^Inst "$T/simula") programas"

# ---------- 3) Archivos propios ----------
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
  grep -qxF "$f" "$T/lista" || fallo "la lista no incluye $f"
done
tar czf "$R/sistema.tar.gz" --exclude=__pycache__ --exclude="$H/$NOMBRE" --ignore-failed-read --warning=no-file-changed --warning=no-file-ignored -C / -T "$T/lista"
[ $? -le 1 ] && gzip -t "$R/sistema.tar.gz" || fallo "no se pudo guardar la configuracion"

# ---------- 4) Un solo archivo instalable ----------
F="openwebrx-instalable-$(date +%F_%H%M).run"; P="$DESTINO1/.en-curso.run"
tar cf "$T/carga.tar" -C "$T" carga || fallo "no se pudo crear la carga"
S=$(sha256sum < "$T/carga.tar" | cut -d' ' -f1)
(umask 077; { sed "s/^HUELLA=.*/HUELLA=$S/" "$CAB"; cat "$T/carga.tar"; } > "$P") || fallo "no se pudo escribir la copia"
bash "$P" --comprobar > "$T/comprobar" 2>&1 || fallo "la copia recien hecha no pasa la comprobacion: $(tail -1 "$T/comprobar")"
chmod 700 "$P"; chown ea7cl:ea7cl "$P"; sync "$P"; mv "$P" "$DESTINO1/$F"
# Deja solo las ultimas copias de la carpeta indicada
limpia() { local v; for v in $(cd "${1:?}" && ls -1 openwebrx-instalable-*.run | sort -r | tail -n +$((GUARDAR+1))); do rm -f "${1:?}/${v:?}"; done; }
install -o ea7cl -g ea7cl -m 644 "$LEEME" "$DESTINO1/LEEME.txt"; limpia "$DESTINO1"
apunta "Copia correcta en el disco de Ubuntu: $F ($(du -m "$DESTINO1/$F" | cut -f1) MB, $(wc -l < "$T/lista-debs") programas, $(wc -l < "$T/lista") grupos de archivos)"

# ---------- 5) La misma en el SSD Samsung ----------
mountpoint -q "$MONTAJE2" || mount "$MONTAJE2" 2>/dev/null
mountpoint -q "$MONTAJE2" || { apunta "ERROR: el SSD Samsung no esta conectado; la copia solo esta en el disco de Ubuntu"; exit 1; }
mkdir -p "$DESTINO2"; chown ea7cl:ea7cl "$DESTINO2"; chmod 700 "$DESTINO2"
(umask 077; cp "$DESTINO1/$F" "$DESTINO2/.en-curso.run") && sync "$DESTINO2/.en-curso.run"
cmp -s "$DESTINO1/$F" "$DESTINO2/.en-curso.run" || { apunta "ERROR: la copia en el SSD Samsung no ha quedado igual"; exit 1; }
chown ea7cl:ea7cl "$DESTINO2/.en-curso.run"; chmod 700 "$DESTINO2/.en-curso.run"; mv "$DESTINO2/.en-curso.run" "$DESTINO2/$F"
install -o ea7cl -g ea7cl -m 644 "$LEEME" "$DESTINO2/LEEME.txt"; limpia "$DESTINO2"
apunta "Copia correcta en el SSD Samsung: $F"
