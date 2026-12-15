#!/bin/bash
# Ensayo: instala la ultima copia en un Ubuntu 22.04 vacio, aislado y sin internet, dentro del SSD Samsung.
# Al acabar: raiz/root/salida.txt. Parar: systemctl stop ensayo-owrx. Despues, borrar /mnt/ssd-samsung/ensayo (lleva claves).
set -u
B=/mnt/ssd-samsung/ensayo; mkdir -p $B/h && cd $B/h || exit 1
[ -d prog ] || { apt-get -qq download debootstrap systemd-container; for d in *.deb; do dpkg-deb -x "$d" prog; done; }   # no se instalan
cd $B || exit 1
systemctl stop ensayo-owrx 2>/dev/null; systemctl reset-failed ensayo-owrx 2>/dev/null
rm -rf --one-file-system /mnt/ssd-samsung/ensayo/raiz
D=$B/h/prog
env DEBOOTSTRAP_DIR=$D/usr/share/debootstrap nice -n 19 $D/usr/sbin/debootstrap --components=main,universe --include=ca-certificates,gpg jammy $B/raiz http://es.archive.ubuntu.com/ubuntu 2>&1 | tail -1
F=$(ls "/mnt/ssd-samsung/copia owrx/"openwebrx*.run | tail -1); mkdir -p raiz/root/Descargas; cp "$F" raiz/root/Descargas/
cat > raiz/etc/systemd/system/ensayo.service <<'S'
[Unit]
After=multi-user.target
ConditionPathExists=!/root/hecho
[Service]
Type=oneshot
Environment=SI=1 HOME=/root LANG=C.UTF-8
TimeoutStartSec=infinity
ExecStart=/bin/bash -c 'cd /root/Descargas; date > /root/inicio; bash openwebrx-instalable-*.run > /root/salida.txt 2>&1; echo "rc=$?" >> /root/salida.txt; date > /root/hecho'
[Install]
WantedBy=multi-user.target
S
ln -sf /etc/systemd/system/ensayo.service raiz/etc/systemd/system/multi-user.target.wants/ensayo.service
for u in service path socket; do ln -sf /dev/null raiz/etc/systemd/system/acpid.$u; done   # no puede funcionar en un equipo aislado
echo vacio > raiz/etc/hostname
systemd-run --unit=ensayo-owrx -p Nice=19 -p CPUQuota=500% -p MemoryMax=10G -p Delegate=yes $D/usr/bin/systemd-nspawn --boot --keep-unit --register=no --private-network --link-journal=no --machine=ensayo -D $B/raiz
