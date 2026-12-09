# avisos_telegram_ea7cl — avisos de OpenWebRX+ a Telegram y al chat de la web

Lee lo que OpenWebRX+ publica por **MQTT** (en el propio servidor, con mosquitto) y manda avisos a tres sitios:

- **privado** (solo el dueño, por Telegram): chat de la web con la IP de quien escribe, oyentes y resumen del día.
- **grupo** (Telegram público, por ejemplo @EA7CLsdr): arranques, emergencias aéreas, barcos, vuelos y aviones vigilados.
- **web** (el chat de la propia web de OpenWebRX, como «Avisos@radio»): lo mismo que el grupo y, si se quiere, Meshtastic.

**Las IP de los oyentes nunca van al grupo ni a la web**, aunque se configure así.

## Qué avisa

| Aviso | Destino por defecto | Qué es |
|---|---|---|
| `reinicio` | privado + grupo | OpenWebRX ha arrancado (caída, reinicio o actualización) |
| `chat` | privado | cada mensaje del chat de la web |
| `cada_conexion` | no | cada oyente que entra (en un servidor público son muchos) |
| `oyentes` | privado | se llega a `oyentes_desde` oyentes a la vez |
| `emergencia_aerea` | grupo | avión con squawk 7500, 7600 o 7700, o con emergencia declarada |
| `vigilados` | grupo | aparece algo de la lista `vigilar` (indicativo, vuelo, ICAO, MMSI, o nombre y destino de un barco; admite `*`: `EA7*`, `*MELILLA*`) |
| `rutas` | grupo | vuelo de una ruta de `rutas` (códigos IATA u OACI: `"AGP-MAD"`, `"MAD-AGP"`, `"LEMG-*"`) |
| `duenos` | grupo | avión cuyo dueño registrado está en `duenos` (por ejemplo `"*INFOCA*"`) |
| `meshtastic` | no | mensajes de texto públicos de Meshtastic, con el nombre del nodo (nunca los mensajes entre dos personas) |
| `escuchas` | privado | hay oyentes en una banda de `bandas_escuchadas` (por ejemplo 2 m: `{"2 m": [144000000, 146000000]}`), con frecuencia, modo, país y minutos; necesita la lista de oyentes de `/metrics.json` (owrx_oyentes, de LST) |
| `resumen` | privado | resumen del día a la hora `resumen_diario` |

Cada destino puede ser `privado`, `grupo`, `web`, `los_dos` (privado + grupo), `no`, o una lista como `["grupo", "web"]`.
El mismo aviso no se repite antes de `minutos_entre_repetidos`; los vigilados, antes de `minutos_vigilados`; los barcos, antes de `minutos_barcos`, y los vuelos y aviones por dueño, antes de `minutos_vuelos` (si no se ponen, valen como `minutos_vigilados`). Lo ya avisado se recuerda aunque el servicio se reinicie.

### Rutas y dueños de los aviones
Los aviones solo emiten su indicativo de vuelo y su código. La ruta y el dueño se preguntan a la base pública gratuita
[adsbdb](https://www.adsbdb.com/): solo se envía ese indicativo o código, nada del servidor ni de los oyentes.
Las respuestas se recuerdan 12 horas y se hace como mucho una consulta por segundo. Para no usarla: `"consultar_aviones": false`.

### Chat de la web
Los avisos con destino `web` se publican en MQTT en el tema `radio/CLIENT` y OpenWebRX los reenvía a su chat
(hace falta «Receive chat messages over MQTT» activado en los ajustes MQTT de OpenWebRX).

## Requisitos

- OpenWebRX+ con MQTT activado hacia `localhost`, tema `openwebrx`, y la casilla «Report clients…» marcada (para el chat y las conexiones).
  **Nunca** actives «Report clients» si el MQTT apunta a un servidor público: mandaría las IP de los oyentes.
- mosquitto instalado (solo escucha en 127.0.0.1) y python3-paho-mqtt.
- Un bot de Telegram (se crea con @BotFather).

## Instalar

```
sudo sh instalar.sh
sudo avisos-telegram-configurar
```

`avisos-telegram-configurar` pide la clave del bot sin mostrarla en pantalla, busca tu chat privado (escríbele antes «hola» al bot), pregunta el grupo (por ejemplo `@EA7CLsdr`, con el bot dentro), manda un mensaje de prueba y arranca el servicio.
La clave se guarda solo en `/etc/avisos-telegram/secreto.json` (permisos 600, solo root). El servicio la recibe con `LoadCredential` y funciona con un usuario sin privilegios.

## Cambiar ajustes

Edita `/etc/avisos-telegram/ajustes.json` y ejecuta `sudo systemctl restart avisos-telegram`.
Para ver qué hace: `journalctl -u avisos-telegram -f`.

## Quitar

```
sudo sh desinstalar.sh          # deja la clave y los ajustes
sudo sh desinstalar.sh --todo   # lo borra todo
```

No toca OpenWebRX ni mosquitto. Para dejar también el MQTT de OpenWebRX como estaba, restaura la copia de `settings.json` que hiciste antes y reinicia OpenWebRX.
