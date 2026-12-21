# radar_sondas_ea7cl (EA7CL) · radar de radiosondas

Con un modo Sonde (RS41, DFM, M10, M20, MTS01), la mitad derecha del recuadro del zoom pasa a ser un radar:
receptor en el centro de los anillos, barrido, sonda con su rastro, distancia, rumbo, velocidad, altura y
subida o bajada, y botón a SondeHub. Al salir del modo, el recuadro vuelve a ser el de siempre.

![radar](pruebas/capturas/5-instalado-ubuntu.jpg)

- **Rueda:** zoom. **Arrastrar:** mover. **Doble clic:** encuadre automático.
- La sonda se pone gris si pasa un minuto sin datos.
- No toca el servidor: usa los mensajes que ya llegan a la tabla. Necesita la posición del receptor en Ajustes.
- Mapa: teselas de OpenStreetMap, que pide el navegador de cada oyente. Sin mapa el radar sigue funcionando.

Idea vista en el receptor de EA7KKK (Utrera). El código es propio.

## Instalación
```bash
scp radar_sondas_ea7cl/radar_sondas_ea7cl.js radar_sondas_ea7cl/radar_sondas_ea7cl.css radar_sondas_ea7cl/scripts/*.sh servidor:~/
sudo bash ~/radar_sondas_ea7cl-install.sh
```
Desinstalar: `sudo bash ~/radar_sondas_ea7cl-uninstall.sh`. No hace falta reiniciar OpenWebRX.
