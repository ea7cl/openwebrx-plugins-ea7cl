# dw_perfiles_ea7cl (EA7CL) · DW de rig_skin entre perfiles

Amplía la tecla **DW** (doble escucha) de [rig_skin](../rig_skin/), de George Anestopoulos (aganet, SV1DOD / HB9ISH).

El DW de rig_skin solo vigila el otro VFO si está dentro de la cascada del perfil actual. Con este plugin,
si el otro VFO está en un perfil de **otro SDR** (por ejemplo VFO A en 145,500 y VFO B en 27,275), el DW lo
vigila igualmente y, cuando hay señal, **salta a ese perfil**. Al acabar la señal vuelve al de origen.

## Cómo se usa
1. Pon el VFO A en un perfil y el VFO B en otro (A/B; [profile_jump](../profile_jump/) cambia de perfil solo).
2. Vuelve al VFO que quieres escuchar y pulsa **DW**: sale «DW vigilando …» y la frecuencia vigilada late en ámbar.
3. Con señal (la sensibilidad es la del clic derecho del DW) salta a ese perfil y la tecla DW parpadea entera.
4. Sin señal unos segundos, vuelve. Si mueves el dial estando allí, te quedas y el DW se apaga.

## Cómo vigila
- Abre una **conexión oculta** al servidor que solo recibe la cascada del otro SDR (sin audio ni demodulador)
  y mide la señal igual que rig_skin. Usa `setsdr`, que **nunca cambia el perfil** de un SDR.
- **DUAL** ([doble_receptor](../doble_receptor/)): cada receptor tiene su DW. Si el otro receptor ya está en
  el perfil vigilado, usa su cascada y no abre conexión (ahorra una plaza de oyente).
- **Antirrobot**: al menos 12 s entre dos cambios de perfil (el servidor castiga cambios a menos de 10 s) y la
  conexión oculta se abre pasados 11 s desde que se cargó la página.

## Límites
- Dos perfiles del **mismo SDR** no se pueden oír a la vez: «DW: mismo SDR, no se puede vigilar a la vez».
- En un SDR con varios perfiles (SDRplay, DAB) solo vigila si ese SDR ya está en el perfil que cubre la
  frecuencia; si no, avisa y no lo toca.
- La conexión oculta ocupa una plaza más de oyente (`max_clients_per_ip`).

## Instalación
Necesita rig_skin y profile_jump 0.5 o posterior. Copiar en una carpeta del servidor
`dw_perfiles_ea7cl.js`, `../profile_jump/profile_jump.js` y `scripts/instalar.sh`, y:
```bash
sudo bash instalar.sh CARPETA
```
Guarda copia de `init.js` y `profile_jump.js` en `/var/backups/dw-perfiles/FECHA`, instala los dos plugins y
añade la línea a `init.js` debajo de la de profile_jump. No hace falta reiniciar OpenWebRX (Ctrl+F5 en el navegador).

Volver atrás: `sudo bash instalar.sh deshacer /var/backups/dw-perfiles/FECHA`.
