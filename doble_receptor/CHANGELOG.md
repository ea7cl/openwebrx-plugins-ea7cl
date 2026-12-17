# Historial de doble_receptor

## v2.1.23 — 18-dic-2026
- En DUAL, con MAIN y SUB en el mismo SDR, una frecuencia que no cubre ningún perfil ya no saca el aviso rojo «pon antes en el SUB un perfil de esa banda» (ese perfil no existe): sale el letrero FUERA DE RANGO de profile_jump 0.5. Con clave de administrador sigue como antes.
- Probada en la Pi y en el servidor e instalada en los dos el 18-12-2026.

## v2.1.22 — 07-dic-2026
- Las teclas del MAIN y del SUB salen **siempre en 2 filas de 7**. Medían 46 px fijos y rig_skin agranda el panel (zoom) cuando la ventana es más alta: en una ventana alta solo cabían 5 o 6 por fila y salían 3 filas. Ahora cada tecla mide 1/7 del ancho (como mucho 50 px, lo de antes).
- Las cajas vacías de las teclas de zoom (ocultas en DUAL) ya no cuentan como un hueco más entre teclas.
- Solo CSS. Probada en la Pi y en el servidor con 1836×1150, 1920×1080, 1366×768 y 1280×800, en filas y en columnas, visores plegados y abiertos. Instalada en el servidor el 07-12-2026.

## v2.1.21 — 06-dic-2026
- **Balance L/R** de cada receptor, sin agrandar el panel: rueda del ratón encima de las teclas L o R (10 % por muesca; doble clic = centro) y barra **BAL** en la línea de VOL, que ocupa la mitad (VOL la otra mitad). Arrastrar, rueda, flechas, Inicio/Fin y 0/Esc para centrar. El LED de L o R se apaga en proporción y una etiqueta enseña el valor un momento.
- Sin **chasquido** en los altavoces al mover el balance o pulsar L/R: los cambios de ganancia son suaves (25 ms) en vez de golpes.
- Las teclas del MAIN ya no salen en 3 filas al recargar en DUAL: el panel se vuelve a medir cuando termina de cargar.
- El panel del SUB queda oculto mientras se coloca al cargar, para no ver el salto de 3 a 2 filas.
- El botón **DSP** cierra su marco por abajo (era 3 px más alto que su línea y el panel lo cortaba).
- Probada en la Pi y en la página real del servidor (por proxy). Instalada en el servidor el 06-12-2026.


## v2.1.20 — 05-dic-2026
- Las teclas L y R no hacían nada en DUAL, y con las dos apagadas se seguía oyendo, cuando el Audio DSP de ese receptor estaba encendido con algún filtro al cargar la página. El DSP conectaba su última etapa a los altavoces antes de que el doble receptor pusiera su reparto L/R, y ese audio se lo saltaba. Al tocar cualquier mando del DSP se arreglaba hasta la siguiente carga. Ahora, al montar el reparto, se pide al DSP que rehaga sus conexiones (`Plugins.audio_dsp._reconnect()`), y pasan por L/R.
- Comprobado en MAIN y SUB con un tono de prueba medido en la salida: L+R, solo L, solo R y ninguno, con el DSP apagado, encendido sin filtros, con filtro y con binaural. Instalada en el servidor el 05-12-2026 a las 12:13.

## v2.1.19 — 23-nov-2026
- Las ventanas del MAIN (LST, DX, SAT, MEM...) ya no se quedan pegadas al ratón. El SUB es una página dentro de un marco: si al mover o agrandar una ventana se soltaba el botón encima del SUB, el MAIN no se enteraba, y la ventana seguía moviéndose o creciendo sola (LST se ponía muy ancha) hasta el siguiente clic. Ahora, mientras el botón está pulsado en el MAIN, el SUB no recibe el ratón. Instalada en el servidor el 23-11-2026.

## v2.1.18 — 20-nov-2026
- Flechas ◀ ▶ de la cascada (Tune down / Tune up) también en el MAIN. La caja de la escala del MAIN se recortaba con `overflow: hidden` y las tapaba. Ahora se recorta solo a los lados (`overflow-x: clip`), así que con zoom la cinta sigue sin meterse en el SUB. Instalada en el servidor el 20-11-2026.

## v2.1.17 — 20-nov-2026
- Primera versión en el repositorio, instalada en el servidor `openwebrx` en modo enlace.
- Instalador con tres modos (`enlace`, `todos` y `apagado`) que solo cambian la línea de `init.js`. `deshacer` vuelve byte a byte desde cualquiera de ellos.
- El instalador funciona desde este repositorio (`scripts/`) y desde una carpeta suelta con los archivos al lado.
- Dos instalaciones en el mismo segundo ya no escriben una copia de seguridad encima de la otra.
- Historia de la 2.1: hecha desde cero el 16-11-2026, con el SUB como página completa dentro de un marco. Hasta la 2.1.17 se añadieron el receptor marcado, la guarda antirrobot, la ventana Audio DSP del SUB a pantalla completa, el panel más estrecho y la quita del RIT en DUAL.
