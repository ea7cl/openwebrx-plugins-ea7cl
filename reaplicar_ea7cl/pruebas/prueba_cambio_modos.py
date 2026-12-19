"""Oyentes que recorren los modos WSJT en OpenWebRX en marcha (sin el arreglo de chopper.py lo tira en segundos: no usar en un receptor público). No suena nada.
Uso: prueba_cambio_modos.py PUERTO SEGUNDOS OYENTES  (necesita prueba_uso.py al lado)"""
import sys, time, json, random, threading, subprocess, re
P, SEG, N = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
src = open("prueba_uso.py").read().split("fallos = 0\nfor v in")[0]
sys.argv = ["x", str(P)]; exec(src)
MODOSW = ["ft8", "fst4", "fst4w", "q65", "msk144", "js8"]
def prop(x): return subprocess.run(["systemctl","show","openwebrx","-p",x,"--value"],capture_output=True,text=True).stdout.strip()
pid0, cambios, sin_audio, errores = prop("MainPID"), [0], [0], []
fin = time.time() + SEG
def uno(i):
    try:
        o = Oyente("198.19.77.%d" % (i + 1)); o.escuchar(2); o.modo("usb")
        while time.time() < fin:
            for m in MODOSW:
                o.enviar(json.dumps({"type": "dspcontrol", "params": {"mod": "usb", "secondary_mod": m, "offset_freq": 0}}))
                cambios[0] += 1
                t, r = o.escuchar(random.uniform(0.6, 1.5) if m == "q65" else random.uniform(0.3, 0.8))
        o.enviar(json.dumps({"type": "dspcontrol", "params": {"mod": "usb", "secondary_mod": "q65"}}))
        t, r = o.escuchar(4)
        if not (t.get(2,0)+t.get(4,0)) or not t.get(3,0): sin_audio[0] += 1
        o.ult = t; print("oyente", i, "al final en Q65:", t); o.salir_bien()
    except Exception as e: errores.append("%d: %r" % (i, e))
h = [threading.Thread(target=uno, args=(i,)) for i in range(N)]
for x in h: x.start()
time.sleep(min(8, SEG / 2))
print("ficheros WAV abiertos:", subprocess.run("sudo ls -l /proc/%s/fd | grep -c audiochopper" % pid0, shell=True, capture_output=True, text=True).stdout.strip())
for x in h: x.join()
time.sleep(8)
print("cambios de modo:", cambios[0], "· proceso", pid0, "->", prop("MainPID"), "· errores:", errores[:3], "· sin audio/cascada:", sin_audio[0])
try: print("oyentes contados", usuarios(), "reales", reales())
except Exception as e: print(e)
