#!/bin/sh
# Quita avisos_telegram_ea7cl. Uso: sudo sh desinstalar.sh   (añade --todo para borrar también la clave y los ajustes)
[ "$(id -u)" = 0 ] || { echo "Ejecutar con sudo"; exit 1; }
systemctl disable --now avisos-telegram 2>/dev/null
rm -f /etc/systemd/system/avisos-telegram.service /usr/local/sbin/avisos-telegram-configurar
rm -rf /opt/avisos-telegram
[ "$1" = "--todo" ] && rm -rf /etc/avisos-telegram
systemctl daemon-reload
echo "Quitado. (OpenWebRX y mosquitto no se tocan)"
