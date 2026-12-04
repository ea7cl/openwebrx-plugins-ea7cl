# servidor (EA7CL)

Configuración y scripts del servidor que no pertenecen a un plugin concreto.

| Archivo | Ruta en el servidor | Qué hace |
|---|---|---|
| `init.js` | `/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js` | Carga de todos los plugins del receptor. |
| `scripts/dablin` | `/usr/local/bin/dablin` | Envoltorio de dablin que ajusta la frecuencia de muestreo de cada emisora DAB/DAB+ (Dablin 1.14 a 1.16). |
| `scripts/filtro_detector.py` | `/usr/local/sbin/filtro_detector.py` | Filtro delante de parse2ban: decide qué avisos del detector se bloquean. |
| `scripts/bloquear_redes.sh` | `/home/ea7cl/bloquear_redes.sh` | Bloquea redes enteras por número de AS (variable `ASNS`) e IPs sueltas (variable `IPS`) con ipset. |
| `systemd/parada-rapida.conf` | `/etc/systemd/system/openwebrx.service.d/parada-rapida.conf` | OpenWebRX se para en 10 s en vez de 90 (su cierre acaba en unos 2 s, pero el proceso no sale solo). Poner: copiarlo, `sudo systemctl daemon-reload`. Quitar: borrarlo y lo mismo. |

No se suben la lista blanca de parse2ban ni las listas generadas en `/home/ea7cl/redes_bloqueadas`.
