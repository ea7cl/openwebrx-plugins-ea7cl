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
| `cambios-1.2.133/parches/` | Los 27 cambios guardados, hechos sobre OpenWebRX+ 1.2.133 (probados en la 1.2.133, la 1.2.134 y la 1.2.135) | `/usr/local/share/reaplicar-ea7cl/parches/` |
| `cambios-1.2.133/copias/` | Archivos que se copian enteros (el fondo `openwebrx-background-cool-blue.webp`) | `/usr/local/share/reaplicar-ea7cl/copias/` |
| `apt-hora/*.conf` | Adelantan la actualización automática de Ubuntu a las 04:00 (ver abajo) | `/etc/systemd/system/apt-daily*.timer.d/ea7cl-hora.conf` |
| `propios/sessionstats.py` | Archivo nuevo de estadísticas de sesiones; lo necesita el cambio de `connection.py` | `/usr/lib/python3/dist-packages/owrx/` |

El nombre de cada parche es la ruta del archivo con `%` en lugar de `/`.

### Los cambios guardados

| Archivo (desde `/usr/lib/python3/dist-packages/`) | Qué cambia |
|---|---|
| `htdocs/index.html` | Título «SDR MÁLAGA, ESPAÑA», flechas de la cascada (en español) y otros retoques de la página |
| `htdocs/include/header.include.html` | Cabecera en español («Archivos») y botones propios (web, Telegram, donativos, ayuda) |
| `htdocs/css/openwebrx.css`, `openwebrx-header.css` | Estilos: capas, colores de la cabecera |
| `htdocs/openwebrx.js` | Mensajes en español y un arreglo cuando aún no hay cascada; los marcadores verdes admiten nombre y descripción |
| `htdocs/lib/ProgressBar.js`, `UI.js`, `Waterfall.js` | Textos de barras y avisos en español (búfer de audio, batería) |
| `htdocs/lib/MapMarkers.js` | Mapa: los aviones caducados se quitan del todo (antes quedaban invisibles y tapaban otros iconos), la zona de clic del avión mide lo mismo que su dibujo y las radiosondas van siempre por encima |
| `htdocs/robots.txt` | Deja entrar a los buscadores salvo en ajustes y acceso |
| `htdocs/policy.html` | Política de uso en español, con enlace para reconectar |
| `htdocs/plugins/receiver/utils/utils.js` | utils de 0xAF en una versión más nueva |
| `owrx/connection.py`, `owrx/client.py` | Mensajes en español, estadísticas de sesiones (`sessionstats.py`) y arreglo_cierre (sin oyentes fantasma) |
| `owrx/controllers/clients.py` | Opción «30 days» al vetar un cliente en /clients |
| `owrx/modes.py` | Filtros por defecto: FM y AM ±5 kHz, LSB/USB 50-2850 Hz, DMR ±6,5 kHz; modo Meshtastic Narrow |
| `owrx/dsp.py`, `owrx/service/__init__.py`, `csdr/chain/lora.py` | Demodulador de Meshtastic Narrow (de `meshtastic_narrow`) |
| `csdr/chain/__init__.py`, `csdr/chain/drm.py`, `owrx/dsp.py` | Sin silencio al pasar de DAB a FM, y Dream y Dablin se cierran al salir de DRM o DAB |
| `owrx/aprs/direwolf.py` | Silencia la salida de direwolf en el registro |

## Instalar

En el servidor, desde la carpeta del repositorio:

```bash
cd ~/openwebrx-plugins-ea7cl/reaplicar_ea7cl
sudo bash scripts/reaplicar_ea7cl-install.sh     # instala y enseña el estado; no cambia OpenWebRX
sudo reaplicar_ea7cl aplicar                     # pone los cambios que falten (reinicia OpenWebRX solo si toca Python)
sudo reaplicar_ea7cl estado                      # todo debe salir «puesto»
```

- El instalador copia antes lo que hubiera en `/var/backups/reaplicar-ea7cl/instalador-FECHA/`.
- `aplicar` copia cada archivo antes de cambiarlo en `/var/backups/reaplicar-ea7cl/<versión>/`.
- Registro: `/var/log/reaplicar_ea7cl.log`.
- Solo se guardan los cambios hechos sobre la **1.2.133**, que valen también para la **1.2.134** y la **1.2.135**, la versión instalada. Los de la 1.2.130 y la 1.2.132 siguen en el
  historial de GitHub (etiqueta `reaplicar_ea7cl-v1.5`). En otra versión, los que no encajen salen como `NO ENCAJA`
  y hay que revisarlos a mano; los demás se ponen.
- El instalador ya no deja carpetas `reaplicar-ea7cl.anterior-*` junto a la buena: lo anterior queda solo en la
  copia de `/var/backups/reaplicar-ea7cl/instalador-FECHA/`.
- Si quitas `meshtastic_narrow`, borra antes sus tres parches (`dsp.py`, que también lleva el cierre de Dream y Dablin, `service%__init__.py`, `lora.py`) y
  la parte Meshtastic de `modes.py`, o vuelve a guardar con `reaplicar_ea7cl guardar`.

## Después de cambiar algo a mano

Si retocas otro archivo de OpenWebRX, guarda de nuevo todos los cambios (compara con el paquete original):

```bash
sudo reaplicar_ea7cl guardar
```

## Foto de fondo que cambia según la hora (cron)

La foto de fondo es una de las copias guardadas. Si el cron la cambia con un simple `cp`, tras la siguiente
actualización de `apt` reaplicar_ea7cl vuelve a poner la foto guardada (pasó el 07 y el 08-12-2026: se quedaba
la del palmeral todo el día, porque la actualización automática era a las 06:00 + hasta 60 min al azar).

Por eso la actualización automática se hace **de madrugada, antes del apagado de las 04:50**: descarga a las
03:00 y actualización a las 04:00, sin retraso al azar. Lo que repone reaplicar a esa hora es la foto de noche
guardada, y a las 05:58 el cron pone la de día con su `cp` de siempre, sin que nada la toque hasta las 00:00.

```bash
sudo mkdir -p /etc/systemd/system/apt-daily.timer.d /etc/systemd/system/apt-daily-upgrade.timer.d
sudo cp apt-hora/apt-daily.timer.conf /etc/systemd/system/apt-daily.timer.d/ea7cl-hora.conf
sudo cp apt-hora/apt-daily-upgrade.timer.conf /etc/systemd/system/apt-daily-upgrade.timer.d/ea7cl-hora.conf
sudo systemctl daemon-reload && systemctl list-timers apt-daily.timer apt-daily-upgrade.timer
```

- **Desde la 1.6**, `apt` guarda la foto que esté puesta justo antes de instalar (`reaplicar_ea7cl recordar`) y es esa la
  que vuelve, sea la de día o la de noche. Con `dpkg -i` a mano no se ejecuta: vuelve la última guardada.
- **Desde la 1.5**, una copia completa (la foto) solo se vuelve a poner si `apt` dejó la **original del
  paquete**. Si hay otra foto tuya (la de día o la de noche), se respeta: `estado` dice
  `puesto … (otra versión propia)`. Así, instalar algo con `apt` de día ya no cambia la foto.
- **Desde la 1.5**, OpenWebRX solo se reinicia si se volvió a poner algo de Python (fuera de `htdocs/`).
  Fotos, estilos, `.js` y `.html` los lee OpenWebRX del disco en cada visita, así que no hace falta reiniciar
  por ellos. Antes, cualquier cambio reiniciaba OpenWebRX y cortaba unos 15 s a los oyentes.
- Volver atrás: borrar los dos `ea7cl-hora.conf` y `sudo systemctl daemon-reload`.

## Desinstalar

```bash
sudo bash scripts/reaplicar_ea7cl-uninstall.sh
```

Aparta el programa, el aviso de apt y los cambios guardados en `/home/ea7cl/desinstalado-reaplicar_ea7cl-FECHA`.
No deshace los cambios ya puestos. Para volver a los archivos originales: `sudo apt install --reinstall openwebrx`
(fm-calidad, am-calidad y el estéreo se vuelven a poner solos).

## Arreglo de cierre: oyentes fantasma (antes carpeta `arreglo_cierre/`)

Desde el 08-12-2026 este arreglo va **solo** dentro del parche de `owrx/connection.py` de reaplicar. La orden
suelta `arreglo_cierre` y su instalador se quitaron porque lo ponían por segunda vez. Siguen en el historial
(etiqueta `arreglo_cierre-v1.0`).

**El fallo** (OpenWebRX+ 1.2.132 y 1.2.133, cambio del autor `eb4662a`): a las pocas horas OpenWebRX cree que
tiene 60 oyentes (su máximo) aunque haya 2 o 3 de verdad, y rechaza a todos («Too many clients»). Pasa así:
1. Al entrar un oyente, OpenWebRX le prepara el receptor (`getDsp`) con un cerrojo (`dspLock`).
2. Si el oyente ya se ha ido, falla un envío y OpenWebRX lo cierra entero en el acto.
3. Ese cierre pide el mismo cerrojo que el hilo ya tiene, así que el hilo se espera a sí mismo para siempre.
4. Detrás se atascan los demás hilos y esos oyentes nunca se borran.

**El arreglo:** si falla un envío, o la cola del oyente se llena, solo se marca su conexión como cerrada, como en
la 1.2.130. El cierre completo lo hace el hilo del websocket al terminar, sin cerrojos cogidos. Las líneas llevan
la marca `arreglo-cierre (EA7CL)` (función `_cerrarConexion`). Si en una versión nueva el parche de
`connection.py` sale «NO ENCAJA», hay que volver a poner esas líneas a mano.

**Comprobar fantasmas:** comparar `"users"` de `http://127.0.0.1:8073/metrics.json` con
`ss -tnH state established "( sport = :8073 )" | wc -l`. Si OpenWebRX cuenta más que las conexiones reales,
hay fantasmas.

### Carpeta `pruebas/` (ninguna hace sonar nada)
- `prueba_fantasmas.py [puerto] [oyentes] [a_la_vez]`: lanza oyentes falsos que se van de golpe y al final compara
  la cuenta con las conexiones reales. Les da IPs de pruebas (198.18.x.x) para no disparar la alarma de robots.
  **No usarla en un receptor que avise de sus oyentes por MQTT.**
- `prueba_uso.py [puerto] [vueltas]`: un oyente que cambia de perfil y de modo; comprueba cascada y audio.
- `volcar.py`: vuelca los hilos de OpenWebRX con `gdb` para ver dónde se atasca (resultado en `/tmp/hilos2.txt`):
  `sudo gdb -p $(systemctl show openwebrx -p MainPID --value) -batch -nx -ex "call (int)PyGILState_Ensure()" -ex 'call (int)PyRun_SimpleString("exec(open(\"/tmp/volcar.py\").read())")' -ex 'call (void)PyGILState_Release($1)'`

**Pruebas:**
- Pi, 01-12: sin el arreglo, 20 fantasmas en 400 oyentes; con él, 0 fantasmas con 1.000 oyentes y sin fugas de hilos.
- Pi, 08-12: con el arreglo puesto solo por reaplicar (tras poner el `connection.py` original y lanzar `aplicar`),
  `prueba_fantasmas.py 8074 80 12` da 0 fantasmas.
