# Historial de reaplicar_ea7cl

## Sensores ISM en unidades métricas — 31-dic-2026 21:24
- Parche nuevo de `csdr/module/toolbox.py`: rtl_433 se lanza con `-C si`, que pasa °F a °C, mph a km/h, pulgadas a mm e inHg a hPa.
  Cambia también el nombre del dato (`temperature_F` → `temperature_C`), también en MQTT si se usa. Necesita reiniciar OpenWebRX.
- Los nombres en español los pone idioma_ea7cl 0.6.
- Probado en la Pi con una Davis simulada y en el Ubuntu con una real, con la 1.2.135.

## Dream y Dablin se quedaban abiertos — 30-dic-2026 15:41
- Al salir de DRM o DAB, su programa (`dream`, `dablin`) podía seguir abierto hasta que Python limpiaba la memoria. Tres causas:
  - `csdr/chain/drm.py`: la cadena DRM y su monitor de estado se retienen entre sí. Fallo de OpenWebRX+; parche nuevo.
  - `owrx/dsp.py`: al cerrar la página, la lista de piezas retiene el demodulador. Fallo de OpenWebRX+.
  - `csdr/chain/__init__.py`: **fallo del arreglo de las 12:10 de aquí abajo**, que dejaba guardado el error. Si lo instalaste, actualiza.
- Necesita reiniciar OpenWebRX. `pruebas/prueba_retencion.py` lo comprueba sin receptores.
- Probado en la Pi con la 1.2.135: cambios entre DAB, FM, DRM e ISM y salidas, sin programas abiertos y con audio en FM estéreo y en DAB
  (grabación real). Puesto en el Ubuntu a las 17:23: audio en DAB real, y Dablin y Dream se cierran. DRM con una emisora real (Radio Rumanía, 6110 kHz): con audio, y Dream se cierra al salir (20:46).
- Archivos: parche nuevo `csdr%chain%drm.py.patch`, ampliados los de `csdr%chain%__init__.py` y `owrx%dsp.py`, y prueba nueva `prueba_retencion.py`.

## Sin audio al pasar de DAB a FM — 30-dic-2026 12:10
- Al pasar de DAB a BCFM, o al revés, en el mismo receptor había señal y RDS pero ningún sonido hasta volver a elegir el modo.
  Es un fallo de OpenWebRX+ (igual en la 1.2.134 y la 1.2.135, con y sin compresión): `Chain.replace()` se salta la conexión de la salida
  si la pieza nueva no admite el formato de entrada anterior.
- Nuevo parche de `csdr/chain/__init__.py`. Necesita reiniciar OpenWebRX.
- `pruebas/prueba_formato.py` lo comprueba sin receptores (0 de 4 casos con audio sin el arreglo, 4 de 4 con él) y
  `pruebas/prueba_fm_a_dab.py`, con emisoras: FM, DAB y FM con el mismo oyente.
- Probado en la Pi (también con 300 oyentes que se van de golpe, 0 fantasmas) y, con FM y DAB reales, en el Ubuntu.

## OpenWebRX+ 1.2.135 y arreglo de la cascada — 30-dic-2026 07:06
- Los 23 cambios guardados sirven en la 1.2.135 (Debian 12 y Ubuntu 22.04); el de `MetaPanel.js` ya lo trae el autor. El instalador ya la acepta.
- Nuevo `owrx/websocket.py`: arreglo que el autor hizo después de publicar la 1.2.135 (`fb7bad47` y `d63d2989`). Evita un error si se avisa a la
  conexión de un oyente justo cuando se está cerrando. `pruebas/prueba_carrera.py`: 343 errores en 4000 cierres sin él, 0 con él.
- Probado en la Pi (900 oyentes que se van de golpe, 0 fantasmas; 7 horas de vigilancia en reposo sin errores) y puesto en el Ubuntu.

## Marcadores verdes con nombre — 27-dic-2026 22:13
- Los marcadores verdes (plan de bandas, los que se escuchan en segundo plano) solo podían mostrar el modo, por ejemplo
  `SONDE-RS41`. Ahora admiten nombre y descripción. En `bands-r1.json`, en lugar de la frecuencia sola se pone
  `{"frequency": 402500000, "name": "AEMET Huelva RS-41", "description": "…"}`. Sin nombre, todo sigue igual.
- Cambio de dos líneas en el parche de `htdocs/openwebrx.js`; no hay que reiniciar. Una frecuencia nueva sí necesita
  reiniciar OpenWebRX para escucharse en segundo plano.
- Probado en la Pi: marcadores en verde, al pulsarlos ponen su frecuencia y su modo, y los servicios RS41 y M10 arrancan
  sin oyentes. Puesto en la Pi y en el Ubuntu.

## El globo de la sonda, siempre por encima de los aviones — 24-dic-2026 16:47
- Al pinchar el globo de una radiosonda seguía saliendo a veces la ficha de un avión cercano. En `htdocs/lib/MapMarkers.js`
  el avión se dibuja a 36 puntos, pero en Leaflet su zona de clic medía 72 y era transparente: tapaba lo que tenía al lado.
- Tres cambios en el mismo parche: la zona de clic mide lo mismo que el dibujo, las sondas van siempre por encima de los
  demás iconos y un avión casi borrado (opacidad menor de 0,1) se quita en vez de seguir recibiendo clics.
- Prueba: pinchar en el centro del globo con un avión alrededor, 8 posiciones y los dos órdenes de llegada. Antes salía el
  avión en 12 de 16; ahora sale el globo en 16 de 16 (Leaflet, Pi y Ubuntu) y en 12 de 12 con Google Maps (Pi). Visto
  también con una sonda real que tenía un avión real pegado. Puesto en la Pi y en el Ubuntu sin reiniciar.

## Aviones caducados que tapaban otros iconos del mapa — 24-dic-2026 02:00
- En el mapa, un avión caducado perdía el dibujo pero dejaba un hueco invisible que se podía pulsar: al pulsar el globo de
  una radiosonda salía la ficha de un avión de una hora antes. En `htdocs/lib/MapMarkers.js` original, `ageAll` llama a
  `this.remove(id)` dentro de `$.each`, donde `this` es el icono y no el gestor. Parche nuevo de dos líneas.
- Probado en la Pi con Leaflet y con Google Maps: el caducado se quita, el vigente sigue, uno que vuelve sale otra vez y
  la ficha abierta se cierra. En el Ubuntu se quitaron los 13 caducados reales y quedaron los 244 vigentes.
- Puesto en la Pi (01:58) y en el Ubuntu (01:59), sin reiniciar. El programa `reaplicar_ea7cl` no cambia.

## 1.6 — 23-dic-2026 11:55
- La foto de fondo que cambia con el cron ya no se pierde al actualizar OpenWebRX de día. La copia guardada era fija (la de
  noche) y volvía tras cada actualización. Orden nueva `recordar`: apt la ejecuta sola justo antes de instalar
  (`DPkg::Pre-Invoke`) y guarda la foto que esté puesta. La original del paquete nunca se guarda.
- Probado en la Pi con una reinstalación real de OpenWebRX+ 1.2.134 (sigue la foto de día) y con cuatro casos aparte: misma
  foto, foto distinta, original del paquete y sin foto. Puesto en la Pi y en el Ubuntu, donde no hizo falta reiniciar.

## OpenWebRX+ 1.2.134 y emisora de DAB — 23-dic-2026 09:07
- Los 21 cambios guardados encajan sin tocarlos en la 1.2.134 (Debian 12 y Ubuntu 22.04). El instalador ya la acepta.
- Parche nuevo de `htdocs/lib/MetaPanel.js`: en DAB, al actualizarse la lista, la página volvía sola a la primera
  emisora. Ahora se queda en la elegida. Es el mismo arreglo que el autor hizo después de la 1.2.134 (`2753bcf`).
- Probado en la Pi (22 cambios): escucha en varios modos, oyentes que entran y salen, DAB real y una noche de vigilancia
  sin errores nuevos. Puesto en la Pi (01:26) y en el Ubuntu (09:07). El programa `reaplicar_ea7cl` no cambia.

## Radiosondas RS41 desviadas de frecuencia — 21-dic-2026 17:40
- OpenWebRX+ lanza `rs41mod` sin corrección de frecuencia: con la sonda a algo más de 1 kHz del centro no salía ninguna
  trama, aunque llegara fuerte. Parche nuevo de `csdr/module/sonde.py`: se añaden `--lpIQ --ecc3 --dc`, opciones que ya
  trae el programa (`sonde-decoders` 1.8.1). Las demás sondas (DFM, M10, M20, MTS01) no cambian.
- Probado en la Pi con dos OpenWebRX+ 1.2.133 a la vez (original y arreglado) y 50 s de una sonda real con ruido añadido.
  Tramas original → arreglado: centrada 43 → 41; +850 Hz 18 → 42; −650 Hz 31 → 44; +1350 Hz 0 → 42; +2350 Hz 0 → 41;
  −1650 Hz 0 → 44. En segundo plano, +2350 Hz: 0 → 36. Ninguna posición falsa y ninguna trama en 30 minutos de solo ruido.
- Solo se ha medido con la grabación de una sonda. Gasta algo más de procesador (del 1,9 % al 2,5 % de un núcleo de la Pi).
- Puesto en la Pi (17:36) y en el Ubuntu (17:40). El programa `reaplicar_ea7cl` no cambia.

## Aviso repetido a SondeHub — 21-dic-2026 14:27
- Al decodificar una sonda, OpenWebRX+ mandaba la posición de la estación a SondeHub con cada trama (1 por segundo) en
  vez de cada 6 horas, y llenaba el registro de errores. En `owrx/reporting/sondehub.py` original falta crear el
  contador `selfSpotCounter`: fallaba justo antes de apuntar que el aviso ya se había mandado.
- Parche nuevo de `sondehub.py`: se crea ese contador (`sondehub.self_spots`). Los datos de las sondas no cambian.
- Probado en la Pi con `pruebas/prueba_sondehub.py ORIGINAL ARREGLADO` (rutas completas; no envía nada a internet):
  600 tramas con un salto de 6 horas, original 600 avisos y 600 errores; arreglado 2 avisos y 0 errores.
- Puesto en la Pi (14:25) y en el Ubuntu (14:27), donde se comprobó con una sonda real. El programa `reaplicar_ea7cl` no cambia.

## Caída al salir de Q65, FST4 o FST4W — 19-dic-2026 21:29
- OpenWebRX se caía (SEGV) y echaba a todos los oyentes cuando alguien salía de Q65 (3 WAV a la vez), FST4 o FST4W
  (2 WAV). `owrx/audio/chopper.py` original copia los datos una vez por cada WAV; si el oyente cambiaba de modo
  entre dos copias, csdr ya había borrado esa memoria.
- Parche nuevo de `chopper.py`: se guarda el lector mientras se usan sus datos y se copian una sola vez.
- Probado en la Pi con `pruebas/prueba_cambio_modos.py` (6 oyentes): original, 3 caídas de 3 a los 16-30 cambios de
  modo; arreglado, 1800 cambios sin caer. `pruebas/prueba_wav.py`: los 3 WAV de Q65 idénticos al audio de entrada.
- Puesto en la Pi (21:11) y en el Ubuntu (21:29, 90 cambios con un oyente). El programa `reaplicar_ea7cl` no cambia.

## arreglo_cierre unificado — 08-dic-2026 18:45
- El arreglo de los oyentes fantasma estaba puesto por dos herramientas: la orden `/usr/local/sbin/arreglo_cierre`
  y el parche de `connection.py` de reaplicar. Ahora solo lo pone reaplicar; la orden se movió a la papelera en
  la Pi y el Ubuntu, y la carpeta `arreglo_cierre/` pasa aquí (`pruebas/` y la explicación en el README).
- En `connection.py` el arreglo estaba una sola vez (una `_cerrarConexion`): no había código repetido.
- Probado en la Pi: `connection.py` original del paquete → `aplicar` → idéntico al de antes, OpenWebRX en marcha y
  `prueba_fantasmas.py 8074 80 12` sin fantasmas. Parche de `connection.py` idéntico en la Pi y el Ubuntu.

## Limpieza — 08-dic-2026 18:31
- Quitados `cambios-1.2.130/` y `cambios-1.2.132/`: la Pi y el Ubuntu están en la 1.2.133 y 8 de esos parches eran
  idénticos a los de la 1.2.133. Siguen en el historial (etiqueta `reaplicar_ea7cl-v1.5`).
- El instalador usa solo los de la 1.2.133 y ya no deja `/usr/local/share/reaplicar-ea7cl.anterior-*` (había 3
  en el Ubuntu y 1 en la Pi): lo anterior queda solo en `/var/backups/reaplicar-ea7cl/instalador-FECHA/`.
- Probado en la Pi en carpetas de prueba, dos instalaciones seguidas: 18 parches, «todo puesto», sin carpetas sobrantes.
- El programa `reaplicar_ea7cl` instalado no cambia.

## Cambios guardados 1.2.133 — 08-dic-2026 18:12
- `policy.html`: el enlace «Reconectar» abre ahora el doble receptor (`…:8443/?dual`). Se cambió a mano en el
  Ubuntu y `estado` daba «NO ENCAJA» porque el parche guardado aún llevaba el enlace antiguo (no era un cambio de
  OpenWebRX). Parche rehecho y la misma página puesta en la Pi. Probado en los dos poniendo la página original del
  paquete y lanzando `aplicar`: se repone igual y sin reiniciar OpenWebRX. Copias en
  `/var/backups/reaplicar-ea7cl/policy-20261208-*`.

## v1.5 — 08-dic-2026
- La foto de fondo (y cualquier copia completa) solo se vuelve a poner si `apt` dejó la **original del paquete**
  (se compara con `/var/lib/dpkg/info/openwebrx.md5sums`). Otra versión propia, como la foto de día del cron, se
  respeta. Antes, cualquier `apt` de día ponía la foto de noche.
- OpenWebRX solo se reinicia si se volvió a poner algo de Python. Los archivos de `htdocs/` (fotos, css, js, html)
  OpenWebRX los lee del disco en cada visita. Antes, el 07-12 y el 08-12 a las 13:10, se reinició (15 s sin servicio)
  solo por la foto.
- Probado en la Pi con 4 casos (foto guardada, otra foto propia, foto original del paquete, parche de Python quitado)
  y con un `apt-get install --reinstall` real: OpenWebRX no se reinicia y la foto no cambia. Lo mismo en el Ubuntu
  (08-12-2026 13:30, mismo proceso de OpenWebRX antes y después). Instalado en la Pi y en el Ubuntu; la 1.4 está
  guardada en `/var/backups/reaplicar-ea7cl/1.4/`.

## v1.4 — 08-dic-2026
- Se quita `foto_fondo_ea7cl` (de la v1.3). En su lugar, la actualización automática de Ubuntu (que lanza
  reaplicar) pasa a las 04:00 y la descarga a las 03:00, antes del apagado de las 04:50 (`apt-hora/`). El cron
  de la foto vuelve al `cp` de siempre y la foto de día ya no se pisa.
- Instalado en el Ubuntu el 08-12-2026 (copias en `/var/backups/foto-fondo/`).

## v1.3 — 08-dic-2026
- Nuevo `foto_fondo_ea7cl`: el cron lo usa para poner la foto de fondo de día y de noche. Copia la foto en
  OpenWebRX y en la copia guardada de reaplicar_ea7cl. Con un `cp` normal, la actualización de `apt` de la
  mañana volvía a poner la foto vieja. El instalador lo pone en `/usr/local/sbin/`.
- Instalado en el Ubuntu el 08-12-2026 (crontab de antes en `/var/backups/foto-fondo/`).

## v1.2 — 06-dic-2026
- Cambios guardados de OpenWebRX+ **1.2.133** (`cambios-1.2.133/`: 18 parches y el fondo); los 18 encajan
  en un 1.2.133 limpio. El instalador los usa en la 1.2.133 y siguientes.
- Nuevos textos en español: «Búfer de audio» (lleno/vacío), «Batería/Cargando», flechas «Bajar/Subir
  sintonía» y botón «Archivos».
- Se guardan también `robots.txt` y el arreglo_cierre de `connection.py`, que no tienen aviso de apt propio.
- No se guardan los trozos de tetra-mejorado ni de la lista de oyentes: tienen su propio aviso de apt.


## v1.1 — 30-nov-2026
- Cambios guardados de OpenWebRX+ **1.2.132** (`cambios-1.2.132/`: 17 parches y el fondo). El de
  `direwolf.py` ya no hace falta: la 1.2.132 lo trae de serie. Los 17 encajan en una 1.2.132 limpia.
- El instalador elige solo los cambios de la 1.2.130 o de la 1.2.132 según la versión instalada.
- `guardar` omite también los trozos de tetra-mejorado.


## v1.0 — 21-nov-2026
- `guardar`, `estado` y `aplicar`. Tras cada `apt`, pone los cambios propios que falten y reinicia OpenWebRX.
- Omite los trozos de fm-calidad, am-calidad y owrx-estereo, que tienen su propio aviso de apt.
- Cambios guardados de OpenWebRX+ 1.2.130 (18 parches y el fondo) y `sessionstats.py`.
- Instalado en el servidor el 21-11-2026. Subido a GitHub el 22-11-2026 con instalador y desinstalador.
