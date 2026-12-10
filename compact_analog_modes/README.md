# compact_analog_modes — versión EA7CL

Plugin de receptor para OpenWebRX+ que cambia la rejilla de botones de modos (NFM, AM, USB…)
por un botón **VOZ** y un desplegable, para que el panel ocupe menos.

Autor del original: **0xAF (LZ2SLL)**, licencia MIT
(<https://0xaf.github.io/openwebrxplus-plugins/receiver/compact_analog_modes/>). Esta carpeta
guarda **la versión EA7CL** (`ea7cl-1`), que es la instalada en el servidor `openwebrx` y en la Pi de pruebas.

## Modificación EA7CL

Al reconectar (tiempo excedido, corte de red…), OpenWebRX vuelve a montar la caja de modos.
El original solo compactaba la rejilla una vez, al cargar, y luego dejaba de vigilar. Por eso,
después de reconectar salía otra vez la rejilla entera de botones:

- el panel crecía unos 13 px y rig_skin lo reajustaba a otra escala: se veía un «estirón» o
  temblor rápido del panel de mandos (muy visible en el SUB del doble receptor);
- el panel se quedaba más pequeño, con todos los botones y sin el desplegable VOZ.

Ahora el plugin vigila siempre la caja de modos (solo sus hijos directos, que cambian muy poco)
y compacta cada rejilla nueva antes de que se dibuje. Los cambios están marcados con `EA7CL`.

## Instalar / quitar

```bash
scp compact_analog_modes/compact_analog_modes.js compact_analog_modes/scripts/*.sh openwebrx:~/
sudo bash ~/compact_analog_modes-install.sh     # copia la versión instalada a /var/backups/compact-modos/
sudo bash ~/compact_analog_modes-uninstall.sh   # vuelve a la copia más antigua de /var/backups/compact-modos/
```

Después, Ctrl+F5 en el navegador. El archivo no es del paquete de OpenWebRX+: `actualizar.sh`
lo guarda como archivo propio y no se pierde al actualizar.
