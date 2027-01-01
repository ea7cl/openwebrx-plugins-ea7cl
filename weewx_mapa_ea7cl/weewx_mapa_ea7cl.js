/*
 * weewx_mapa_ea7cl - plugin de mapa de EA7CL para OpenWebRX+ (mapa Leaflet)
 *
 * Pone en el mapa un icono con la temperatura de la estación meteorológica. Al
 * pulsarlo sale una ventana con todos los datos de weewx, que se renueva sola
 * cada minuto. Sigue el idioma del botón ES/EN del receptor (ea7_idioma).
 *
 * Los datos son los del letrero (plugin meteo_letrero): los escribe
 * /home/ea7cl/meteo_copia.py en datos.json. No hace falta tocar weewx.
 */
Plugins.weewx_mapa_ea7cl = Plugins.weewx_mapa_ea7cl || {};
Plugins.weewx_mapa_ea7cl._version = 0.1;
Plugins.weewx_mapa_ea7cl.no_css = true;

// --- AJUSTES ---
Plugins.weewx_mapa_ea7cl.POSICION = null;      // [latitud, longitud]; null = la del receptor
Plugins.weewx_mapa_ea7cl.LUGAR = 'Nueva Málaga (Málaga)';
Plugins.weewx_mapa_ea7cl.WEB = 'http://www.nuevamalaga.duckdns.org/';
Plugins.weewx_mapa_ea7cl.DATOS = 'static/plugins/receiver/meteo_letrero/datos.json';
Plugins.weewx_mapa_ea7cl.VIEJO = 15;           // minutos sin datos nuevos para avisar

Plugins.weewx_mapa_ea7cl.init = function () {
	'use strict';
	var P = Plugins.weewx_mapa_ea7cl, marca = null, datos = null, pedido = 0;

	function ingles() { try { return localStorage.getItem('ea7_idioma') === 'en'; } catch (e) { return false; } }
	function T(es, en) { return ingles() ? en : es; }
	function limpia(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
	function num(s) { return ingles() ? limpia(s).replace(',', '.') : limpia(s); }
	P.pon = function (d) { datos = d; pinta(); };   // para las pruebas
	function viejo() {
		var t = datos && datos.mas && datos.mas.medido;
		return !t || Date.now() / 1000 - t > P.VIEJO * 60;
	}

	// flecha que apunta hacia donde va el viento, y su rumbo
	function rumbo(d) {
		if (!d[1]) return '';
		return ' <i style="transform:rotate(' + (parseInt(d[2], 10) || 0) + 'deg)">↓</i> ' + limpia(d[1]);
	}
	// dos valores con su hora: máxima y mínima
	function extremos(d, u) {
		return '<b>' + num(d[0]) + u + '</b> <s>' + limpia(d[1]) + '</s> · <b>' + num(d[2]) + u + '</b> <s>' + limpia(d[3]) + '</s>';
	}

	function ventana() {
		var d = (datos && datos.mas) || {}, h = '';
		function fila(nombre, valor) { h += '<tr><td>' + nombre + '</td><td>' + valor + '</td></tr>'; }
		function grupo(nombre) { h += '<tr><th colspan="2">' + nombre + '</th></tr>'; }

		var cab = '<div class="ea7wx-c"><img src="static/gfx/wx.png" alt=""><div><strong>' + limpia(P.LUGAR) + '</strong><span>' +
			T('Estación EA7CL', 'EA7CL station') + ' · Davis Vantage Pro2</span></div></div>';
		if (!d.temp) return cab + '<p class="ea7wx-av">' + T('Ahora no hay datos de la estación.', 'No station data right now.') + '</p>' + pie();

		var hora = d.medido ? new Date(d.medido * 1000).toLocaleString(T('es-ES', 'en-GB'),
			{ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }) : '';
		cab += '<div class="ea7wx-t"><b>' + num(d.temp[0]) + ' °C</b><span>' +
			(d.sensacion ? T('Sensación ', 'Feels like ') + num(d.sensacion[0]) + ' °C<br>' : '') + hora + '</span></div>';
		if (viejo()) cab += '<p class="ea7wx-av">' + T('Datos antiguos: la estación no envía desde esa hora.', 'Old data: the station has not reported since then.') + '</p>';

		grupo(T('Ahora', 'Now'));
		if (d.hum) fila(T('Humedad', 'Humidity'), '<b>' + num(d.hum[0]) + ' %</b>');
		if (d.rocio) fila(T('Punto de rocío', 'Dew point'), '<b>' + num(d.rocio[0]) + ' °C</b>');
		if (d.presion) fila(T('Presión', 'Pressure'), '<b>' + num(d.presion[0]) + ' hPa</b>');
		if (d.tendencia) {
			var v = parseFloat(d.tendencia[0].replace(',', '.'));
			fila(T('Cambio en 3 h', '3 h change'), '<b>' + (v > 0 ? '▲ +' : v < 0 ? '▼ ' : '') + num(d.tendencia[0]) + ' hPa</b>');
		}
		if (d.viento) fila(T('Viento', 'Wind'), '<b>' + num(d.viento[0]) + ' km/h</b>' + rumbo(d.viento));
		if (d.racha) fila(T('Racha', 'Gust'), '<b>' + num(d.racha[0]) + ' km/h</b>' + rumbo(d.racha));
		if (d.uv) fila(T('Índice UV', 'UV index'), '<b>' + num(d.uv[0]) + '</b>');
		if (d.sol) fila(T('Radiación solar', 'Solar radiation'), '<b>' + num(d.sol[0]) + ' W/m²</b>');

		if (d.lluvia_hoy || d.lluvia_h || d.lluvia_mes || d.lluvia_ano) grupo(T('Lluvia', 'Rain'));
		if (d.lluvia_h) fila(T('Ahora', 'Now'), '<b>' + num(d.lluvia_h[0]) + ' mm/h</b>');
		if (d.lluvia_hoy) fila(T('Hoy', 'Today'), '<b>' + num(d.lluvia_hoy[0]) + ' mm</b>');
		if (d.lluvia_mes) fila(T('Este mes', 'This month'), '<b>' + num(d.lluvia_mes[0]) + ' mm</b>');
		if (d.lluvia_ano) fila(T('Este año', 'This year'), '<b>' + num(d.lluvia_ano[0]) + ' mm</b>');

		if (d.temp_mm || d.hum_mm || d.presion_mm || d.racha_max) grupo(T('Hoy: máxima · mínima', 'Today: max · min'));
		if (d.temp_mm) fila(T('Temperatura', 'Temperature'), extremos(d.temp_mm, '°'));
		if (d.hum_mm) fila(T('Humedad', 'Humidity'), extremos(d.hum_mm, ' %'));
		if (d.presion_mm) fila(T('Presión', 'Pressure'), extremos(d.presion_mm, ''));
		if (d.racha_max) fila(T('Racha máxima', 'Top gust'), '<b>' + num(d.racha_max[0]) + ' km/h</b>' + rumbo(d.racha_max) + ' <s>' + limpia(d.racha_max[3]) + '</s>');
		if (d.amanece && d.atardece) fila(T('Sol', 'Sun'), '<b>' + limpia(d.amanece[0]) + '</b> – <b>' + limpia(d.atardece[0]) + '</b>');
		return cab + '<table>' + h + '</table>' + pie();
	}
	function pie() {
		return '<a class="ea7wx-w" href="' + limpia(P.WEB) + '" target="_blank" rel="noopener">' + T('Web de la estación, con gráficas', 'Station website, with charts') + '</a>';
	}

	// el icono va arriba a la derecha del punto, para no tapar la marca del receptor
	function icono() {
		var t = datos && datos.mas && datos.mas.temp;
		return L.divIcon({
			className: 'ea7wx-i' + (viejo() ? ' ea7wx-v' : ''), iconSize: null, iconAnchor: [-10, 34], popupAnchor: [44, -32],
			html: '<img src="static/gfx/wx.png" alt="">' + (t ? '<span>' + num(t[0]) + '°</span>' : '')
		});
	}

	var visto = '';
	function pinta() {
		if (!marca) return;
		var i = icono(), firma = i.options.className + i.options.html;
		if (firma !== visto) { visto = firma; marca.setIcon(i); }
		if (marca.isPopupOpen()) marca.setPopupContent(ventana);
	}
	function pide() {
		if (document.hidden || Date.now() - pedido < 50e3) return;
		pedido = Date.now();
		fetch(P.DATOS + '?t=' + Math.floor(Date.now() / 3e4)).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
			.then(function (d) { datos = d; pinta(); }).catch(function () { pinta(); });
	}

	var css = document.createElement('style');
	css.textContent =
		'.ea7wx-i{display:flex!important;align-items:center;gap:4px;width:auto!important;height:26px!important;padding:0 7px 0 2px;box-sizing:border-box;border:1px solid #fff;border-radius:13px;' +
		'background:#0b2e6b;color:#fff;font:bold 13px/1 "DejaVu Sans",Verdana,sans-serif;white-space:nowrap;box-shadow:0 1px 5px #000a}' +
		'.ea7wx-i:hover{background:#1450b4}.ea7wx-i img{width:20px;height:20px;border-radius:50%}.ea7wx-v{background:#666}' +
		'.ea7wx .leaflet-popup-content-wrapper,.ea7wx .leaflet-popup-tip{background:#0f1a24;color:#e6eef3}' +
		'.ea7wx .leaflet-popup-content{margin:12px 14px;font:13px/1.35 "DejaVu Sans",Verdana,sans-serif}' +
		'.ea7wx-c{display:flex;align-items:center;gap:9px;padding-right:16px}.ea7wx-c img{width:34px;height:34px;border-radius:50%}' +
		'.ea7wx-c strong,.ea7wx-c span{display:block}.ea7wx-c strong{font-size:15px}.ea7wx-c span{font-size:11px;color:#9fb4c0}' +
		'.ea7wx-t{display:flex;align-items:center;gap:12px;margin:8px 0 4px}.ea7wx-t b{font-size:28px;color:#ffc34d;white-space:nowrap}.ea7wx-t span{font-size:12px;color:#c3d2db}' +
		'.ea7wx table{width:100%;border-collapse:collapse}.ea7wx th{padding:7px 0 2px;text-align:left;font-size:11px;color:#6fd0f2;border-bottom:1px solid #2c4150}' +
		'.ea7wx td{padding:2px 0;vertical-align:baseline}.ea7wx td:first-child{color:#b4c4ce;padding-right:12px}.ea7wx td:last-child{text-align:right;white-space:nowrap}' +
		'.ea7wx s{text-decoration:none;font-size:11px;color:#8fa3af}.ea7wx i{display:inline-block;font-style:normal;color:#6fd0f2}' +
		'.ea7wx p.ea7wx-av{margin:6px 0;padding:5px 8px;border-radius:4px;background:#5a3a00;color:#ffdf9e;font-size:12px}' +
		'.ea7wx a.ea7wx-w{display:block;margin-top:9px;color:#6fdcf2}' +
		'@media(max-width:700px){.ea7wx-abierta .leaflet-bottom.leaflet-left{visibility:hidden}}';

	document.head.appendChild(css);

	// el mapa se crea cuando el servidor manda la posición del receptor
	(function espera(n) {
		var g = typeof mapManager !== 'undefined' && mapManager.config && mapManager.config.receiver_gps;
		if (typeof L === 'undefined' || !map || !map.getPane || !(g || P.POSICION)) {
			if (n < 120) setTimeout(function () { espera(n + 1); }, 500);
			return;
		}
		marca = L.marker(P.POSICION || [g.lat, g.lon], { icon: icono(), title: T('Estación meteorológica', 'Weather station'), riseOnHover: true })
			.bindPopup(ventana, { className: 'ea7wx', minWidth: 270, maxWidth: 330, maxHeight: Math.max(240, map.getSize().y - 70) }).addTo(map);
		// en el móvil el panel de capas taparía la ventana: se aparta mientras está abierta
		marca.on('popupopen popupclose', function (e) { document.body.classList.toggle('ea7wx-abierta', e.type === 'popupopen'); });
		P.marca = marca;
		pide();
		setInterval(pide, 20000);
		document.addEventListener('visibilitychange', pide);
	})(0);
	return true;
};
