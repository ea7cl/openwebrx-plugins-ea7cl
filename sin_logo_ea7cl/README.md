# sin_logo_ea7cl (EA7CL) · quitar el logo «OpenWebRX» de la cabecera

Quita el logo «OpenWebRX» de la esquina superior izquierda. La foto del receptor (la bandera), el título,
la descripción y los botones se corren a la izquierda, y así cabe el título de la estación, que en pantallas
normales (1024 o 1400 de ancho) no se veía.

No borra nada del servidor: solo oculta el logo en la página.

| Antes | Después |
|---|---|
| ![antes](pruebas/capturas/1-antes-con-logo.png) | ![después](pruebas/capturas/3-sin-logo-1400.png) |

## Volver a ver el logo
- **En una visita:** añadir `?logo` a la dirección, por ejemplo `http://servidor:8073/?logo`.
- **Para siempre:** poner `//` delante de la línea `Plugins.load('sin_logo_ea7cl');` de `init.js` (o usar el desinstalador) y pulsar Ctrl+F5.
  No hace falta reiniciar OpenWebRX.

## Instalación
```bash
scp sin_logo_ea7cl/sin_logo_ea7cl.js sin_logo_ea7cl/sin_logo_ea7cl.css sin_logo_ea7cl/scripts/sin_logo_ea7cl-install.sh sin_logo_ea7cl/scripts/sin_logo_ea7cl-uninstall.sh servidor:~/
sudo bash ~/sin_logo_ea7cl-install.sh
```
Hace copia de `init.js` (`init.js.bak-FECHA`), copia la carpeta a `htdocs/plugins/receiver/sin_logo_ea7cl/` y añade la línea al final de `init.js`.

Desinstalar: `sudo bash ~/sin_logo_ea7cl-uninstall.sh` (guarda lo que quita en `~/desinstalado-sin_logo_ea7cl-FECHA`).
