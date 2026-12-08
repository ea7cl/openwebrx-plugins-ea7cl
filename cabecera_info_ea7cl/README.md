# cabecera_info_ea7cl — pestaña «▼ Info» para desplegar la cabecera (EA7CL)

Plugin de receptor para OpenWebRX+, versión **0.1**.

> **En prueba: no está instalado** en ningún OpenWebRX+ de EA7CL. Se guarda aquí para no perderlo.
> Probado el 08-12-2026 en la Pi con OpenWebRX+ 1.2.133 mediante la simulación de `pruebas/`
> (sin tocar lo instalado): abre y cierra el panel, sin errores en la consola.

## Qué hace

- La flechita de 12 px que hay bajo la cabecera de OpenWebRX+ (la que despliega la información de la
  estación) pasa a ser una pestaña fija: **▼ Info** con el panel cerrado y **▲ Cerrar** con el panel
  abierto. Letra amarilla, fondo oscuro, sin parpadeos.
- Al pasar el ratón se oscurece y sale el aviso «Pulsa para ver u ocultar la información de la estación».
- Arreglo: OpenWebRX no hace caso a los clics que caen en el propio enlace de la flecha (solo en el dibujo).
  El plugin pasa esos clics al dibujo, así se puede pulsar en cualquier parte de la pestaña.
- En el SUB del doble receptor sigue oculta (la oculta `doble_receptor.css`).

![Cerrada](pruebas/capturas/cerrada-info.jpg) ![Abierta](pruebas/capturas/abierta-cerrar.jpg)

## Archivos

| Archivo | Para qué |
|---|---|
| `cabecera_info_ea7cl.js` | El plugin (aviso y clics en toda la pestaña). |
| `cabecera_info_ea7cl.css` | El aspecto de la pestaña (OpenWebRX+ lo carga solo). |
| `scripts/cabecera_info_ea7cl-install.sh` | Instala o actualiza: copia de `init.js` (y del plugin si ya existía), copia el plugin y añade su carga al final de `init.js` si falta. |
| `scripts/cabecera_info_ea7cl-uninstall.sh` | Desinstala: quita su línea de `init.js` y aparta la carpeta, con copia de todo. |
| `pruebas/proxy_prueba.py` | Simulación: muestra la página real de un OpenWebRX+ con el plugin añadido, sin escribir nada en el servidor. |

## Probar sin instalar

```bash
# en la máquina de pruebas, con la carpeta del plugin junto al proxy:
#   /tmp/cabinfo/proxy_prueba.py  y  /tmp/cabinfo/cabecera_info_ea7cl/{js,css}
python3 /tmp/cabinfo/proxy_prueba.py 8092 127.0.0.1:8074
# y abrir http://<máquina>:8092/
```

## Instalar o reinstalar

```bash
scp cabecera_info_ea7cl/cabecera_info_ea7cl.js cabecera_info_ea7cl/cabecera_info_ea7cl.css \
    cabecera_info_ea7cl/scripts/cabecera_info_ea7cl-install.sh \
    cabecera_info_ea7cl/scripts/cabecera_info_ea7cl-uninstall.sh openwebrx:~/
ssh -t openwebrx 'sudo bash ~/cabecera_info_ea7cl-install.sh'
```

Después, Ctrl+F5 en el navegador. No hace falta reiniciar OpenWebRX+.

## Quitar

```bash
ssh -t openwebrx 'sudo bash ~/cabecera_info_ea7cl-uninstall.sh'
```

No borra nada: guarda `init.js` y la carpeta en `/home/ea7cl/desinstalado-cabecera_info_ea7cl-FECHA`
y dice la orden para volver a ponerlo.
