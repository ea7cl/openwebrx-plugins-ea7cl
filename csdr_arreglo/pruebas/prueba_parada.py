# Abre y cierra la cascada de OpenWebRX (FftChain) sin parar y cuenta las paradas que no vuelven.
# uso: python3 prueba_parada.py SEGUNDOS    (no usa receptores, ni red, ni audio)
import sys,threading,time,random,faulthandler,os
sys.path.insert(0,'/usr/lib/python3/dist-packages')
from pycsdr.modules import Buffer
from pycsdr.types import Format
from csdr.chain.fft import FftChain
fin=time.time()+float(sys.argv[1]); cuelgues=0; n=0; maxt=0
src=Buffer(Format.COMPLEX_FLOAT); vivo=True
bloque=os.urandom(0)+bytes(8*4096)
def emisor():
    while vivo:
        src.write(bloque); time.sleep(0.0004)
threading.Thread(target=emisor,daemon=True).start()
while time.time()<fin and cuelgues<20:
    c=FftChain(2400000,4096,0.3,60,"adpcm"); out=Buffer(c.getOutputFormat()); c.setWriter(out)
    rd=out.getReader()
    bomba=threading.Thread(target=c.pump(rd.read,lambda d:None),daemon=True); bomba.start()
    c.setReader(src.getReader()); time.sleep(random.random()*0.01)
    h=threading.Thread(target=lambda c=c,rd=rd:(c.stop(),rd.stop()),daemon=True); t=time.time(); h.start(); h.join(10)
    n+=1
    if h.is_alive(): cuelgues+=1; print("CUELGUE en la vuelta",n,flush=True)
    else: maxt=max(maxt,time.time()-t)
    bomba.join(3)
    if bomba.is_alive() and not h.is_alive(): print("lector sin parar en",n,flush=True)
print("vueltas",n,"cuelgues",cuelgues,"parada mas lenta %.3f s"%maxt,"hilos",threading.active_count(),flush=True)
os._exit(0)
