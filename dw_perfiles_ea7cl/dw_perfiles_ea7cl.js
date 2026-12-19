/*
 * dw_perfiles_ea7cl - plugin de EA7CL para OpenWebRX+ (con rig_skin y profile_jump)
 *
 * Amplía la tecla DW (doble escucha) de rig_skin, de George Anestopoulos
 * (aganet, SV1DOD / HB9ISH). El DW de rig_skin solo vigila el otro VFO si
 * cae dentro de la cascada del perfil actual. Con este plugin, si el otro
 * VFO está en un perfil de OTRO SDR (por ejemplo VFO A en 144 MHz y VFO B
 * en 27,275 MHz), el DW lo vigila igualmente y, cuando hay señal, salta a
 * ese perfil; al acabar la señal vuelve al perfil de origen.
 *
 * Cómo vigila: abre una segunda conexión oculta al servidor que solo recibe
 * la cascada del otro SDR (sin audio ni demodulador) y mide la señal en la
 * frecuencia del otro VFO con el mismo criterio que rig_skin (pico frente
 * al ruido de alrededor, con la sensibilidad del clic derecho del DW).
 *
 * Cuidados:
 *  - Solo vigila SDR distintos del actual. Dos perfiles del mismo SDR no se
 *    pueden oír a la vez.
 *  - La conexión oculta usa «setsdr», que nunca cambia el perfil de un SDR:
 *    en un SDR con varios perfiles (SDRplay, DAB) solo vigila si ese SDR ya
 *    está en el perfil que cubre la frecuencia; si no, avisa y no hace nada.
 *  - Antirrobot: entre dos cambios de perfil deja siempre al menos 12 s
 *    (el servidor solo castiga cambios a menos de 10 s) y la conexión
 *    oculta se abre pasados 11 s desde que se cargó la página.
 *  - Ocupa una plaza más de oyente (max_clients_per_ip) mientras está activo,
 *    salvo en DUAL si el otro receptor ya está en el perfil vigilado: entonces
 *    usa su cascada y no abre la conexión oculta.
 *
 * No modifica rig_skin ni profile_jump: se engancha a sus teclas y funciones.
 */
Plugins.dw_perfiles_ea7cl = Plugins.dw_perfiles_ea7cl || {};
Plugins.dw_perfiles_ea7cl._version = 1.0;
Plugins.dw_perfiles_ea7cl.no_css = true;

(function (P) {
	var ENTRE_CAMBIOS = 12000;   // ms mínimos entre dos cambios de perfil
	var TRAS_CARGA = 11000;      // ms tras cargar la página antes de abrir la conexión oculta
	var CON_SENAL = 1500;        // ms con señal para saltar (como rig_skin)
	var SIN_SENAL = 4000;        // ms sin señal para volver
	var TRAS_CAMBIO = 10500;     // ms tras un cambio de perfil antes de reabrir la conexión oculta
	var TIEMPO_SALTO = 20000;    // ms máximos para completar un salto

	var cargada = Date.now();
	var margen = 8;              // dB sobre el ruido (lo cambia el clic derecho del DW)

	// estado: 'apagado', 'preparando', 'casa' (vigilando), 'saltando', 'fuera', 'volviendo'
	var estado = 'apagado';
	var ws = null, cfg = {}, codec = null, ultimaFft = null, dicho = false, modoDicho = '';
	var obj = null;              // { freq, mod, key, sdr }
	var casaKey = null;          // perfil desde el que se vigila
	var ultimoCambio = 0;        // hora del último cambio de perfil hecho por nosotros
	var desde = null;            // desde cuándo hay (o no hay) señal
	var esperado = null;         // frecuencia que debe tener el receptor
	var miClick = false;         // el clic en A/B lo hacemos nosotros
	var reloj = null, plazo = null, esperaAbrir = null;
	var vistoKey = null;         // último perfil visto, para contar también los cambios a mano

	function $dw() { return $('.owrx-rig-key-dw').first(); }
	function $ab() {
		return $('#owrx-rig-keys-right .owrx-rig-key').filter(function () {
			return $(this).clone().children().remove().end().text().trim() === 'A/B';
		}).first();
	}
	function select() { return document.getElementById('openwebrx-sdr-profiles-listbox'); }
	function aviso(t) {
		try { if (Plugins.rig_skin && Plugins.rig_skin.flash) Plugins.rig_skin.flash(t); } catch (e) {}
	}
	function leer(k) {
		try { return (typeof LS !== 'undefined' && LS.has(k)) ? LS.loadStr(k) : null; } catch (e) { return null; }
	}
	// el VFO que no está activo (el que vigila el DW)
	function otroVfo() {
		var act = leer('rig_vfo_active') === 'B' ? 'B' : 'A';
		try { return JSON.parse(leer(act === 'A' ? 'rig_vfo_b' : 'rig_vfo_a')) || null; } catch (e) { return null; }
	}
	function enVentana(f) {
		return typeof center_freq !== 'undefined' && typeof bandwidth !== 'undefined' &&
			Math.abs(f - center_freq) < bandwidth / 2 - 5000;
	}
	function luz() {
		var $k = $dw();
		$k.toggleClass('highlighted', estado !== 'apagado');
		$k.toggleClass('dw-active', estado === 'fuera' || estado === 'saltando' || estado === 'volviendo');
	}

	// ---------- conexión oculta: solo cascada del otro SDR ----------
	function abrir() {
		cerrar();
		cfg = {};
		dicho = false;
		var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host +
			location.pathname.replace(/[^\/]*$/, '') + 'ws/';
		try { ws = new WebSocket(url); } catch (e) { fallo('DW: sin conexión'); return; }
		var w = ws;
		w.binaryType = 'arraybuffer';
		w.onopen = function () {
			w.send('SERVER DE CLIENT client=openwebrx.js type=receiver');
			w.send(JSON.stringify({ type: 'connectionproperties', params: { output_rate: 12000, hd_output_rate: 48000 } }));
			w.send(JSON.stringify({ type: 'setsdr', params: { sdr: obj.sdr } }));
		};
		w.onmessage = function (ev) { if (ws === w) recibir(ev); };
		w.onclose = function () {
			if (ws !== w) return;
			ws = null;
			if (estado !== 'apagado') fallo('DW: se cortó la vigilancia');
		};
	}
	function cerrar() {
		ultimaFft = null;   // una cascada vieja no vale para vigilar
		if (ws) { var w = ws; ws = null; try { w.close(); } catch (e) {} }
	}

	// 0.9: la conexión oculta cuenta como oyente y el LST la ponía en la frecuencia
	// de inicio del perfil. Se le dice al servidor la frecuencia y el modo que se
	// vigilan, sin 'start': no demodula ni manda audio.
	function decirSintonia() {
		if (dicho || !ws || ws.readyState !== 1 || !cubre(obj.freq)) return;
		dicho = true;
		modoDicho = '';
		var pr = { offset_freq: Math.round(obj.freq - cfg.center_freq) };
		try {
			var m = Modes.findByModulation(obj.mod);
			if (m && m.underlying && m.underlying.length) m = Modes.findByModulation(m.underlying[0]);
			// solo modos analógicos: los digitales arrancarían programas en el servidor
			if (m && /^(nfm|am|sam|usb|lsb|cw)$/.test(m.modulation)) {
				pr.mod = modoDicho = m.modulation;
				if (m.bandpass) { pr.low_cut = m.bandpass.low_cut; pr.high_cut = m.bandpass.high_cut; }
			}
		} catch (e) {}
		try { ws.send(JSON.stringify({ type: 'dspcontrol', params: pr })); } catch (e) {}
	}

	function recibir(ev) {
		if (typeof ev.data === 'string') {
			var m;
			try { m = JSON.parse(ev.data); } catch (e) { return; }
			if (m.type === 'config' && m.value) {
				for (var k in m.value) cfg[k] = m.value[k];
				if (cfg.sdr_id === obj.sdr && cfg.profile_id) {
					if (estado === 'preparando') comprobarPerfil();
					else if (estado !== 'apagado' && cfg.sdr_id + '|' + cfg.profile_id !== obj.key) fallo('DW: ese SDR está en otro perfil ahora');
					if (ws) decirSintonia();
				}
			} else if (m.type === 'backoff') {
				fallo(m.reason === 'Demasiados clientes' ? 'DW: no queda plaza de oyente' : 'DW: el servidor no deja vigilar');
			} else if (m.type === 'sdr_error') {
				fallo('DW: ese SDR no está disponible');
			}
			return;
		}
		if (cfg.sdr_id !== obj.sdr) return;
		var tipo = new Uint8Array(ev.data, 0, 1)[0];
		if (tipo !== 1) return;
		var datos = ev.data.slice(1), f32;
		if (cfg.fft_compression === 'adpcm') {
			if (!codec) codec = new ImaAdpcmCodec();
			codec.reset();
			var i16 = codec.decode(new Uint8Array(datos));
			var pad = typeof COMPRESS_FFT_PAD_N !== 'undefined' ? COMPRESS_FFT_PAD_N : 10;
			f32 = new Float32Array(i16.length - pad);
			for (var i = 0; i < f32.length; i++) f32[i] = i16[i + pad] / 100;
		} else {
			f32 = new Float32Array(datos);
		}
		ultimaFft = f32;
	}

	// el SDR vigilado debe estar YA en el perfil que cubre la frecuencia
	function comprobarPerfil() {
		var actual = cfg.sdr_id + '|' + cfg.profile_id;
		if (actual !== obj.key) {
			fallo('DW: ese SDR está en otro perfil ahora');
			return;
		}
		if (!cubre(obj.freq)) { fallo('DW: la frecuencia queda fuera de ese SDR'); return; }
		armar();
	}

	function armar() {
		clearTimeout(plazo);
		estado = 'casa';
		casaKey = select() ? select().value : null;
		esperado = UI.getFrequency();
		desde = null;
		luz();
		aviso('DW vigilando ' + (obj.freq / 1e6).toFixed(3) + ' MHz');
	}

	function cubre(f) {
		return cfg.center_freq && cfg.samp_rate && Math.abs(f - cfg.center_freq) < cfg.samp_rate / 2 - 5000;
	}

	// DUAL (doble_receptor): el otro receptor de la misma página
	function otraVentana() {
		try {
			if (window.frameElement && window.frameElement.id === 'drx-sub') return window.parent;
			var f = document.getElementById('drx-sub');
			return f && f.contentWindow;
		} catch (e) { return null; }
	}
	// si el otro receptor del DUAL ya está en el perfil vigilado, se usa su
	// cascada y no hace falta la conexión oculta (ahorra una plaza de oyente)
	function prestado() {
		if (!obj) return null;
		try {
			var w = otraVentana();
			if (!w || !w.Plugins || !w.Plugins.rig_skin) return null;
			var s = w.document.getElementById('openwebrx-sdr-profiles-listbox');
			var d = w.Plugins.rig_skin._lastFft;
			if (s && s.value === obj.key && d && d.length && typeof w.center_freq === 'number' && typeof w.bandwidth === 'number') {
				return { data: d, center: w.center_freq, rate: w.bandwidth };
			}
		} catch (e) {}
		return null;
	}
	function fuente() {
		var p = prestado();
		if (p) return p;
		// ya en el perfil vigilado (tras el salto): la cascada propia
		try {
			var s = select(), d = Plugins.rig_skin._lastFft;
			if (s && s.value === obj.key && d && d.length && typeof center_freq === 'number' && typeof bandwidth === 'number') {
				return { data: d, center: center_freq, rate: bandwidth };
			}
		} catch (e) {}
		if (ultimaFft && cfg.sdr_id + '|' + cfg.profile_id === obj.key) return { data: ultimaFft, center: cfg.center_freq, rate: cfg.samp_rate };
		return null;
	}

	// señal/ruido en f sobre la cascada vigilada, igual que rig_skin.snrAt
	function snr(f) {
		var src = fuente();
		if (!src || !src.rate || Math.abs(f - src.center) >= src.rate / 2 - 5000) return null;
		var data = src.data;
		var hz = src.rate / data.length;
		var c = (f - src.center) / hz + data.length / 2;
		var b0 = Math.max(0, Math.floor(c - 1500 / hz)), b1 = Math.min(data.length - 1, Math.ceil(c + 1500 / hz));
		var pk = -1000, b;
		for (b = b0; b <= b1; b++) if (data[b] > pk) pk = data[b];
		var g0 = Math.max(0, Math.floor(c - 8000 / hz)), g1 = Math.min(data.length - 1, Math.ceil(c + 8000 / hz));
		var guarda = 2000 / hz, vals = [];
		for (b = g0; b <= g1; b++) if (Math.abs(b - c) > guarda) vals.push(data[b]);
		if (vals.length < 4) return null;
		vals.sort(function (x, y) { return x - y; });
		return pk - vals[Math.floor(vals.length / 2)];
	}

	// ---------- saltos ----------
	function pulsarAB() {
		var $k = $ab();
		if (!$k.length) return false;
		miClick = true;
		try { $k.trigger('click'); } finally { miClick = false; }
		return true;
	}

	function saltar(destino, sig) {
		estado = sig;
		ultimoCambio = Date.now();
		luz();
		if (!pulsarAB()) { fallo('DW: no encuentro la tecla A/B'); return; }
		clearTimeout(plazo);
		plazo = setTimeout(function () {
			if (estado === sig) fallo('DW: no se pudo cambiar de perfil');
		}, TIEMPO_SALTO);
		P._destino = destino;
	}

	// ¿ya ha llegado el receptor al perfil y la frecuencia de destino?
	function llegado(d) {
		var s = select();
		return s && s.value === d.key && Math.abs(UI.getFrequency() - d.freq) <= 1;
	}

	// marca el VFO vigilado (también con el DW normal de rig_skin): late mientras
	// el DW escucha; al saltar al otro deja de latir y parpadea la tecla DW
	function marcarVigilado() {
		var $k = $dw();
		var vigila = $k.hasClass('highlighted') && !$k.hasClass('dw-active');
		$('.owrx-rig-vfo-box').each(function () {
			$(this).toggleClass('dwp-vigilado', vigila && !$(this).hasClass('active'));
		});
	}

	// ---------- 0.5: cada VFO recuerda su SQL ----------
	// Al pasar de un VFO a otro de otro perfil, el servidor pone el SQL de inicio
	// del perfil (p. ej. -150) y se perdía el que había dejado el oyente. Se guarda
	// el SQL de cada VFO (aparte en el SUB del DUAL) y se repone al volver a él.
	var SQL_CLAVE = (function () {
		try { if (window.frameElement && window.frameElement.id === 'drx-sub') return 'drs.ea7_vfo_sql'; } catch (e) {}
		return 'ea7_vfo_sql';
	})();
	var sqlAct = null, sqlPend = null, sqlBase = null, vuelta = null;
	function $sql() { return $('#openwebrx-panel-receiver .openwebrx-squelch-slider').first(); }
	function sqlGuardados() {
		try { return JSON.parse(localStorage.getItem(SQL_CLAVE)) || {}; } catch (e) { return {}; }
	}
	function sqlPoner(v) {
		var $s = $sql();
		if (!$s.length || String($s.val()) === String(v)) return;
		$s.val(v).trigger('input').trigger('change');
	}
	// 1.0 (19-12-2026): el SQL se guarda junto con el perfil en que se dejó
	// ({ v: SQL, k: perfil }). Solo se repone al volver a ese VFO (A/B, DW) o al
	// recargar la página en ese mismo perfil. En cualquier otro cambio de perfil
	// (lista, memorias, DX, teclado) manda el SQL del propio perfil, como hace
	// OpenWebRX. De la 0.6 a la 0.9 el de 144 FM se quedaba puesto en 40 m y la callaba.
	function sqlDe(act) {
		var g = sqlGuardados()[act];
		return g && typeof g === 'object' && isFinite(parseInt(g.v, 10)) ? g : null;
	}
	function perfilActual() {
		try { return String(currentprofile); } catch (e) { return ''; }
	}
	// cambio de perfil a medias: la barra del SQL todavía es la del perfil de antes
	function dePaso() {
		try {
			var s = select(), p = UI.getDemodulatorPanel();
			if (!s || !s.value || s.value !== perfilActual()) return true;
			if (p.centerFreqTimeout || !p.getDemodulator()) return true;
			// al abrir la página: perfil inicial, antes de saltar al recordado
			var r = Plugins.perfil_recordado;
			return !!(r && r._dePaso && r._dePaso());
		} catch (e) { return true; }
	}
	// 0.7: nunca se vuelve a poner más tarde: lo que toque el oyente (barra, tecla SQL
	// de rig, marca del S-meter, botón automático) manda y se guarda al momento.
	function vfoSql() {
		if (typeof UI === 'undefined' || !$sql().length) return;
		var act = leer('rig_vfo_active') === 'B' ? 'B' : 'A';
		if (sqlAct === null) sqlAct = act;
		else if (act !== sqlAct) { cambioVfo(act); return; }
		if (!dePaso()) vuelta = null;
		sqlGuardar(act);
	}
	function cambioVfo(act) {
		sqlAct = act;
		vuelta = null;
		clearTimeout(sqlPend);
		// rig_skin avisa antes de sintonizar: en cuanto acaba ya se sabe si el otro
		// VFO está en este perfil (se pone ahora) o en otro (entra con el arranque)
		sqlPend = setTimeout(function () {
			sqlPend = null;
			var g = sqlDe(act), s = select();
			if (!g || !s) return;
			if (s.value === perfilActual()) sqlPoner(g.v);
			else vuelta = { k: s.value, v: g.v };
		}, 0);
	}
	// rig_skin guarda el VFO activo (LS.save) justo al pulsar A/B, antes de sintonizar:
	// ahí mismo se pone el SQL de ese VFO, antes de que el oyente pueda tocar nada
	function engancharVfo() {
		if (typeof LS === 'undefined' || typeof LS.save !== 'function' || LS.save._dwp) return;
		var o = LS.save;
		var f = function (k, v) {
			var r = o.apply(this, arguments);
			try {
				if (k === 'rig_vfo_active' && sqlAct !== null && (v === 'A' || v === 'B') && v !== sqlAct) cambioVfo(v);
			} catch (e) {}
			return r;
		};
		f._dwp = true;
		LS.save = f;
	}
	// Durante ~0,4 s tras cambiar de perfil el receptor aún no está listo y OpenWebRX
	// no hace caso al SQL automático (el que pulsa la tecla SQL de rig): la pulsación
	// se perdía y había que darle otra vez. Se guarda y se hace en cuanto está listo
	// (y el S-meter ya mide el perfil nuevo), como mucho 3 s después.
	var autoPend = 0, autoReloj = null;
	function sqlListo() {
		try { return !!UI.getDemodulatorPanel().squelchAvailable(); } catch (e) { return true; }
	}
	function clicAuto(e) {
		var t = e.target && e.target.closest && e.target.closest('.openwebrx-squelch-auto');
		if (!t || !t.closest('#openwebrx-panel-receiver') || e._dwpAuto) return;
		if (sqlListo()) { autoPend = 0; return; }
		autoPend = Date.now();
		var visto = 0;
		clearInterval(autoReloj);
		autoReloj = setInterval(function () {
			var ahora = Date.now();
			if (!autoPend || ahora - autoPend > 3000) { autoPend = 0; clearInterval(autoReloj); return; }
			if (!sqlListo()) { visto = 0; return; }
			if (!visto) { visto = ahora; return; }
			if (ahora - visto < 300) return;
			autoPend = 0;
			clearInterval(autoReloj);
			var b = document.querySelector('#openwebrx-panel-receiver .openwebrx-squelch-auto');
			if (!b) return;
			var ev = new MouseEvent('click', { bubbles: true, cancelable: true });
			ev._dwpAuto = true;
			b.dispatchEvent(ev);
			// la tecla SQL de rig se enciende con el valor nuevo
			try { $('#openwebrx-panel-receiver .openwebrx-squelch-slider').trigger('input'); } catch (er) {}
		}, 100);
	}
	function sqlGuardar(act) {
		if (sqlPend || sqlAct === null) return;
		act = act || (leer('rig_vfo_active') === 'B' ? 'B' : 'A');
		if (act !== sqlAct) return;
		var v = parseInt($sql().val(), 10);
		if (!isFinite(v)) return;
		if (dePaso()) {
			// el oyente ha tocado el SQL mientras entra el otro perfil: vale para ese
			if (sqlBase !== null && v !== sqlBase && select()) vuelta = { k: select().value, v: v };
			if (sqlBase !== null) sqlBase = v;
			return;
		}
		sqlBase = v;
		var todos = sqlGuardados(), k = perfilActual(), g = todos[act];
		if (!g || g.v !== v || g.k !== k) {
			todos[act] = { v: v, k: k };
			try { localStorage.setItem(SQL_CLAVE, JSON.stringify(todos)); } catch (e) {}
		}
	}

	// 0.6: al cambiar de perfil OpenWebRX arranca el receptor con el SQL del perfil
	// (-150) y se oía ruido hasta que se reponía el del VFO. Ahora el SQL guardado
	// del VFO activo entra en los parámetros con los que arranca: no hay hueco.
	// 1.0: solo si se vuelve a ese VFO o el perfil es el mismo en que se guardó.
	function engancharArranque() {
		if (typeof DemodulatorPanel === 'undefined' || !DemodulatorPanel.prototype.collectParams) return false;
		var orig = DemodulatorPanel.prototype.collectParams;
		if (orig._dwp) return true;
		var nuevo = function () {
			var p = orig.apply(this, arguments);
			try {
				var act = leer('rig_vfo_active') === 'B' ? 'B' : 'A';
				var k = perfilActual(), g = sqlDe(act);
				if (vuelta && vuelta.k === k) p.squelch_level = vuelta.v;
				else if (g && g.k === k) p.squelch_level = g.v;
				// con el SQL cerrado, fuera el golpe de ruido del arranque
				if (p && p.squelch_level > -150) arranque = { t: Date.now(), primero: 0 };
			} catch (e) {}
			return p;
		};
		nuevo._dwp = true;
		DemodulatorPanel.prototype.collectParams = nuevo;
		// la barra se mueve sola al arrancar el receptor: eso no lo ha tocado el oyente
		var arrancar = DemodulatorPanel.prototype.startDemodulator;
		DemodulatorPanel.prototype.startDemodulator = function () {
			var r = arrancar.apply(this, arguments);
			var v = parseInt($sql().val(), 10);
			if (sqlBase !== null && isFinite(v)) sqlBase = v;
			return r;
		};
		engancharAudio();
		return true;
	}

	// Al arrancar el receptor de un perfil, el silenciador del servidor tarda un
	// momento en cerrarse y llegan ~0,2 s de ruido aunque el SQL esté bien puesto.
	// Se calla el audio desde el arranque hasta 0,4 s después del primer trozo que
	// llega (como mucho 3 s). Solo si el SQL está cerrado (por encima de -150).
	var arranque = null;
	function callar() {
		if (!arranque) return false;
		var ahora = Date.now();
		if (ahora - arranque.t > 3000) { arranque = null; return false; }
		if (!arranque.primero) arranque.primero = ahora;
		if (ahora - arranque.primero > 400) { arranque = null; return false; }
		return true;
	}
	function engancharAudio() {
		if (typeof AudioEngine === 'undefined') return;
		['pushAudio', 'pushHdAudio', 'pushHdStereo'].forEach(function (n) {
			var o = AudioEngine.prototype[n];
			if (typeof o !== 'function' || o._dwp) return;
			var f = function (data) {
				// sin comprimir se puede tirar el trozo; comprimido (ADPCM) hay que
				// pasarlo para no descolocar el descompresor
				if (this.compression !== 'adpcm' && callar()) return;
				return o.apply(this, arguments);
			};
			f._dwp = true;
			AudioEngine.prototype[n] = f;
		});
	}

	function tick() {
		marcarVigilado();
		var s = select(), ahora = Date.now();
		try { vfoSql(); } catch (e) {}
		// cualquier cambio de perfil (también a mano) cuenta para la pausa antirrobot
		if (s && s.value !== vistoKey) {
			if (vistoKey !== null && ahora - ultimoCambio > 1500) ultimoCambio = ahora;
			vistoKey = s.value;
		}
		if (estado === 'apagado' || estado === 'preparando' || typeof UI === 'undefined') return;
		// sin cascada prestada ni propia: hace falta la conexión oculta
		if (!ws && !fuente() && ahora - cargada >= TRAS_CARGA && ahora - ultimoCambio >= TRAS_CAMBIO) abrir();
		var nivel = snr(obj.freq);
		var hay = nivel !== null && nivel >= margen;
		var nohay = nivel === null || nivel < margen - 3;

		if (estado === 'casa') {
			// el oyente cambió de perfil a mano: se apaga
			if (s && casaKey && s.value !== casaKey) { apagar('DW apagado (cambio de perfil)'); return; }
			esperado = UI.getFrequency();
			if (hay) {
				if (desde === null) desde = ahora;
				if (ahora - desde >= CON_SENAL && ahora - ultimoCambio >= ENTRE_CAMBIOS) {
					P._casa = { key: s ? s.value : null, freq: UI.getFrequency() };
					desde = null;
					saltar({ key: obj.key, freq: obj.freq }, 'saltando');
				}
			} else desde = null;
		} else if (estado === 'saltando') {
			if (llegado(P._destino)) {
				clearTimeout(plazo);
				estado = 'fuera';
				// ya se oye con el receptor propio: la oculta sobra (salía repetida en el
				// LST y ocupaba plaza). Al volver se abre otra vez, dentro de la pausa de 12 s
				cerrar();
				esperado = UI.getFrequency();
				desde = null;
				luz();
			}
		} else if (estado === 'fuera') {
			// el oyente movió el dial o cambió de perfil: se queda ahí y se apaga el DW
			if ((s && s.value !== obj.key) || Math.abs(UI.getFrequency() - esperado) > 1) {
				fallo('DW apagado: te quedas aquí');
				return;
			}
			if (nohay) {
				if (desde === null) desde = ahora;
				if (ahora - desde >= SIN_SENAL && ahora - ultimoCambio >= ENTRE_CAMBIOS) {
					desde = null;
					saltar(P._casa, 'volviendo');
				}
			} else desde = null;
		} else if (estado === 'volviendo') {
			if (llegado(P._casa)) {
				clearTimeout(plazo);
				estado = P._apagarAlVolver ? 'apagado' : 'casa';
				if (estado === 'apagado') { P._apagarAlVolver = false; cerrar(); }
				casaKey = s ? s.value : null;
				esperado = UI.getFrequency();
				desde = null;
				luz();
			}
		}
	}

	// ---------- encender / apagar ----------
	function encender(otro, destino) {
		obj = { freq: otro.freq, mod: otro.mod, key: destino.key, sdr: destino.key.split('|')[0] };
		estado = 'preparando';
		luz();
		var p = prestado();
		if (p) {
			// DUAL: el otro receptor ya está en ese perfil; se vigila con su cascada
			if (Math.abs(obj.freq - p.center) >= p.rate / 2 - 5000) { fallo('DW: la frecuencia queda fuera de ese SDR'); return; }
			armar();
			return;
		}
		var falta = TRAS_CARGA - (Date.now() - cargada);
		if (falta > 0) aviso('DW: preparando…');
		clearTimeout(esperaAbrir);
		esperaAbrir = setTimeout(function () {
			if (estado !== 'preparando') return;
			abrir();
			clearTimeout(plazo);
			plazo = setTimeout(function () {
				if (estado === 'preparando') fallo('DW: el otro SDR no responde');
			}, 15000);
		}, Math.max(0, falta));
		if (!reloj) reloj = setInterval(tick, 500);
	}

	function apagar(texto) {
		clearTimeout(esperaAbrir);
		clearTimeout(plazo);
		if (estado === 'fuera' && P._casa) {
			// como el DW de rig_skin: al apagarlo estando en el otro VFO se vuelve,
			// pero respetando la pausa entre cambios de perfil
			var falta = ENTRE_CAMBIOS - (Date.now() - ultimoCambio);
			P._apagarAlVolver = true;
			if (falta > 0) aviso('DW: vuelvo en ' + Math.ceil(falta / 1000) + ' s');
			setTimeout(function () {
				if (estado === 'fuera') saltar(P._casa, 'volviendo');
			}, Math.max(0, falta));
			return;
		}
		estado = 'apagado';
		P._apagarAlVolver = false;
		cerrar();
		luz();
		if (texto) aviso(texto);
	}

	function fallo(texto) {
		estado = 'apagado';
		P._apagarAlVolver = false;
		clearTimeout(esperaAbrir);
		clearTimeout(plazo);
		cerrar();
		luz();
		aviso(texto);
	}

	// clic en DW: decide si es para rig_skin (mismo perfil) o para nosotros
	function clicDw(e) {
		var $k = $dw();
		if (!$k.length || !$.contains(document, $k[0])) return;
		if (e.target !== $k[0] && !$.contains($k[0], e.target)) return;
		// los clics en el menú de sensibilidad son de rig_skin; apuntamos el valor
		var $item = $(e.target).closest('.owrx-rig-rit-menu-item');
		if ($item.length) {
			var db = parseInt($item.text(), 10);
			if (db > 0) margen = db;
			return;
		}
		if (estado !== 'apagado') {
			e.stopImmediatePropagation();
			e.preventDefault();
			apagar('DW apagado');
			return;
		}
		if (typeof UI === 'undefined') return;
		var otro = otroVfo();
		if (!otro || !otro.freq || enVentana(otro.freq)) return;   // lo hace rig_skin
		var pj = Plugins.profile_jump;
		var s = select();
		if (!pj || typeof pj.find !== 'function' || !s) return;
		var destino = pj.find(otro.freq);
		if (!destino) return;                                      // rig_skin avisa como siempre
		e.stopImmediatePropagation();
		e.preventDefault();
		if (destino.key.split('|')[0] === s.value.split('|')[0]) {
			Plugins.rig_skin.pulseKey && Plugins.rig_skin.pulseKey($k);
			aviso('DW: mismo SDR, no se puede vigilar a la vez');
			return;
		}
		encender(otro, destino);
	}

	// A/B pulsado por el oyente: el DW entre perfiles se apaga
	function clicAb(e) {
		if (miClick || estado === 'apagado') return;
		var $k = $ab();
		if (!$k.length || (e.target !== $k[0] && !$.contains($k[0], e.target))) return;
		estado = 'apagado';
		cerrar();
		luz();
	}

	P.init = function () {
		// el LED de rig_skin (14x4 px, verde sobre la tecla encendida) casi no se ve:
		// mientras está en el otro VFO parpadea la tecla DW entera
		if (!document.getElementById('dwp-estilo')) {
			var st = document.createElement('style');
			st.id = 'dwp-estilo';
			st.textContent = '@keyframes dwp-parpadeo{0%{opacity:1}50%{opacity:.3}}' +
				'#openwebrx-panel-receiver .owrx-rig-key-dw.dw-active{animation:dwp-parpadeo 1s step-end infinite}' +
				// la frecuencia vigilada late despacio mientras el DW está a la escucha
				'@keyframes dwp-vigila{0%,100%{color:inherit;text-shadow:none}50%{color:#ffb347;text-shadow:0 0 8px rgba(255,152,0,.85)}}' +
				'.owrx-rig-vfo-box.dwp-vigilado .owrx-rig-vfo-freq,.owrx-rig-vfo-box.dwp-vigilado .owrx-rig-vfo-freq *{animation:dwp-vigila 2.4s ease-in-out infinite}';
			document.head.appendChild(st);
		}
		document.addEventListener('click', clicDw, true);
		document.addEventListener('click', clicAb, true);
		try { engancharArranque(); } catch (e) {}
		try { engancharVfo(); } catch (e) {}
		// lo que toque el oyente en el SQL se guarda al momento (la tecla SQL de rig y
		// el botón automático mueven la barra sin avisar: se mira tras cada clic)
		// al momento (el arranque del receptor lee lo guardado) y otra vez un poco después
		var guardarYa = function () {
			try { sqlGuardar(); } catch (e) {}
			setTimeout(function () { try { sqlGuardar(); } catch (e) {} }, 60);
		};
		$(document).on('change input', '.openwebrx-squelch-slider', guardarYa);
		document.addEventListener('click', guardarYa, false);
		document.addEventListener('pointerup', guardarYa, false);
		document.addEventListener('click', clicAuto, true);
		if (!reloj) reloj = setInterval(tick, 500);
		window.addEventListener('pagehide', cerrar);
		return true;
	};

	// para pruebas
	P._margen = function (db) { if (db > 0) margen = db; return margen; };
	// lo que vigila la conexión oculta, para que el LST sepa de quién es (listeners 1.8)
	P._vigila = function () {
		return ws && dicho && obj ? { profile_key: obj.key, frequency: Math.round(obj.freq), mode_id: modoDicho } : null;
	};
	P._estado = function () {
		return { estado: estado, ultimoCambio: ultimoCambio, margen: margen, obj: obj, cfg: { sdr_id: cfg.sdr_id, profile_id: cfg.profile_id, center_freq: cfg.center_freq, samp_rate: cfg.samp_rate }, snr: obj ? snr(obj.freq) : null, fuente: obj ? (prestado() ? 'prestada' : (ws ? 'oculta' : 'propia o ninguna')) : null };
	};
})(Plugins.dw_perfiles_ea7cl);
