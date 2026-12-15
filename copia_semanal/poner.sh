#!/bin/bash
# Pone la copia semanal en el Ubuntu. Uso: sudo bash poner.sh [--activar]
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
U=92b69572-1342-4afc-b27c-cbe1fe5c113a   # SSD Samsung 850 EVO
B=/var/backups/copia-owrx; mkdir -p "$B" /usr/local/share/copia-owrx /mnt/ssd-samsung
[ -e "$B/fstab.antes" ] || cp -p /etc/fstab "$B/fstab.antes"
install -m 755 copia-owrx.sh /usr/local/sbin/copia-owrx
install -m 644 instalador.sh LEEME.txt /usr/local/share/copia-owrx/
grep -q "$U" /etc/fstab || printf '# SSD Samsung 850 EVO: copia semanal de OpenWebRX+ (copia-owrx)\nUUID=%s  /mnt/ssd-samsung  ext4  defaults,nofail,noatime,x-systemd.device-timeout=10s  0  2\n' "$U" >> /etc/fstab
findmnt --verify --fstab >/dev/null || { cp -p "$B/fstab.antes" /etc/fstab; echo "fstab no valido; devuelto como estaba"; exit 1; }
cat > /etc/systemd/system/copia-owrx.service <<'S'
[Unit]
Description=Copia semanal instalable de OpenWebRX+ (EA7CL)
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/copia-owrx
Nice=19
IOSchedulingClass=idle
TimeoutStartSec=3h
S
cat > /etc/systemd/system/copia-owrx.timer <<'S'
[Unit]
Description=Copia semanal instalable de OpenWebRX+ los domingos a las 06:00
[Timer]
OnCalendar=Sun *-*-* 06:00
Persistent=true
[Install]
WantedBy=timers.target
S
systemctl daemon-reload
mountpoint -q /mnt/ssd-samsung || mount /mnt/ssd-samsung
if [ "${1:-}" = --activar ]; then systemctl enable --now copia-owrx.timer; fi
echo "Puesto."; df -h /mnt/ssd-samsung | tail -1
