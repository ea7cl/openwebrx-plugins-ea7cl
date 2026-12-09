# avisos_telegram_ea7cl — avisos de OpenWebRX+ a Telegram

Lee lo que OpenWebRX+ publica por **MQTT** (en el propio servidor, con mosquitto) y manda avisos a Telegram.
Puede usar dos destinos:

- **privado** (solo el dueño): chat de la web con la IP de quien escribe, oyentes que entran y resumen del día.
- **grupo** (público, por ejemplo @EA7CLsdr): arranques del servidor, emergencias de aviones y estaciones vigiladas.
  **Las IP de los oyentes nunca van al grupo**, aunque se configure así.

## Qué avisa

| Aviso | Destino por defecto | Qué es |
|---|---|---|
| `reinicio` | los dos | OpenWebRX ha arrancado (caída, reinicio o actualización) |
| `chat` | privado | cada mensaje del chat de la web |
| `cada_conexion` | no | cada oyente que entra (en un servidor público son muchos) |
| `oyentes` | privado | se llega a `oyentes_desde` oyentes a la vez |
| `emergencia_aerea` | grupo | avión con squawk 7500, 7600 o 7700, o con emergencia declarada |
| `vigilados` | grupo | aparece algo de la lista `vigilar` (indicativo, vuelo, ICAO, MMSI, o nombre y destino de un barco…; admite `*`: `EA7*`, `*MELILLA*`). No se repite antes de `minutos_vigilados` |
| `resumen` | privado | resumen del día a la hora `resumen_diario`: conexiones, máximo a la vez, chat, arranques y decodificados por modo |

Cada destino puede ser `privado`, `grupo`, `los_dos` o `no`. El mismo aviso no se repite antes de `minutos_entre_repetidos`.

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

`avisos-telegram-configurar` pide la clave del bot sin mostrarla en pantalla, busca tu chat privado (escríbele «hola» al bot), pregunta el grupo (por ejemplo `@EA7CLsdr`, con el bot dentro), manda un mensaje de prueba y arranca el servicio.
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
