# Historial de idioma_ea7cl

## v0.8 — 01-ene-2027
- El modo inglés traduce también lo que los plugins escriben en español: cabecera desplegable, tarjeta de conexión, contador, MEM, FIL, SHIFT, estéreo, órbitas, Doppler, DX, LST, panel TETRA, panel ISM ya escrito, doble receptor y nombres de países (`SOLO_EN`, `REGLAS_SOLO_EN`, `TROZOS_EN`, `_pais`).
- Traduce por frases la descripción del receptor. Si se cambia en Ajustes, la frase nueva sale en español hasta añadirla a `TROZOS_EN`.
- Cada texto recuerda el español que tenía: al volver queda idéntico. El modo español no cambia.
- En DUAL traduce también la ventana DSP del SUB, que vive en el marco `drx-portal`.
- Probado en la Pi (normal y DUAL) y en el Ubuntu (normal). Instalado en los dos.

## v0.7 — 31-dic-2026
- Lluvia del año de meteo_letrero 0.8 en inglés: «(year 327,2 mm)». Con el letrero quieto, «Lluvia» ya sale como «Rain».

## v0.6 — 31-dic-2026
- El panel del modo ISM (rtl_433) sale con nombres, coma decimal y unidades en español: «Temperatura 13,6 °C», «Viento medio 19,3 km/h», «Dirección del viento 306° (NO)», «Pila: bien».
- Los datos técnicos (raw, mic, mod, freq1, freq2, noise, msg_type) no se enseñan en español. En inglés salen todos, como en el original.
- Lluvia de las Davis: su contador (0 a 127) ×0,2 mm por basculada. Para el pluviómetro americano, `DAVIS_MM = 0.254`. No es la lluvia del día.
- La conversión de °F y mph la hace el servidor: necesita el cambio de `csdr/module/toolbox.py` de reaplicar_ea7cl. Sin él, esos datos salen con su nombre original.
- Probado en la Pi con una Davis simulada y en el Ubuntu con una Davis Vantage Pro2 real. Instalado en los dos.

## v0.5 — 18-dic-2026
- Con la web en inglés (EN), los avisos del DW entre perfiles (dw_perfiles_ea7cl: «DW watching …», «DW off», «DW: no listener slot left»…) y el «OUT OF RANGE: X MHz, no profile» de profile_jump salen en inglés. 18 avisos; en español no cambia nada.
- Probado en la prueba de la Pi con la página del Ubuntu, normal y DUAL (el SUB sigue al MAIN). Instalado en la Pi y en el servidor el 18-12-2026.

## v0.4 — 08-dic-2026
- Botón con la bandera de fondo: España para ES y Reino Unido para EN, dibujadas en SVG. Letras con contorno negro y brillo verde (ES) o rojo (EN) alrededor. Algo más grande (unos 32 × 22 px).
- Probado en la Pi y en el Ubuntu (ES → EN → ES). Instalado en los dos el 08-12-2026 (copias en `/var/backups/idioma_ea7cl/20261208-220720-banderas-antes` y `…-221031-banderas-antes`).

## v0.3 — 08-dic-2026
- Traduce al inglés la nueva ayuda del botón MEM (scan_recordado 1.4).
- Comprobada también en el Ubuntu la pantalla PROP (BUENA / REGULAR / MALA). Instalado en la Pi y en el servidor `openwebrx` el 08-12-2026.

## v0.2 — 08-dic-2026
- Botón en la cabecera, detrás de «Ajustes» (elegido por EA7CL). Dice el idioma puesto: ES con fondo verde, EN con fondo rojo.
- Pantalla PROP de rig_skin: las notas de banda GOOD / FAIR / POOR salen como BUENA / REGULAR / MALA.
- Probado en la Raspberry Pi (ES → EN → ES, PROP 1/3-3/3, SAT, doble receptor) e instalado en el servidor `openwebrx` el 08-12-2026.

## v0.1 — 08-dic-2026
- Primera versión: web en español por defecto, traducciones que faltaban, modo inglés que deshace las traducciones de las páginas y de rig_skin_es, y botón EN/ES en la columna de plugins.
