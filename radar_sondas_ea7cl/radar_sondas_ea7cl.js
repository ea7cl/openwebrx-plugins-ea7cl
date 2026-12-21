/*
 * radar_sondas_ea7cl 0.1 (EA7CL) - OpenWebRX+
 *
 * Con un modo de radiosonda (sonde-*), parte en dos el recuadro del zoom: a la
 * izquierda sigue la señal y a la derecha sale un radar con el receptor en el
 * centro, anillos de distancia, la sonda, su rastro y sus datos.
 *
 * Idea vista en el receptor de EA7KKK (Utrera); el código es propio.
 * Mapa de fondo: teselas de OpenStreetMap. Si no cargan, el radar sigue igual.
 *
 * Rueda: zoom. Arrastrar: mover (en el móvil, de lado). Doble clic: volver al encuadre automático.
 * No toca el servidor: usa las posiciones que ya llegan a la tabla de mensajes.
 */
Plugins.radar_sondas_ea7cl = Plugins.radar_sondas_ea7cl || {};
Plugins.radar_sondas_ea7cl._version = 0.1;

Plugins.radar_sondas_ea7cl.init = function () {
	'use strict';
	var P = Plugins.radar_sondas_ea7cl;
	var PARTE = 0.55;          // parte del recuadro que ocupa el radar
	var VUELTA = 5000;         // ms por vuelta del barrido
	var CUADRO = 50;           // ms entre dibujos (20 por segundo)
	var VIEJA = 60000;         // ms sin datos para darla por perdida
	var MAX_RASTRO = 3000;
	var TESELAS = 'https://tile.openstreetmap.org/';
	var RAD = Math.PI / 180;

	var caja = null, capa = null, lienzo = null, ctx = null, hub = null;
	var raf = 0, ultimo = 0, revisado = 0, ancho = 0, alto = 0;
	var sonda = null, rastro = [];
	var manual = null;         // {z, x, y}: encuadre elegido por el oyente
	var vista = null;          // {z, x, y}: encuadre en uso (x, y en mundo 0..1)
	var firmaTeselas = '';
	var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

	function ingles() {
		try { return /en/i.test(localStorage.getItem('ea7_idioma') || ''); } catch (e) { return false; }
	}
	function T(es, en) { return ingles() ? en : es; }
	function numero(v) { return typeof v === 'number' && isFinite(v); }

	// --- cuentas de mapa (Mercator, mundo de 0 a 1) ---
	function mundo(p) {
		var s = Math.sin(Math.max(-85, Math.min(85, p.lat)) * RAD);
		return { x: p.lon / 360 + 0.5, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) };
	}
	function escala(z) { return 256 * Math.pow(2, z); }
	function punto(p) {
		var m = mundo(p), e = escala(vista.z);
		return [(m.x - vista.x) * e + ancho / 2, (m.y - vista.y) * e + alto / 2];
	}
	function latCentro() { return Math.atan(Math.sinh(Math.PI * (1 - 2 * vista.y))) / RAD; }
	function pxPorKm(lat) { return escala(vista.z) / (40075.017 * Math.cos(lat * RAD)); }
	function rx() {
		var p = Utils.getReceiverPos && Utils.getReceiverPos();
		return p && numero(+p.lat) && numero(+p.lon) ? { lat: +p.lat, lon: +p.lon } : null;
	}
	function distancia(a, b) {
		var dLa = (b.lat - a.lat) * RAD, dLo = (b.lon - a.lon) * RAD;
		var h = Math.pow(Math.sin(dLa / 2), 2) +
			Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.pow(Math.sin(dLo / 2), 2);
		return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
	}
	function rumbo(a, b) {
		var d = (b.lon - a.lon) * RAD;
		var y = Math.sin(d) * Math.cos(b.lat * RAD);
		var x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) -
			Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(d);
		return (Math.atan2(y, x) / RAD + 360) % 360;
	}

	// --- datos: lo mismo que se escribe en la tabla de mensajes ---
	function recibe(m) {
		if (!m || m.mode !== 'SONDE' || !numero(m.lat) || !numero(m.lon)) return;
		if (Math.abs(m.lat) > 90 || Math.abs(m.lon) > 180 || (m.lat === 0 && m.lon === 0)) return;
		var id = String(m.source || 'SONDA');
		if (!sonda || sonda.id !== id) { rastro = []; manual = null; }
		sonda = {
			id: id, lat: m.lat, lon: m.lon, t: Date.now(),
			alt: numero(m.altitude) ? m.altitude : null,
			vv: numero(m.vspeed) ? m.vspeed : null,
			vel: numero(m.speed) ? m.speed : null,
			rumbo: numero(m.course) ? m.course : null
		};
		var u = rastro[rastro.length - 1];
		if (!u || distancia(u, sonda) > 0.05) {
			rastro.push({ lat: m.lat, lon: m.lon });
			if (rastro.length > MAX_RASTRO) rastro.shift();
		}
		if (caja) encuadra();
	}

	// --- encuadre: receptor, sonda y rastro dentro, con zoom a saltos de 1/4 ---
	function encuadra() {
		if (manual) { vista = manual; teselas(); return; }
		var r = rx(), ps = rastro.slice();
		if (r) ps.push(r);
		if (sonda) ps.push(sonda);
		if (!ps.length) { vista = { z: 5, x: 0.5, y: 0.37 }; teselas(); return; }
		var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
		ps.forEach(function (p) {
			var m = mundo(p);
			x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x);
			y0 = Math.min(y0, m.y); y1 = Math.max(y1, m.y);
		});
		var z = 7;             // sin sonda: unos 150 km alrededor
		if (sonda) {
			var w = Math.max(40, ancho - 70), h = Math.max(40, alto - 100);
			z = Math.min(Math.log(w / 256 / Math.max(x1 - x0, 1e-7)) / Math.LN2,
				Math.log(h / 256 / Math.max(y1 - y0, 1e-7)) / Math.LN2);
			z = Math.max(3, Math.min(11, Math.floor(z * 4) / 4));
		}
		vista = { z: z, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
		teselas();
	}

	// Reutiliza las imágenes que ya están puestas y pide solo las que faltan.
	function teselas() {
		if (!capa || !ancho) return;
		var z = Math.max(2, Math.min(18, Math.floor(vista.z)));
		var n = Math.pow(2, z), t = escala(vista.z) / n;
		var ox = ancho / 2 - vista.x * n * t, oy = alto / 2 - vista.y * n * t;
		var firma = [z, t, Math.round(ox * 2), Math.round(oy * 2), ancho, alto].join();
		if (firma === firmaTeselas) return;
		firmaTeselas = firma;
		var hay = {}, i, j;
		Array.prototype.forEach.call(capa.children, function (c) { hay[c.dataset.k] = c; });
		for (i = Math.floor(-ox / t); i * t + ox < ancho; i++) {
			for (j = Math.max(0, Math.floor(-oy / t)); j < n && j * t + oy < alto; j++) {
				var k = z + '/' + ((i % n + n) % n) + '/' + j, clave = k + '@' + i;
				var im = hay[clave];
				if (!im) {
					im = document.createElement('img');
					im.dataset.k = clave;
					im.alt = '';
					im.draggable = false;
					im.onerror = function () { this.style.visibility = 'hidden'; };
					im.src = TESELAS + k + '.png';
					capa.appendChild(im);
				}
				delete hay[clave];
				im.style.left = (i * t + ox) + 'px';
				im.style.top = (j * t + oy) + 'px';
				im.style.width = im.style.height = (t + 0.6) + 'px';
			}
		}
		Object.keys(hay).forEach(function (q) { capa.removeChild(hay[q]); });
	}

	// --- dibujo ---
	function texto(s, x, y, color, letra) {
		ctx.font = letra || '10px sans-serif';
		ctx.lineWidth = 3;
		ctx.strokeStyle = 'rgba(0,12,8,.9)';
		ctx.strokeText(s, x, y);
		ctx.fillStyle = color;
		ctx.fillText(s, x, y);
	}
	function placa(s, x, y, color, letra) {
		if (!s) return;
		ctx.font = letra;
		var h = parseInt(letra.replace(/^\D+/, ''), 10) + 5;
		ctx.fillStyle = 'rgba(0,14,10,.82)';
		ctx.fillRect(x, y, ctx.measureText(s).width + 8, h);
		ctx.fillStyle = color;
		ctx.fillText(s, x + 4, y + h - 5);
	}
	function hace(ms) {
		var s = Math.max(0, Math.floor(ms / 1000));
		var v = s < 60 ? s + ' s' : s < 3600 ? Math.floor(s / 60) + ' min' : Math.floor(s / 3600) + ' h';
		return T('hace ' + v, v + ' ago');
	}
	function mide() {
		var w = caja.clientWidth, h = caja.clientHeight;
		if (!w || !h) return false;
		// nitidez real aunque la página lleve zoom o la pantalla sea HiDPI
		var f = (window.devicePixelRatio || 1) * (caja.getBoundingClientRect().width / caja.offsetWidth || 1);
		f = Math.max(1, Math.min(3, f));
		var cw = Math.round(w * f), ch = Math.round(h * f);
		if (lienzo.width !== cw || lienzo.height !== ch) { lienzo.width = cw; lienzo.height = ch; }
		ctx.setTransform(f, 0, 0, f, 0, 0);
		if (w !== ancho || h !== alto) { ancho = w; alto = h; encuadra(); }
		return true;
	}
	function dibuja(ahora) {
		if (!mide()) return;
		if (!vista) encuadra();
		ctx.clearRect(0, 0, ancho, alto);
		ctx.fillStyle = 'rgba(0,34,22,.2)';
		ctx.fillRect(0, 0, ancho, alto);
		ctx.textBaseline = 'alphabetic';
		ctx.textAlign = 'left';

		var r = rx(), c = r ? punto(r) : [ancho / 2, alto / 2];
		var km = pxPorKm(r ? r.lat : latCentro());
		var lejos = Math.max(Math.hypot(c[0], c[1]), Math.hypot(ancho - c[0], c[1]),
			Math.hypot(c[0], alto - c[1]), Math.hypot(ancho - c[0], alto - c[1]));
		var angulo = (Date.now() % VUELTA) / VUELTA * 360;      // 0 = norte, como una brújula

		if (r) {
			// anillos: el paso redondo que los deja separados al menos 34 px
			var paso = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500].filter(function (k) { return k * km >= 42; })[0] || 5000;
			for (var d = paso; d * km < lejos; d += paso) {
				ctx.strokeStyle = 'rgba(120,255,185,.42)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(c[0], c[1], d * km, 0, 2 * Math.PI);
				ctx.stroke();
				var ey = c[1] - d * km + 12, ex = c[0] + 3;
				if (ey > 46 && ey < alto - 46 && ex > 0 && ex < ancho - 46) texto(d + ' km', ex, ey, '#d5ffe8', 'bold 12px sans-serif');
			}
			// barrido
			if (!quieto) {
				var a = (angulo - 90) * RAD, i;
				for (i = 0; i < 26; i++) {
					ctx.beginPath();
					ctx.moveTo(c[0], c[1]);
					ctx.arc(c[0], c[1], lejos, a - (i + 1) * 0.028, a - i * 0.028 + 0.004);
					ctx.closePath();
					ctx.fillStyle = 'rgba(90,255,160,' + (0.24 * (1 - i / 26)).toFixed(3) + ')';
					ctx.fill();
				}
				ctx.strokeStyle = 'rgba(200,255,225,.8)';
				ctx.lineWidth = 1.3;
				ctx.beginPath();
				ctx.moveTo(c[0], c[1]);
				ctx.lineTo(c[0] + Math.cos(a) * lejos, c[1] + Math.sin(a) * lejos);
				ctx.stroke();
			}
			// receptor
			ctx.fillStyle = '#eafff4';
			ctx.strokeStyle = '#0b5';
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(c[0], c[1], 3.5, 0, 2 * Math.PI);
			ctx.fill();
			ctx.stroke();
		}
		texto('N', ancho - 15, 28, '#c9ffe4', 'bold 13px sans-serif');
		texto('↑', ancho - 14, 14, '#c9ffe4', 'bold 13px sans-serif');

		if (!sonda) {
			placa(T('Esperando sonda…', 'Waiting for sonde…'), 4, 4, '#c9ffe4', 'bold 14px sans-serif');
			return;
		}

		var edad = Date.now() - sonda.t, viva = edad < VIEJA;
		ctx.lineJoin = 'round';
		ctx.beginPath();
		rastro.forEach(function (p, n) {
			var q = punto(p);
			if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
		});
		ctx.strokeStyle = 'rgba(0,0,0,.6)';
		ctx.lineWidth = 4;
		ctx.stroke();
		ctx.strokeStyle = viva ? '#46d8ff' : '#7f949b';
		ctx.lineWidth = 2;
		ctx.stroke();

		var s = punto(sonda), color = viva ? '#ffd23c' : '#a9a9a9';
		// brillo cuando le pasa el barrido por encima
		if (r && viva && !quieto) {
			var tras = (angulo - rumbo(r, sonda) + 360) % 360;
			if (tras < 100) {
				ctx.strokeStyle = 'rgba(255,225,110,' + (1 - tras / 100).toFixed(2) + ')';
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(s[0], s[1], 7 + tras / 9, 0, 2 * Math.PI);
				ctx.stroke();
			}
		}
		if (viva && sonda.rumbo !== null && sonda.vel) {
			var g = (sonda.rumbo - 90) * RAD;
			ctx.strokeStyle = color;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(s[0], s[1]);
			ctx.lineTo(s[0] + Math.cos(g) * 15, s[1] + Math.sin(g) * 15);
			ctx.stroke();
		}
		ctx.fillStyle = color;
		ctx.strokeStyle = '#1a1200';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.arc(s[0], s[1], 5, 0, 2 * Math.PI);
		ctx.fill();
		ctx.stroke();

		// datos: letra grande sobre placa oscura para que se lean sobre el mapa
		placa(sonda.id, 4, 4, color, 'bold 15px sans-serif');
		placa(hace(edad), 4, 25, viva ? '#8dffc0' : '#ffb27d', 'bold 12px sans-serif');
		var l1 = [], l2 = [];
		if (r) l1.push(Math.round(distancia(r, sonda)) + ' km', Math.round(rumbo(r, sonda)) % 360 + '°');
		if (sonda.vel !== null) l1.push(Math.round(sonda.vel) + ' km/h');
		if (sonda.alt !== null) l2.push(Math.round(sonda.alt) + ' m');
		if (sonda.vv !== null) l2.push((sonda.vv < 0 ? '↓ ' : '↑ ') + Math.abs(sonda.vv).toFixed(1) + ' m/s');
		placa(l1.join(' · '), 4, alto - 43, '#ffffff', 'bold 13px sans-serif');
		placa(l2.join(' · '), 4, alto - 22, '#ffffff', 'bold 13px sans-serif');
	}
	function bucle(t) {
		raf = 0;
		if (!caja) return;
		if (t - ultimo >= CUADRO) {
			ultimo = t;
			if (t - revisado > 1000) { revisado = t; if (coloca()) reparto(); }   // por si se mueve el panel
			try { dibuja(t); } catch (e) { console.error('radar_sondas_ea7cl', e); quita(); return; }
			enlace();
		}
		raf = requestAnimationFrame(bucle);
	}
	function enlace() {
		var u = '';
		if (sonda) u = 'https://sondehub.org/' + encodeURIComponent(sonda.id);
		if (hub.dataset.u === u) return;
		hub.dataset.u = u;
		hub.style.display = u ? '' : 'none';
		if (u) hub.href = u;
	}

	// --- poner y quitar el radar ---
	function reparto() {
		// OpenWebRX calcula el zoom con el ancho útil del recuadro: al dejar sitio
		// a la derecha hay que pedirle que lo recalcule
		try { secondary_demod_waterfall_set_zoom(secondary_demod_low_cut, secondary_demod_high_cut); } catch (e) {}
	}
	// Ancho del radar: su parte de lo que se VE del recuadro. En ventanas estrechas
	// (el SUB del DUAL) el panel de mandos tapa la derecha; ese trozo no se cuenta.
	function coloca() {
		var c = caja.parentNode, b = c.getBoundingClientRect(), tapa = 0;
		if (!b.width) return false;
		var f = c.offsetWidth / b.width;
		var q = document.getElementById('openwebrx-panel-receiver');
		q = q && q.getBoundingClientRect();
		if (q && q.width && q.top < b.bottom && q.bottom > b.top && q.left > b.left && q.left < b.right && q.right >= b.right) {
			tapa = Math.round((b.right - q.left) * f);
			if (c.offsetWidth - tapa < 260) tapa = 0;      // casi todo tapado: se deja entero
		}
		var w = Math.round((c.offsetWidth - tapa) * PARTE);
		var firma = w + ',' + tapa;
		if (caja.dataset.sitio === firma) return false;
		caja.dataset.sitio = firma;
		caja.style.width = w + 'px';
		caja.style.right = tapa + 'px';
		c.style.paddingRight = (w + tapa) + 'px';
		return true;
	}
	function pone() {
		var c = document.getElementById('openwebrx-digimode-canvas-container');
		if (caja || !c) return;
		caja = document.createElement('div');
		caja.id = 'ea7-radar';
		caja.title = T('Rueda: zoom · Arrastrar: mover · Doble clic: automático', 'Wheel: zoom · Drag: move · Double click: automatic');
		caja.innerHTML = '<div class="teselas"></div><canvas></canvas>' +
			'<a class="hub" target="_blank" rel="noopener" style="display:none">SondeHub</a>' +
			'<a class="osm" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
		capa = caja.querySelector('.teselas');
		lienzo = caja.querySelector('canvas');
		hub = caja.querySelector('.hub');
		ctx = lienzo.getContext('2d');
		c.style.boxSizing = 'border-box';
		c.appendChild(caja);
		coloca();
		ratones();
		ancho = alto = 0;
		firmaTeselas = '';
		reparto();
		raf = requestAnimationFrame(bucle);
	}
	function quita() {
		if (!caja) return;
		var c = caja.parentNode;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		if (c) { c.removeChild(caja); c.style.paddingRight = c.style.boxSizing = ''; }
		caja = capa = lienzo = ctx = hub = null;
		manual = vista = null;
		reparto();
	}
	function mira() {
		var p = document.getElementById('openwebrx-panel-digimodes');
		var si = p && p.style.display !== 'none' && /^sonde-/.test(p.getAttribute('data-mode') || '');
		if (si) pone(); else quita();
	}

	function ratones() {
		var toma = null;
		// el recuadro del zoom usa el ratón para mover el canal: que no le llegue
		['mousedown', 'mouseup', 'mousemove', 'click'].forEach(function (n) {
			caja.addEventListener(n, function (e) { e.stopPropagation(); });
		});
		function factor() { return caja.offsetWidth / caja.getBoundingClientRect().width || 1; }
		caja.addEventListener('wheel', function (e) {
			e.preventDefault();
			e.stopPropagation();
			if (!vista || !e.deltaY) return;
			var b = caja.getBoundingClientRect(), f = factor();
			var dx = (e.clientX - b.left) * f - ancho / 2, dy = (e.clientY - b.top) * f - alto / 2;
			var z = Math.max(3, Math.min(16, vista.z + (e.deltaY < 0 ? 0.5 : -0.5)));
			var k = 1 / escala(vista.z) - 1 / escala(z);
			manual = { z: z, x: vista.x + dx * k, y: vista.y + dy * k };
			encuadra();
		}, { passive: false });
		caja.addEventListener('pointerdown', function (e) {
			if (e.button || !vista || e.target.tagName === 'A') return;
			toma = { x: e.clientX, y: e.clientY, v: vista, f: factor() };
			caja.setPointerCapture(e.pointerId);
			caja.classList.add('arrastrando');
		});
		caja.addEventListener('pointermove', function (e) {
			if (!toma) return;
			var dx = (e.clientX - toma.x) * toma.f, dy = (e.clientY - toma.y) * toma.f;
			if (!manual && Math.abs(dx) + Math.abs(dy) < 4) return;
			var s = escala(toma.v.z);
			manual = { z: toma.v.z, x: toma.v.x - dx / s, y: toma.v.y - dy / s };
			encuadra();
		});
		['pointerup', 'pointercancel'].forEach(function (n) {
			caja.addEventListener(n, function () { toma = null; caja && caja.classList.remove('arrastrando'); });
		});
		caja.addEventListener('dblclick', function (e) { e.stopPropagation(); manual = null; encuadra(); });
	}

	if (typeof PacketMessagePanel !== 'function' || typeof Utils === 'undefined') return false;
	var original = PacketMessagePanel.prototype.pushMessage;
	PacketMessagePanel.prototype.pushMessage = function (m) {
		try { recibe(m); } catch (e) { console.error('radar_sondas_ea7cl', e); }
		return original.apply(this, arguments);
	};
	var panel = document.getElementById('openwebrx-panel-digimodes');
	if (!panel) return false;
	new MutationObserver(mira).observe(panel, { attributes: true, attributeFilter: ['data-mode', 'style'] });
	window.addEventListener('resize', function () {
		if (caja && coloca()) reparto();
	});
	mira();
	P.recibe = recibe;         // para las pruebas
	return true;
};
