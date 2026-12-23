# servidor (EA7CL)

Configuración y scripts del servidor que no pertenecen a un plugin concreto.

| Archivo | Ruta en el servidor | Qué hace |
|---|---|---|
| `init.js` | `/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js` | Carga de todos los plugins del receptor. |
| `scripts/dablin` | `/usr/local/bin/dablin` | Envoltorio de dablin que ajusta la frecuencia de muestreo de cada emisora DAB/DAB+ (Dablin 1.14 a 1.16). |
| `scripts/filtro_detector.py` | `/usr/local/sbin/filtro_detector.py` | Filtro delante de parse2ban: decide qué avisos del detector se bloquean. |
| `scripts/bloquear_redes.sh` | `/home/ea7cl/bloquear_redes.sh` | Bloquea redes enteras por número de AS (variable `ASNS`) e IPs sueltas (variable `IPS`) con ipset. |
| `systemd/parada-rapida.conf` | `/etc/systemd/system/openwebrx.service.d/parada-rapida.conf` | OpenWebRX se para en 10 s en vez de 90 (su cierre acaba en unos 2 s, pero el proceso no sale solo). Poner: copiarlo, `sudo systemctl daemon-reload`. Quitar: borrarlo y lo mismo. |
| `systemd/salida-limpia.conf` | `/etc/systemd/system/openwebrx.service.d/salida-limpia.conf` | (08-12-2026) Arreglo de verdad de la parada: OpenWebRX arranca igual, pero al acabar su cierre sale del todo sin esperar a los hilos que no paran. Se para en menos de 0,1 s y sin «timeout» (probado en la Pi). El proceso y el registro siguen llamándose «openwebrx». No toca archivos de OpenWebRX. Poner/quitar: igual que el anterior; vale para el siguiente arranque. |
| `systemd/reiniciar-sdrplay.conf` | `/etc/systemd/system/openwebrx.service.d/reiniciar-sdrplay.conf` | Reinicia la API de SDRplay antes de cada arranque de OpenWebRX, para que no se quede sin dar muestras. |
| `scripts/copia-servidor.sh` | `/usr/local/sbin/copia-servidor.sh` | Copia diaria de la configuración al segundo disco (30 últimas). Desde el 23-12-2026 incluye también los complementos, los cambios guardados y csdr-arreglo. |
| `hdparm/hdparm-disco-sin-usar.conf` | al final de `/etc/hdparm.conf` | (08-12-2026) Duerme a los 10 min un disco mecánico conectado pero sin usar (en el servidor, un Seagate de 1 TB que giraba todo el día). Se aplica en cada arranque; si se usa, se despierta solo. No toca OpenWebRX ni los datos del disco. Quitar: borrar el bloque. |

No se suben la lista blanca de parse2ban ni las listas generadas en `/home/ea7cl/redes_bloqueadas`.
