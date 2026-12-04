# arreglo_cierre · oyentes fantasma en OpenWebRX+ 1.2.132

Versión 1.0 (01-12-2026). Probada en OpenWebRX+ 1.2.132 y 1.2.133 (hace falta en las dos) e instalada en el receptor de EA7CL.
**No es un plugin de la web**: cambia dos sitios de `owrx/connection.py` del servidor.

## El fallo

Con la 1.2.132, a las pocas horas OpenWebRX cree que tiene 60 oyentes (su máximo) aunque de verdad
haya 2 o 3, y rechaza a todos los nuevos («Too many clients»): la web no arranca.

Viene del cambio del autor `eb4662a` (12-11-2026, «Closing connection immediately when send() fails»),
que salió en la 1.2.131/1.2.132:

1. Al entrar un oyente, OpenWebRX le prepara el receptor (`getDsp`) con un cerrojo (`dspLock`).
2. Si el oyente ya se ha ido, falla un envío y la 1.2.132 lo cierra entero en el acto (`Client.send` → `close`).
3. El cierre pide el mismo cerrojo que ese hilo ya tiene: se espera a sí mismo para siempre.
4. Detrás se atascan los demás y esos oyentes nunca se borran.

Comprobado con volcados de los hilos de OpenWebRX atascado (6 hilos bloqueados ahí y unos 120 detrás).
El commit `4cbc880` del autor (29-11) no lo arregla.

## El arreglo

Si falla un envío, o la cola del oyente se llena, solo se marca su conexión como cerrada, como hacía
la 1.2.130. El cierre completo lo hace siempre el hilo del websocket al terminar, sin cerrojos cogidos.
Los dos sitios llevan la marca `arreglo-cierre (EA7CL)`.

## Uso

```
sudo bash arreglo_cierre-install.sh      # copia de connection.py, lo pone y reinicia OpenWebRX
sudo bash arreglo_cierre-uninstall.sh    # lo quita (connection.py queda como en el paquete) y reinicia
sudo arreglo_cierre estado               # ¿está puesto?
```

Si la versión de OpenWebRX no encaja, no se cambia nada («NO ENCAJA»). Copias de `connection.py` en
`/var/backups/arreglo-cierre/`. **No se vuelve a poner solo tras un `apt`**: en el receptor de EA7CL
lo arrastra `copia_owrx/actualizar.sh`. Con la 1.2.133 hay que mirar si el autor ya lo ha corregido.

Comprobar fantasmas en cualquier momento: `"users"` de `http://127.0.0.1:8073/metrics.json` frente a
`ss -tnH state established "( sport = :8073 )" | wc -l`. Si OpenWebRX cuenta más que las conexiones
reales, hay fantasmas.

## Pruebas (Pi, 01-12-2026)

| Prueba | Sin arreglo | Con arreglo |
|---|---|---|
| `prueba_fantasmas.py 8074 400 10` (oyentes que entran y se van de golpe) | 20 fantasmas, rechaza al siguiente | 0 fantasmas, el siguiente entra |
| `prueba_fantasmas.py 8074 1000 12` (dos veces) | — | 0 fantasmas; hilos 62 → 62 (sin fugas) |
| `prueba_uso.py 8074 6` (NFM, AM, USB, LSB, WFM, BCFM estéreo, cambios de perfil, salidas bien y de golpe) | — | todo con cascada y audio, 0 fantasmas |
| Uso normal mientras entran y salen 800 oyentes falsos | — | 0 fantasmas al acabar |
| Aplicar y quitar sobre el `connection.py` del paquete | — | aplicado = instalado; quitado = original (idénticos byte a byte) |
| Desinstalar, instalar, instalar otra vez | — | correcto; OpenWebRX en marcha |

En el receptor de EA7CL (Ubuntu), instalado el 01-12-2026 a las 10:26 y vigilado cada 5 minutos: hasta las
12:00, con hasta 11 oyentes reales, nunca contó más oyentes que conexiones reales.

## Carpeta `pruebas/`

- `prueba_fantasmas.py [puerto] [oyentes] [a_la_vez]`: oyentes falsos que se van de golpe; al final
  compara la cuenta con las conexiones reales. Da a cada uno una IP de pruebas (198.18.x.x, cabecera
  X-Forwarded-For) para no disparar la alarma de robots. **No usarla en un receptor público que avise
  de sus oyentes a otro servidor** (MQTT): publicaría cientos de oyentes falsos.
- `prueba_uso.py [puerto] [vueltas]`: un oyente que cambia de perfil y de modo y comprueba que llega
  cascada y audio. Los perfiles son los de la Pi de EA7CL: cámbialos al principio del archivo.
- `volcar.py`: vuelca todos los hilos de OpenWebRX en marcha con `gdb`, para ver dónde se atasca.
  Copiarlo a `/tmp/volcar.py` y:
  `sudo gdb -p $(systemctl show openwebrx -p MainPID --value) -batch -nx -ex "call (int)PyGILState_Ensure()" -ex 'call (int)PyRun_SimpleString("exec(open(\"/tmp/volcar.py\").read())")' -ex 'call (void)PyGILState_Release($1)'`
  El resultado queda en `/tmp/hilos2.txt`.

Ninguna prueba hace sonar nada.

## Aparte (no arreglado)

OpenWebRX 1.2.130 y 1.2.132 tienen otro fallo: si una misma IP abre muchas conexiones seguidas
(puntuación de robot ≥ 30), `__init__` usa `self.stack` antes de tiempo y queda un hilo colgado.
En el receptor de EA7CL no ha pasado ni una vez en 7 días; solo lo provocan pruebas muy agresivas.
