/*
 * sondas_oeste_ea7cl 0.5 (EA7CL) - OpenWebRX+
 *
 * Perfil RadioSonda "apagado" cuando no puede llegar ninguna sonda de la zona
 * suroeste de España (Huelva) y una línea bajo la lista de perfiles con la próxima.
 * Al pulsarla sintoniza la sonda que toca; la flecha abre ahí mismo los próximos pases.
 *
 * Lee datos.json, que escribe /usr/local/sbin/sondas_oeste.py en el servidor.
 * Si esta página está decodificando la sonda, usa esos datos: los mismos que el radar.
 */
Plugins.sondas_oeste_ea7cl = Plugins.sondas_oeste_ea7cl || {};
Plugins.sondas_oeste_ea7cl._version = 0.5;
Plugins.sondas_oeste_ea7cl.no_css = true;

Plugins.sondas_oeste_ea7cl.init = function () {
	'use strict';
	var P = Plugins.sondas_oeste_ea7cl;
	var PERFIL = /radio\s*sonda/i;        // nombre del perfil que se apaga y se enciende
	var URL_DATOS = 'static/plugins/receiver/sondas_oeste_ea7cl/datos.json';
	var datos = null, letrero = null, abierta = false, visto = '', propia = null, pedido = 0;

	function ingles() { try { return /en/i.test(localStorage.getItem('ea7_idioma') || ''); } catch (e) { return false; } }
	function T(es, en) { return ingles() ? en : es; }
	function ms(s) { return s ? Date.parse(s) : NaN; }
	function ahora() { return P._ahora || Date.now(); }     // P._ahora: solo para pruebas
	function hora(s) { return new Date(ms(s)).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }
	function dia(s) {
		var a = new Date(ahora()), b = new Date(ms(s));
		a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
		var n = Math.round((b - a) / 864e5);
		return n === 0 ? T('hoy', 'today') : n === 1 ? T('mañana', 'tomorrow') : n === -1 ? T('ayer', 'yesterday') :
			b.toLocaleDateString(T('es-ES', 'en-GB'), { weekday: 'short', day: 'numeric' });
	}
	function D(n) { var s = n.toFixed(1); return ingles() ? s : s.replace('.', ','); }
	function limpia(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

	// este receptor la ha decodificado hace menos de 4 minutos
	function recibe(x) { return !!x.rx && ahora() - ms(x.rx) < 4 * 6e4; }

	// Distancia desde la posición del receptor puesta en OpenWebRX+: la misma cuenta que hace el radar.
	function km(x) {
		var r = null, R = Math.PI / 180;
		try { r = Utils.getReceiverPos(); } catch (e) { }
		if (!r || !isFinite(r.lat) || !isFinite(r.lon) || !isFinite(x.lat) || !isFinite(x.lon)) return x.km;
		var h = Math.pow(Math.sin((x.lat - r.lat) * R / 2), 2) +
			Math.cos(r.lat * R) * Math.cos(x.lat * R) * Math.pow(Math.sin((x.lon - r.lon) * R / 2), 2);
		return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(h))));
	}
	function altura(x) { return (x.vv < 0 ? '↓' : '↑') + Math.round(x.alt) + ' m'; }

	// Lo que decodifica esta misma página, trama a trama (de aquí saca también sus datos el radar).
	function llega(m) {
		if (!m || m.mode !== 'SONDE' || [m.lat, m.lon, m.altitude].some(function (n) { return typeof n !== 'number' || !isFinite(n); }) || (!m.lat && !m.lon)) return;
		var t = new Date(ahora()).toISOString();
		propia = { id: String(m.source || 'SONDA'), lat: +m.lat, lon: +m.lon, alt: +m.altitude, vv: +m.vspeed || 0,
			mhz: m.freq ? m.freq / 1e6 : null, visto: t, rx: t, mia: true };
	}
	// Sondas en el aire. La que decodifica esta página manda sobre la misma sonda vista por internet.
	function vuelos() {
		var t = ahora(), L = (datos && datos.vuelo || []).filter(function (x) { return t - ms(x.visto) < 7 * 6e4; });
		if (!propia || !recibe(propia)) return L;
		var x = L.filter(function (q) { return q.id === propia.id; })[0] || {};
		return [Object.assign({}, x, propia, { mhz: propia.mhz || x.mhz })].concat(L.filter(function (q) { return q !== x; }));
	}

	// si: este receptor la está recibiendo · pronto: en el aire, al alcance o no · no: nada posible · sd: sin datos
	function estado() {
		var t = ahora();
		var v = vuelos();
		var oye = v.filter(function (x) { return x.oye; })[0];
		var rec = v.filter(recibe)[0];
		if (rec && rec.mia) return { e: 'si', v: rec };
		if (!datos || t - ms(datos.hecho) > 15 * 6e4) return { e: 'sd' };
		if (rec) return { e: 'si', v: rec };
		if (oye) return { e: 'pronto', v: oye };
		var L = (datos.lanz || []).filter(function (l) { return l.desde && l.nivel !== 'dificil'; });
		var dentro = L.filter(function (l) { return t >= ms(l.desde) && t <= ms(l.hasta); })[0];
		var sube = L.filter(function (l) { return t >= ms(l.lanza) && t < ms(l.desde); })[0];
		var l = dentro || sube;
		var prox = L.filter(function (q) { return q !== l && ms(q.desde) > t; })[0];
		if (l) {
			// si SondeHub responde, manda lo que se ve de verdad en el aire
			var fresco = t - ms(datos.vuelo_ok) < 5 * 6e4;
			var x = v.filter(function (q) { return q.sitio === l.sitio; })[0];
			if (x) { if (!(x.vv < 0)) return { e: 'pronto', l: l }; }              // sube, aún baja o lejos
			else if (!fresco || t - ms(l.lanza) < 35 * 6e4) return { e: 'pronto', l: l, posible: !!dentro };
			// aquí: ya cayendo sin alcance, o no se ha soltado
		}
		return { e: 'no', l: prox };
	}

	// [texto de la línea, etiqueta junto al nombre del perfil]
	function textos(s) {
		if (s.e === 'sd') return [T('Sin datos de sondas', 'No sonde data'), ''];
		var q = s.v && (s.e === 'si' ? T('Recibiendo', 'Receiving') : T('Al alcance', 'In range'));
		var min = s.v && s.e === 'si' ? Math.floor((ahora() - ms(s.v.rx)) / 6e4) : 0;      // sin tramas desde hace 1 minuto o más
		if (s.v) return ['<b>' + (min ? T('Hace ' + min + ' min', min + ' min ago') : q) + '</b> · ' + km(s.v) + ' km · ' + altura(s.v), q.toLowerCase()];
		if (s.posible) return ['<b>' + T('Posible sonda', 'Possible sonde') + '</b> · ' + T('hasta ', 'until ') + hora(s.l.hasta), T('posible', 'possible')];
		if (s.e === 'pronto') return ms(s.l.desde) > ahora() ?
			['<b>' + T('Subiendo', 'Rising') + '</b> · ' + T('se oirá ', 'expected ') + hora(s.l.desde), hora(s.l.desde)] :
			['<b>' + T('Subiendo', 'Rising') + '</b> · ' + T('aún lejos', 'still far'), T('subiendo', 'rising')];
		return [T('Sin sonda', 'No sonde') + ' · ' + (s.l ? T('próxima ', 'next ') + dia(s.l.desde) + ' ' + hora(s.l.desde) : T('ninguna en 48 h', 'none in 48 h')),
			s.l ? hora(s.l.desde) : T('sin sonda', 'no sonde')];
	}
	// frecuencia que toca escuchar: la sonda que se oye o sube; si no, la próxima
	function toca(s) {
		var l = s.l || (datos && datos.lanz || [])[0];
		var x = s.v || (s.e === 'pronto' && l && vuelos().filter(function (q) { return q.sitio === l.sitio; })[0]);
		return x && x.mhz ? Math.round(x.mhz * 100) / 100 : l ? l.mhz : null;
	}
	function sintoniza(mhz) {
		if (!mhz || typeof UI === 'undefined') return;
		UI.setModulation('sonde-rs41', 'nfm');
		UI.setFrequency(Math.round(mhz * 1e6), false);
	}

	// --- perfil apagado o encendido (solo cambia el color y la etiqueta, no el nombre) ---
	function perfil(s, tx) {
		var sel = document.getElementById('openwebrx-sdr-profiles-listbox');
		if (!sel) return false;
		var color = { no: '#7d868c', sd: '', pronto: '#ffc14d', si: '#4dff88' }[s.e], dentro = false;
		Array.prototype.forEach.call(sel.options, function (o) {
			if (!PERFIL.test(o.text)) return;
			var et = o.text.trim() + (tx[1] ? ' · ' + tx[1] : '');
			if (o.getAttribute('label') !== et) o.setAttribute('label', et);
			if (color) o.style.setProperty('color', color, 'important'); else o.style.removeProperty('color');
			if (o.selected) dentro = true;
		});
		if (dentro && color) { sel.style.setProperty('color', color, 'important'); sel.dataset.ea7Sonda = '1'; }
		else if (sel.dataset.ea7Sonda) { sel.style.removeProperty('color'); delete sel.dataset.ea7Sonda; }
		return dentro;
	}

	// --- una línea debajo de la lista de perfiles; la lista se abre ahí mismo ---
	function pinta() {
		var s = estado(), tx = textos(s), dentro = perfil(s, tx);
		var sel = document.getElementById('openwebrx-sdr-profiles-listbox');
		if (!dentro) { if (letrero) { letrero.remove(); letrero = null; visto = ''; } return; }
		var linea = sel.closest('.openwebrx-panel-line') || sel;
		if (!letrero || letrero.previousElementSibling !== linea) {
			if (!letrero) {
				letrero = document.createElement('div');
				letrero.id = 'ea7-sondas';
				letrero.addEventListener('click', function (e) {
					e.stopPropagation();
					var b = e.target.closest('button');
					if (!b) return;
					if (b.className === 'ver') { abierta = !abierta; visto = ''; pinta(); }
					else sintoniza(+b.dataset.mhz);
				});
			}
			linea.insertAdjacentElement('afterend', letrero);
			visto = '';
		}
		var f = toca(s);
		var h = '<div class="fila"><button type="button" class="ir" data-mhz="' + (f || '') + '" title="' + T('Sintonizar la sonda', 'Tune to the sonde') + '"><i></i><span>' + tx[0] + '</span>' + (f ? '<em>' + D(f) + '</em>' : '') + '</button>' +
			'<button type="button" class="ver" aria-expanded="' + abierta + '" title="' + T('Próximos pases', 'Next passes') + '">' + (abierta ? '▴' : '▾') + '</button></div>' + (abierta ? pases() : '');
		if (h !== visto) {
			visto = h;
			letrero.className = s.e;
			var n = document.createElement('div');
			n.innerHTML = h;
			if (!iguala(letrero, n)) letrero.innerHTML = h;
		}
	}
	// Cambia solo los textos y atributos distintos: así un clic no se pierde si los datos llegan mientras se pulsa.
	function iguala(a, b) {
		if (a.childNodes.length !== b.childNodes.length) return false;
		return Array.prototype.every.call(b.childNodes, function (n, i) {
			var v = a.childNodes[i];
			if (v.nodeName !== n.nodeName) return false;
			if (n.nodeType === 3) { if (v.data !== n.data) v.data = n.data; return true; }
			Array.prototype.forEach.call(n.attributes, function (t) { if (v.getAttribute(t.name) !== t.value) v.setAttribute(t.name, t.value); });
			return iguala(v, n);
		});
	}

	function pases() {
		var t = ahora(), h = '<div class="pases">';
		vuelos().forEach(function (x) {
			h += '<p><a target="_blank" rel="noopener" href="https://sondehub.org/' + encodeURIComponent(x.id) + '">' + limpia(x.id) + '</a> ' + km(x) + ' km ' + altura(x) + ' · <b class="' +
				(recibe(x) ? 'buena' : x.oye ? 'dudosa' : 'dificil') + '">' + (recibe(x) ? T('recibiendo', 'receiving') : x.oye ? T('al alcance', 'in range') : T('fuera de alcance', 'out of reach')) + '</b></p>';
		});
		var n = { buena: T('Probable', 'Likely'), dudosa: T('Dudosa', 'Doubtful'), dificil: T('No llega', 'Too far') };
		h += '<table><tr><th>' + [T('Sale', 'Launch'), T('Se oiría', 'Audible'), T('Recepción', 'Reception')].join('</th><th>') + '</th></tr>';
		(datos ? datos.lanz : []).filter(function (l) { return ms(l.fin) > t; }).forEach(function (l) {
			h += '<tr class="' + l.nivel + '"><td>' + dia(l.lanza) + ' ' + hora(l.lanza) + '</td><td>' + (l.desde ? hora(l.desde) + '–' + hora(l.hasta) : '—') +
				'</td><td><b class="' + (l.estimado ? '' : l.nivel) + '">' + (l.estimado ? T('Hora típica', 'Typical time') : n[l.nivel]) + '</b></td></tr>';
		});
		return h + '</table><small>Huelva · ' + T('horas aproximadas; se afinan con la sonda en el aire', 'approximate; refined once the sonde is up') +
			' · <a target="_blank" rel="noopener" href="https://sondehub.org/#!mt=Mapnik&mz=7&qm=12h&mc=37.2,-6.8">' + T('Mapa', 'Map') + '</a></small></div>';
	}

	var css = document.createElement('style');
	css.textContent =
		'#ea7-sondas{box-sizing:border-box;width:100%;margin:3px 0 4px;border:1px solid #46525a;border-radius:3px;background:#0c1216;color:#c3ccd1;font:12px/16px "DejaVu Sans",Verdana,Geneva,sans-serif;text-align:left}' +
		'#ea7-sondas .fila{display:flex}#ea7-sondas button{all:unset;box-sizing:border-box;cursor:pointer;padding:3px 7px}' +
		'#ea7-sondas button:hover{background:#ffffff1c}#ea7-sondas button:focus-visible{outline:2px solid #fff}' +
		'#ea7-sondas .ir{flex:1;min-width:0;display:flex;align-items:center;gap:7px}#ea7-sondas .ver{flex:none;width:26px;text-align:center;border-left:1px solid #46525a}' +
		'#ea7-sondas i{flex:none;width:9px;height:9px;border-radius:50%;background:#5d686f}' +
		'#ea7-sondas span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ea7-sondas em{flex:none;font-style:normal;font-weight:bold}' +
		'#ea7-sondas.pronto{border-color:#a87a1e}#ea7-sondas.pronto .fila{color:#ffc14d}#ea7-sondas.pronto i{background:#ffb020}' +
		'#ea7-sondas.si{border-color:#2f9d55}#ea7-sondas.si .fila{color:#4dff88}#ea7-sondas.si i{background:#3dff7c;box-shadow:0 0 6px #3dff7c}' +
		'#ea7-sondas .pases{padding:4px 7px 5px;border-top:1px solid #2b373d;color:#e3ecef}#ea7-sondas p{margin:0 0 3px}' +
		'#ea7-sondas table{width:100%;color:inherit;font:inherit;border-collapse:collapse}#ea7-sondas th{color:#9fb0b7;font-size:11px;font-weight:normal;text-align:left}' +
		'#ea7-sondas td,#ea7-sondas th{padding:2px 4px 2px 0;white-space:nowrap}#ea7-sondas tr.dificil td{color:#8f9ca2}' +
		'#ea7-sondas b.buena{color:#4dff88}#ea7-sondas b.dudosa{color:#ffc14d}#ea7-sondas b.dificil{color:#9aa6ab;font-weight:normal}#ea7-sondas td b{font-weight:normal}' +
		'#ea7-sondas small{display:block;margin-top:3px;font-size:11px;line-height:14px;color:#9fb0b7}#ea7-sondas a{color:#6fdcf2}';
	document.head.appendChild(css);

	function pide() {
		if (P._prueba || document.hidden) return;
		// con una sonda en el aire, cada 20 s (el servidor los renueva a ese ritmo); si no, cada minuto
		if (Date.now() - pedido < (datos && (datos.vuelo || []).length ? 15e3 : 55e3)) return;
		pedido = Date.now();
		fetch(URL_DATOS + '?t=' + Math.floor(Date.now() / 1e4)).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
			.then(function (d) { datos = d; pinta(); }).catch(function () { });
	}
	if (typeof PacketMessagePanel === 'function') {
		var original = PacketMessagePanel.prototype.pushMessage;
		PacketMessagePanel.prototype.pushMessage = function (m) {
			try { llega(m); } catch (e) { console.error('sondas_oeste_ea7cl', e); }
			return original.apply(this, arguments);
		};
	}
	P.llega = llega;               // para las pruebas
	P.pon = function (d, t) { P._prueba = true; datos = d; P._ahora = t || 0; pinta(); };   // para las pruebas
	document.addEventListener('visibilitychange', pide);
	setInterval(pide, 20000);
	setInterval(pinta, 2000);      // por si se cambia de perfil o se rehace la lista
	pide();
	pinta();
	return true;
};
