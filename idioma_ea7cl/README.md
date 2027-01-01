# idioma_ea7cl — web en español con botón ES/EN (EA7CL)

Plugin de receptor para OpenWebRX+, versión **0.8**. Instalado en el servidor `openwebrx` el 01-ene-2027,
idéntico al de este repositorio.

## Qué hace

- La página del receptor sale **siempre en español**: traduce lo que aún venía en inglés (Audio DSP,
  atajos de teclado, editor y buscador de marcadores, Doppler, tablas de los modos digitales, pantalla
  PROP de rig_skin, mensajes del registro…) y pule traducciones a medias de las páginas.
- Un botón pequeño detrás de «Ajustes», en la cabecera, dice el idioma puesto: **ES** sobre la bandera de
  España con brillo verde, **EN** sobre la del Reino Unido con brillo rojo. Las banderas van dibujadas en SVG
  dentro del plugin (nítidas, sin archivos aparte y también en Windows, que no pinta las banderas emoji).
  Al pulsarlo cambia al otro idioma sin recargar.
- En inglés devuelve los textos originales de OpenWebRX+, deshace lo que traduce `rig_skin_es` (al que deja
  quieto mientras tanto) y pasa al inglés los textos de los plugins EA7CL.
- Cada oyente tiene su elección, guardada en su navegador (clave `ea7_idioma`). Quien entra por primera
  vez la ve en español.
- En el doble receptor el SUB sigue al MAIN y no lleva botón.
- El panel ISM (sensores de rtl_433) lleva nombres y unidades en español. Para que lleguen °C, km/h y mm hace
  falta el cambio de `csdr/module/toolbox.py` que trae `reaplicar_ea7cl`.

## Cómo funciona

No toca los archivos de OpenWebRX. Mira los textos y ayudas (`title`, `placeholder`, `aria-label`) que se
muestran y los cambia por su traducción solo si coinciden **enteros** con su lista (`PARES`) o con una regla
con parte variable (`REGLAS`). Así no toca nombres de marcadores, perfiles, spots ni mensajes del chat.

- La tabla del modo inglés se sacó comparando las páginas traducidas del servidor (index.html,
  openwebrx.js, ProgressBar.js…) con las del paquete original 1.2.133.
- No se puede traducir lo dibujado dentro de un gráfico (cascada, medidores).
- Un texto español nuevo en cualquier plugin hay que añadirlo a `SOLO_EN` para que cambie en inglés.
- No cubre las páginas de Ajustes (`/settings`) ni el mapa (`/map`).
- `BOTON = 'arriba'` (cabecera) o `'columna'` (con LST, DOP, MEM). Para probar la otra sin cambiar el
  archivo: `?boton=columna` en la dirección.
- Debe cargarse detrás de `rig_skin_es` (el instalador lo pone ahí); si carga antes, lo espera hasta 15 s.

## Archivos

| Archivo | Para qué |
|---|---|
| `idioma_ea7cl.js` | El plugin. |
| `scripts/idioma_ea7cl-install.sh` | Instala o actualiza: copia de `init.js` (y del plugin si ya existía), copia el plugin y añade su carga detrás de `rig_skin_es` (o al final) si falta. |
| `scripts/idioma_ea7cl-uninstall.sh` | Desinstala: quita su línea de `init.js` y aparta la carpeta, con copia de todo. |

## Instalar o reinstalar

```bash
scp idioma_ea7cl/idioma_ea7cl.js idioma_ea7cl/scripts/idioma_ea7cl-install.sh idioma_ea7cl/scripts/idioma_ea7cl-uninstall.sh openwebrx:~/
ssh -t openwebrx 'sudo bash ~/idioma_ea7cl-install.sh'
```

Después, Ctrl+F5 en el navegador.

## Desinstalar

```bash
scp idioma_ea7cl/scripts/idioma_ea7cl-uninstall.sh openwebrx:~/
ssh -t openwebrx 'sudo bash ~/idioma_ea7cl-uninstall.sh'
```

No borra nada: guarda `init.js` y la carpeta del plugin en `/home/ea7cl/desinstalado-idioma_ea7cl-FECHA`
y al terminar dice la orden para volver a ponerlo.
