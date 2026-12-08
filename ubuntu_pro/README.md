# ubuntu_pro — Ubuntu Pro gratuito en el servidor, con vuelta atrás (EA7CL)

Versión **1.0**. Ubuntu Pro activado en el servidor `openwebrx` (Ubuntu 22.04) el 08-dic-2026 con estos
programas, que son los mismos que hay en este repositorio.

## Para qué sirve

Ubuntu 22.04 deja de recibir parches de seguridad gratuitos en **mayo de 2027**. Lo que está abierto a
internet en un servidor de OpenWebRX+ (nginx con https, ssh, openssl, python3, en el que funciona OpenWebRX+, y el núcleo)
es de la parte principal de Ubuntu. Con **Ubuntu Pro** (gratis para uso personal, hasta 5 equipos) esa
parte sigue recibiendo parches **hasta 2032**, sin cambiar de versión de Ubuntu ni tocar OpenWebRX+.

La otra opción, pasar a Ubuntu 24.04, cambia Python de la 3.10 a la 3.12 y obliga a revisar todos los complementos.

## Qué se activa y qué no

- **Solo `esm-infra`**: los parches de la parte principal de Ubuntu.
- **No** `esm-apps`. Lo que trae son librerías de universe (ImageMagick, Qt5, lighttpd…) que en este
  servidor ningún servicio expuesto usa. Se puede activar más adelante con `sudo pro enable esm-apps`.
- **No** livepatch, fips ni realtime-kernel, porque cambian el núcleo o la criptografía.

## Programas

| Programa | Qué hace | ¿Cambia algo? |
|---|---|---|
| `guardar-copia.sh` | Guarda en `/var/backups/ubuntu-pro` las versiones **actuales** de los paquetes que Pro o apt actualizarían, la configuración de apt y de Pro, y la lista de versiones y de marcas «automático» de todos los paquetes. | No: solo descarga y copia archivos. No pisa una copia que ya exista. |
| `activar-pro.sh` | Pide el token sin que se vea al pegarlo, activa Pro **solo con esm-infra** y enseña lo que habría pendiente. | Activa Pro, pero **no instala ningún paquete**. Se niega si no hay copia. |
| `volver-atras.sh` | Deja el equipo como estaba al hacer la copia: quita Pro, devuelve la configuración de apt y reinstala las versiones guardadas. | Con `--simular` no cambia nada. Sin `--simular`, sí. |

## Pasos

1. Sacar el token gratuito en <https://ubuntu.com/pro>: «Myself», cuenta de Ubuntu One y, en el
   panel, «Free Personal Token». **El token no se comparte ni se sube a ningún sitio.**
2. Copiar los tres programas al servidor y ejecutar, en este orden:
   ```bash
   sudo bash guardar-copia.sh
   sudo bash activar-pro.sh        # aquí se pega el token
   ```
3. Instalar lo que haya pendiente a una hora tranquila (ver el aviso de abajo), o dejar que lo haga la
   actualización automática de la noche.

Volver atrás:
```bash
sudo bash /var/backups/ubuntu-pro/volver-atras.sh --simular    # primero: enseña lo que haría
sudo bash /var/backups/ubuntu-pro/volver-atras.sh              # después, si todo está bien
sudo systemctl restart openwebrx
```

## Avisos

- **Instalar algo con apt reinicia OpenWebRX+** si están `reaplicar_ea7cl` u otros complementos con
  gancho de apt (estereo_fm, fm_calidad, am_calidad, tetra_mejorado). Se corta unos 15 s. El 08-12-2026, al
  instalar de día las 5 primeras actualizaciones de Pro, `reaplicar_ea7cl` repuso la foto de fondo de
  noche y reinició OpenWebRX+. Hay que volver a poner la foto de día con la línea de las 05:58 del cron.
  **Arreglado en reaplicar_ea7cl 1.5**: ya no pisa la foto propia ni reinicia por ella. Probado con un `apt`
  real en el servidor, sin reinicio. Los otros complementos solo reinician si una actualización de OpenWebRX+
  les quita su cambio.
- Si se reinstala el servidor desde cero (por ejemplo con la copia `.run`), **hay que volver a activar Pro**
  con `activar-pro.sh`, porque la copia no lo incluye.
- `volver-atras.sh` está **probado solo en simulación**, sobre el servidor real: indica que bajaría
  exactamente los 5 paquetes que trajo Pro y quitaría Pro. Nunca ha hecho falta usarlo de verdad.

## Probado (08-12-2026)

- En el servidor real, con Ubuntu 22.04.5 y OpenWebRX+ 1.2.133: `guardar-copia.sh` en una carpeta temporal
  (46 de 46 paquetes descargados; se niega a pisar una copia existente), `volver-atras.sh --simular` con la copia
  nueva y con la de antes de Pro, y `activar-pro.sh` (activación real con el token y su comprobación de
  «ya activado»).
- Después de activar e instalar: OpenWebRX+, la web http y https, los complementos y scipy funcionan bien,
  sin errores en el registro.
