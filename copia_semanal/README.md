# copia_semanal — copia instalable completa del servidor

Cada domingo a las 06:00 crea **un solo archivo** `.run` (unos 1,8 GB) con OpenWebRX+, su configuración, los complementos, el https y **todos los programas y librerías**. Reinstala el servidor en un Ubuntu 22.04 vacío de 64 bits, **sin internet**.

| Archivo | Para qué |
|---|---|
| `copia-owrx.sh` | Crea la copia en el disco de Ubuntu y en un segundo disco. Simula instalarla en un Ubuntu vacío antes de darla por buena. Guarda las 4 últimas. |
| `instalador.sh` | Cabecera del `.run`: comprueba, saca o instala. |
| `poner.sh` / `quitar.sh` | Lo pone en el servidor (`--activar` para programarlo) o lo quita. |
| `traer-al-pc.ps1` | Tarea de Windows que trae la copia a `D:\copia owrx`. |
| `ensayo.sh` | Ensaya la reinstalación en un equipo aislado y sin red. |

Instrucciones para reinstalar: [LEEME.txt](LEEME.txt). El UUID del segundo disco está en `poner.sh`.

**Las copias `.run` llevan contraseñas y claves: nunca se suben aquí.**
