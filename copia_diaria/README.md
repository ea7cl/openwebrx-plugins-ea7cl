# copia_diaria

Copia ligera (unos 86 MB) del servidor Ubuntu con OpenWebRX+, hecha cada día por un PC con Windows a través de ssh. Da un solo archivo `.run` que reinstala el servidor en Ubuntu 22.04 de 64 bits. **Necesita internet** para bajar los programas de Ubuntu; para reinstalar sin internet está [`copia_semanal`](../copia_semanal/).

- `programa/crear.sh`: se ejecuta en el servidor, solo lee y no deja nada en su disco.
- `programa/restaurar.sh`: cabecera del `.run` (comprobar, sacar o instalar).
- `programa/copiar.ps1`: lo lanza una tarea de Windows; comprueba la huella y guarda las 14 últimas.

Los `.run` llevan contraseñas y claves: no se comparten ni se suben aquí.
