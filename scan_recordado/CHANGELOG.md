# Historial de scan_recordado

## v1.5 — 12-dic-2026
- Doble receptor (DUAL): **MEM** enseña y sintoniza las memorias del receptor marcado, MAIN o SUB. Antes salían
  siempre las del MAIN. El título de la ventana dice de cuál son, y la lista cambia sola al marcar el otro, al
  cambiar él de perfil y al entrar o salir de DUAL.
- El buscador, Ver, Scan y Restaurar van también al receptor marcado. Una memoria cuyo perfil es del SDR que usa el
  otro receptor no se abre (le cambiaría la banda) y la ventana lo avisa.
- Las marcas Ver y Scan siguen siendo comunes: si los dos están en el mismo perfil, cambian en los dos.
- Probado en la Pi con dos bandas distintas (2 m y FM). Instalado en la Pi y en el Ubuntu el 12-12-2026.

## v1.4 — 8-dic-2026
- El botón **MEM** explica qué hace al pasar el ratón: «Memorias: elige cuáles ves y cuáles entran en el SCAN (se
  recuerda en este navegador)». El texto está en `Plugins.scan_recordado.AYUDA`; idioma_ea7cl 0.3 lo pasa al inglés.
- Probado en la Pi y en el Ubuntu (ayuda en ES y EN, MEM abre y cierra su ventana). Instalado en los dos el
  08-12-2026 (copias en `/var/backups/mem-ayuda/20261208-205657-antes` y `…-210018-antes`).

## v1.3 — 8-dic-2026
- Lleva dentro la **pausa del SCAN** (antes el plugin aparte `scan_pausa_ea7cl` 0.1, con el mismo código): el SCAN
  se para solo 5 s en cada memoria con señal y sigue con la siguiente. Se cambia con
  `Plugins.scan_recordado.PAUSA = 5000;` (milisegundos). La pausa se pone aunque falte `utils`.
- El instalador quita de `init.js` la carga de `scan_pausa_ea7cl` y guarda su carpeta en la copia. Las copias van
  ahora a `/var/backups/scan_recordado/FECHA` (nada en la carpeta de plugins ni en `/home/ea7cl`).
- Lo que guarda cada navegador no cambia (`ea7_scan_recordado` y `ea7_mem_ocultas`).
- Probado en la Pi en normal y con `?dual` (MAIN y SUB con la pausa, consola sin errores). Instalado en la Pi y en
  el Ubuntu el 08-12-2026 (copias en `/var/backups/scan_recordado/20261208-194258` y `…-194811`).

## v1.2 — 3-nov-2026
- El buscador de MEM encuentra memorias de otros perfiles y, al pulsarlas, cambia de perfil
  y las sintoniza (con profile_jump). Una letra busca por inicial; más letras, por contenido.
- `gen_memorias.py` y el vigilante `scan-recordado-memorias.path` mantienen al día la lista
  completa cada vez que cambian los marcadores del servidor.

## v1.1 — 3-nov-2026
- Botón MEM con la ventana «Memorias»: casillas Ver y Scan por memoria, búsqueda,
  sintonizar pulsando el nombre, y botones Ver todas, Scan todas, Scan ninguna y Restaurar.
- Las memorias ocultas desaparecen del waterfall y del scan, y se recuerdan en el navegador.

## v1.0 — 3-nov-2026
- Cada navegador recuerda las memorias que activa o quita del scan con el clic derecho.
- Se aplica al abrir el SDR y al cambiar de perfil, en memorias del servidor y propias.
