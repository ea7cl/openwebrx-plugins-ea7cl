/*
 * scan_recordado - plugin de receptor para OpenWebRX+ (EA7CL)
 *
 * Cada navegador recuerda qué memorias (marcadores) ve y cuáles entran en
 * el SCAN, y lo vuelve a aplicar cada vez que llegan las memorias: al abrir
 * el SDR, al cambiar de perfil...
 *  - Clic derecho sobre una memoria (toggle_scannable de 0xAF): activa o
 *    quita el scan; antes se perdía al recargar, ahora se recuerda.
 *  - Botón MEM: ventana con las memorias del perfil y dos casillas, Ver y
 *    Scan. Una memoria oculta desaparece del waterfall y del scan.
 *  - El buscador de la ventana también encuentra memorias de otros perfiles
 *    (memorias.json, que genera gen_memorias.py en el servidor cada vez que
 *    cambian los marcadores); al pulsar una, profile_jump cambia de perfil
 *    y la sintoniza.
 * Todo se guarda solo en el navegador del oyente (localStorage), así que
 * cada uno tiene su propia lista sin afectar a los demás.
 *
 * No modifica toggle_scannable: escucha el mismo clic derecho y guarda el
 * resultado.
 *
 * Pausa del SCAN (antes plugin aparte, scan_pausa_ea7cl 0.1): el SCAN de
 * OpenWebRX se queda en una memoria mientras tenga señal, aunque sea mucho
 * tiempo. Aquí se queda como mucho PAUSA milisegundos (5 s) y sigue con la
 * siguiente memoria que tenga señal. Si no hay otra con señal, sigue
 * escuchando la misma y vuelve a mirar pasados otros 5 s. Si la señal se va
 * antes, sigue enseguida, igual que el original. Solo cambia
 * Scanner.prototype.scan (lib/Scanner.js); el SUB del doble receptor carga
 * este mismo plugin y tiene la misma pausa.
 *
 * 1.5, doble receptor (DUAL): la ventana MEM es una sola (está en el MAIN),
 * pero enseña y sintoniza las memorias del receptor marcado, MAIN o SUB, y lo
 * dice en su título. Cambia sola al marcar el otro o al cambiar él de perfil.
 */

Plugins.scan_recordado.no_css = true;
Plugins.scan_recordado._version = 1.5;
// ayuda del botón MEM al pasar el ratón (idioma_ea7cl la pasa al inglés)
Plugins.scan_recordado.AYUDA = 'Memorias: elige cuáles ves y cuáles entran en el SCAN (se recuerda en este navegador)';

// tiempo máximo escuchando una memoria con señal, en milisegundos
Plugins.scan_recordado.PAUSA = 5000;

// SCAN con pausa: sustituye Scanner.prototype.scan (el resto del escáner es el original)
Plugins.scan_recordado._ponerPausa = function () {
    if (typeof Scanner === 'undefined' || !Scanner.prototype) {
        console.error('scan_recordado: no encuentro el escáner de OpenWebRX (Scanner.js); el SCAN queda sin pausa.');
        return;
    }
    var me = this;

    Scanner.prototype.scan = function () {
        // sin escanear o sin memorias: nada (como el original)
        if (!this.timer || !this.bookmarks || !this.bookmarks.length) return;

        // umbral del deslizador SQL (igual que el original)
        var $slider = $('#openwebrx-panel-receiver .openwebrx-squelch-slider');
        this.threshold = $slider.val() - 13.0;

        var n = this.bookmarks.length;
        var ahora = Date.now();
        var desde = 0;
        var anterior = -1;

        if (this.current >= 0) {
            var conSenal = this.bookmarks[this.current].level > this.threshold;
            // con señal y sin agotar la pausa: seguir escuchando
            if (conSenal && ahora - (this._tParada || 0) < me.PAUSA) return;
            // pausa agotada o señal perdida: buscar desde la siguiente memoria
            anterior = this.current;
            desde = (this.current + 1) % n;
            this.current = -1;
        }

        var cur = desde;
        for (var j = 0; j < n; ++j) {
            var b = this.bookmarks[cur];
            if (b.level > this.threshold) {
                // la única con señal es la que ya se escucha: quedarse sin volver
                // a sintonizar (no se toca el filtro) y mirar otra vez en 5 s
                if (cur === anterior) {
                    this.current = cur;
                    this._tParada = ahora;
                    return;
                }
                if (UI.tuneBookmark(b)) {
                    this.current = cur;
                    this._tParada = ahora;
                    return;
                }
            }
            cur = (cur + 1) % n;
        }
    };
};

Plugins.scan_recordado._clave = 'ea7_scan_recordado';
Plugins.scan_recordado._claveOcultas = 'ea7_mem_ocultas';

// nombre de cada origen de memorias en la ventana, en este orden
Plugins.scan_recordado.ORIGENES = {
    server: 'Memorias del receptor',
    local: 'Mis memorias (MW)',
    dial_frequencies: 'Plan de bandas'
};

// listas completas tal como llegan, antes de quitar las ocultas
Plugins.scan_recordado._todas = {};

// todas las memorias del servidor, de cualquier perfil (memorias.json)
Plugins.scan_recordado.URL_MEMORIAS = 'static/plugins/receiver/scan_recordado/memorias.json';
Plugins.scan_recordado.MAX_OTRAS = 60;
Plugins.scan_recordado._globales = [];
Plugins.scan_recordado._otras = [];

// se pide cada vez que se abre la ventana; si no ha cambiado, el servidor
// contesta "sin cambios" y no se descarga de nuevo
Plugins.scan_recordado._cargarGlobales = function () {
    var me = this;
    fetch(this.URL_MEMORIAS, { cache: 'no-cache' }).then(function (r) {
        return r.ok ? r.json() : [];
    }).then(function (lista) {
        me._globales = Array.isArray(lista) ? lista : [];
        me._pintar();
    }).catch(function () {});
};

// una letra: memorias que empiezan por ella; más letras: que la contengan
Plugins.scan_recordado._encaja = function (nombre, texto) {
    if (!texto) return true;
    nombre = String(nombre).toLowerCase();
    return texto.length === 1 ? nombre.indexOf(texto) === 0 : nombre.indexOf(texto) >= 0;
};

Plugins.scan_recordado._texto = function () {
    return String($('#plugin-window-mem .ea7-mem__buscar').val() || '').trim().toLowerCase();
};

Plugins.scan_recordado._leer = function (clave) {
    try { return JSON.parse(localStorage.getItem(clave || this._clave) || 'null') || {}; } catch (e) { return {}; }
};
Plugins.scan_recordado._guardar = function (marcas, clave) {
    try { localStorage.setItem(clave || this._clave, JSON.stringify(marcas)); } catch (e) {}
};

// una memoria se reconoce por su origen (server, local...), frecuencia y nombre
Plugins.scan_recordado._id = function (source, b) {
    return source + '|' + Number(b.frequency) + '|' + b.name;
};

// pone a cada memoria la marca de scan que eligió este oyente
Plugins.scan_recordado._aplicar = function (lista, source) {
    var marcas = this._leer();
    var me = this;
    (lista || []).forEach(function (b) {
        var m = marcas[me._id(source, b)];
        if (typeof m === 'boolean') b.scannable = m;
        else if (typeof b._scanOriginal === 'boolean') b.scannable = b._scanOriginal;
    });
};

Plugins.scan_recordado._oculta = function (source, b, ocultas) {
    return !!(ocultas || this._leer(this._claveOcultas))[this._id(source, b)];
};

// --- doble receptor ---
// la ventana del otro receptor en DUAL (MAIN -> SUB, SUB -> MAIN), o null
Plugins.scan_recordado._otraPagina = function () {
    try {
        var marco = window.frameElement;
        if (marco && marco.id === 'drx-sub') return window.parent;
        if (!document.documentElement.classList.contains('drx-dual')) return null;
        var sub = document.getElementById('drx-sub');
        return (sub && sub.contentWindow) || null;
    } catch (e) { return null; }
};

// este mismo plugin en el otro receptor, si ya está cargado
Plugins.scan_recordado._otro = function () {
    try {
        var w = this._otraPagina();
        var p = w && w.Plugins && w.Plugins.scan_recordado;
        return p && typeof p._filas === 'function' ? p : null;
    } catch (e) { return null; }
};

// receptor marcado: '' sin DUAL, 'MAIN' o 'SUB'
Plugins.scan_recordado._receptor = function () {
    if (!document.documentElement.classList.contains('drx-dual')) return '';
    var dr = Plugins.doble_receptor;
    return dr && dr.activo === 'sub' ? 'SUB' : 'MAIN';
};

// el plugin del receptor marcado (null: el SUB aún está cargando)
Plugins.scan_recordado._destino = function () {
    return this._receptor() === 'SUB' ? this._otro() : this;
};

// lo que sigue se ejecuta en la página del receptor marcado
Plugins.scan_recordado._sintonizar = function (b) {
    if (window.UI && UI.tuneBookmark) UI.tuneBookmark(b);
};
// memoria de otro perfil. Devuelve false si ese perfil es del SDR que está
// usando el otro receptor (el doble receptor lo tiene apagado en la lista)
Plugins.scan_recordado._saltar = function (b) {
    var pj = Plugins.profile_jump;
    if (!pj) return true;
    var p = pj.find(Number(b.frequency));
    var sel = document.getElementById('openwebrx-sdr-profiles-listbox');
    var opcion = p && sel && Array.prototype.find.call(sel.options, function (o) { return o.value === p.key; });
    if (opcion && opcion.disabled) return false;
    if (!pj.jump(Number(b.frequency), b.modulation)) this._sintonizar(b);
    return true;
};

// las marcas son comunes: si el otro receptor tiene esa misma memoria, se
// vuelve a dibujar también allí
Plugins.scan_recordado._redibujarLosDos = function (source, ids) {
    this._redibujar(source);
    var otro = this._otro();
    var t = otro && otro._todas[source];
    if (t && t.lista.some(function (b) { return ids.indexOf(otro._id(source, b)) >= 0; })) otro._redibujar(source);
};

// vuelve a dibujar las memorias de un origen con las marcas actuales
Plugins.scan_recordado._redibujar = function (source) {
    var t = this._todas[source];
    if (t) bookmarks.replace_bookmarks(t.lista, source, t.editable);
    if (typeof scanner !== 'undefined' && scanner && scanner.isRunning()) {
        scanner.stop();
        scanner.start();
    }
};

Plugins.scan_recordado._marcar = function (source, b, scan) {
    var marcas = this._leer();
    marcas[this._id(source, b)] = !!scan;
    this._guardar(marcas);
    b.scannable = !!scan;
};

Plugins.scan_recordado._ver = function (source, b, ver) {
    var ocultas = this._leer(this._claveOcultas);
    if (ver) delete ocultas[this._id(source, b)];
    else ocultas[this._id(source, b)] = true;
    this._guardar(ocultas, this._claveOcultas);
};

// --- ventana MEM ---

Plugins.scan_recordado._css =
    '#plugin-window-mem{width:380px;height:460px}' +
    '.ea7-mem{display:flex;flex-direction:column;height:100%;font:13px Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#eef1f4}' +
    '.ea7-mem__barra{display:flex;flex-wrap:wrap;gap:4px;padding:6px;background:#1b242c}' +
    '.ea7-mem__barra input{flex:1 1 100%;box-sizing:border-box;padding:3px 6px;border:1px solid #5d6873;border-radius:4px;background:#11171c;color:#eef1f4}' +
    '.ea7-mem__barra button{flex:1;padding:3px 4px;border:1px solid #5d6873;border-radius:6px;background:#2c343c;color:#e3e8ec;cursor:pointer;font-size:12px}' +
    '.ea7-mem__barra button:hover{filter:brightness(1.3)}' +
    '.ea7-mem__lista{flex:1;overflow-y:auto;padding:2px 4px}' +
    '.ea7-mem table{width:100%;border-collapse:collapse}' +
    '.ea7-mem th{position:sticky;top:0;background:#26303a;color:#ffd166;text-align:left;padding:3px 4px;font-weight:600}' +
    '.ea7-mem th.c,.ea7-mem td.c{text-align:center;width:38px}' +
    '.ea7-mem td{padding:2px 4px;border-bottom:1px solid #2a333b}' +
    '.ea7-mem td.n{cursor:pointer;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ea7-mem td.n:hover{color:#9fd4ff}' +
    '.ea7-mem td.f{color:#9fd4ff;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.ea7-mem td.m{color:#b9c3cb;font-size:11px;text-transform:uppercase}' +
    '.ea7-mem tr.oculta td.n,.ea7-mem tr.oculta td.f{opacity:.45}' +
    '.ea7-mem td.p{color:#ffd166;font-size:11px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ea7-mem tr.otra td.n,.ea7-mem tr.otra td.p{cursor:pointer}' +
    '.ea7-mem tr.otra:hover td{background:#26303a}' +
    '.ea7-mem tr.sinperfil td{opacity:.4;cursor:default}' +
    '.ea7-mem__rec{margin:0 auto 0 8px;padding:0 7px;border-radius:4px;background:#38d17a;color:#10161b;font-size:12px}' +
    '.ea7-mem__rec[data-rec="SUB"]{background:#ffb02e}' +
    '.ea7-mem__rec:empty{display:none}' +
    '.ea7-mem__mas{padding:4px;color:#b9c3cb;font-size:12px;text-align:center}' +
    '.ea7-mem input[type=checkbox]{width:16px;height:16px;cursor:pointer}' +
    '.ea7-mem__pie{padding:4px 8px;background:#1b242c;color:#b9c3cb;font-size:12px}';

Plugins.scan_recordado._crearVentana = function () {
    var me = this;
    $('<style id="ea7-mem-style"></style>').text(this._css).appendTo('head');

    var boton = Plugins.addButton('mem', 'MEM', function () {
        Plugins.toggleWindow('mem');
        me._pintar();
        if ($('#plugin-window-mem').is(':visible')) me._cargarGlobales();
    });
    if (boton) {
        boton.title = this.AYUDA;
        boton.setAttribute('aria-label', this.AYUDA);
    }
    Plugins.addWindow('mem', 'Memorias',
        '<div class="ea7-mem">' +
            '<div class="ea7-mem__barra">' +
                '<input type="search" class="ea7-mem__buscar" placeholder="Buscar memoria, en este u otro perfil...">' +
                '<button data-accion="ver">Ver todas</button>' +
                '<button data-accion="scan">Scan todas</button>' +
                '<button data-accion="noscan">Scan ninguna</button>' +
                '<button data-accion="restaurar" title="Volver a como vienen del receptor">Restaurar</button>' +
            '</div>' +
            '<div class="ea7-mem__lista"></div>' +
            '<div class="ea7-mem__pie">Pulsa un nombre para sintonizarlo. Se guarda solo en este navegador.</div>' +
        '</div>');

    var $w = $('#plugin-window-mem');
    $w.on('input', '.ea7-mem__buscar', function () { me._pintar(); });

    // al marcar el otro receptor, o al entrar o salir de DUAL, la lista cambia
    me._titulo = $w.find('.openwebrx-plugin-header > span').first();
    me._rec = $('<b class="ea7-mem__rec" translate="no"></b>').insertAfter(me._titulo);
    new MutationObserver(function () {
        if (me._receptor() !== me._pintadoRec) me._pintar();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // casillas Ver y Scan
    $w.on('change', 'input[type=checkbox]', function () {
        var $tr = $(this).closest('tr');
        var source = $tr.data('source');
        var d = me._pintado;
        var b = d && d._todas[source] && d._todas[source].lista[$tr.data('i')];
        if (!b) return;
        if ($(this).data('col') === 'ver') d._ver(source, b, this.checked);
        else d._marcar(source, b, this.checked);
        d._redibujarLosDos(source, [d._id(source, b)]);
    });

    // memoria de otro perfil: cambiar a ese perfil y sintonizarla
    $w.on('click', 'tr.otra', function () {
        var b = me._otras[$(this).data('i')];
        if (!b || !me._pintado || $(this).hasClass('sinperfil')) return;
        if (!me._pintado._saltar(b)) {
            me._pie('No se puede: ese perfil es del SDR que usa el otro receptor (le cambiaría la banda).');
        }
    });

    // pulsar el nombre sintoniza la memoria
    $w.on('click', 'tr[data-source] td.n', function () {
        var $tr = $(this).closest('tr');
        var d = me._pintado, t = d && d._todas[$tr.data('source')];
        if (t && t.lista[$tr.data('i')]) d._sintonizar(t.lista[$tr.data('i')]);
    });

    // botones de la barra: actúan sobre las memorias que se ven en la lista
    $w.on('click', '.ea7-mem__barra button', function () {
        var accion = $(this).data('accion');
        var d = me._pintado;
        if (!d) return;
        var marcas = me._leer();
        var ocultas = me._leer(me._claveOcultas);
        var tocados = {};
        d._filas(me._texto()).forEach(function (f) {
            var id = me._id(f.source, f.b);
            if (accion === 'ver') delete ocultas[id];
            else if (accion === 'scan' || accion === 'noscan') {
                marcas[id] = (accion === 'scan');
                f.b.scannable = marcas[id];
            } else if (accion === 'restaurar') {
                delete marcas[id];
                delete ocultas[id];
                if (typeof f.b._scanOriginal === 'boolean') f.b.scannable = f.b._scanOriginal;
            }
            (tocados[f.source] = tocados[f.source] || []).push(id);
        });
        me._guardar(marcas);
        me._guardar(ocultas, me._claveOcultas);
        Object.keys(tocados).forEach(function (s) { d._redibujarLosDos(s, tocados[s]); });
    });
};

// memorias del perfil que encajan con la búsqueda, ordenadas por origen
Plugins.scan_recordado._filas = function (texto) {
    var me = this;
    var filas = [];
    var origenes = Object.keys(this.ORIGENES);
    Object.keys(this._todas).forEach(function (s) { if (origenes.indexOf(s) < 0) origenes.push(s); });
    origenes.forEach(function (source) {
        var t = me._todas[source];
        if (!t) return;
        t.lista.forEach(function (b, i) {
            if (!me._encaja(b.name, texto)) return;
            filas.push({ source: source, b: b, i: i });
        });
    });
    return filas;
};

// aviso en el pie de la ventana durante unos segundos
Plugins.scan_recordado._pie = function (texto) {
    var $p = $('#plugin-window-mem .ea7-mem__pie');
    if (!this._pieNormal) this._pieNormal = $p.text();
    var normal = this._pieNormal;
    $p.text(texto).css('color', '#ffb02e');
    clearTimeout(this._pieT);
    this._pieT = setTimeout(function () { $p.text(normal).css('color', ''); }, 6000);
};

Plugins.scan_recordado._pintar = function () {
    // el SUB no tiene ventana propia: avisa a la del MAIN
    try {
        var marco = window.frameElement;
        if (marco && marco.id === 'drx-sub') {
            var main = this._otro();
            if (main && main._receptor() === 'SUB') main._pintar();
            return;
        }
    } catch (e) {}
    var $lista = $('#plugin-window-mem .ea7-mem__lista');
    if (!$lista.length || !$lista.is(':visible')) return;
    var me = this;
    var receptor = this._receptor();
    var d = this._destino();
    if (receptor !== this._pintadoRec) $lista.scrollTop(0);
    this._pintado = d;
    this._pintadoRec = receptor;
    if (this._rec) this._rec.text(receptor).attr('data-rec', receptor);
    if (!d) {
        $lista.html('<p style="padding:8px">El SUB todavía no está listo.</p>');
        return;
    }
    var ocultas = this._leer(this._claveOcultas);
    var esc = Utils.htmlEscape;
    var html = '';
    var actual = null;
    d._filas(this._texto()).forEach(function (f) {
        if (f.source !== actual) {
            actual = f.source;
            html += (html ? '</table>' : '') +
                '<table><tr><th>' + esc(me.ORIGENES[actual] || actual) + '</th><th></th><th></th>' +
                '<th class="c">Ver</th><th class="c">Scan</th></tr>';
        }
        var oculta = me._oculta(f.source, f.b, ocultas);
        html += '<tr data-source="' + esc(f.source) + '" data-i="' + f.i + '"' + (oculta ? ' class="oculta"' : '') + '>' +
            '<td class="n" title="' + esc(f.b.name) + '">' + esc(f.b.name) + '</td>' +
            '<td class="f">' + (Number(f.b.frequency) / 1e6).toFixed(4) + '</td>' +
            '<td class="m">' + esc(f.b.modulation || '') + '</td>' +
            '<td class="c"><input type="checkbox" data-col="ver"' + (oculta ? '' : ' checked') + '></td>' +
            '<td class="c"><input type="checkbox" data-col="scan"' + (f.b.scannable ? ' checked' : '') + '></td>' +
            '</tr>';
    });
    if (html) html += '</table>';
    html += this._pintarOtras(d);
    $lista.html(html || '<p style="padding:8px">No hay memorias que encajen.</p>');
};

// ¿está esa frecuencia en la banda de este receptor? ¿qué perfil la cubre?
Plugins.scan_recordado._dentro = function (f) {
    return typeof center_freq !== 'undefined' && typeof bandwidth !== 'undefined' &&
        Math.abs(f - center_freq) < bandwidth / 2;
};
Plugins.scan_recordado._perfilDe = function (f) {
    var pj = Plugins.profile_jump;
    return pj && pj.profiles && pj.profiles.length ? pj.find(f) : null;
};

// al buscar, las memorias de otros perfiles con el perfil que las cubre
Plugins.scan_recordado._pintarOtras = function (d) {
    var me = this;
    var texto = this._texto();
    this._otras = [];
    if (!texto || !this._globales.length) return '';
    var total = 0;
    this._globales.forEach(function (b) {
        var f = Number(b.frequency);
        if (d._dentro(f) || !me._encaja(b.name, texto)) return;
        total++;
        if (me._otras.length < me.MAX_OTRAS) me._otras.push(b);
    });
    if (!total) return '';
    var esc = Utils.htmlEscape;
    var html = '<table><tr><th>Otros perfiles</th><th></th><th></th><th>Perfil</th></tr>';
    this._otras.forEach(function (b, i) {
        var p = d._perfilDe(Number(b.frequency));
        html += '<tr class="otra' + (p ? '' : ' sinperfil') + '" data-i="' + i + '"' +
            (p ? '' : ' title="Ningún perfil del receptor cubre esta frecuencia"') + '>' +
            '<td class="n" title="' + esc(b.name) + '">' + esc(b.name) + '</td>' +
            '<td class="f">' + (Number(b.frequency) / 1e6).toFixed(4) + '</td>' +
            '<td class="m">' + esc(b.modulation || '') + '</td>' +
            '<td class="p" title="' + esc(p ? p.name : '') + '">' + esc(p ? p.name : '—') + '</td>' +
            '</tr>';
    });
    html += '</table>';
    if (total > this._otras.length) {
        html += '<div class="ea7-mem__mas">' + (total - this._otras.length) + ' más; escribe más letras para afinar.</div>';
    }
    return html;
};

Plugins.scan_recordado.init = function () {
    // la pausa no necesita utils: se pone siempre
    this._ponerPausa();

    if (!Plugins.isLoaded('utils', 0.4)) {
        console.error('scan_recordado necesita el plugin "utils >= 0.4".');
        return false;
    }
    var me = this;

    // el clic derecho de toggle_scannable corta la propagación, así que se
    // escucha en fase de captura y se lee el resultado justo después
    var cont = document.getElementById('openwebrx-bookmarks-container');
    if (cont) cont.addEventListener('contextmenu', function (e) {
        var b = $(e.target).closest('.bookmark');
        if (!b.length) return;
        setTimeout(function () {
            var d = b.data();
            if (!d || !d.source || !d.toggle_scannable) return;
            var marcas = me._leer();
            marcas[me._id(d.source, d)] = !!d.scannable;
            me._guardar(marcas);
            me._pintar();
        }, 0);
    }, true);

    Plugins.utils.on_ready(function () {
        // cada vez que llegan memorias, antes de dibujarlas: guardar la lista
        // completa, aplicar las marcas de scan y quitar las ocultas
        Plugins.utils.wrap_func(
            'replace_bookmarks',
            function (orig, thisArg, args) {
                var lista = args[0] || [];
                var source = args[1];
                var ocultas = me._leer(me._claveOcultas);
                lista.forEach(function (b) {
                    if (typeof b._scanOriginal !== 'boolean') b._scanOriginal = !!b.scannable;
                });
                me._aplicar(lista, source);
                me._todas[source] = { lista: lista, editable: args[2] };
                args[0] = lista.filter(function (b) { return !me._oculta(source, b, ocultas); });
                return true;
            },
            function () { me._pintar(); },
            bookmarks
        );

        if (typeof Plugins.addButton === 'function' && typeof Plugins.addWindow === 'function') {
            me._crearVentana();
        }

        // las que ya estaban cargadas antes de este plugin
        Object.keys(bookmarks.bookmarks).forEach(function (source) {
            var lista = bookmarks.bookmarks[source];
            if (!lista || !lista.length) return;
            bookmarks.replace_bookmarks(lista, source, lista[0].editable);
        });
    });

    return true;
};
