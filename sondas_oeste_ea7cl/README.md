# sondas_oeste_ea7cl (EA7CL) · aviso de radiosondas de Huelva

Una línea bajo la lista de perfiles, solo en el perfil RadioSonda, que dice cuándo se puede oír la radiosonda de
Huelva (RS41, 402,5 MHz) y si hay una en el aire.

![letrero](pruebas/captura-0.3-ubuntu.jpg)

(Captura de la 0.3, con el aviso antiguo «En el aire».)

- **Gris:** no hay sonda; dice la hora de la próxima.
- **Ámbar:** sonda en el aire. Dice si aún sube, o si ya está al alcance por distancia y altura.
- **Verde:** este receptor la está decodificando de verdad, con los mismos datos que el radar. «Hace 2 min» = han dejado de llegar tramas.
- **Pulsar la línea:** sintoniza la sonda en modo Sonde RS41. No sintoniza sola.
- **Flecha ▾:** despliega ahí mismo los próximos pases.
- El perfil cambia de color en la lista; su nombre en los ajustes no se toca. En español y en inglés.

## Cómo funciona
`sondas_oeste.py` lo lanza cron cada minuto en el servidor y escribe `datos.json`, que lee la web.
- Fuera de horario solo escribe el horario típico, sin usar internet.
- Desde 10 minutos antes de la suelta se queda abierto con **una** conexión al canal en directo de SondeHub (MQTT) y sigue
  a la sonda y su trayectoria prevista.
- Consulta la API de SondeHub **una sola vez por lanzamiento**: piden no hacerlo a menudo. No bajar ese intervalo.
- Para el verde escucha el MQTT local de OpenWebRX+ (`mqtt_enabled` en sus ajustes). Sin él todo lo demás funciona, pero
  nunca se pone verde. Con las sondas en segundo plano activadas, vale aunque no haya nadie escuchando.

Las horas son aproximadas: se afinan cuando la sonda está en el aire.

## Instalación
Necesita `python3-paho-mqtt` y un perfil con «RadioSonda» en el nombre. No hace falta reiniciar OpenWebRX.
```bash
scp sondas_oeste_ea7cl/scripts/instalar_sondas_oeste.sh servidor:~/
sudo bash ~/instalar_sondas_oeste.sh
```
Quitar: `sudo bash ~/instalar_sondas_oeste.sh quitar`.

Antes de tocar nada guarda `init.js` y los archivos anteriores en `/var/backups/sondas-oeste/FECHA`. Se puede
actualizar con una sonda en el aire: sigue con ella.

Para otro receptor u otra sonda, cambiar los AJUSTES del principio de `sondas_oeste.py` y ejecutar
`scripts/crear_instalador.sh`.

## Pruebas
- `pruebas/simulada.py sondas_oeste.py`: un vuelo inventado, sin internet.
- `pruebas/real.py`: sigue 45 segundos una sonda real cualquiera.
- `pruebas/letrero.html`: todos los estados del letrero, en el navegador.
