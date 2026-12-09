# Cambios de avisos_telegram_ea7cl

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
