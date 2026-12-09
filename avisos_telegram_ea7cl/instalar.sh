#!/bin/sh
# Instala avisos_telegram_ea7cl. Uso: sudo sh instalar.sh
set -e
cd "$(dirname "$0")"
[ "$(id -u)" = 0 ] || { echo "Ejecutar con sudo"; exit 1; }
python3 -c "import paho.mqtt.client" || apt-get install -y python3-paho-mqtt
systemctl is-active --quiet mosquitto || { echo "Falta mosquitto: sudo apt install mosquitto"; exit 1; }
install -d /opt/avisos-telegram /etc/avisos-telegram
install -m 755 avisos_telegram.py /opt/avisos-telegram/
install -m 755 avisos-telegram-configurar /usr/local/sbin/
install -m 644 avisos-telegram.service /etc/systemd/system/
[ -f /etc/avisos-telegram/ajustes.json ] || install -m 644 ajustes.json /etc/avisos-telegram/
systemctl daemon-reload
echo "Instalado. Ahora: sudo avisos-telegram-configurar"
