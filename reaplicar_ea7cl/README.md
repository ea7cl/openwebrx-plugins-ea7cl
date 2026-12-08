# reaplicar_ea7cl (EA7CL)

Vuelve a poner los **cambios propios en archivos del paquete OpenWebRX+** (traducciones, estilos,
`index.html`, cabecera, Meshtastic Narrow…) después de cada actualización con `apt`. Guarda cada cambio como
un parche pequeño y, tras cada `apt`, pone los que falten. Si una versión nueva cambió esa parte, avisa
(`NO ENCAJA`) y no toca ese archivo.

No guarda lo que ya gestionan `fm_calidad`, `am_calidad` y `estereo_fm`: tienen su propio aviso de apt.

## Qué trae esta carpeta

| Ruta | Qué es | Dónde va en el servidor |
|---|---|---|
| `reaplicar_ea7cl` | El programa | `/usr/local/sbin/reaplicar_ea7cl` |
| `99owrx-reaplicar-ea7cl` | Aviso de apt: tras cada `apt` ejecuta `reaplicar_ea7cl aplicar` | `/etc/apt/apt.conf.d/` |
| `cambios-1.2.133/parches/` | Los 18 cambios guardados, hechos sobre OpenWebRX+ 1.2.133 (probados en un 1.2.133 limpio) | `/usr/local/share/reaplicar-ea7cl/parches/` |
| `cambios-1.2.132/parches/` | Los 17 cambios para OpenWebRX+ 1.2.132 (el de `direwolf.py` ya viene de serie) |
| `cambios-1.2.130/` | Los mismos cambios para OpenWebRX+ 1.2.130 (18 parches) | `/usr/local/share/reaplicar-ea7cl/parches/` |
| `cambios-1.2.132/copias/` | Archivos que se copian enteros (el fondo `openwebrx-background-cool-blue.webp`) | `/usr/local/share/reaplicar-ea7cl/copias/` |
| `foto_fondo_ea7cl` | Cambia la foto de fondo desde el cron, en OpenWebRX **y** en la copia guardada (ver abajo) | `/usr/local/sbin/foto_fondo_ea7cl` |
| `propios/sessionstats.py` | Archivo nuevo de estadísticas de sesiones; lo necesita el cambio de `connection.py` | `/usr/lib/python3/dist-packages/owrx/` |

El nombre de cada parche es la ruta del archivo con `%` en lugar de `/`.

### Los cambios guardados

| Archivo (desde `/usr/lib/python3/dist-packages/`) | Qué cambia |
|---|---|
| `htdocs/index.html` | Título «SDR MÁLAGA, ESPAÑA», flechas de la cascada (en español) y otros retoques de la página |
| `htdocs/include/header.include.html` | Cabecera en español («Archivos») y botones propios (web, Telegram, donativos, ayuda) |
| `htdocs/css/openwebrx.css`, `openwebrx-header.css` | Estilos: capas, colores de la cabecera |
| `htdocs/openwebrx.js` | Mensajes en español y un arreglo cuando aún no hay cascada |
| `htdocs/lib/ProgressBar.js`, `UI.js`, `Waterfall.js` | Textos de barras y avisos en español (búfer de audio, batería) |
| `htdocs/robots.txt` | Deja entrar a los buscadores salvo en ajustes y acceso |
| `htdocs/policy.html` | Política de uso en español, con enlace para reconectar |
| `htdocs/plugins/receiver/utils/utils.js` | utils de 0xAF en una versión más nueva |
| `owrx/connection.py`, `owrx/client.py` | Mensajes en español, estadísticas de sesiones (`sessionstats.py`) y arreglo_cierre (sin oyentes fantasma) |
| `owrx/controllers/clients.py` | Opción «30 days» al vetar un cliente en /clients |
| `owrx/modes.py` | Filtros por defecto: FM y AM ±5 kHz, LSB/USB 50-2850 Hz, DMR ±6,5 kHz; modo Meshtastic Narrow |
| `owrx/dsp.py`, `owrx/service/__init__.py`, `csdr/chain/lora.py` | Demodulador de Meshtastic Narrow (de `meshtastic_narrow`) |
| `owrx/aprs/direwolf.py` | Silencia la salida de direwolf en el registro |

## Instalar

En el servidor, desde la carpeta del repositorio:

```bash
cd ~/openwebrx-plugins-ea7cl/reaplicar_ea7cl
sudo bash scripts/reaplicar_ea7cl-install.sh     # instala y enseña el estado; no cambia OpenWebRX
sudo reaplicar_ea7cl aplicar                     # pone los cambios que falten y reinicia OpenWebRX
sudo reaplicar_ea7cl estado                      # todo debe salir «puesto»
```

- El instalador copia antes lo que hubiera en `/var/backups/reaplicar-ea7cl/instalador-FECHA/`.
- `aplicar` copia cada archivo antes de cambiarlo en `/var/backups/reaplicar-ea7cl/<versión>/`.
- Registro: `/var/log/reaplicar_ea7cl.log`.
- Hay cambios de la **1.2.133**, la **1.2.132** y la **1.2.130**; el instalador elige los de tu versión. En otra versión, los que no encajen salen como `NO ENCAJA` y hay que
  revisarlos a mano; los demás se ponen.
- Si quitas `meshtastic_narrow`, borra antes sus tres parches (`dsp.py`, `service%__init__.py`, `lora.py`) y
  la parte Meshtastic de `modes.py`, o vuelve a guardar con `reaplicar_ea7cl guardar`.

## Después de cambiar algo a mano

Si retocas otro archivo de OpenWebRX, guarda de nuevo todos los cambios (compara con el paquete original):

```bash
sudo reaplicar_ea7cl guardar
```

## Foto de fondo que cambia según la hora (cron)

La foto de fondo es una de las copias guardadas. Si el cron la cambia con un simple `cp`, tras la siguiente
actualización de `apt` reaplicar_ea7cl vuelve a poner la foto guardada (pasó el 07 y el 08-12-2026: se quedaba
la del palmeral todo el día). Por eso el cron usa `foto_fondo_ea7cl`, que copia la foto en los dos sitios.
En el crontab de root (`sudo crontab -e`):

```
58 5 * * * /usr/local/sbin/foto_fondo_ea7cl "/home/ea7cl/copias/foto puerto" >/dev/null 2>&1
0 0 * * * /usr/local/sbin/foto_fondo_ea7cl "/home/ea7cl/copias/foto palmeral" >/dev/null 2>&1
```

Vale la carpeta o el propio `.webp`. Registro en `/var/log/foto_fondo_ea7cl.log`. El desinstalador no lo
quita, porque el cron lo sigue usando; sin reaplicar_ea7cl solo copia la foto a OpenWebRX.

## Desinstalar

```bash
sudo bash scripts/reaplicar_ea7cl-uninstall.sh
```

Aparta el programa, el aviso de apt y los cambios guardados en `/home/ea7cl/desinstalado-reaplicar_ea7cl-FECHA`.
No deshace los cambios ya puestos. Para volver a los archivos originales: `sudo apt install --reinstall openwebrx`
(fm-calidad, am-calidad y el estéreo se vuelven a poner solos).
