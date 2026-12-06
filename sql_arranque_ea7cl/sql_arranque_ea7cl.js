/*
 * sql_arranque_ea7cl 0.2 (EA7CL) · sin soplido al arrancar con SQL
 *
 * Al arrancar la página (o al cambiar de modo o de perfil) con el SQL puesto,
 * el servidor manda unos 160 ms de ruido antes de que su SQL cierre: se oye
 * un soplido corto. La página sí le manda el SQL bueno antes de arrancar; es
 * el SQL del servidor, que tarda en medir la señal.
 *
 * Este plugin, solo en esos momentos y solo si el SQL está puesto, cambia por
 * silencio el audio que llega hasta que el servidor manda su primer trozo
 * terminado en silencio (su SQL ya cerró). Si en 0,4 s no llega ninguno, es
 * que una señal de verdad abre el SQL y se deja pasar todo. No toca el
 * servidor ni OpenWebRX: envuelve el remuestreador de la página, por donde
 * pasa el audio ya descomprimido (con o sin compresión, mono o estéreo).
 */
Plugins.sql_arranque_ea7cl = Plugins.sql_arranque_ea7cl || {};
Plugins.sql_arranque_ea7cl._version = 0.2;
Plugins.sql_arranque_ea7cl.no_css = true;

// cuánto audio se espera, como mucho, a que el SQL del servidor cierre
Plugins.sql_arranque_ea7cl.MAX_MS = 400;
// muestras seguidas iguales al final de un trozo que indican SQL cerrado
Plugins.sql_arranque_ea7cl.CEROS = 24;
// valor máximo de ese silencio (resto de continua en AM; en NFM es 0)
Plugins.sql_arranque_ea7cl.RESTO = 64;

(function () {
    var P = Plugins.sql_arranque_ea7cl;
    var sql = -150;          // último SQL mandado al servidor
    var armado = false;      // esperando a que el SQL del servidor cierre
    var desde = 0;           // hora del primer trozo de audio tras armar
    P.stats = { armados: 0, silenciados: 0, porCeros: 0, porTiempo: 0 };

    function sqlPuesto() { return typeof sql === 'number' && sql > -150; }

    P.armar = function () {
        if (!sqlPuesto()) { armado = false; return; }
        armado = true;
        desde = 0;
        P.stats.armados++;
    };

    // 0.2: SQL cerrado = cola de muestras todas iguales y pequeñas. En NFM son
    // ceros; en AM el servidor manda un resto de continua fijo (24, 22, 21…).
    // Un ruido o una voz de verdad nunca dan tantas muestras idénticas.
    function terminaEnSilencio(canales) {
        var n = P.CEROS;
        for (var c = 0; c < canales.length; c++) {
            var d = canales[c];
            if (!d || d.length < n) return false;
            var v = d[d.length - 1];
            if (v > P.RESTO || v < -P.RESTO) return false;
            for (var i = d.length - n; i < d.length; i++) if (d[i] !== v) return false;
        }
        return true;
    }

    // buffer: lista de canales (Int16Array) antes de remuestrear
    function filtrar(buffer) {
        if (!armado || !buffer || !buffer.length) return buffer;
        var ahora = Date.now();
        if (!desde) desde = ahora;
        if (terminaEnSilencio(buffer)) {
            armado = false;                  // el SQL del servidor ya cerró
            P.stats.porCeros++;
        } else if (ahora - desde > P.MAX_MS) {
            armado = false;                  // una señal de verdad abre el SQL
            P.stats.porTiempo++;
            return buffer;
        }
        for (var c = 0; c < buffer.length; c++) if (buffer[c] && buffer[c].fill) buffer[c].fill(0);
        P.stats.silenciados++;
        return buffer;
    }

    function envolverRemuestreador(r) {
        if (!r || r._sqlArranque || typeof r.process !== 'function') return;
        var orig = r.process;
        r.process = function (buffer) { return orig.call(this, filtrar(buffer)); };
        r._sqlArranque = true;
    }

    P._enganchar = function () {
        var ae = window.audioEngine;
        if (ae) {
            envolverRemuestreador(ae.resampler);
            envolverRemuestreador(ae.hdResampler);
        }
        return !!(ae && ae.resampler);
    };

    P.init = function () {
        if (typeof Demodulator === 'undefined' || !Demodulator.prototype ||
                typeof Demodulator.prototype.send !== 'function') {
            console.error('sql_arranque_ea7cl: no encuentro el demodulador de OpenWebRX.');
            return false;
        }
        // lo que se manda al servidor: SQL y cambios de modo
        var send = Demodulator.prototype.send;
        Demodulator.prototype.send = function (params) {
            if (params && typeof params.squelch_level === 'number') sql = params.squelch_level;
            if (params && 'mod' in params) P.armar();
            return send.apply(this, arguments);
        };
        // arranque del demodulador (al cargar y al cambiar de perfil)
        var start = Demodulator.prototype.start;
        if (typeof start === 'function') {
            Demodulator.prototype.start = function () {
                var r = start.apply(this, arguments);
                P.armar();
                return r;
            };
        }
        if (typeof DemodulatorPanel !== 'undefined' && DemodulatorPanel.prototype._apply) {
            var apply = DemodulatorPanel.prototype._apply;
            DemodulatorPanel.prototype._apply = function () {
                var r = apply.apply(this, arguments);
                P.armar();
                return r;
            };
        }
        // si el demodulador ya arrancó antes que este plugin, se arma con el
        // SQL que tenga la página (si aún no ha llegado audio, aún sirve)
        try {
            var dem = $('#openwebrx-panel-receiver').demodulatorPanel().getDemodulator();
            if (dem && typeof dem.getSquelch === 'function') sql = dem.getSquelch();
        } catch (e) {}
        P.armar();
        // el remuestreador se crea con el audio: se engancha en cuanto exista
        if (!P._enganchar()) {
            var n = 0, iv = setInterval(function () {
                if (P._enganchar() || ++n > 600) clearInterval(iv);
            }, 100);
        }
        return true;
    };
})();
