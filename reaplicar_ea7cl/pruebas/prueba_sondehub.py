# Compara original y arreglado SIN red: el envio se sustituye por un contador.
import importlib.util, sys, time, logging
sys.path.insert(0, '/usr/lib/python3/dist-packages')
logging.disable(logging.CRITICAL)
cfg = dict(sondehub_enabled=True, sondehub_callsign="PRUEBA", sondehub_antenna="x", receiver_gps=dict(lat=0, lon=0), receiver_asl=0)
class C(dict):
    def filter(self, *a): return self
    def wire(self, f):
        class S: cancel = lambda s: None
        return S()
for ruta in sys.argv[1:]:
    sp = importlib.util.spec_from_file_location('sh', ruta); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    conf = C(cfg); m.Config = type('K', (), {'get': staticmethod(lambda: conf)})
    M = type('M', (), {'addMetric': lambda s, n, c: None})(); m.Metrics = type('Q', (), {'getSharedInstance': staticmethod(lambda: M)})
    env = []; reloj = [100000.0]
    m.Worker.httpUpload = lambda self, url, h, b: (env.append(url.rsplit('/', 1)[1]), True)[1]
    m.time = type('T', (), {'monotonic': staticmethod(lambda: reloj[0]), 'time': time.time, 'sleep': time.sleep})
    r = m.SondehubReporter(); r.parseSpot = lambda s: s
    fallos = 0
    def tramas(n, ini):
        global fallos
        for i in range(n):
            reloj[0] += 1
            try: r.spot(dict(type="RS41", serial="X", frame=ini + i))
            except AttributeError: fallos += 1
            t = time.time()
            while r.queue.qsize() and time.time() - t < 2: time.sleep(0.0005)
        time.sleep(.05)
    tramas(300, 0); a = env.count('listeners'); t1 = env.count('telemetry')
    reloj[0] += 6 * 3600; tramas(300, 300); b = env.count('listeners')
    print(ruta.rsplit('/', 1)[1], '| 300 tramas: avisos', a, '| tras 6 h y otras 300:', b, '| lotes de sondas', t1, env.count('telemetry'), '| errores', fallos)
    r.stop()
