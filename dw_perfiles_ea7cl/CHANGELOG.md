# Historial de dw_perfiles_ea7cl

## v0.5 — 18-dic-2026
- Cada VFO recuerda su SQL. Al volver a un VFO de otro perfil el servidor ponía el SQL de inicio del perfil (por ejemplo −150) y se perdía el que había dejado el oyente. Se guarda en el navegador (`ea7_vfo_sql`; el SUB del DUAL aparte, `drs.ea7_vfo_sql`) y se repone unos 2 s después de cambiar de VFO y al cargar la página. Vale también cuando el DW salta solo.
- Probada en la Pi y en el servidor (normal y DUAL) e instalada en los dos el 18-12-2026.

## v0.4 — 17-dic-2026
- Primera versión instalada (Pi y Ubuntu). DW entre perfiles de SDR distintos con conexión oculta de solo cascada.
- La frecuencia vigilada late en ámbar; al estar en el otro VFO parpadea la tecla DW entera (el LED de rig_skin casi no se veía).
- DUAL: cada receptor con su DW; si el otro receptor ya está en el perfil vigilado se usa su cascada sin abrir conexión.
- Pausa antirrobot de 12 s entre cambios de perfil; mover el dial en el otro VFO deja allí y apaga el DW.
