/*
 * rig_volumen_ea7cl - plugin local de EA7CL para OpenWebRX+
 *
 * TODO lo del volumen del receptor (MAIN) está en este plugin:
 *  - Barra VOL en el frontal del equipo de rig_skin (no depende de CONTROLES).
 *    Pulsar "VOL" silencia/activa el audio (igual que MUTE); en MUTE se pone
 *    "MUTE" en rojo.
 *  - MUTE (tecla MUTE, VOL o el altavoz de CONTROLES) sin mover las barras:
 *    se quedan donde estaban y al quitar el MUTE vuelve ese volumen. Moverlas
 *    en MUTE cambia el volumen al que volverá, sin quitar el MUTE.
 *  - Rueda del ratón en las dos barras (VOL y la de CONTROLES): un paso por
 *    golpe de rueda, también en MUTE; la página no se desplaza.
 *  - Las dos barras siempre iguales, al momento.
 * No modifica rig_skin ni OpenWebRX: sus actualizaciones no lo borran.
 * El VOL del SUB del doble receptor copia este comportamiento.
 *
 * 0.7.1: etiqueta con el valor encima de la barra BAL al moverla (como en DUAL).
 * 0.7: barra BAL (balance L/R) a la mitad de la línea de VOL, en el receptor
 *      simple (también en la página ?dual fuera de DUAL). En DUAL manda el
 *      balance de cada receptor del doble receptor.
 * 0.6: todo en el plugin (antes la rueda era la de OpenWebRX) y la barra de
 *      CONTROLES sigue a la VOL también en MUTE.
 * 0.5: rueda con step="1" (la de OpenWebRX). 0.4: MUTE sin mover la barra.
 */
Plugins.rig_volumen_ea7cl = Plugins.rig_volumen_ea7cl || {};
Plugins.rig_volumen_ea7cl._version = '0.7.1';
Plugins.rig_volumen_ea7cl.no_css = true;

// cuánto sube o baja cada golpe de rueda
Plugins.rig_volumen_ea7cl.PASO_RUEDA = 1;

Plugins.rig_volumen_ea7cl.CSS =
	'#ea7-vol{display:flex;align-items:center;gap:8px;padding:4px 10px 2px 12px;' +
	'font:bold 9pt roboto-mono,monospace;color:#c5ced6}' +
	'#ea7-vol .ea7-vol-ico{cursor:pointer;min-width:34px;text-align:center;padding:2px 4px;border-radius:3px;' +
	'background:linear-gradient(#31363c,#262a2f);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.5);user-select:none}' +
	'#ea7-vol .ea7-vol-ico.muted{color:#ff5050}' +
	// color de la barra (amarillo oro)
	'#ea7-vol input{flex:1 1 auto;accent-color:#ffd700;cursor:pointer;height:14px}' +
	'#ea7-vol .ea7-vol-val{min-width:30px;text-align:right;color:#ffd700}' +
	// vista apaisada (dos columnas): la columna izquierda termina en la fila de
	// los circulitos de paso, para que la barra no salte a la columna derecha
	'body.theme-rig #openwebrx-panel-receiver.rig-wide > #id-step-freq{break-after:column;-webkit-column-break-after:always}';

// ---- estado del volumen ----

Plugins.rig_volumen_ea7cl._silenciado = function () {
	return typeof UI.volumeMuted === 'number' && UI.volumeMuted >= 0;
};

// volumen que se ve en las barras: en MUTE, el que volverá al quitarlo
Plugins.rig_volumen_ea7cl._valor = function () {
	return Math.round(+(this._silenciado() ? UI.volumeMuted : UI.volume)) || 0;
};

// poner un volumen desde cualquier barra o la rueda
Plugins.rig_volumen_ea7cl._poner = function (v) {
	v = Math.min(150, Math.max(0, Math.round(+v) || 0));
	if (this._silenciado()) UI.volumeMuted = v;   // en MUTE: solo el volumen al que volverá
	else UI.setVolume(v);
	this._pintar();
};

// las dos barras, el número y el letrero VOL/MUTE iguales al estado actual
Plugins.rig_volumen_ea7cl._pintar = function (salvo) {
	var v = this._valor();
	var silenciado = this._silenciado();
	$('#ea7-vol input, #openwebrx-panel-volume').each(function () {
		if (this !== salvo && +this.value !== v) this.value = v;
	});
	$('#ea7-vol .ea7-vol-val').text(v);
	$('#ea7-vol .ea7-vol-ico').toggleClass('muted', silenciado).text(silenciado ? 'MUTE' : 'VOL');
};

// ---- barra VOL en el frontal del rig ----

Plugins.rig_volumen_ea7cl._montar = function () {
	if (document.getElementById('ea7-vol')) return;
	var $linea = $('#owrx-rig-knob-line');
	if (!$linea.length) return;
	var self = this;

	var $fila = $('<div id="ea7-vol" class="openwebrx-panel-line">');
	var $val = $('<span class="ea7-vol-val">');
	var $ico = $('<span class="ea7-vol-ico" title="Silenciar / activar el audio">VOL</span>');
	var $sl = $('<input type="range" min="0" max="150" step="1" title="Volumen (también con la rueda del ratón)">');

	$ico.on('click', function () { UI.toggleMute(); });
	$sl.on('input change', function () {
		self._poner(this.value);
	});
	this._rueda($sl);

	$fila.append($ico, $sl, $val);
	$linea.after($fila);
	this._pintar();
};

// rueda del ratón propia: un paso por golpe, también en MUTE. Corta el
// evento para que no actúe además la rueda de OpenWebRX (initSliders) ni se
// desplace la página.
Plugins.rig_volumen_ea7cl._rueda = function ($barra) {
	var self = this;
	$barra.on('wheel', function (e) {
		var ev = e.originalEvent || e;
		var d = ev.deltaY || ev.deltaX || 0;
		e.preventDefault();
		e.stopPropagation();
		if (!d) return;
		self._poner(self._valor() + (d < 0 ? 1 : -1) * self.PASO_RUEDA);
	});
};

// ---- MUTE y barra de CONTROLES de OpenWebRX ----

Plugins.rig_volumen_ea7cl._enganchar = function () {
	if (this._enganchado) return;
	this._enganchado = true;
	var self = this;

	// tras cualquier cambio de volumen o MUTE (venga de donde venga), barras iguales
	var setVolume = UI.setVolume;
	UI.setVolume = function () {
		var r = setVolume.apply(this, arguments);
		self._pintar();
		return r;
	};
	var toggleMute = UI.toggleMute;
	UI.toggleMute = function () {
		var r = toggleMute.apply(this, arguments);
		self._pintar();            // OpenWebRX bajaba la barra a 0: vuelve a su sitio
		return r;
	};

	// barra de CONTROLES movida en MUTE: que OpenWebRX no quite el silencio,
	// solo cambia el volumen al que volverá
	['input', 'change'].forEach(function (tipo) {
		document.addEventListener(tipo, function (e) {
			var t = e.target;
			if (!t || t.id !== 'openwebrx-panel-volume' || !self._silenciado()) return;
			e.stopPropagation();
			UI.volumeMuted = Math.min(150, Math.max(0, Math.round(+t.value)));
			self._pintar(t);
		}, true);
	});

	var $controles = $('#openwebrx-panel-volume');
	if ($controles.length) this._rueda($controles);
	this._pintar();
};


// ---- 0.7: balance L/R del receptor simple ----
// Barra BAL a la mitad de la línea de VOL. De -10 (todo a la izquierda) a +10
// (todo a la derecha), en pasos de 10 %: el lado hacia el que se va se queda
// al 100 % y el otro baja. Se guarda en este navegador (rig_balance).
// En DUAL (doble_receptor) no se ve ni toca el sonido: allí cada receptor
// tiene su propio balance (barra BAL y rueda sobre L/R).
// El paso de balance solo se mete en el audio cuando alguien lo saca del
// centro: quien no lo usa sigue con el audio tal cual.

Plugins.rig_volumen_ea7cl.CSS +=
	'#ea7-vol > input{min-width:0!important;width:0!important;flex:1 1 0!important}' +
	'#ea7-vol > #ea7-bal{flex:1 1 0;min-width:0;display:inline-flex;align-items:center;gap:3px;margin-left:2px;' +
	'cursor:pointer;touch-action:none;user-select:none;outline:none;font:bold 8pt roboto-mono,monospace;color:#8c98a4}' +
	'html.drx-dual #ea7-vol > #ea7-bal{display:none!important}' +
	'#ea7-bal > b{font-weight:bold;pointer-events:none}' +
	'#ea7-bal .ea7-bal-pista{position:relative;display:inline-block;flex:1 1 auto;min-width:40px;height:6px;border-radius:3px;' +
	'background:#3a4048;box-shadow:inset 0 1px 2px rgba(0,0,0,.6)}' +
	'#ea7-bal .ea7-bal-centro{position:absolute;left:50%;top:-3px;width:2px;height:12px;margin-left:-1px;background:#c5ced6;opacity:.7}' +
	'#ea7-bal .ea7-bal-mando{position:absolute;left:50%;top:50%;width:10px;height:12px;margin:-6px 0 0 -5px;border-radius:3px;' +
	'background:linear-gradient(#e6edf3,#9aa6b2);box-shadow:0 1px 2px rgba(0,0,0,.7)}' +
	'#ea7-bal.ea7-bal-fuera .ea7-bal-mando{background:linear-gradient(#ffe866,#d4a800)}' +
	'#ea7-bal:focus-visible .ea7-bal-pista{box-shadow:0 0 0 1px #ffd700}' +
	'#ea7-bal-etq{display:none;position:fixed;z-index:10000;pointer-events:none;padding:2px 7px;border-radius:4px;' +
	'background:rgba(0,0,0,.85);border:1px solid #555;color:#eee;font:12px/1.3 sans-serif;white-space:nowrap}' +
	'html.drx-dual #ea7-bal-etq{display:none!important}';

Plugins.rig_volumen_ea7cl.balance = 0;
Plugins.rig_volumen_ea7cl._audioBal = null;

Plugins.rig_volumen_ea7cl._enDual = function () {
	if (document.documentElement.classList.contains('drx-dual')) return true;
	// el SUB del doble receptor siempre está en DUAL
	try { var m = window.frameElement; if (m && m.id === 'drx-sub') return true; } catch (e) {}
	return false;
};

Plugins.rig_volumen_ea7cl._ganancias = function () {
	var b = this._enDual() ? 0 : this.balance;
	return { L: b > 0 ? (10 - b) / 10 : 1, R: b < 0 ? (10 + b) / 10 : 1 };
};

Plugins.rig_volumen_ea7cl._textoBal = function () {
	var g = this._ganancias();
	return 'L ' + Math.round(g.L * 100) + ' % · R ' + Math.round(g.R * 100) + ' %';
};

// todo lo que iba a los altavoces pasa antes por el balance (también el DSP,
// el estéreo y el doble receptor), igual que hace doble_receptor con L/R
Plugins.rig_volumen_ea7cl._prepararBal = function () {
	if (this._audioBal) return true;
	var ae = window.audioEngine;
	if (!ae || !ae.audioContext || !ae.gainNode) return false;
	var ctx = ae.audioContext;
	var AN = AudioNode.prototype;
	var conectar = AN.connect, desconectar = AN.disconnect;
	var entrada = ctx.createGain();
	entrada.channelCount = 2;
	entrada.channelCountMode = 'explicit';
	entrada.channelInterpretation = 'speakers';
	var separar = ctx.createChannelSplitter(2);
	var bIzq = ctx.createGain(), bDer = ctx.createGain();
	var salida = ctx.createChannelMerger(2);
	conectar.call(entrada, separar);
	conectar.call(separar, bIzq, 0);
	conectar.call(separar, bDer, 1);
	conectar.call(bIzq, salida, 0, 0);
	conectar.call(bDer, salida, 0, 1);
	conectar.call(salida, ctx.destination);
	this._audioBal = { ctx: ctx, izq: bIzq, der: bDer, entrada: entrada, salida: salida };
	AN.connect = function (dest) {
		if (dest && this !== salida && dest === ctx.destination && this.context === ctx) {
			var a = Array.prototype.slice.call(arguments);
			a[0] = entrada;
			return conectar.apply(this, a);
		}
		return conectar.apply(this, arguments);
	};
	AN.disconnect = function (dest) {
		if (dest && this !== salida && dest === ctx.destination && this.context === ctx) {
			var a = Array.prototype.slice.call(arguments);
			a[0] = entrada;
			return desconectar.apply(this, a);
		}
		return desconectar.apply(this, arguments);
	};
	// lo que ya iba a los altavoces: la salida de OpenWebRX pasa ahora por el
	// balance. Si el doble receptor ya había puesto su reparto, sus envolturas
	// hacen que quede así: OpenWebRX → balance → reparto → altavoces (y si lo
	// pone después, OpenWebRX → reparto → balance → altavoces): siempre en
	// serie. Si la salida no iba a los altavoces (Audio DSP encendido), no se
	// toca: el DSP rehace sus conexiones justo abajo.
	try {
		desconectar.call(ae.gainNode, ctx.destination);
		conectar.call(ae.gainNode, entrada);
	} catch (e) {}
	try {
		var adsp = window.Plugins && Plugins.audio_dsp;
		if (adsp && typeof adsp._reconnect === 'function') adsp._reconnect();
	} catch (e) {}
	return true;
};

// cambio de ganancia sin chasquido (como doble_receptor 2.1.21)
Plugins.rig_volumen_ea7cl._suave = function (param, v) {
	if (param._ea7Objetivo === v) return;
	param._ea7Objetivo = v;
	var ctx = this._audioBal.ctx, t = ctx.currentTime;
	try {
		if (ctx.state !== 'running') {
			param.cancelScheduledValues(0);
			param.value = v;
			return;
		}
		if (typeof param.cancelAndHoldAtTime === 'function') {
			param.cancelAndHoldAtTime(t);
		} else {
			var ahora = param.value;
			param.cancelScheduledValues(t);
			param.setValueAtTime(ahora, t);
		}
		param.setTargetAtTime(v, t, 0.025 / 3);
	} catch (e) {
		param.value = v;
	}
};

Plugins.rig_volumen_ea7cl._aplicarBal = function () {
	var g = this._ganancias();
	if (this.balance !== 0 || this._audioBal) this._prepararBal();
	if (this._audioBal) {
		this._suave(this._audioBal.izq.gain, g.L);
		this._suave(this._audioBal.der.gain, g.R);
	}
	var b = document.getElementById('ea7-bal');
	if (b) {
		b.querySelector('.ea7-bal-mando').style.left = ((this.balance + 10) * 5) + '%';
		b.setAttribute('aria-valuenow', String(this.balance));
		b.setAttribute('aria-valuetext', this._textoBal());
		b.title = 'Balance: ' + this._textoBal() +
			' (arrastrar, clic o rueda del ratón; doble clic para el centro)';
		b.classList.toggle('ea7-bal-fuera', this.balance !== 0);
	}
};

// junto: la barra que se ha tocado. Entonces sale encima un momento la
// etiqueta con el valor, igual que en DUAL (también si ya estaba en el tope)
Plugins.rig_volumen_ea7cl._ponerBal = function (v, junto) {
	v = Math.max(-10, Math.min(10, Math.round(+v) || 0));
	if (v !== this.balance) {
		this.balance = v;
		try { localStorage.setItem('rig_balance', String(v)); } catch (e) {}
		this._aplicarBal();
	}
	if (junto) this._etiquetaBal(junto);
};

// 0.7.1: etiqueta «Balance: L 100 % · R 60 %» durante 1,2 s, como la del DUAL
Plugins.rig_volumen_ea7cl._etiquetaBal = function (k) {
	var e = document.getElementById('ea7-bal-etq');
	if (!e) {
		e = document.createElement('div');
		e.id = 'ea7-bal-etq';
		e.setAttribute('translate', 'no');
		document.body.appendChild(e);
	}
	e.textContent = this.balance === 0 ? 'Balance: centro' : 'Balance: ' + this._textoBal();
	var r = k.getBoundingClientRect();
	e.style.display = 'block';
	var x = Math.round(r.left + r.width / 2 - e.offsetWidth / 2);
	x = Math.max(2, Math.min(document.documentElement.clientWidth - e.offsetWidth - 2, x));
	var y = Math.round(r.top - e.offsetHeight - 4);
	if (y < 2) y = Math.round(r.bottom + 4);
	e.style.left = x + 'px';
	e.style.top = y + 'px';
	clearTimeout(this._etqTiempo);
	this._etqTiempo = setTimeout(function () { e.style.display = 'none'; }, 1200);
};

Plugins.rig_volumen_ea7cl._montarBal = function () {
	var fila = document.getElementById('ea7-vol');
	if (!fila) return;
	var b = document.getElementById('ea7-bal');
	if (b && b.parentNode === fila) return;
	var self = this;
	if (!b) {
		// no es un <input>: _pintar pone el volumen en todos los <input> de la línea
		b = document.createElement('span');
		b.id = 'ea7-bal';
		b.setAttribute('translate', 'no');
		b.setAttribute('role', 'slider');
		b.setAttribute('tabindex', '0');
		b.setAttribute('aria-label', 'Balance');
		b.setAttribute('aria-valuemin', '-10');
		b.setAttribute('aria-valuemax', '10');
		b.innerHTML = '<b>L</b><span class="ea7-bal-pista"><i class="ea7-bal-centro"></i>' +
			'<i class="ea7-bal-mando"></i></span><b>R</b>';
		var pista = b.querySelector('.ea7-bal-pista');
		var desdeRaton = function (ev) {
			var r = pista.getBoundingClientRect();
			if (!r.width) return;
			self._ponerBal(((ev.clientX - r.left) / r.width) * 20 - 10, b);
		};
		var arrastrando = false;
		b.addEventListener('pointerdown', function (ev) {
			if (ev.button !== 0) return;
			ev.preventDefault();
			ev.stopPropagation();
			arrastrando = true;
			try { b.setPointerCapture(ev.pointerId); } catch (e) {}
			b.focus();
			desdeRaton(ev);
		});
		b.addEventListener('pointermove', function (ev) { if (arrastrando) desdeRaton(ev); });
		var soltar = function () { arrastrando = false; };
		b.addEventListener('pointerup', soltar);
		b.addEventListener('pointercancel', soltar);
		b.addEventListener('dblclick', function (ev) {
			ev.preventDefault();
			ev.stopPropagation();
			self._ponerBal(0, b);
		});
		// rueda: hacia arriba, a la derecha. Un paso por muesca del ratón (sea
		// cual sea el aumento de Windows); el touchpad suma hasta una muesca
		var acum = 0, hora = 0;
		b.addEventListener('wheel', function (ev) {
			ev.preventDefault();
			ev.stopPropagation();
			var d = ev.deltaY || ev.deltaX;
			if (!d) return;
			if (ev.deltaMode === 1) d *= 33;
			else if (ev.deltaMode === 2) d *= 800;
			var pasos;
			if (Math.abs(d) >= 40) {
				acum = 0;
				pasos = (d < 0 ? -1 : 1) * Math.max(1, Math.round(Math.abs(d) / 100));
			} else {
				var ahora = Date.now();
				if (ahora - hora > 400 || (acum && (acum < 0) !== (d < 0))) acum = 0;
				hora = ahora;
				acum += d;
				pasos = acum < 0 ? Math.ceil(acum / 100) : Math.floor(acum / 100);
				if (!pasos) return;
				acum -= pasos * 100;
			}
			self._ponerBal(self.balance - pasos, b);
		}, { passive: false });
		b.addEventListener('keydown', function (ev) {
			var k = ev.key, v = self.balance;
			if (k === 'ArrowLeft' || k === 'ArrowDown') v--;
			else if (k === 'ArrowRight' || k === 'ArrowUp') v++;
			else if (k === 'Home') v = -10;
			else if (k === 'End') v = 10;
			else if (k === '0' || k === 'Escape') v = 0;
			else return;
			ev.preventDefault();
			ev.stopPropagation();
			self._ponerBal(v, b);
		});
	}
	// antes de la barra BAL del doble receptor, si está
	var drx = document.getElementById('drx-bal');
	if (drx && drx.parentNode === fila) fila.insertBefore(b, drx);
	else fila.appendChild(b);
	this._aplicarBal();
};

Plugins.rig_volumen_ea7cl.init = function () {
	if (typeof UI === 'undefined' || typeof UI.setVolume !== 'function' || typeof UI.toggleMute !== 'function') {
		console.error('rig_volumen_ea7cl: no encuentro los controles de volumen de OpenWebRX.');
		return false;
	}
	var self = this;
	self._enganchar();
	try {
		var b = parseInt(localStorage.getItem('rig_balance'), 10);
		if (!isNaN(b)) self.balance = Math.max(-10, Math.min(10, b));
	} catch (e) {}
	var st = document.createElement('style');
	st.id = 'rig-volumen-ea7cl-style';
	st.textContent = this.CSS;
	document.head.appendChild(st);
	// rig_skin monta su frontal más tarde (y puede rehacerlo): se mira cada segundo
	setInterval(function () {
		self._montar();
		self._pintar(document.activeElement);
		self._montarBal();
		self._aplicarBal();   // al entrar o salir de DUAL
	}, 1000);
	return true;
};
