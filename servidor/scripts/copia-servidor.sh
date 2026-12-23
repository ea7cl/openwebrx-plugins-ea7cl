#!/bin/bash
# Copia de seguridad diaria del servidor OpenWebRX+ de EA7CL.
# La lanza copia-servidor.timer a las 03:30. A mano: sudo /usr/local/sbin/copia-servidor.sh
set -uo pipefail
shopt -s nullglob
DESTINO=/mnt/copias/copias-servidor
GUARDAR=30
FICHERO="$DESTINO/diarias/servidor-$(date +%F_%H%M).tar.gz"

if ! mountpoint -q /mnt/copias; then
    echo "ERROR: el disco de copias no esta montado en /mnt/copias" >&2
    exit 1
fi
mkdir -p "$DESTINO/diarias" "$DESTINO/fotos"

# Informacion del sistema, para poder rehacerlo si hiciera falta
INFO=$(mktemp -d)
trap 'rm -rf "$INFO"' EXIT
mkdir "$INFO/info-sistema" && cd "$INFO/info-sistema"
crontab -l > crontab-root.txt 2>&1
crontab -u ea7cl -l > crontab-ea7cl.txt 2>&1
dpkg --get-selections > paquetes.txt
dpkg --verify openwebrx > openwebrx-ficheros-modificados.txt 2>&1
snap list > snaps.txt 2>&1
ufw status verbose > ufw.txt 2>&1
ipset list -t > ipset.txt 2>&1
lsblk -f > discos.txt 2>&1
ip -br addr > red.txt 2>&1
{ uname -a; lsb_release -ds; } > sistema.txt 2>&1

# Configuracion (rutas relativas a /)
cd /
tar czf "$FICHERO" --exclude=__pycache__ --ignore-failed-read --warning=no-file-changed \
    var/lib/openwebrx etc/openwebrx \
    usr/lib/python3/dist-packages/owrx usr/lib/python3/dist-packages/htdocs usr/lib/python3/dist-packages/csdr \
    usr/local/bin usr/local/sbin \
    usr/lib/python3/dist-packages/owrx_* usr/local/share/owrx-* usr/local/share/reaplicar-ea7cl usr/local/share/copia-owrx \
    usr/local/lib/csdr-arreglo etc/apt/apt.conf.d opt/avisos-telegram etc/avisos-telegram* var/lib/avisos-telegram* \
    etc/cron.d etc/systemd/system etc/ufw etc/lighttpd etc/nginx etc/letsencrypt etc/owrx-https etc/mosquitto etc/ssh/sshd_config etc/ssh/sshd_config.d \
    etc/fstab etc/apt/sources.list etc/apt/sources.list.d etc/rsyslog.d etc/sudoers.d \
    home/ea7cl/*.sh home/ea7cl/*.py home/ea7cl/*.conf home/ea7cl/*.json home/ea7cl/*.txt \
    home/ea7cl/redes_bloqueadas home/ea7cl/.ssh/authorized_keys home/ea7cl/.bashrc \
    -C "$INFO" info-sistema
rc=$?
chmod 600 "$FICHERO"   # lleva claves (certificado https, token DuckDNS, usuarios): solo root
if [ $rc -gt 1 ] || ! tar tzf "$FICHERO" > /dev/null; then
    echo "ERROR: la copia $FICHERO ha fallado o esta danada (tar=$rc)" >&2
    exit 1
fi
echo "Copia correcta: $FICHERO ($(du -h "$FICHERO" | cut -f1), $(tar tzf "$FICHERO" | wc -l) ficheros)"

# Fotos de fondo: espejo (solo anade y actualiza, nunca borra)
rsync -a /home/ea7cl/copias/ "$DESTINO/fotos/" && echo "Fotos sincronizadas en $DESTINO/fotos"

# Guardar solo las ultimas $GUARDAR copias
ls -1t "$DESTINO"/diarias/servidor-*.tar.gz | tail -n +$((GUARDAR + 1)) | xargs -r rm -f --
echo "Copias guardadas: $(ls "$DESTINO"/diarias/servidor-*.tar.gz | wc -l) (maximo $GUARDAR)"

cat > "$DESTINO/LEEME.txt" <<'LEEME'
COPIAS DE SEGURIDAD DEL SERVIDOR OPENWEBRX+ (EA7CL)
====================================================
Disco: Kingston NVMe, particion "KING ALMACEN", montada en /mnt/copias.
Se hace una copia cada dia a las 03:30 (copia-servidor.timer) y se guardan las 30 ultimas.
  diarias/servidor-AAAA-MM-DD_HHMM.tar.gz  -> configuracion y tus cambios
  fotos/                                   -> espejo de /home/ea7cl/copias

Hacer una copia ahora:       sudo /usr/local/sbin/copia-servidor.sh
Ver las copias:              ls -lh /mnt/copias/copias-servidor/diarias
Ver que hay dentro:          tar tzf FICHERO | less
Sacar una copia a /tmp para mirarla sin tocar nada:
                             mkdir /tmp/restaurar && tar xzf FICHERO -C /tmp/restaurar

Restaurar SOLO la configuracion de OpenWebRX+ (settings.json, perfiles, marcadores):
  sudo systemctl stop openwebrx
  sudo tar xzf FICHERO -C / var/lib/openwebrx etc/openwebrx
  sudo systemctl start openwebrx

Restaurar tus cambios en el codigo de OpenWebRX+ (tras una actualizacion del paquete):
  sudo tar xzf FICHERO -C / --wildcards \
      usr/lib/python3/dist-packages/owrx usr/lib/python3/dist-packages/htdocs usr/lib/python3/dist-packages/csdr \
      usr/lib/python3/dist-packages/owrx_* usr/local/share/owrx-* usr/local/share/reaplicar-ea7cl \
      usr/local/lib/csdr-arreglo usr/local/sbin
  sudo systemctl restart openwebrx
  (tiene que ser la misma version de OpenWebRX que cuando se hizo la copia; mira info-sistema/paquetes.txt)

Restaurar un solo fichero, por ejemplo:
  sudo tar xzf FICHERO -C / var/lib/openwebrx/settings.json

OJO: no hagas "tar xzf FICHERO -C /" con TODO: indica siempre las rutas que quieres.
La carpeta info-sistema/ (paquetes, cron, ufw, discos...) es solo informativa: extraela a /tmp.
LEEME
