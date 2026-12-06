# sql_arranque_ea7cl — sin soplido al arrancar con SQL (EA7CL)

Plugin de receptor para OpenWebRX+, versión **0.2**. Instalado en el servidor `openwebrx` el 06-dic-2026,
idéntico al de este repositorio.

## El problema

Al abrir la página, o al cambiar de modo o de perfil, con el SQL puesto, se oía un golpe de ruido corto
y luego silencio. La página manda el SQL al servidor **antes** de arrancar, pero el SQL del servidor tarda
en medir la señal y deja salir unos 160 ms de ruido. Medido en el servidor (NFM, SQL -50): trozos de audio
con nivel 6000-7500 durante ~120 ms y después ceros.

## Qué hace

- Solo en esos momentos (arranque, cambio de modo o de perfil) y solo si el SQL está puesto, cambia por
  silencio el audio que llega, hasta que el servidor manda su primer trozo terminado en silencio (su SQL ya
  cerró). Si en 0,4 s no llega ninguno, es que una señal de verdad abre el SQL, y deja pasar todo.
- «Silencio» es una cola de 24 muestras iguales de valor ≤ 64: en NFM el servidor manda ceros y en AM un
  resto de continua fijo (24, 22, 21…).
- No toca el servidor ni OpenWebRX: envuelve el remuestreador de audio de la página
  (`audioEngine.resampler` y `hdResampler`), por donde pasa el audio ya descomprimido, con o sin
  compresión, mono o estéreo.
- Funciona también en el MAIN y en el SUB del doble receptor (cada uno carga el suyo).
- Si se cambia de modo con una señal abierta, se pierden como mucho 0,4 s de esa señal.
- Ajustes en el plugin: `MAX_MS` (400), `CEROS` (24) y `RESTO` (64). Contadores en
  `Plugins.sql_arranque_ea7cl.stats`.

## Archivos

| Archivo | Para qué |
|---|---|
| `sql_arranque_ea7cl.js` | El plugin. |
| `scripts/sql_arranque_ea7cl-install.sh` | Instala o actualiza: copia de `init.js` (y del plugin si ya existía), copia el plugin y añade su carga al final de `init.js` si falta. |
| `scripts/sql_arranque_ea7cl-uninstall.sh` | Desinstala: quita su línea de `init.js` y aparta la carpeta, con copia de todo. |

## Instalar o reinstalar

```bash
scp sql_arranque_ea7cl/sql_arranque_ea7cl.js sql_arranque_ea7cl/scripts/sql_arranque_ea7cl-install.sh sql_arranque_ea7cl/scripts/sql_arranque_ea7cl-uninstall.sh openwebrx:~/
ssh -t openwebrx 'sudo bash ~/sql_arranque_ea7cl-install.sh'
```

Después, Ctrl+F5 en el navegador.

## Desinstalar

```bash
scp sql_arranque_ea7cl/scripts/sql_arranque_ea7cl-uninstall.sh openwebrx:~/
ssh -t openwebrx 'sudo bash ~/sql_arranque_ea7cl-uninstall.sh'
```

No borra nada: guarda `init.js` y la carpeta del plugin en `/home/ea7cl/desinstalado-sql_arranque_ea7cl-FECHA`
y al terminar dice la orden para volver a ponerlo.
