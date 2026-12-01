#!/usr/bin/env python3
"""arreglo_cierre (EA7CL): arregla los oyentes fantasma de OpenWebRX+ 1.2.132.

En la 1.2.132, si falla un envío a un oyente, Client.send() lo cierra entero en el acto, desde el
hilo que estaba enviando. Si ese hilo está preparando el receptor del oyente (getDsp, con dspLock
cogido), el cierre pide otra vez dspLock y se queda esperándose a sí mismo para siempre; detrás se
atascan los demás y el oyente nunca se borra. Al llegar a max_clients, OpenWebRX rechaza a todos
(«Too many clients»).

Arreglo (vuelve a lo que hacía la 1.2.130): si falla un envío, o la cola del oyente se llena, solo
se marca su conexión como cerrada. El cierre completo lo hace siempre el hilo del websocket al
terminar (WebSocketConnection.handle -> handleClose), sin cerrojos cogidos.

Uso:  sudo arreglo_cierre aplicar|quitar|estado [ruta de connection.py]
"""
import sys

RUTA = sys.argv[2] if len(sys.argv) > 2 else "/usr/lib/python3/dist-packages/owrx/connection.py"
MARCA = "arreglo-cierre (EA7CL)"

CAMBIOS = [
    (  # 1. send(): solo cerrar la conexión
        '''        # either exception happened or connection closed
        logger.warning("other side must have closed connection")
        self.close(error=True)
''',
        '''        # either exception happened or connection closed
        self._cerrarConexion()  # arreglo-cierre (EA7CL)

    # arreglo-cierre (EA7CL): como en la 1.2.130, solo se marca la conexión como cerrada; el
    # cierre completo del oyente lo hace el hilo del websocket (handleClose). Cerrarlo aquí podía
    # bloquear para siempre al hilo que prepara su DSP (dspLock) y dejar oyentes fantasma.
    def _cerrarConexion(self):
        if getattr(self, "_ea7clCerrando", False):
            return
        self._ea7clCerrando = True
        logger.warning("other side must have closed connection")
        try:
            self.conn.close(socketError=True)
        except Exception:
            logger.exception("arreglo-cierre: error al cerrar la conexión")
''',
    ),
    (  # 2. mp_send(): cola llena -> solo cerrar la conexión
        '''            self.multithreadingQueue.put(data, block=False)
        except Full:
            self.close(error=True)
''',
        '''            self.multithreadingQueue.put(data, block=False)
        except Full:
            self._cerrarConexion()  # arreglo-cierre (EA7CL)
''',
    ),
]

accion = sys.argv[1] if len(sys.argv) > 1 else "estado"
texto = open(RUTA, encoding="utf-8").read()
if accion == "estado":
    print("puesto" if MARCA in texto else "no puesto", RUTA)
    sys.exit(0)
if accion == "quitar":
    if MARCA not in texto:
        print("no estaba puesto:", RUTA)
        sys.exit(0)
    for viejo, nuevo in CAMBIOS:
        if texto.count(nuevo) != 1:
            sys.exit("NO ENCAJA (no se ha cambiado nada): " + nuevo.strip().splitlines()[0])
    for viejo, nuevo in CAMBIOS:
        texto = texto.replace(nuevo, viejo)
    compile(texto, RUTA, "exec")
    open(RUTA, "w", encoding="utf-8").write(texto)
    print("quitado:", RUTA)
    sys.exit(0)
if accion != "aplicar":
    sys.exit("uso: arreglo_cierre.py aplicar|quitar|estado [ruta]")
if MARCA in texto:
    print("ya estaba puesto:", RUTA)
    sys.exit(0)
for viejo, nuevo in CAMBIOS:
    if texto.count(viejo) != 1:
        sys.exit("NO ENCAJA (no se ha cambiado nada): " + viejo.strip().splitlines()[0])
for viejo, nuevo in CAMBIOS:
    texto = texto.replace(viejo, nuevo)
compile(texto, RUTA, "exec")
open(RUTA, "w", encoding="utf-8").write(texto)
print("puesto:", RUTA)
