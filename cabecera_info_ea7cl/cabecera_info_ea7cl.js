/*
 * cabecera_info_ea7cl 0.1 (EA7CL) - OpenWebRX+
 * Hace visible que la cabecera se despliega: la flechita de abajo pasa a ser
 * una pestaña fija "▼ Info" (cerrada) / "▲ Cerrar" (abierta). Sin parpadeos.
 * El aspecto está en cabecera_info_ea7cl.css (OpenWebRX+ lo carga solo).
 *
 * OpenWebRX (Header.js) no hace caso a los clics cuyo destino es un enlace <a>
 * (para que funcionen los enlaces del texto), y la flecha es un <a>: solo
 * respondía al pulsar justo en el dibujo. Aquí un clic en el resto de la
 * pestaña (palabra "Info", bordes) se pasa al dibujo de la flecha.
 */
Plugins.cabecera_info_ea7cl = Plugins.cabecera_info_ea7cl || {};
Plugins.cabecera_info_ea7cl._version = 0.1;
Plugins.cabecera_info_ea7cl.init = function () {
    var a = document.querySelector('.openwebrx-rx-details-arrow');
    if (!a) return true;
    a.title = 'Pulsa para ver u ocultar la información de la estación';
    a.addEventListener('click', function (ev) {
        if (ev.target !== a) return;          // clic en el dibujo: ya funciona
        ev.preventDefault();
        var svg = a.querySelector('svg');
        if (svg) svg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    return true;
};
