# Historial de dw_perfiles_ea7cl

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
