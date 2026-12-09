# Cambios de avisos_telegram_ea7cl

## 0.6 — 09-12-2026
- Nuevo aviso `escuchas`: cuando hay oyentes en una banda de `bandas_escuchadas` (por ejemplo `{"2 m": [144000000, 146000000]}`). Lee cada 20 s la lista de oyentes SIN IP de `/metrics.json` (paquete owrx_oyentes de LST) y manda en un solo mensaje las frecuencias, el modo, el país y los minutos. La misma frecuencia no se repite antes de `minutos_escuchas` (30) y como mucho sale un aviso cada `minutos_entre_escuchas` (5).
- Probado en la Pi con oyentes reales en 70 cm.

## 0.5 — 09-12-2026
- Recuerda a qué barcos, vuelos y aviones ya avisó aunque el servicio se reinicie (/var/lib/avisos-telegram/recordados.json, `StateDirectory`). Antes, cada reinicio volvía a avisar de lo mismo.
- Cadencias propias: `minutos_barcos` y `minutos_vuelos` (vuelos por ruta y aviones por dueño).
- Probado en la Pi: tras reiniciar no repite.

## 0.4 — 09-12-2026
- Nuevo destino `web`: el aviso sale en el chat de la web de OpenWebRX (como «Avisos@radio»). Los destinos pueden ser una lista, por ejemplo `["grupo", "web"]`.
- Vuelos por ruta (`rutas`, por ejemplo `"AGP-MAD"`) y aviones por dueño registrado (`duenos`, por ejemplo `"*INFOCA*"`), consultando api.adsbdb.com: solo se manda el indicativo del vuelo o el código del avión, con memoria de 12 h y como mucho una consulta por segundo. Se puede apagar con `consultar_aviones: false`.
- Mensajes de texto públicos de Meshtastic (aviso `meshtastic`), con el nombre del nodo. Los mensajes entre dos personas nunca se envían; los repetidos por la red se quitan.
- Probado en la Pi (con el chat real de la web) y en el Ubuntu.

## 0.3 — 09-12-2026
- Barcos AIS: se vigila también el texto con nombre y destino (por ejemplo `*MELILLA*` para cualquier barco que vaya a Melilla).
- Aviso de barco con nombre, destino, bandera y enlace a MarineTraffic por su MMSI.
- Un barco se reconoce por su MMSI: no se repite aunque cambie el texto.
- Nuevo ajuste `minutos_vigilados` (tiempo sin repetir los vigilados; por defecto como `minutos_entre_repetidos`).

## 0.2 — 09-12-2026
- Dos destinos: privado (dueño) y grupo (público). Las IP de los oyentes nunca van al grupo.
- Cada aviso con su destino (`privado`, `grupo`, `los_dos` o `no`) en `destinos`.
- Barcos AIS: se vigila el MMSI (campo `object`), no la palabra «AIS».
- Una emergencia aérea no se repite además como «vigilado».
- Configurador: pide también el grupo o canal (por ejemplo @EA7CLsdr) y lo comprueba.
- Probado en la Pi (con OpenWebRX real) y en el Ubuntu, con un Telegram simulado.

## 0.1 — 08-12-2026
- Primera versión: reinicios, chat, conexiones, número de oyentes, emergencias aéreas, lista de vigilancia y resumen diario.
