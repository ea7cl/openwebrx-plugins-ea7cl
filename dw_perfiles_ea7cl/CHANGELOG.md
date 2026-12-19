# Historial de dw_perfiles_ea7cl

## v1.0 — 19-dic-2026
- El SQL de un perfil ya no se queda puesto en otro. De la 0.6 a la 0.9 el SQL guardado del VFO entraba en cualquier cambio de perfil: de 144 FM (−50) a 40 m callaba la banda, y de HF a 2 m se quedaba abierto. Ahora se guarda junto con su perfil.
- Solo se repone al volver a ese VFO (A/B o DW) o al recargar la página en el mismo perfil. En los demás cambios (lista, memorias, DX, teclado) manda el SQL del propio perfil, como hace OpenWebRX.
- Se mantiene lo de antes: sin ruido al arrancar, y lo que toca el oyente manda, también a mitad de un cambio de perfil.
- Lo guardado por versiones anteriores (sin perfil) no se usa.
- Probada en el servidor (normal, SUB del DUAL y salto del DW: 144, 70 cm, 40 m, 20 m y 27 MHz) e instalada en la Pi y en el servidor el 19-12-2026.

## v0.9 — 18-dic-2026
- La conexión oculta que vigila el otro VFO cuenta como un oyente más, y en la lista de oyentes (LST) salía con la frecuencia de inicio del perfil. Ahora dice al servidor la frecuencia y el modo que vigila (`dspcontrol` sin `start`: no demodula ni manda audio). Con modos digitales solo dice la frecuencia, para no arrancar decodificadores.
- Al saltar al otro VFO la conexión oculta se cierra (el oyente salía dos veces y ocupaba una plaza) y se abre otra vez unos 10 s después de volver, dentro de la pausa de 12 s entre cambios de perfil.
- `_vigila()` da lo que se vigila, para que LST (listeners 1.8) ponga el país y la localidad.
- Probada en la Pi y en el servidor (normal y SUB del DUAL) e instalada en los dos el 18-12-2026.

## v0.8 — 18-dic-2026
- Durante unos 0,3–0,4 s tras cambiar de perfil el receptor aún no está listo y OpenWebRX no hace caso al SQL automático (lo que pulsa la tecla SQL de rig_skin): la pulsación se perdía y había que darle otra vez. Ahora se guarda y se hace en cuanto el receptor está listo (como mucho 3 s).
- Probada en la Pi y en el servidor e instalada en los dos el 18-12-2026.

## v0.7 — 18-dic-2026
- Al subir el SQL (barra o tecla SQL de rig) justo después de cambiar de VFO, volvía a −150 y había que repetirlo. Causa: la 0.5/0.6 volvía a poner el SQL guardado a los 1,5 y 2,5 s, y solo guardaba lo que tocaba el oyente cada 0,5 s (la tecla SQL y el botón automático mueven la barra sin aviso).
- Ahora el SQL del VFO se pone en el mismo instante del cambio de VFO (cuando rig_skin guarda el VFO activo) y nunca más tarde; lo que toca el oyente se guarda al momento.
- Probada en la Pi (barra y tecla a 0,2–1,2 s tras A/B, MAIN y SUB) e instalada en la Pi y en el servidor el 18-12-2026.

## v0.6 — 18-dic-2026
- Sin ruido al cambiar de VFO a otro perfil. En la 0.5 el receptor nuevo arrancaba con el SQL del perfil (−150) y el del VFO llegaba ~1,8 s después (medido: −150 de 0,67 a 2,50 s). Ahora el SQL guardado del VFO entra en los parámetros con los que arranca el receptor (`DemodulatorPanel.collectParams`): no se manda −150.
- Además, al arrancar el receptor de un perfil el servidor manda ~0,2 s de ruido aunque el SQL esté puesto (su silenciador tarda en cerrarse). Con el SQL cerrado se descartan los primeros 0,4 s de audio tras el arranque (como mucho 3 s; con audio ADPCM no se toca). Con SQL −150 todo suena como siempre.
- Si el otro VFO está en el mismo perfil, su SQL se pone al instante.
- Probada en la Pi y en el servidor (MAIN y SUB del DUAL) e instalada en los dos el 18-12-2026.

## v0.5 — 18-dic-2026
- Cada VFO recuerda su SQL. Al volver a un VFO de otro perfil el servidor ponía el SQL de inicio del perfil (por ejemplo −150) y se perdía el que había dejado el oyente. Se guarda en el navegador (`ea7_vfo_sql`; el SUB del DUAL aparte, `drs.ea7_vfo_sql`) y se repone unos 2 s después de cambiar de VFO y al cargar la página. Vale también cuando el DW salta solo.
- Probada en la Pi y en el servidor (normal y DUAL) e instalada en los dos el 18-12-2026.

## v0.4 — 17-dic-2026
- Primera versión instalada (Pi y Ubuntu). DW entre perfiles de SDR distintos con conexión oculta de solo cascada.
- La frecuencia vigilada late en ámbar; al estar en el otro VFO parpadea la tecla DW entera (el LED de rig_skin casi no se veía).
- DUAL: cada receptor con su DW; si el otro receptor ya está en el perfil vigilado se usa su cascada sin abrir conexión.
- Pausa antirrobot de 12 s entre cambios de perfil; mover el dial en el otro VFO deja allí y apaga el DW.
