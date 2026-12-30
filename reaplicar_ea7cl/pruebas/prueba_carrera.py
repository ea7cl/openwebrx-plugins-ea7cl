# Prueba del arreglo fb7bad47 + d63d2989 (OpenWebRX+): un oyente se va justo cuando el servidor lo cierra.
# FUENTES = {"antes": texto, "despues": texto} lo pone quien la lanza. No usa el OpenWebRX instalado.
import sys, types, socket, threading, time, logging, json, base64
logging.disable(logging.CRITICAL)
sys.modules["owrx"] = types.ModuleType("owrx")
j = types.ModuleType("owrx.jsons"); j.Encoder = json.JSONEncoder; sys.modules["owrx.jsons"] = j
class Msg:
    def handleTextMessage(self, c, m): pass
    def handleBinaryMessage(self, c, d): pass
    def handleClose(self): pass
class H: pass
class Lento:                       # ensancha el hueco entre la comprobacion y el envio
    def __init__(s, r): s.r = r
    def send(s, b): time.sleep(0.03); s.r.send(b)
    def close(s): s.r.close()
def ronda(M, lento):
    a, b = socket.socketpair(); h = H(); h.connection = a
    h.headers = {"Upgrade": "websocket", "Sec-WebSocket-Key": "x"}
    h.rfile = a.makefile("rb", 0); h.wfile = a.makefile("wb", 0)
    c = M.WebSocketConnection(h, Msg())
    if lento: c.interruptPipeSend = Lento(c.interruptPipeSend)
    err = []; ba = threading.Barrier(3)
    def lector():
        ba.wait(); c.handle()
    def cascada():                 # lo que hace el hilo de la cascada cuando falla un envio
        ba.wait()
        try: c.close(socketError=True)
        except Exception as e: err.append(type(e).__name__ + ": " + str(e))
    t = [threading.Thread(target=f, daemon=True) for f in (lector, cascada)]
    [x.start() for x in t]; ba.wait(); b.sendall(bytes([0x88, 0x00]))
    [x.join(5) for x in t]; col = any(x.is_alive() for x in t)
    for s in (h.rfile, h.wfile, a, b): s.close()
    return err, col
for lento, n in ((True, 100), (False, 4000)):
    for nombre, src in FUENTES.items():
        M = types.ModuleType(nombre); exec(compile(src, nombre, "exec"), M.__dict__)
        sys.setswitchinterval(1e-6 if not lento else 0.005)
        t0 = time.time(); e = {}; col = hechas = 0
        while hechas < n and time.time() - t0 < 12:
            r, k = ronda(M, lento); hechas += 1; col += k
            for x in r: e[x] = e.get(x, 0) + 1
        print("hueco ensanchado" if lento else "ritmo normal    ", nombre, "rondas", hechas, "| errores", sum(e.values()), e, "| colgadas", col)
