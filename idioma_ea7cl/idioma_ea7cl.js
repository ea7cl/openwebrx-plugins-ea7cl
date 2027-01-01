/*
 * idioma_ea7cl - plugin local de EA7CL para OpenWebRX+
 *
 * La web sale SIEMPRE en español. Un botón pequeño (EN/ES) la pasa al inglés
 * original y la devuelve al español. Cada oyente tiene su elección, guardada
 * en su navegador (clave ea7_idioma).
 *
 * Cómo funciona: no toca los archivos de OpenWebRX. Mira los textos que se
 * muestran en pantalla y los cambia por su traducción:
 *  - en español: traduce lo que aún sale en inglés (audio DSP, atajos de
 *    teclado, editor de marcadores, Doppler, tablas de los modos digitales...)
 *    y pule las traducciones a medias que ya había en las páginas;
 *  - en inglés: deshace las traducciones de las páginas (index.html,
 *    openwebrx.js, ProgressBar.js...) y las de rig_skin_es, y desactiva
 *    rig_skin_es mientras dure.
 *    Lo que los plugins escriben en español está en SOLO_EN, REGLAS_SOLO_EN y
 *    TROZOS_EN: se pasa al inglés y se recupera tal cual al volver.
 * Solo cambia un texto si coincide entero con la lista: los nombres de los
 * marcadores, perfiles, spots del DX o mensajes del chat no se tocan. Lo que
 * se dibuja dentro de un gráfico (cascada, medidores) no se puede traducir.
 *
 * Posición del botón: BOTON = 'columna' (con LST, DOP...) o 'arriba' (esquina
 * superior derecha). Para probar sin cambiar el archivo: ?boton=arriba en la
 * dirección de la página.
 */
Plugins.idioma_ea7cl = Plugins.idioma_ea7cl || {};
Plugins.idioma_ea7cl._version = 0.8;
Plugins.idioma_ea7cl.no_css = true;
Plugins.idioma_ea7cl.BOTON = 'arriba';   // elegido por EA7CL el 08-12-2026

Plugins.idioma_ea7cl.EXCLUIR = '#openwebrx-bookmarks-container, #openwebrx-sdr-profiles-listbox, script, style, textarea';

// [inglés original, español] y, detrás, otras formas en español que hay hoy
// en las páginas y que se cambian por la buena.
Plugins.idioma_ea7cl.PARES = [
	// cabecera y ventanas de OpenWebRX
	['Visit the OpenWebRX homepage', 'Visite la página de inicio de OpenWebRX'],
	['Help', 'Ayuda'],
	['Status', 'Estado'],
	['Files', 'Archivos'],
	['Settings', 'Ajustes'],
	['Donate', 'Donar'],
	['Modes', 'Modos'],
	['Controls', 'Controles'],
	['Display', 'Pantalla'],
	['OpenWebRX+ message log', 'Conexiones + Chat'],
	['Author:', 'Autor:'],
	['documentation', 'documentación'],
	['OpenWebRX+ documentation', 'documentación'],
	['support', 'soporte'],
	['and', 'y'],
	['Send', 'Enviar'],
	['Name', 'Nombre'],
	['Message', 'Mensaje'],
	['Tune down', 'Bajar sintonía'],
	['Tune up', 'Subir sintonía'],
	['Add bookmark...', 'Añadir marcador...'],
	['Mute on/off', 'Silenciar: activar o desactivar', 'Silencio on/off'],
	['Volume', 'Volumen'],
	['Tuning step', 'Paso de sintonía', 'Paso de sintonia'],
	['Auto-set squelch level (right-click for scanner)', 'Ajustar el silenciador solo (clic derecho: escáner)', 'Nivel Auto-squelch (clic derecho para escáner)'],
	['Auto-adjust waterfall colors (right-click for continuous)', 'Ajustar los colores de la cascada (clic derecho: siempre)', 'Auto-ajuste colores cascada (clic derecho para continuo)'],
	['Noise reduction on/off', 'Reducción de ruido: activar o desactivar', 'Reducción de ruido on/off'],
	['Noise reduction level', 'Nivel de reducción de ruido', 'Nivel reducción ruido'],
	['Set waterfall colors to default', 'Colores de la cascada por defecto', 'Establecer colores cascada por defecto'],
	['Reset theme', 'Tema por defecto', 'Reset tema'],
	['Theme', 'Tema'],
	['Default', 'Por defecto'],
	['Gray', 'Gris'],
	['Brown', 'Marrón', 'Marron'],
	['Red', 'Rojo'],
	['Green', 'Verde'],
	['Khaki', 'Caqui'],
	['Blue', 'Azul'],
	['Navy', 'Azul marino'],
	['Black', 'Negro'],
	['Night', 'Noche'],
	['Toggle opacity bump', 'Activar o desactivar el aumento de opacidad'],
	['Opacity', 'Opacidad'],
	['Reset waterfall theme', 'Colores de cascada por defecto', 'Reset waterfall tema'],
	['Waterfall theme', 'Colores de la cascada', 'Waterfall tema'],
	['Draw white frame around panels', 'Marco blanco alrededor de los paneles', 'Dibuja marco blanco en paneles'],
	['Hold mouse wheel down to tune', 'Sintonizar con la rueda del ratón pulsada', 'Mueva la rueda mouse para zoom'],
	['Show pointer frequency', 'Mostrar la frecuencia del puntero', 'Mostrar frecuencia del puntero'],
	['Show band plan ribbon', 'Mostrar la cinta del plan de bandas', 'Mostrar plan de banda en la cinta'],
	['Zoom in one step', 'Ampliar un paso', 'Ampliar en un paso'],
	['Zoom out one step', 'Alejar un paso'],
	['Zoom in totally', 'Ampliar del todo', 'Ampliar totalmente'],
	['Zoom out totally', 'Alejar del todo', 'Alejar totalmente'],
	['Toggle spectrum display', 'Mostrar u ocultar el espectro', 'Alternar visualización de espectro'],
	['Record audio', 'Grabar audio'],
	['This receiver is currently unavailable due to technical issues.', 'Este receptor no está disponible ahora por problemas técnicos.', 'Este receptor no está disponible actualmente debido a problemas técnicos.'],
	['Start OpenWebRX+', 'Pulsar para comenzar OpenWebRX+ EA7CL'],
	['Error Message:', 'Mensaje de error:'],
	['Loading...', 'Cargando...'],
	['Clear', 'Borrar'],
	['Close', 'Cerrar'],
	['Search', 'Buscar'],
	['Cancel', 'Cancelar'],
	['Save', 'Guardar'],

	// editor y buscador de marcadores
	['Edit Bookmark', 'Editar marcador', 'Editar Marcador'],
	['Search Bookmarks', 'Buscar marcadores', 'Buscar Marcador'],
	['Name:', 'Nombre:'],
	['Frequency:', 'Frecuencia:'],
	['Modulation:', 'Modulación:'],
	['Underlying:', 'Modo base:'],
	['None', 'Ninguno'],
	['Description:', 'Descripción:'],
	['Scannable', 'Se explora'],

	// tablas de los modos digitales
	['UTC', 'UTC'],
	['Freq', 'Frec.'],
	['Callsign', 'Indicativo'],
	['Coord', 'Coord.'],
	['Comment', 'Comentario'],
	['Address', 'Dirección'],
	['Mode', 'Modo'],
	['Time', 'Hora'],
	['Flight', 'Vuelo'],
	['Aircraft', 'Aeronave'],
	['Data', 'Datos'],
	['Alt (ft)', 'Alt. (ft)'],
	['Speed (kt)', 'Vel. (kt)'],
	['Signal', 'Señal'],
	['Device', 'Equipo'],
	['From', 'De'],
	['Text', 'Texto'],
	['Timeslot 1', 'Intervalo 1'],
	['Timeslot 2', 'Intervalo 2'],
	['DAB Programme:', 'Programa DAB:'],
	['IF Level', 'Nivel FI'],
	['Bandwidth', 'Ancho de banda'],
	['Interleave', 'Entrelazado'],
	['Protection', 'Protección'],
	['Guide', 'Guía'],
	['Frame', 'Trama'],
	['Slideshow', 'Diapositivas'],
	['Dist', 'Dist.'],

	// atajos de teclado (tecla ?)
	['Keyboard Shortcuts', 'Atajos de teclado'],
	['Hide this help panel by pressing', 'Para ocultar esta ayuda, pulsa'],
	['select modulation', 'elegir modulación'],
	['zoom waterfall', 'zoom de la cascada'],
	['tune frequency', 'sintonizar'],
	['mute/unmute sound', 'silenciar / activar el sonido'],
	['change volume', 'cambiar el volumen'],
	['change tuning step', 'cambiar el paso de sintonía'],
	['toggle receiver panel', 'mostrar u ocultar el panel del receptor'],
	['adjust bandpass width', 'ancho del filtro'],
	['adjust bandpass offset', 'desplazar el filtro'],
	['toggle noise reduction', 'reducción de ruido sí / no'],
	['adjust waterfall min level', 'nivel mínimo de la cascada'],
	['adjust waterfall max level', 'nivel máximo de la cascada'],
	['auto-set colors once', 'ajustar los colores una vez'],
	['auto-set colors', 'ajustar los colores siempre'],
	['set default colors', 'colores por defecto'],
	['auto-set squelch', 'ajustar el silenciador solo'],
	['change squelch level', 'nivel del silenciador'],
	['disable squelch', 'quitar el silenciador'],
	['toggle scanner', 'escáner sí / no'],
	['tune by squelch', 'sintonizar con el silenciador'],
	['toggle log/chat', 'mostrar u ocultar conexiones y chat'],
	['toggle recorder', 'grabar sí / no'],
	['toggle spectrum', 'mostrar u ocultar el espectro'],
	['toggle bandplan', 'mostrar u ocultar el plan de bandas'],
	['open map', 'abrir el mapa'],
	['open files browser', 'abrir los archivos'],
	['open documentation', 'abrir la documentación'],
	['select profile', 'elegir perfil'],
	['input frequency', 'escribir la frecuencia'],
	['search bookmarks', 'buscar marcadores'],
	['clear bandpass settings', 'filtro por defecto'],
	['side-step current profile', 'pasar al perfil de al lado'],
	['Space', 'Espacio'],
	['␣ Space', '␣ Espacio'],
	['Enter', 'Intro'],
	['↵ Enter', '↵ Intro'],
	['Shift', 'Mayús'],
	['⇧ Shift', '⇧ Mayús'],
	['comma', 'coma'],
	['dot', 'punto'],
	['⇞ PgUp', '⇞ RePág'],
	['⇟ PgDn', '⇟ AvPág'],

	// Doppler (buscador de satélites)
	['Satellite Finder (up to 2 hours)', 'Buscador de satélites (próximas 2 horas)'],
	['Sat ID', 'ID del satélite'],
	['Select satellite', 'Elegir satélite'],
	['TRACK', 'SEGUIR'],
	['-- Select group --', '-- Elegir grupo --'],
	['Space Stations', 'Estaciones espaciales'],
	['Amateur Radio', 'Radioaficionados'],
	['Weather', 'Meteorológicos'],
	['Above', 'Por encima de'],
	['Find satellites above X degrees elevation', 'Buscar satélites por encima de X grados de elevación'],
	['Refresh every 5sec', 'Actualizar cada 5 s'],
	['Special', 'Especiales'],
	['Comms', 'Comunicaciones'],
	['Nav', 'Navegación'],
	['Science', 'Ciencia'],
	['Misc', 'Varios'],

	// Audio DSP
	['Audio DSP — click to open', 'Audio DSP: clic para abrir'],
	['DSP status', 'Estado del DSP'],
	['Noise Reduction / Blanker', 'Reducción de ruido / supresor'],
	['Adaptive filter', 'Filtro adaptativo'],
	['HP/LP/Notch/Peak', 'Paso alto / bajo / notch / pico'],
	['Graphic EQ', 'Ecualizador gráfico'],
	['Compressor', 'Compresor'],
	['Binaural FX', 'Efecto binaural'],
	['Peak hold (freeze maxima)', 'Retener picos (congelar máximos)'],
	['Audio waterfall', 'Cascada de audio'],
	['Toggle spectrum on/off', 'Mostrar u ocultar el espectro'],
	['Master on/off for the whole DSP chain. When off, audio passes through untouched.', 'Interruptor general de todo el DSP. Apagado, el audio pasa sin tocar.'],
	['Automatically apply the matching preset when the demodulator mode changes', 'Poner solo el preajuste que toca al cambiar de modo'],
	['bypass', 'sin efecto'],
	['DSP ENGINE', 'MOTOR DSP'],
	['AUTO PRESET', 'PREAJUSTE AUTO'],
	['FILTERS', 'FILTROS'],
	['Noise Reduction', 'Reducción de ruido'],
	['Ephraim-Malah spectral NR: removes steady hiss/background while preserving voice. Press LEARN during a pause.', 'Reducción de ruido espectral Ephraim-Malah: quita el soplido de fondo y respeta la voz. Pulsa APRENDER en una pausa.'],
	['LEARN', 'APRENDER'],
	['Re-learn noise profile: press during a pause with noise only', 'Volver a aprender el ruido: pulsar en una pausa con solo ruido'],
	['Level', 'Nivel'],
	['Highpass', 'Paso alto'],
	['Cuts low frequencies below the cutoff. Removes rumble, hum and mains noise.', 'Corta los graves por debajo del corte. Quita retumbe, zumbido y ruido de red.'],
	['Lowpass', 'Paso bajo'],
	['Cuts high frequencies above the cutoff. Removes hiss and high-pitched noise.', 'Corta los agudos por encima del corte. Quita el soplido y los ruidos agudos.'],
	['Notch Filter', 'Filtro notch'],
	['Removes one narrow frequency. Use AUTO to auto-track a heterodyne/carrier. Or click on the spectrum.', 'Quita una frecuencia estrecha. Con AUTO sigue solo un pitido o portadora. También con clic en el espectro.'],
	['Auto-detect carrier and move notch onto it', 'Buscar la portadora y poner el notch encima'],
	['Peaking EQ', 'Realce'],
	['Boosts or cuts a band. Positive gain emphasises voice presence. Shift+click the spectrum to place it.', 'Sube o baja una banda. Con ganancia positiva la voz se oye más presente. Mayús+clic en el espectro para colocarlo.'],
	['Gain', 'Ganancia'],
	['Compressor / AGC', 'Compresor / CAG'],
	['Levels loud and soft passages. Thr = where it starts, Ratio = how hard. Watch the GR meter.', 'Iguala lo fuerte y lo flojo. Umbral = dónde empieza, Relación = cuánto aprieta. Mira el medidor GR.'],
	['Thr', 'Umbral'],
	['Ratio', 'Relación'],
	['Limiter engaging — reduce EQ gain if always lit', 'Limitador actuando: baja la ganancia del ecualizador si siempre está encendido'],
	['Adaptive Filter', 'Filtro adaptativo'],
	['LMS adaptive DSP. NOTCH removes ALL carriers/tones at once. PEAK extracts a weak tone (CW) from noise. Speed sets adaptation rate.', 'DSP adaptativo LMS. NOTCH quita todas las portadoras y tonos a la vez. PICO saca un tono débil (CW) del ruido. Velocidad = rapidez de ajuste.'],
	['Remove all carriers/tones (auto-notch)', 'Quitar todas las portadoras y tonos (notch automático)'],
	['PEAK', 'PICO'],
	['Extract tone from noise (auto-peak)', 'Sacar el tono del ruido (pico automático)'],
	['Speed', 'Velocidad'],
	['Graphic EQ — 10 band', 'Ecualizador gráfico de 10 bandas'],
	['10-band tone shaping, 100 Hz to 4.5 kHz, +/-12 dB each. FLAT resets all bands.', '10 bandas de 100 Hz a 4,5 kHz, ±12 dB cada una. PLANO las pone todas a 0.'],
	['FLAT', 'PLANO'],
	['Reset all bands to 0 dB', 'Poner todas las bandas a 0 dB'],
	['Noise Blanker', 'Supresor de ruido'],
	['Removes short impulse noise (ignition, static crashes, power-line clicks). Lower threshold = more aggressive.', 'Quita los chasquidos cortos (encendidos, descargas, clics de la red). Umbral más bajo = actúa más.'],
	['Thresh', 'Umbral'],
	['Binaural Stereo', 'Estéreo binaural'],
	['Pseudo-stereo for headphones: adds spaciousness and reduces listening fatigue. Width sets the effect.', 'Falso estéreo para auriculares: da amplitud y cansa menos. Anchura = cuánto efecto.'],
	['Width', 'Anchura'],
	['☍ SSB Voice', '☍ Voz BLU'],
	['♨ AM Broadcast', '♨ Radiodifusión AM'],
	['⚫ CW/Narrow', '⚫ CW / estrecho'],
	['↺ Reset', '↺ Por defecto'],
	['AudioWorklet not supported', 'Este navegador no tiene AudioWorklet'],

	// propagación de rig_skin (llevan «1/3 » delante; ver REGLAS)
	['BAND CONDITIONS - est. from NOAA SWPC', 'CONDICIONES DE BANDA - est. de NOAA SWPC'],
	['NCDXF/IARU BEACONS - click to listen', 'BALIZAS NCDXF/IARU - clic para escuchar'],
	['MUF MAP - prop.kc2g.com', 'MAPA MUF - prop.kc2g.com'],
	['GOOD', 'BUENA'],
	['FAIR', 'REGULAR'],
	['POOR', 'MALA'],

	// textos propios de los plugins de EA7CL, solo para el modo inglés
	['Connections + Chat', 'Conexiones + Chat'],
	['Visits', 'Visitas'],
	['local time', 'hora local'],
	['VOICE', 'VOZ'],
	['IF SHIFT: moves the filter without changing its width. Click to change it', 'IF SHIFT: desplaza el filtro sin cambiar el ancho. Clic para cambiarlo'],
	['Volume (also with the mouse wheel)', 'Volumen (también con la rueda del ratón)'],
	['Memories', 'Memorias'],
	['Memories: choose which ones you see and which ones go into the SCAN (remembered in this browser)', 'Memorias: elige cuáles ves y cuáles entran en el SCAN (se recuerda en este navegador)'],
	['Show all', 'Ver todas'],
	['Scan all', 'Scan todas'],
	['Scan none', 'Scan ninguna'],
	['Restore', 'Restaurar'],
	['Back to how the receiver sends them', 'Volver a como vienen del receptor'],
	['Click a name to tune it. Saved only in this browser.', 'Pulsa un nombre para sintonizarlo. Se guarda solo en este navegador.'],
	['Search a memory, in this or another profile...', 'Buscar memoria, en este u otro perfil...'],
	['Listeners', 'Oyentes'],
	['Live', 'En directo'],
	['Tune here', 'Sintonizar aquí'],
	['Click a row to tune that frequency.', 'Pulsa una fila para sintonizar esa frecuencia.'],
	['Connecting…', 'Conectando…'],
	['No active listeners.', 'No hay oyentes activos.'],
	['Only spots from European stations', 'Solo spots anunciados por estaciones de Europa'],
	['ALL', 'TODOS'],
	['Spots from the whole world', 'Spots de todo el mundo'],
	['COMMENT', 'COMENT'],
	['Show or hide the spot comments', 'Mostrar u ocultar los comentarios de los spots'],
	['Band', 'Banda'],
	['Show only one band (does not move the dial)', 'Ver solo una banda (no mueve el dial)'],
	['Update the orbits', 'Actualizar las órbitas'],
	['Mute / unmute audio', 'Silenciar / activar el audio'],
	['Neural network not available in this browser', 'Red neuronal no disponible en este navegador'],
	['Voice detected by the neural network', 'Voz detectada por la red neuronal'],
	// 0.5: avisos del DW entre perfiles (dw_perfiles_ea7cl) y de profile_jump
	['DW: getting ready…', 'DW: preparando…'],
	['DW: no listener slot left', 'DW: no queda plaza de oyente'],
	['DW: the server does not allow watching', 'DW: el servidor no deja vigilar'],
	['DW: that SDR is not available', 'DW: ese SDR no está disponible'],
	['DW: that SDR is on another profile now', 'DW: ese SDR está en otro perfil ahora'],
	['DW: the frequency is outside that SDR', 'DW: la frecuencia queda fuera de ese SDR'],
	['DW: A/B key not found', 'DW: no encuentro la tecla A/B'],
	['DW: could not change profile', 'DW: no se pudo cambiar de perfil'],
	['DW off (profile changed)', 'DW apagado (cambio de perfil)'],
	['DW off: staying here', 'DW apagado: te quedas aquí'],
	['DW off', 'DW apagado'],
	['DW: the other SDR does not answer', 'DW: el otro SDR no responde'],
	['DW: watching was cut off', 'DW: se cortó la vigilancia'],
	['DW: same SDR, cannot watch both at once', 'DW: mismo SDR, no se puede vigilar a la vez'],
	['profile not available', 'perfil no disponible']
];

// Textos con una parte variable: [inglés, español] como expresiones regulares.
// El $1, $2... se copia tal cual.
Plugins.idioma_ea7cl.REGLAS = [
	[/^(\d\/\d) (.+)$/, null], // «1/3 BAND CONDITIONS...»: se traduce la parte de detrás
	[[/^Squelch \((.+)\)$/, 'Silenciador ($1)'], [/^Silenciador \((.+)\)$/, 'Squelch ($1)']],
	[[/^Noise reduction level \((.+)\)$/, 'Nivel de reducción de ruido ($1)'], [/^Nivel de reducción de ruido \((.+)\)$/, 'Noise reduction level ($1)']],
	[[/^Waterfall maximum level \((.+)\)$/, 'Nivel máximo de cascada ($1)'], [/^Nivel máximo de cascada \((.+)\)$/, 'Waterfall maximum level ($1)']],
	[[/^Waterfall minimum level \((.+)\)$/, 'Nivel mínimo de cascada ($1)'], [/^Nivel mínimo de cascada \((.+)\)$/, 'Waterfall minimum level ($1)']],
	[[/^Audio buffer (\[.+\])$/, 'Búfer de audio $1'], [/^Búfer de audio (\[.+\])$/, 'Audio buffer $1']],
	[[/^Audio overrun (\[.+\])$/, 'Búfer de audio lleno $1'], [/^Búfer de audio lleno (\[.+\])$/, 'Audio overrun $1']],
	[[/^Audio underrun (\[.+\])$/, 'Búfer de audio vacío $1'], [/^Búfer de audio vacío (\[.+\])$/, 'Audio underrun $1']],
	[[/^Network usage (\[.+\])$/, 'Uso de la red $1'], [/^Uso de la red (\[.+\])$/, 'Network usage $1']],
	[[/^Audio stream (\[.+\])$/, 'Flujo de audio $1'], [/^Flujo de audio (\[.+\])$/, 'Audio stream $1']],
	[[/^Audio output (\[.+\])$/, 'Salida de audio $1'], [/^Salida de audio (\[.+\])$/, 'Audio output $1']],
	[[/^Clients (\[.+\])$/, 'Clientes $1'], [/^Clientes (\[.+\])$/, 'Clients $1']],
	[[/^Server CPU (\[.+\])$/, 'CPU del servidor $1'], [/^CPU del servidor (\[.+\])$/, 'Server CPU $1']],
	[[/^Battery(.*)$/, 'Batería$1'], [/^Batería(.*)$/, 'Battery$1']],
	[[/^Charging(.*)$/, 'Cargando$1'], [/^Cargando(.*)$/, 'Charging$1']],
	[[/^Listeners: (\d+)$/, 'Oyentes: $1'], [/^Oyentes: (\d+)$/, 'Listeners: $1']],
	[[/^(\d+) listeners?$/, '$1 oyentes'], [/^(\d+) oyentes?$/, '$1 listeners']],
	[[/^([\d.,]+) unique$/, '$1 únicos'], [/^([\d.,]+) únicos$/, '$1 unique']],
	[[/^Grade all 18 beacons on (.+?) by what this receiver hears \(3 min cycle\)$/, 'Valorar las 18 balizas en $1 según lo que oye este receptor (ciclo de 3 min)'],
		[/^Valorar las 18 balizas en (.+?) según lo que oye este receptor \(ciclo de 3 min\)$/, 'Grade all 18 beacons on $1 by what this receiver hears (3 min cycle)']],
	[[/^Balance: (.+) \(drag, click or mouse wheel; double-click to center\)$/, 'Balance: $1 (arrastrar, clic o rueda del ratón; doble clic para el centro)'],
		[/^Balance: (.+) \(arrastrar, clic o rueda del ratón; doble clic para el centro\)$/, 'Balance: $1 (drag, click or mouse wheel; double-click to center)']],
	// ayuda de cada spot del DX: «de EA7XX · Spain: CQ»
	[[/^from (\S+( \([A-Z]{2}\))?) · (.+)$/, 'de $1 · $3'], [/^de (\S+( \([A-Z]{2}\))?) · (.+)$/, 'from $1 · $3']],
	// tiempo (meteo_letrero)
	[[/^(\S+ )?Humidity (.+)$/, '$1Humedad $2'], [/^(\S+ )?Humedad (.+)$/, '$1Humidity $2']],
	[[/^(\S+ )?Wind (.+)$/, '$1Viento $2'], [/^(\S+ )?Viento (.+)$/, '$1Wind $2']],
	[[/^(\S+ )?Rain today (.+)$/, '$1Lluvia hoy $2'], [/^(\S+ )?Lluvia hoy (.+)$/, '$1Rain today $2']],
	[[/^\(year (.+ mm)\)$/, '(año $1)'], [/^\(año (.+ mm)\)$/, '(year $1)']],
	[[/^(\S+ )?Rain ([\d.,]+ mm)$/, '$1Lluvia $2'], [/^(\S+ )?Lluvia ([\d.,]+ mm)$/, '$1Rain $2']],
	[[/^\(max (.+) \/ min (.+)\)$/, '(máx $1 / mín $2)'], [/^\(máx (.+) \/ mín (.+)\)$/, '(max $1 / min $2)']],
	[[/^\(gust (.+) at (.+)\)$/, '(racha $1 a las $2)'], [/^\(racha (.+) a las (.+)\)$/, '(gust $1 at $2)']],
	// mensajes de conexión (registro)
	[[/^Server acknowledged WebSocket connection, OpenWebRX\+ version: (.+)$/, 'El servidor reconoció la conexión WebSocket, OpenWebRX+ personalizado: $1'],
		[/^El servidor reconoció la conexión WebSocket, OpenWebRX\+ personalizado: (.+)$/, 'Server acknowledged WebSocket connection, OpenWebRX+ version: $1']],
	[[/^Audio stream is compressed\.$/, 'La transmisión de audio está comprimida.'], [/^La transmisión de audio está comprimida\.$/, 'Audio stream is compressed.']],
	[[/^Audio stream is uncompressed\.$/, 'La transmisión de audio está sin comprimir.'], [/^La transmisión de audio está sin comprimir\.$/, 'Audio stream is uncompressed.']],
	[[/^FFT stream is compressed\.$/, 'La cascada (FFT) llega comprimida.'], [/^(Secuencia FFT está comprimida|La cascada \(FFT\) llega comprimida)\.$/, 'FFT stream is compressed.']],
	[[/^FFT stream is uncompressed\.$/, 'La cascada (FFT) llega sin comprimir.'], [/^(Secuencia FFT está sin comprimir|La cascada \(FFT\) llega sin comprimir)\.$/, 'FFT stream is uncompressed.']],
	[[/^Secuencia FFT está comprimida\.$/, 'La cascada (FFT) llega comprimida.'], null],
	[[/^Secuencia FFT está sin comprimir\.$/, 'La cascada (FFT) llega sin comprimir.'], null],
	[[/^Server is currently busy: (.+)$/, 'El servidor está ocupado ahora: $1'], [/^El servidor está (?:actualmente )?ocupado(?: ahora)?: (.+)$/, 'Server is currently busy: $1']],
	[[/^El servidor está actualmente ocupado: (.+)$/, 'El servidor está ocupado ahora: $1'], null],
	[[/^WebSocket opened to (.+)$/, 'WebSocket abierto a $1'], [/^WebSocket abierto a (.+)$/, 'WebSocket opened to $1']],
	[[/^Web Audio API successfully initialized, using (.+) API, sample rate: (.+)$/, 'Web Audio API iniciada, usando $1 API, frecuencia de muestreo: $2'],
		[/^Web Audio API inicia(?:lizada exitosamente|da), usando (.+) API, frecuencia de muestreo: (.+)$/, 'Web Audio API successfully initialized, using $1 API, sample rate: $2']],
	[[/^Web Audio API inicializada exitosamente, usando (.+)$/, 'Web Audio API iniciada, usando $1'], null],
	[[/^WebSocket has closed unexpectedly\. Attempting to reconnect in (.+) seconds\.\.\.$/, 'Se cortó la conexión WebSocket. Reconectando en $1 segundos...'],
		[/^(?:WebSocket se cerró inesperadamente\. Intentando reconectarse|Se cortó la conexión WebSocket\. Reconectando) en (.+) segundos\.\.\.$/, 'WebSocket has closed unexpectedly. Attempting to reconnect in $1 seconds...']],
	[[/^WebSocket se cerró inesperadamente\. Intentando reconectarse en (.+) segundos\.\.\.$/, 'Se cortó la conexión WebSocket. Reconectando en $1 segundos...'], null],
	// 0.5: avisos con número del DW entre perfiles y de profile_jump (se escriben en español)
	[[/^DW watching (.+) MHz$/, 'DW vigilando $1 MHz'], [/^DW vigilando (.+) MHz$/, 'DW watching $1 MHz']],
	[[/^DW: back in (\d+) s$/, 'DW: vuelvo en $1 s'], [/^DW: vuelvo en (\d+) s$/, 'DW: back in $1 s']],
	[[/^OUT OF RANGE: (.+) MHz, no profile$/, 'FUERA DE RANGO: $1 MHz sin perfil'], [/^FUERA DE RANGO: (.+) MHz sin perfil$/, 'OUT OF RANGE: $1 MHz, no profile']]
];

// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 0.6: panel ISM (rtl_433) con nombres y unidades españolas. Solo en español;
// en inglés el panel queda como el original. El servidor ya convierte a °C,
// km/h y mm (rtl_433 -C si); aquí se ponen nombre, coma decimal y unidad.

// mm de lluvia por basculada del pluviómetro Davis (0.2 europeo, 0.254 americano)
Plugins.idioma_ea7cl.DAVIS_MM = 0.2;

// Datos técnicos que no se enseñan. freq1 y freq2 además salen mal: rtl_433
// no sabe la frecuencia real y supone 433,92 MHz.
Plugins.idioma_ea7cl.ISM_OCULTOS = ['raw', 'raw_msg', 'mic', 'mod', 'freq1', 'freq2', 'noise', 'msg_type'];

// dato de rtl_433: [nombre, unidad, decimales, factor]
Plugins.idioma_ea7cl.ISM = {
	temperature_C: ['Temperatura', '°C', 1],
	humidity: ['Humedad', '%', 1],
	moisture: ['Humedad del suelo', '%', 0],
	wind_avg_km_h: ['Viento medio', 'km/h', 1],
	wind_max_km_h: ['Racha de viento', 'km/h', 1],
	wind_avg_m_s: ['Viento medio', 'km/h', 1, 3.6],
	wind_max_m_s: ['Racha de viento', 'km/h', 1, 3.6],
	rain_mm: ['Lluvia', 'mm', 1],
	rain_rate_mm_h: ['Intensidad de lluvia', 'mm/h', 1],
	pressure_hPa: ['Presión', 'hPa', 1],
	pressure_kPa: ['Presión', 'kPa', 1],
	uvi: ['Índice UV', '', 1],
	light_lux: ['Luz', 'lux', 0],
	solar_radiation_W_m2: ['Radiación solar', 'W/m²', 0],
	supercap_V: ['Condensador', 'V', 2],
	solar_cell_V: ['Célula solar', 'V', 2],
	battery_V: ['Batería', 'V', 2],
	rssi: ['Señal', 'dB', 1],
	snr: ['Señal/ruido', 'dB', 1],
	channel: ['Canal', '', null]
};

Plugins.idioma_ea7cl._ismDato = function (msg, clave) {
	var v = msg[clave], n = Number(v);
	var esNumero = v !== null && v !== '' && typeof v !== 'boolean' && isFinite(n);
	var num = function (x, dec) {
		return x.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
	};
	if (clave === 'battery_ok' && esNumero) return ['Pila', n >= 1 ? 'bien' : n <= 0 ? 'baja' : num(n * 100, 0) + ' %'];
	if (clave === 'wind_dir_deg' && esNumero) {
		var rumbos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
		return ['Dirección del viento', num(n, 0) + '° (' + rumbos[((Math.round(n / 45) % 8) + 8) % 8] + ')'];
	}
	// la Davis solo manda un contador de basculadas (0 a 127 y vuelta a empezar)
	if (clave === 'rain_count' && esNumero && /^Davis-/.test(msg.model || ''))
		return ['Contador de lluvia', num(n * this.DAVIS_MM, 1) + ' mm'];
	var d = Object.prototype.hasOwnProperty.call(this.ISM, clave) ? this.ISM[clave] : null;
	if (!d) return [clave, v];
	if (!esNumero || d[2] === null) return [d[0], v];
	return [d[0], num(n * (d[3] || 1), d[2]) + (d[1] ? ' ' + d[1] : '')];
};

Plugins.idioma_ea7cl._ismMensaje = function (msg, basicos) {
	var sale = {};
	for (var clave in msg) {
		if (basicos.indexOf(clave) >= 0) { sale[clave] = msg[clave]; continue; }
		if (this.ISM_OCULTOS.indexOf(clave) >= 0) continue;
		var d = this._ismDato(msg, clave);
		// dos datos con el mismo nombre: el segundo conserva el suyo
		sale[Object.prototype.hasOwnProperty.call(sale, d[0]) ? clave : d[0]] = d[1];
	}
	return sale;
};

Plugins.idioma_ea7cl._engancharIsm = function () {
	var self = this, P = window.IsmMessagePanel && window.IsmMessagePanel.prototype;
	if (!P || !P.pushMessage || P._idiomaEa7cl) return;
	var original = P.pushMessage;
	P.pushMessage = function (msg) {
		var m = msg;
		try {
			if (self.lang === 'es' && msg && msg.mode === 'ISM') m = self._ismMensaje(msg, this.basicInfo);
		} catch (e) { m = msg; }
		return original.call(this, m);
	};
	P._idiomaEa7cl = true;
};

// ---------------------------------------------------------------------------
// 0.8: textos que las páginas y los plugins de EA7CL escriben en español y que
// en inglés se quedaban sin traducir. Van solo de español a inglés: al volver al
// español cada texto recupera el suyo (se apunta en _vuelta), así que el modo
// español no cambia en nada.
Plugins.idioma_ea7cl.SOLO_EN = {
	// cabecera desplegable (enlaces, tarjeta de conexión, contador)
	'Versión segura (https)': 'Secure version (https)',
	'Versión normal (http)': 'Normal version (http)',
	'Versión doble receptor (DUAL)': 'Dual receiver version (DUAL)',
	'Web Meteorológica Nueva Málaga🌩': 'Nueva Málaga weather website🌩',
	'Webcam Online Muelle de Levante': 'Online webcam, Levante pier',
	'Webcam Online Muelle 1': 'Online webcam, Pier 1',
	'Webcam Online Muelle': 'Online webcam, pier',
	'Mapa de receptores activos': 'Map of active receivers',
	'Tu conexión': 'Your connection',
	'Consultando tu IP': 'Checking your IP',
	'IP no disponible': 'IP not available',
	// MEM
	'Memorias del receptor': 'Receiver memories',
	'Mis memorias (MW)': 'My memories (MW)',
	'Plan de bandas': 'Band plan',
	'Ver': 'Show',
	'Otros perfiles': 'Other profiles',
	'Perfil': 'Profile',
	'No hay memorias que encajen.': 'No matching memories.',
	'El SUB todavía no está listo.': 'The SUB is not ready yet.',
	'Ningún perfil del receptor cubre esta frecuencia': 'No receiver profile covers this frequency',
	'No se puede: ese perfil es del SDR que usa el otro receptor (le cambiaría la banda).': 'Not possible: that profile belongs to the SDR used by the other receiver (it would change its band).',
	'Clic derecho: incluir o quitar del escaneo': 'Right-click: include in or remove from the scan',
	// filtro (FIL, SHIFT) y paso de sintonía
	'Restaurar de fábrica (este modo)': 'Restore factory setting (this mode)',
	'Restaurar todos los modos': 'Restore all modes',
	'Desplazar a la izquierda (50 Hz)': 'Move left (50 Hz)',
	'Desplazar a la derecha (50 Hz)': 'Move right (50 Hz)',
	'Anchos fijos (Hz)': 'Fixed widths (Hz)',
	'Anchos fijos (kHz)': 'Fixed widths (kHz)',
	'CW: el filtro va centrado en el tono; usa FIL': 'CW: the filter is centred on the tone; use FIL',
	'Desplazar sin cambiar el ancho (Hz)': 'Move without changing the width (Hz)',
	'Desplazar sin cambiar el ancho (Hz) · + agudo / − grave': 'Move without changing the width (Hz) · + higher / − lower',
	'50 Hz (más agudo)': '50 Hz (higher)',
	'50 Hz (más grave)': '50 Hz (lower)',
	'50 Hz (hacia arriba)': '50 Hz (up)',
	'50 Hz (hacia abajo)': '50 Hz (down)',
	'0  (centro, posición de fábrica)': '0  (centre, factory position)',
	// estéreo
	'SIN AUDIO': 'NO AUDIO',
	'ESTÉREO': 'STEREO',
	'Aún no llega audio: sin señal, o el decodificador no ha enganchado. Está elegido MONO; pulsa para volver a estéreo.': 'No audio yet: no signal, or the decoder has not locked. MONO is selected; click to go back to stereo.',
	'Aún no llega audio: sin señal, o el decodificador no ha enganchado. Pulsa para escuchar en mono.': 'No audio yet: no signal, or the decoder has not locked. Click to listen in mono.',
	'Escuchando en mono porque lo has elegido. Pulsa para volver a estéreo.': 'Listening in mono because you chose it. Click to go back to stereo.',
	'Se recibe en estéreo (izquierda y derecha distintas). Pulsa para escuchar en mono.': 'Received in stereo (left and right differ). Click to listen in mono.',
	'La emisora llega en mono (sin piloto estéreo o señal floja). Pulsa para escuchar en mono.': 'The station arrives in mono (no stereo pilot or weak signal). Click to listen in mono.',
	// satélites y Doppler
	'se están actualizando las órbitas': 'the orbits are being updated',
	'actualizando órbitas': 'updating orbits',
	'órbitas actualizadas': 'orbits updated',
	'falló la actualización de las órbitas': 'the orbit update failed',
	'fallo al descargar las órbitas, reintentando': 'orbit download failed, retrying',
	'cargando órbitas': 'loading orbits',
	'HAM y WX están desactivados': 'HAM and WX are both off',
	'Sintoniza solo los satélites que pasan por 2 m': 'Automatically tunes the satellites passing on 2 m',
	'Cambiando de satélite': 'Changing satellite',
	'Doppler parado: has cambiado de frecuencia': 'Doppler stopped: you changed the frequency',
	'Doppler parado: cambio de perfil': 'Doppler stopped: profile change',
	// spots del DX
	'Sin spots anunciados desde Europa en esta banda (la última hora)': 'No spots from Europe on this band (last hour)',
	'Sin spots en esta banda (la última hora)': 'No spots on this band (last hour)',
	// LST
	'Sin configurar': 'Not configured',
	'Conectando': 'Connecting',
	'Error de conexión': 'Connection error',
	'El plugin no está configurado.': 'The plugin is not configured.',
	'Error de conexión. Revisa la consola del navegador.': 'Connection error. Check the browser console.',
	// panel TETRA
	'Red:': 'Network:',
	'Zona (LA):': 'Area (LA):',
	'Base emite:': 'Base transmits:',
	'Base oye:': 'Base listens:',
	'Móvil máx.:': 'Mobile max.:',
	'Servicio:': 'Service:',
	'Grupo (GSSI):': 'Group (GSSI):',
	'Última voz:': 'Last voice:',
	'Señal:': 'Signal:',
	'Desvío:': 'Offset:',
	'voz': 'voice',
	'sin voz': 'no voice',
	'cifrado': 'encrypted',
	'sin cifrar': 'not encrypted',
	'voz · sin cifrar': 'voice · not encrypted',
	'sin voz · sin cifrar': 'no voice · not encrypted',
	'voz ·': 'voice ·',
	'sin voz ·': 'no voice ·',
	'ahora': 'now',
	// panel ISM: lo que ya estaba escrito en español antes de pulsar el botón
	'Pila': 'Battery',
	'bien': 'OK',
	'baja': 'low',
	'Temperatura': 'Temperature',
	'Humedad': 'Humidity',
	'Humedad del suelo': 'Soil moisture',
	'Viento medio': 'Average wind',
	'Racha de viento': 'Wind gust',
	'Dirección del viento': 'Wind direction',
	'Lluvia': 'Rain',
	'Intensidad de lluvia': 'Rain rate',
	'Contador de lluvia': 'Rain counter',
	'Presión': 'Pressure',
	'Índice UV': 'UV index',
	'Luz': 'Light',
	'Radiación solar': 'Solar radiation',
	'Condensador': 'Capacitor',
	'Célula solar': 'Solar cell',
	'Señal/ruido': 'Signal/noise',
	'Canal': 'Channel',
	// doble receptor
	'Doble receptor: pantalla dividida MAIN / SUB (otra vez: volver al receptor normal)': 'Dual receiver: split screen MAIN / SUB (again: back to the normal receiver)',
	'Disposición: ⇆ un receptor a cada lado · ⇅ uno encima del otro (más ancho de cascada)': 'Layout: ⇆ receivers side by side · ⇅ one above the other (wider waterfall)',
	'Altavoz izquierdo: con o sin sonido de este receptor': 'Left speaker: with or without sound from this receiver',
	'Altavoz derecho: con o sin sonido de este receptor': 'Right speaker: with or without sound from this receiver',
	'Balance: centro': 'Balance: centre',
	// varios
	'Clic: activar o desactivar\nClic derecho: elegir cuánto zoom': 'Click: turn on or off\nRight-click: choose how much zoom',
	'Cuánto zoom': 'How much zoom',
	'Usuario Conectado': 'User connected',
	'Usuario Desconectado': 'User disconnected',
	'Conectado.': 'Connected.',
	'Desconectado.': 'Disconnected.',
	'DW: sin conexión': 'DW: no connection',
	'Este receptor es de EA7CL': 'This receiver belongs to EA7CL',
	'Se está mostrando dentro de otra página sin permiso. Ábrelo en su dirección original:': 'It is being shown inside another page without permission. Open it at its original address:'
};

Plugins.idioma_ea7cl.REGLAS_SOLO_EN = [
	[/^([\d.,]+) únicos · (\d+) países$/, '$1 unique · $2 countries'],
	[/^(.+)▶ Clicka aquí\s+🔻 para ver más ◀(.*)$/, '$1▶ Click here 🔻 to see more ◀$2'],
	[/^Idioma: (.+)$/, 'Language: $1'],
	[/^Navegador desconocido(.*)$/, 'Unknown browser$1'],
	[/^(\d+) de (\d+)$/, '$1 of $2'],
	[/^órbitas actualizadas a las (.+)$/, 'orbits updated at $1'],
	[/^próxima actualización después de las (.+)$/, 'next update after $1'],
	[/^(.+), (\d+) msnm$/, '$1, $2 m a.s.l.'],
	[/^(\d+) más; escribe más letras para afinar\.$/, '$1 more; type more letters to narrow it down.'],
	[/^N  estrecho(.*)$/, 'N  narrow$1'],
	[/^W  ancho(.*)$/, 'W  wide$1'],
	[/^Filtro(  ·  .+)?$/, 'Filter$1'],
	[/^Ensanchar(\s+\(.+\))$/, 'Widen$1'],
	[/^Estrechar(\s+\(.+\))$/, 'Narrow$1'],
	[/^(.+): ancho fijo, sin filtro ajustable$/, '$1: fixed width, no adjustable filter'],
	[/^Reconectando en (.+) s$/, 'Reconnecting in $1 s'],
	[/^País desconocido(.*)$/, 'Unknown country$1'],
	[/^Con voz \((TN \d) en tetrarx\)$/, 'Voice ($1 in tetrarx)'],
	[/^Sin voz \((TN \d) en tetrarx\)$/, 'No voice ($1 in tetrarx)'],
	[/^(\S+) · zona \(LA\) (.+)$/, '$1 · area (LA) $2'],
	[/^hace (.+) s$/, '$1 s ago'],
	[/^(.+ dB) · ojo (.+ %)$/, '$1 · eye $2'],
	[/^Sin Doppler: el receptor no llegó a la frecuencia$/, 'No Doppler: the receiver did not reach the frequency'],
	[/^Sin Doppler: el receptor no llegó a (.+)$/, 'No Doppler: the receiver did not reach $1'],
	[/^Sin Doppler: no hay datos de CelesTrak(.*)$/, 'No Doppler: no data from CelesTrak$1'],
	[/^(.+): esperando a que llegue el receptor\.\.\.$/, '$1: waiting for the receiver to get there...'],
	[/^(.+): no está en la lista de SAT; sintoniza a mano y pulsa TRACK$/, '$1: not in the SAT list; tune by hand and press TRACK'],
	[/^Doppler( MAIN)?: siguiendo (.+) ·  SUB: siguiendo (.+)$/, 'Doppler$1: tracking $2 · SUB: tracking $3'],
	[/^Doppler( MAIN| SUB)?: siguiendo (.+)$/, 'Doppler$1: tracking $2'],
	[/^rig skin (.+) lista, clic para recargar$/, 'rig skin $1 ready, click to reload'],
	[/^Tienes la (.+); en el servidor está la (.+)$/, 'You have $1; the server has $2'],
	// rumbos del viento del panel ISM: O = oeste
	[/^(\d+° \()(O|SO|NO)\)$/, function (_, a, b) { return a + b.replace('O', 'W') + ')'; }],
	// fecha del letrero: 31-dic-2026
	[/^(\d{1,2}-)(ene|abr|ago|dic)(-\d{4}(?: .*)?)$/, function (_, a, m, b) { return a + { ene: 'jan', abr: 'apr', ago: 'aug', dic: 'dec' }[m] + b; }],
	// doble receptor
	[/^Altavoz (izquierdo|derecho): con o sin sonido de este receptor · Balance: (.+?) \(rueda del ratón encima de L o R para moverlo, doble clic para el centro\)$/,
		function (_, l, b) { return (l === 'derecho' ? 'Right' : 'Left') + ' speaker: with or without sound from this receiver · Balance: ' + b.replace('centro', 'centre') + ' (mouse wheel over L or R to move it, double-click for the centre)'; }],
	[/^No disponible: es el mismo SDR que está usando el (\S+) \(le cambiaría la banda\)\. El perfil del \S+ sí se puede elegir\.$/, 'Not available: it is the same SDR the $1 is using (it would change its band). The profile of the $1 can be chosen.'],
	[/^Pulsa una fila para sintonizarla en el (\S+) \(el receptor marcado; se marca pulsando en su cascada o en su panel\)\.$/, 'Click a row to tune it on the $1 (the selected receiver; select it by clicking on its waterfall or panel).'],
	[/^(.+) MHz: el perfil que la tiene(.*) es del mismo SDR que usa el (\S+) \(le cambiaría la banda\)\. No se cambia el (\S+)\.$/, '$1 MHz: the profile that covers it$2 belongs to the same SDR the $3 is using (it would change its band). The $4 is not changed.'],
	[/^(.+) MHz está fuera de la banda del (\S+)\. Para ir allí habría que mover el SDR, y es el mismo que usa el (\S+) \(le cambiaría la banda\)\. Pon antes en el \S+ un perfil de esa banda\.$/, '$1 MHz is outside the band of the $2. Going there would move the SDR, and it is the same one the $3 is using (it would change its band). First choose a profile of that band on the $2.'],
	[/^No se sintoniza en el (.+?): ese perfil es del mismo SDR que está usando el (.+) \(le cambiaría la banda\)\.$/, 'Not tuned on the $1: that profile belongs to the same SDR the $2 is using (it would change its band).']
];

// Trozos de los textos largos: la descripción del receptor (se escribe en Ajustes)
// y la ayuda del letrero del tiempo. Lo que no coincida se queda como esté.
Plugins.idioma_ea7cl.TROZOS_EN = [
	['23 Dips.', '23 devices:'],
	['Cúbica 10e VHF', '10-el. VHF quad'],
	['Cúbica 12e UHF', '12-el. UHF quad'],
	['Dipole 1090 Mhz', '1090 MHz dipole'],
	['Doble Bazooka', 'Double Bazooka'],
	['Todos los perfiles marcados con circulito de color son multiusuario con receptor exclusivo dedicado a esa banda (no cambiaran de banda, si otro usuario clika en otro receptor), el resto de perfiles del receptor (🔻) pueden ser cambiados a otra banda, si un usuario elige otro segmento dependiente de ese mismo receptor.',
		'All profiles marked with a coloured circle are multi-user, with a receiver dedicated to that band (they will not change band if another user clicks on another receiver); the other profiles (🔻) can be moved to another band if a user chooses another segment of that same receiver.'],
	['Es posible hacer clic con el botón derecho del ratón en el botón SQ (Squelch), y poder "escanear" sus favoritos azules o amarillos.',
		'You can right-click the SQ (Squelch) button to scan your blue or yellow bookmarks.'],
	['Este sdr se mantiene vivo continuamente.', 'This SDR is always on.'],
	['Se agradece comentarios através de Telegram o mi e-mail con vuestra impresión sobre este SDR.', 'Comments about this SDR are welcome by Telegram or e-mail.'],
	// la misma descripción en la Raspberry de pruebas
	['Antena 🟤 Interior', 'Antenna 🟤 Indoor'],
	['Los perfiles marcados con circulito de color son multiusuario con receptor exclusivo dedicado a esa banda (no cambiaran de banda, si otro usuario clika en otro receptor).',
		'The profiles marked with a coloured circle are multi-user, with a receiver dedicated to that band (they will not change band if another user clicks on another receiver).'],
	['Se agradece comentarios através de Telegram o mi e-mail con vuestra opinión sobre este SDR.', 'Comments about this SDR are welcome by Telegram or e-mail.'],
	['hora local', 'local time'],
	['(pulsa para dejarlo quieto)', '(click to stop it)'],
	['(pulsa para ponerlo en movimiento)', '(click to make it move)']
];

Plugins.idioma_ea7cl._vuelta = new Map();   // texto en inglés -> el español que había

// «España» -> «Spain», solo o dentro de «Málaga, España», «España · Málaga», «(España)»
Plugins.idioma_ea7cl._pais = function (s) {
	if (!this._paises) {
		var P = this._paises = new Map();
		try {
			var a = new Intl.DisplayNames(['es'], { type: 'region' }), b = new Intl.DisplayNames(['en'], { type: 'region' });
			for (var i = 65; i < 91; i++) for (var j = 65; j < 91; j++) {
				var c = String.fromCharCode(i, j), n = a.of(c), e = b.of(c);
				if (n && n !== c && n !== e) P.set(n, e);
			}
		} catch (x) { /* navegador antiguo: los países se quedan en español */ }
	}
	if (this._paises.has(s)) return this._paises.get(s);
	var m = /^(.+, |\()([^,()×]+?)(\)| ×\d+)?$/.exec(s);
	if (m && this._paises.has(m[2])) return m[1] + this._paises.get(m[2]) + (m[3] || '');
	m = /^([^·]+?)( · .+)$/.exec(s);
	return m && this._paises.has(m[1]) ? this._paises.get(m[1]) + m[2] : null;
};

Plugins.idioma_ea7cl._apuntar = function (en, es) {
	if (en === es) return;
	if (this._vuelta.size > 3000) this._vuelta.delete(this._vuelta.keys().next().value);
	this._vuelta.set(en, es);
};

Plugins.idioma_ea7cl._soloEn = function (s) {
	var r = null, R = this.REGLAS_SOLO_EN;
	if (Object.prototype.hasOwnProperty.call(this.SOLO_EN, s)) r = this.SOLO_EN[s];
	for (var i = 0; r === null && i < R.length; i++) if (R[i][0].test(s)) r = s.replace(R[i][0], R[i][1]);
	if (r === null) r = this._pais(s);
	if (r !== null) this._apuntar(r, s);
	return r;
};

// descripción del receptor y ayuda del letrero del tiempo (varias frases en un solo texto)
Plugins.idioma_ea7cl._largo = function (s) {
	if (this.lang === 'es') return this._vuelta.has(s) ? this._vuelta.get(s) : null;
	if (s.length < 300 && s.indexOf('•') < 0) return null;
	var self = this, r = s;
	this.TROZOS_EN.forEach(function (t) { r = r.split(t[0]).join(t[1]); });
	if (s.indexOf('•') >= 0) r = r.split(/(•|\n| · | \()/).reduce(function (o, t) {
		// los paréntesis van con su apertura: «(máx 16,6 / mín 13,2)»
		if (o.abre) { t = '(' + t; o.abre = false; }
		if (t === ' (') { o.abre = true; o.t += ' '; return o; }
		o.t += self.traducir(t) || t;
		return o;
	}, { t: '', abre: false }).t;
	if (r === s) return null;
	this._apuntar(r, s);
	return r;
};

Plugins.idioma_ea7cl._preparar = function () {
	var es = new Map(), en = new Map();
	this.PARES.forEach(function (p) {
		for (var i = 1; i < p.length; i++) {
			if (p[i] !== p[1]) es.set(p[i], p[1]); // forma vieja -> buena
			if (!en.has(p[i])) en.set(p[i], p[0]);
		}
		if (p[0] !== p[1]) es.set(p[0], p[1]);
	});
	// lo que traduce rig_skin_es, al revés, para el modo inglés
	var rs = Plugins.rig_skin_es;
	if (rs && rs.TEXTOS) Object.keys(rs.TEXTOS).forEach(function (k) {
		if (!en.has(rs.TEXTOS[k])) en.set(rs.TEXTOS[k], k);
	});
	en.set('TODAS', 'ALL');
	this._mapa = { es: es, en: en };
	var reglasEs = [], reglasEn = [];
	this.REGLAS.forEach(function (r) {
		if (r[1] === null && r[0] instanceof RegExp) return; // la de «1/3»
		if (r[0]) reglasEs.push(r[0]);
		if (r[1]) reglasEn.push(r[1]);
	});
	this._reglas = { es: reglasEs, en: reglasEn };
};

Plugins.idioma_ea7cl._buscar = function (s) {
	if (this.lang === 'es' && this._vuelta.has(s)) return this._vuelta.get(s);
	var m = this._mapa[this.lang].get(s);
	if (m !== undefined) return m;
	var reglas = this._reglas[this.lang];
	for (var i = 0; i < reglas.length; i++) {
		if (reglas[i][0].test(s)) return s.replace(reglas[i][0], reglas[i][1]);
	}
	return this.lang === 'en' ? this._soloEn(s) : null;
};

Plugins.idioma_ea7cl.traducir = function (texto) {
	if (!texto) return null;
	var limpio = texto.trim();
	if (!limpio || !/[A-Za-zÀ-ÿ]/.test(limpio)) return null;
	var largo = this._largo(limpio);
	if (largo !== null) return texto.split(limpio).join(largo);
	if (texto.length > 300) return null;
	var nuevo = this._buscar(limpio);
	// algunas cabeceras llevan espacios duros (&nbsp;)
	if (nuevo === null && limpio.indexOf(' ') >= 0) nuevo = this._buscar(limpio.replace(/ /g, ' '));
	if (nuevo === null) {
		// símbolo delante («▾ Modos», «1/3 BAND...»): se traduce lo de detrás
		var m = /^([^0-9A-Za-zÀ-ÿ¿¡(]+|\d\/\d\s+)(.+)$/.exec(limpio);
		if (m) {
			var resto = this._buscar(m[2]);
			if (resto !== null) nuevo = m[1] + resto;
		}
	}
	if (nuevo === null || nuevo === limpio) return null;
	return texto.replace(limpio, nuevo);
};

Plugins.idioma_ea7cl._fuera = function (nodo) {
	var el = nodo.nodeType === 1 ? nodo : nodo.parentElement;
	return !el || (el.closest && el.closest(this.EXCLUIR)) || (el.closest && el.closest('.idioma-ea7cl-boton'));
};

// 0.8: cada texto recuerda el que tenía antes de pasar al inglés, porque dos textos
// distintos pueden ser el mismo en inglés («TODOS» y «TODAS» son «ALL»).
Plugins.idioma_ea7cl._antes = new WeakMap();   // nodo -> { dónde: [inglés, el que había] }
Plugins.idioma_ea7cl._cambio = function (nodo, donde, valor) {
	var a = this._antes.get(nodo), nuevo;
	if (this.lang === 'es' && a && a[donde] && a[donde][0] === valor) return a[donde][1];
	nuevo = this.traducir(valor);
	if (this.lang === 'en' && nuevo !== null) {
		if (!a) this._antes.set(nodo, a = {});
		a[donde] = [nuevo, valor];
	}
	return nuevo;
};

// ayudas que están entre los marcadores o en la lista de perfiles, donde no se traduce nada más
Plugins.idioma_ea7cl.AYUDAS = new RegExp('^(Bajar sintonía|Subir sintonía|Tune down|Tune up|Clic derecho: incluir o quitar del escaneo|' +
	'Right-click: include in or remove from the scan|No disponible: es el mismo SDR .*|Not available: it is the same SDR .*)$');

Plugins.idioma_ea7cl._texto = function (nodo) {
	if (this._fuera(nodo)) return;
	var nuevo = this._cambio(nodo, 'texto', nodo.nodeValue);
	if (nuevo !== null) nodo.nodeValue = nuevo;
};

Plugins.idioma_ea7cl._atributos = function (el) {
	var self = this;
	['title', 'placeholder', 'aria-label'].forEach(function (a) {
		if (!el.hasAttribute || !el.hasAttribute(a)) return;
		var valor = el.getAttribute(a);
		if (self._fuera(el) && !self.AYUDAS.test(valor)) return;
		var nuevo = self._cambio(el, a, valor);
		if (nuevo !== null && nuevo !== valor) el.setAttribute(a, nuevo);
	});
	// el título de un dibujo SVG (logo de la cabecera) es un <title> con texto
};

Plugins.idioma_ea7cl._recorrer = function (raiz) {
	var self = this;
	if (!raiz) return;
	if (raiz.nodeType === 3) { this._texto(raiz); return; }
	if (raiz.nodeType !== 1) return;
	this._atributos(raiz);
	var els = raiz.querySelectorAll('[title],[placeholder],[aria-label]');
	for (var i = 0; i < els.length; i++) this._atributos(els[i]);
	var paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null);
	var lista = [], n;
	while ((n = paseo.nextNode())) lista.push(n);
	lista.forEach(function (t) { self._texto(t); });
};

Plugins.idioma_ea7cl._leer = function () {
	try {
		// el SUB del doble receptor sigue al MAIN
		if (window.parent !== window && window.parent.Plugins && window.parent.Plugins.idioma_ea7cl && window.parent.Plugins.idioma_ea7cl.lang)
			return window.parent.Plugins.idioma_ea7cl.lang;
	} catch (e) {}
	try { return localStorage.getItem('ea7_idioma') === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; }
};

Plugins.idioma_ea7cl.aplicar = function (lang) {
	this.lang = lang === 'en' ? 'en' : 'es';
	try { document.documentElement.lang = this.lang; } catch (e) {}
	try { this._recorrer(document.body); } catch (e) {}
	// vuelta al español: rig_skin_es repasa también lo suyo
	if (this.lang === 'es' && Plugins.rig_skin_es && Plugins.rig_skin_es._recorrer) {
		try { Plugins.rig_skin_es._recorrer(document.body); } catch (e) {}
	}
	this._pintarBoton();
	// el SUB del doble receptor, si está abierto
	var marcos = document.querySelectorAll('iframe');
	for (var i = 0; i < marcos.length; i++) {
		try {
			var p = marcos[i].contentWindow.Plugins;
			if (p && p.idioma_ea7cl && p.idioma_ea7cl.aplicar && p.idioma_ea7cl.lang !== this.lang) p.idioma_ea7cl.aplicar(this.lang);
		} catch (e) {}
	}
	this._portal();
};

// 0.8: el doble receptor lleva la ventana DSP del SUB a un marco aparte sin plugins
// (drx-portal): lo traduce y lo vigila la página principal.
Plugins.idioma_ea7cl._portal = function () {
	var f = document.getElementById('drx-portal'), b = null;
	try { b = f && f.contentDocument && f.contentDocument.body; } catch (e) {}
	if (!b) return;
	try { this._recorrer(b); } catch (e) {}
	if (this._obs && this._obsPortal !== b) {
		this._obsPortal = b;
		this._obs.observe(b, this._QUE);
	}
};

Plugins.idioma_ea7cl.cambiar = function () {
	var nuevo = this.lang === 'en' ? 'es' : 'en';
	try {
		if (nuevo === 'en') localStorage.setItem('ea7_idioma', 'en');
		else localStorage.removeItem('ea7_idioma');
	} catch (e) {}
	this.aplicar(nuevo);
};

Plugins.idioma_ea7cl._pintarBoton = function () {
	var b = document.querySelector('.idioma-ea7cl-boton');
	if (!b) return;
	// el botón dice el idioma que hay puesto: ES en verde, EN en rojo
	var en = this.lang === 'en';
	b.textContent = en ? 'EN' : 'ES';
	b.classList.toggle('idioma-ea7cl-es', !en);
	b.classList.toggle('idioma-ea7cl-en', en);
	b.title = en ? 'In English · clic: ver en español' : 'En español · click: view in English';
	b.setAttribute('aria-label', b.title);
};

Plugins.idioma_ea7cl._crearBoton = function () {
	var self = this, sitio = this.BOTON;
	var m = /[?&]boton=(arriba|columna)\b/.exec(location.search);
	if (m) sitio = m[1];
	var b;
	if (sitio === 'arriba') {
		// detrás del último botón de la cabecera (Ajustes), sin tapar nada
		var fila = document.querySelector('.openwebrx-main-buttons');
		if (!fila) return;
		b = document.createElement('div');
		b.className = 'idioma-ea7cl-arriba';
		fila.appendChild(b);
		// banderas dibujadas (SVG): nítidas a cualquier tamaño y en cualquier
		// sistema (Windows no pinta las banderas emoji)
		var svg = function (s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; };
		var ESP = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" preserveAspectRatio="none">' +
			'<rect width="3" height="2" fill="#AA151B"/><rect y=".5" width="3" height="1" fill="#F1BF00"/></svg>');
		var GBR = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" preserveAspectRatio="none">' +
			'<clipPath id="t"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>' +
			'<rect width="60" height="30" fill="#012169"/>' +
			'<path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>' +
			'<path d="M0,0L60,30M60,0L0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/>' +
			'<path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/>' +
			'<path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>');
		var B = '.openwebrx-main-buttons .idioma-ea7cl-arriba';
		$('<style id="idioma-ea7cl-css"></style>').text(
			B + '{display:inline-block;align-self:flex-start;vertical-align:top;box-sizing:border-box;' +
			'margin:2px 2px 0 4px;cursor:pointer;font:900 12px/1 sans-serif;letter-spacing:.5px;' +
			'min-width:32px;text-align:center;color:#fff;padding:4px 6px;border-radius:4px;' +
			'background-size:100% 100%;background-repeat:no-repeat;' +
			// letras con contorno negro para que se lean encima de la bandera
			'text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 0 3px #000;' +
			'border:1px solid rgba(255,255,255,.7);-webkit-user-select:none;user-select:none;' +
			'transition:filter .15s,box-shadow .15s}' +
			// borde que brilla: verde en español, rojo en inglés
			B + '.idioma-ea7cl-es{background-image:' + ESP + ';box-shadow:0 0 0 1px #2fa35a,0 0 6px rgba(111,240,143,.7)}' +
			B + '.idioma-ea7cl-en{background-image:' + GBR + ';box-shadow:0 0 0 1px #d04545,0 0 6px rgba(255,107,107,.7)}' +
			B + ':hover{filter:brightness(1.15)}'
		).appendTo('head');
	} else {
		if (!Plugins.addButton) return;
		b = Plugins.addButton('idioma', 'EN');
		if (!b) return;
	}
	// la columna conserva su id plugin-button-idioma (botones_ea7cl lo usa)
	b.classList.add('idioma-ea7cl-boton');
	b.addEventListener('click', function () { self.cambiar(); });
	this._pintarBoton();
};

Plugins.idioma_ea7cl.init = function () {
	var self = this;
	this._preparar();
	this.lang = this._leer();
	this._engancharIsm();

	// en inglés, rig_skin_es se queda quieto. Puede cargar después que este
	// plugin: se le espera hasta 15 s.
	var intentos = 0;
	(function enganchar() {
		var rs = Plugins.rig_skin_es;
		if (rs && rs.traducir && rs.TEXTOS) {
			if (!rs._idiomaEa7cl) {
				var original = rs.traducir;
				rs.traducir = function (t) { return self.lang === 'en' ? null : original.call(this, t); };
				rs._idiomaEa7cl = true;
			}
			self._preparar();
			if (self.lang === 'en') self.aplicar('en');
		} else if (++intentos < 30) {
			setTimeout(enganchar, 500);
		}
	})();

	// el SUB del doble receptor no lleva botón: manda el MAIN
	var enSub = false;
	try { enSub = window.parent !== window && !!window.frameElement; } catch (e) { enSub = true; }
	if (!enSub) this._crearBoton();

	if (typeof MutationObserver !== 'undefined') {
		this._obs = new MutationObserver(function (cambios) {
			for (var i = 0; i < cambios.length; i++) {
				var c = cambios[i];
				try {
					if (c.type === 'characterData') self._texto(c.target);
					else if (c.type === 'attributes') self._atributos(c.target);
					else for (var j = 0; j < c.addedNodes.length; j++) {
						if (c.addedNodes[j].id === 'drx-portal') setTimeout(function () { self._portal(); }, 1500);
						self._recorrer(c.addedNodes[j]);
					}
				} catch (e) { /* la traducción nunca debe estorbar */ }
			}
		});
		this._QUE = {
			subtree: true, childList: true, characterData: true,
			attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label']
		};
		this._obs.observe(document.body, this._QUE);
	}
	this.aplicar(this.lang);
	return true;
};
