/*
 * sin_logo_ea7cl 0.1 (EA7CL) - OpenWebRX+
 * Quita el logo «OpenWebRX» de la esquina superior izquierda para que la
 * bandera, el título y los botones se corran a la izquierda y quepa todo.
 *
 * Volver a ponerlo:
 *   - para siempre: borrar o comentar (//) la línea Plugins.load('sin_logo_ea7cl'); de init.js
 *   - solo en una visita: añadir ?logo a la dirección (ej. http://servidor:8073/?logo)
 */
Plugins.sin_logo_ea7cl = Plugins.sin_logo_ea7cl || {};
Plugins.sin_logo_ea7cl._version = 0.1;
Plugins.sin_logo_ea7cl.init = function () {
    if (/[?&]logo(=|&|$)/.test(location.search)) return true;   // ?logo: se deja el logo
    document.body.classList.add('sin-logo-ea7cl');
    // por si el navegador no entiende :has(), se oculta también el enlace del logo
    var l = document.querySelector('.webrx-top-logo');
    if (l && l.parentNode && l.parentNode.tagName === 'A') l.parentNode.classList.add('sin-logo-ea7cl-enlace');
    return true;
};
