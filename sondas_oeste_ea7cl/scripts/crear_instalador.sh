#!/bin/bash
# Junta sondas_oeste.py y sondas_oeste_ea7cl.js en instalar_sondas_oeste.sh
cd "$(dirname "$0")/.."
{ cat <<'A'
#!/bin/bash
# Instala o quita sondas_oeste 0.4 (EA7CL).
#   sudo bash instalar_sondas_oeste.sh          -> instalar
#   sudo bash instalar_sondas_oeste.sh quitar   -> quitar
set -e
PL="/usr/lib/python3/dist-packages/htdocs/plugins/receiver"
INI="$PL/init.js"; MIO="$PL/sondas_oeste_ea7cl"
PROG="/usr/local/sbin/sondas_oeste.py"; CRON="/etc/cron.d/sondas_oeste"; VAR="/var/lib/sondas_oeste"
[ "$(id -u)" = 0 ] || { echo "Hay que ejecutarlo como root (sudo)."; exit 1; }
[ -f "$INI" ] || { echo "No encuentro $INI"; exit 1; }
B="/var/backups/sondas-oeste/$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"; cp -p "$INI" "$B/"
for f in "$PROG" "$CRON" "$MIO/sondas_oeste_ea7cl.js"; do if [ -f "$f" ]; then cp -p "$f" "$B/$(basename "$f").anterior"; fi; done
rm -f "$CRON"
# parar el programa si esta siguiendo una sonda (solo el nuestro)
P="$(cat "$VAR/cache.json.lock" 2>/dev/null || true)"
if [ -n "$P" ] && grep -qa sondas_oeste.py "/proc/$P/cmdline" 2>/dev/null; then kill "$P"; sleep 1; fi
sed -i "/Plugins\.load('sondas_oeste_ea7cl')/d" "$INI"
if [ "$1" = quitar ]; then
  rm -f "$PROG" "$MIO/sondas_oeste_ea7cl.js" "$MIO/datos.json" "$VAR/cache.json" "$VAR/cache.json.lock"
  rmdir "$MIO" "$VAR" 2>/dev/null || true
  echo "Quitado. Copia de lo que habia en $B"; exit 0
fi
python3 -c 'import paho.mqtt.client' || { echo "Falta python3-paho-mqtt."; exit 1; }
mkdir -p "$MIO"
cat > "$PROG" <<'FIN_PY_EA7CL'
A
cat sondas_oeste.py; echo FIN_PY_EA7CL
echo "cat > \"\$MIO/sondas_oeste_ea7cl.js\" <<'FIN_JS_EA7CL'"
cat sondas_oeste_ea7cl.js; echo FIN_JS_EA7CL
cat <<'A'
chmod 755 "$PROG" "$MIO"; chmod 644 "$MIO/sondas_oeste_ea7cl.js"
python3 "$PROG" --ya
[ -z "$(tail -c1 "$INI")" ] || echo >> "$INI"
echo "Plugins.load('sondas_oeste_ea7cl');   // EA7CL: aviso de radiosondas, zona suroeste de España" >> "$INI"
printf '%s\n' '# EA7CL: aviso de radiosondas, zona suroeste de Espana' '* * * * * root /usr/bin/python3 /usr/local/sbin/sondas_oeste.py >/dev/null 2>&1' > "$CRON"
chmod 644 "$CRON"
echo "Instalado. Copia de lo que habia en $B. En el navegador, Ctrl+F5."
A
} > scripts/instalar_sondas_oeste.sh
