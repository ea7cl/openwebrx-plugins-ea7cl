#!/bin/bash
# Quita la copia semanal del Ubuntu. NO borra las copias ya hechas.
systemctl disable --now copia-owrx.timer 2>/dev/null
rm -f /etc/systemd/system/copia-owrx.timer /etc/systemd/system/copia-owrx.service /usr/local/sbin/copia-owrx
rm -rf /usr/local/share/copia-owrx /var/cache/copia-owrx
umount /mnt/ssd-samsung 2>/dev/null
sed -i '/copia semanal de OpenWebRX+ (copia-owrx)/d; \#/mnt/ssd-samsung#d' /etc/fstab
systemctl daemon-reload; echo "Quitado. Las copias siguen en sus carpetas."
