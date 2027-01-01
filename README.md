# openwebrx-plugins-ea7cl

Desarrollos para el receptor OpenWebRX+ de EA7CL (Málaga). Cada desarrollo va en su carpeta.

| Carpeta | Qué es | Versión |
|---|---|---|
| [`autozoom/`](autozoom/) | Zoom automático del waterfall centrado en la frecuencia sintonizada, con botón AZ. | ver [CHANGELOG](autozoom/CHANGELOG.md) |
| [`botones_ea7cl/`](botones_ea7cl/) | Aspecto común, estilo LED, para todos los botones de la columna de plugins (AZ, DOP, LST…). | ver [CHANGELOG](botones_ea7cl/CHANGELOG.md) |
| [`listeners/`](listeners/) | LST: oyentes en directo (plugin de 0xAF) con las modificaciones EA7CL. | ver [CHANGELOG](listeners/CHANGELOG.md) |
| [`contador/`](contador/) | Contador de visitas propio (visitas, únicos y países) en la cabecera, sin servicios externos. Instalación genérica para cualquier OpenWebRX+ en su [README](contador/README.md). | ver [CHANGELOG](contador/CHANGELOG.md) |
| [`scan_recordado/`](scan_recordado/) | Todo el SCAN de memorias: botón MEM (cada oyente elige qué memorias ve y cuáles entran en el SCAN, y se recuerda al volver a abrir el SDR) y pausa de 5 s en cada memoria con señal (antes `scan_pausa_ea7cl/`). | ver [CHANGELOG](scan_recordado/CHANGELOG.md) |
| [`meshtastic_narrow/`](meshtastic_narrow/) | Modo Meshtastic Narrow (62,5 kHz, SF7-9) para la red SFNarrow de 869,618 MHz, junto al Meshtastic normal: mensajes en su panel y nodos en el mapa. | ver [CHANGELOG](meshtastic_narrow/CHANGELOG.md) |
| [`rig_skin_es/`](rig_skin_es/) | Traduce al español los textos de rig_skin. | ver [CHANGELOG](rig_skin_es/CHANGELOG.md) |
| [`idioma_ea7cl/`](idioma_ea7cl/) | Web del receptor siempre en español, con botón ES (bandera de España) / EN (bandera del Reino Unido) detrás de «Ajustes» para verla en inglés. | ver [CHANGELOG](idioma_ea7cl/CHANGELOG.md) |
| [`rig_colores_ea7cl/`](rig_colores_ea7cl/) | Colores y tamaños de letra propios del aspecto rig_skin. | ver [CHANGELOG](rig_colores_ea7cl/CHANGELOG.md) |
| [`rig_volumen_ea7cl/`](rig_volumen_ea7cl/) | Todo el volumen del receptor: barra VOL y balance BAL en el frontal de rig_skin, MUTE sin mover las barras y rueda del ratón. | ver [CHANGELOG](rig_volumen_ea7cl/CHANGELOG.md) |
| [`rig_fil_ea7cl/`](rig_fil_ea7cl/) | Letrero FIL con desplegable (N/M/W, anchos fijos por modo, restaurar filtro) e IF SHIFT (mueve el filtro sin cambiar el ancho) en lugar de TS. | ver [CHANGELOG](rig_fil_ea7cl/CHANGELOG.md) |
| [`sql_arranque_ea7cl/`](sql_arranque_ea7cl/) | Sin soplido de ruido al abrir la página o cambiar de modo con el SQL puesto. | ver [CHANGELOG](sql_arranque_ea7cl/CHANGELOG.md) |
| [`sin_logo_ea7cl/`](sin_logo_ea7cl/) | Quita el logo «OpenWebRX» de la cabecera para que quepan la bandera y el título; vuelve con `?logo`. | ver [CHANGELOG](sin_logo_ea7cl/CHANGELOG.md) |
| [`radar_sondas_ea7cl/`](radar_sondas_ea7cl/) | Radar de radiosondas junto al zoom en los modos Sonde: mapa, anillos, rastro, distancia, rumbo y altura. | ver [CHANGELOG](radar_sondas_ea7cl/CHANGELOG.md) |
| [`sondas_oeste_ea7cl/`](sondas_oeste_ea7cl/) | Aviso de la radiosonda de Huelva en el perfil RadioSonda: hora de la próxima, si está en el aire y a qué distancia; al pulsarlo la sintoniza. | ver [CHANGELOG](sondas_oeste_ea7cl/CHANGELOG.md) |
| [`compact_analog_modes/`](compact_analog_modes/) | Modos en un botón VOZ con desplegable (plugin de 0xAF) con el arreglo EA7CL: vuelve a compactarlos al reconectar, sin «estirón» del panel. | ver [CHANGELOG](compact_analog_modes/CHANGELOG.md) |
| [`rig_dx_spotter/`](rig_dx_spotter/) | Mejoras de la ventana DX CLUSTER: quién anuncia, filtro Europa, banda, comentarios y colores por modo. | ver [CHANGELOG](rig_dx_spotter/CHANGELOG.md) |
| [`doppler_autostart/`](doppler_autostart/) | Doppler automático: elegir un satélite en SAT, en la pantalla de pases del panel o en DOP lo sintoniza y lo sigue; botón DOP encendido; TRACK sin enganches. | ver [CHANGELOG](doppler_autostart/CHANGELOG.md) |
| [`doble_receptor/`](doble_receptor/) | Doble receptor MAIN / SUB en pantalla dividida, sobre el mismo SDR. Con modos: solo con enlace `?dual` (el instalado), para todos o apagado. | ver [CHANGELOG](doble_receptor/CHANGELOG.md) |
| [`rig_skin/`](rig_skin/) | rig_skin 0.10.23 (de George Anestopoulos, aganet) con los parches EA7CL, y sus scripts de actualización y parcheo. | 0.10.23 |
| [`audio_dsp/`](audio_dsp/) | Analizador de espectro de audio, ecualizador paramétrico y filtros, con el botón IA (reducción de ruido con la red neuronal RNNoise; necesita https). | ver [CHANGELOG](audio_dsp/CHANGELOG.md) |
| [`servidor/`](servidor/) | `init.js` del servidor y scripts del sistema (dablin, filtro_detector, bloquear_redes). | — |
| [`rig_zoom/`](rig_zoom/) | Escala del panel de rig_skin (ahora no se carga). | ver [CHANGELOG](rig_zoom/CHANGELOG.md) |
| [`profile_jump/`](profile_jump/) | Cambia al perfil que cubre la frecuencia pedida (DX cluster, MEM…), con su generador de `profiles.json`. | ver [CHANGELOG](profile_jump/CHANGELOG.md) |
| [`dw_perfiles_ea7cl/`](dw_perfiles_ea7cl/) | Tecla DW de rig_skin entre perfiles: vigila el otro VFO aunque esté en otro SDR y salta a su perfil cuando hay señal (también en DUAL). Cada VFO recuerda su SQL, sin llevárselo a otros perfiles. | ver [CHANGELOG](dw_perfiles_ea7cl/CHANGELOG.md) |
| [`perfil_recordado/`](perfil_recordado/) | Cada navegador vuelve a su último perfil, frecuencia y modo, también tras un corte. | ver [CHANGELOG](perfil_recordado/CHANGELOG.md) |
| [`smeter_bandas/`](smeter_bandas/) | Corrige la lectura del S-meter en perfiles que marcan de más (27, 28, 50 MHz…). | ver [CHANGELOG](smeter_bandas/CHANGELOG.md) |
| [`meteo_letrero/`](meteo_letrero/) | Letrero con el tiempo de la estación Davis, con su tarea de cada minuto. | ver [CHANGELOG](meteo_letrero/CHANGELOG.md) |
| [`weewx_mapa_ea7cl/`](weewx_mapa_ea7cl/) | Icono de la estación meteorológica en el mapa, con una ventana con todos los datos de weewx. | ver [CHANGELOG](weewx_mapa_ea7cl/CHANGELOG.md) |
| [`mi_ip/`](mi_ip/) | Tarjeta en la cabecera con la IP, país, ciudad, navegador e idioma del oyente. | ver [CHANGELOG](mi_ip/CHANGELOG.md) |
| [`banderas_emoji/`](banderas_emoji/) | Banderas emoji en Chrome y Edge de Windows. | ver [CHANGELOG](banderas_emoji/CHANGELOG.md) |
| [`cabecera_info_ea7cl/`](cabecera_info_ea7cl/) | Pestaña «▼ Info» / «▲ Cerrar» para desplegar la cabecera (antes, una flechita de 12 px). **En prueba, no instalado.** | ver [CHANGELOG](cabecera_info_ea7cl/CHANGELOG.md) |
| [`anti_iframe/`](anti_iframe/) | Aviso si otra web muestra el receptor incrustado sin permiso. | ver [CHANGELOG](anti_iframe/CHANGELOG.md) |
| [`https/`](https/) | El receptor también por https en el puerto 8443 (certificado gratuito de Let's Encrypt que se renueva solo); el 8073 sigue igual. | — |
| [`copia_owrx/`](copia_owrx/) | Copia completa de lo personalizado y actualización de OpenWebRX+ que lo conserva. Instrucciones en [LEEME.txt](copia_owrx/LEEME.txt). | — |
| [`ubuntu_pro/`](ubuntu_pro/) | Ubuntu Pro gratuito (solo esm-infra: parches de nginx, ssh, openssl y núcleo hasta 2032) con copia previa y vuelta atrás: `guardar-copia.sh`, `activar-pro.sh` y `volver-atras.sh`. El token no se guarda en ningún sitio. | ver [CHANGELOG](ubuntu_pro/CHANGELOG.md) |
| [`copia_semanal/`](copia_semanal/) | Copia semanal completa en un solo archivo instalable sin internet (programas, configuración, complementos y https), en tres discos. | ver [CHANGELOG](copia_semanal/CHANGELOG.md) |
| [`copia_diaria/`](copia_diaria/) | Copia diaria ligera del servidor a un PC con Windows, en un archivo que lo reinstala (con internet). | ver [CHANGELOG](copia_diaria/CHANGELOG.md) |
| [`avisos_telegram_ea7cl/`](avisos_telegram_ea7cl/) | Avisos del servidor a Telegram y al chat de la web por MQTT local: chat, oyentes y resumen del día en privado; arranques, emergencias aéreas, barcos, vuelos por ruta, aviones por dueño y Meshtastic en el grupo o en la web. Las IP nunca van al grupo. La clave del bot solo la escribe el dueño con `sudo avisos-telegram-configurar`. | ver [CHANGELOG](avisos_telegram_ea7cl/CHANGELOG.md) |
| [`estereo_fm/`](estereo_fm/) | FM comercial, DAB+ y DRM en estéreo real (en 1.2.130+ con el modo BCFM y el estéreo propio de OpenWebRX; DRM también arregla el fallo de la 1.2.131), botón ESTÉREO/MONO y medidores L/R en MODOS. Se vuelve a poner solo tras actualizar con apt. | ver [CHANGELOG](estereo_fm/CHANGELOG.md) |
| [`fm_calidad/`](fm_calidad/) | FM de V-UHF con mejor sonido: la FM estrecha se demodula a 48 kHz (no a 12), con filtro de ±6 kHz por defecto y sin la distorsión del AGC. Mismo ancho de banda de red. Se vuelve a poner sola tras actualizar con apt. | ver [CHANGELOG](fm_calidad/CHANGELOG.md) |
| [`am_calidad/`](am_calidad/) | AM con mejor sonido: AGC por portadora sin golpe al abrir el squelch, paso alto de 250 Hz y paso bajo según la banda (3,5 kHz en Airband), limitador blando. La SAM no se toca. Se vuelve a poner sola tras actualizar con apt. | ver [CHANGELOG](am_calidad/CHANGELOG.md) |
| [`arreglo_modo_digital/`](arreglo_modo_digital/) | Evita el error «unsupported demodulator» al abrir un perfil cuya modulación inicial es digital (FT8, ADS-B, AIS…). | ver [CHANGELOG](arreglo_modo_digital/CHANGELOG.md) |
| [`csdr_arreglo/`](csdr_arreglo/) | Evita un cuelgue de csdr al parar la cascada que dejaba oyentes fantasma. Librería aparte, sin tocar el paquete. | — |
| [`reaplicar_ea7cl/`](reaplicar_ea7cl/) | Guarda los cambios propios en archivos del paquete OpenWebRX+ (traducciones, estilos, index.html, cabecera…) y los vuelve a poner solo tras cada `apt`. Trae 27 cambios, válidos en la 1.2.133, la 1.2.134 y la 1.2.135, entre ellos el que decodifica las radiosondas RS41 aunque estén desviadas de frecuencia (`sonde.py`), el del aviso repetido a SondeHub (`sondehub.py`), el de los aviones que tapaban el globo de las sondas y otros iconos del mapa (`MapMarkers.js`), el arreglo de la caída al salir de Q65, FST4 o FST4W (`chopper.py`) y el de los oyentes fantasma (antes `arreglo_cierre/`), con sus pruebas. El último pone los sensores ISM en unidades métricas (`toolbox.py`). | ver [CHANGELOG](reaplicar_ea7cl/CHANGELOG.md) |
| [`tetra_mejorado/`](tetra_mejorado/) | Modo TETRA: panel con TS1-TS4 (antes salía el tipo de trama y nunca TS0), datos de la red siempre, cifrado, GSSI/SSI reales y última voz. Necesita `tetrarx` (`dxlaprs-tetra`). Se vuelve a poner solo tras actualizar con apt. | ver [CHANGELOG](tetra_mejorado/CHANGELOG.md) |

Cada carpeta tiene su **instalador**, su **explicación** (README) y su **desinstalador**. Los desinstaladores
no borran nada: guardan `init.js` y el plugin en `/home/ea7cl/desinstalado-<plugin>-FECHA` y al terminar
dicen la orden para volver a ponerlo.

Las versiones estables se marcan con etiquetas `<carpeta>-vX.Y` (por ejemplo `autozoom-v1.0`).

`servir.ps1` sirve el repositorio en http://localhost:8765/ para abrir las simulaciones
(`powershell -ExecutionPolicy Bypass -File servir.ps1`).
