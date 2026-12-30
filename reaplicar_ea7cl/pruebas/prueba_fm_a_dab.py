"""Mismo oyente: FM, luego DAB real (elige el primer programa) y otra vez FM. Uso: puerto perfilFM desfaseFM perfilDAB segundos"""
import json,random,sys,time,socket,struct
src=open("prueba_uso.py").read().split("fallos = 0")[0]
PU,F,OFF,D,SEG=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4],float(sys.argv[5]); sys.argv=["x",PU,"1"]; exec(src)
o=Oyente("198.18.%d.%d"%(random.randint(1,250),random.randint(1,254)))
def oir(seg,elegir=False):
    t={};fin=time.time()+seg;prog=None
    while time.time()<fin:
        try:c=o._rx(2)
        except socket.timeout:continue
        n=c[1]&127
        if n==126:n=struct.unpack(">H",o._rx(2))[0]
        elif n==127:n=struct.unpack(">Q",o._rx(8))[0]
        d=o._rx(n)
        if c[0]&15==1 and elegir and not prog and b"programmes" in d:
            v=json.loads(d).get("value");
            if isinstance(v,dict) and v.get("programmes"):
                prog=sorted(v["programmes"].items())[0]; o.enviar(json.dumps({"type":"dspcontrol","params":{"audio_service_id":int(prog[0])}}))
        elif c[0]&15==2 and d and d[0] in(2,4,6): t[d[0]]=t.get(d[0],0)+n
    return t,prog
def poner(p,m,off,cut):
    o.perfil(p);oir(4);o.enviar(json.dumps({"type":"dspcontrol","params":{"mod":m,"offset_freq":off,"squelch_level":-150,"low_cut":-cut,"high_cut":cut,"audio_service_id":0}}));o.enviar(json.dumps({"type":"dspcontrol","action":"start"}))
poner(F,"bcfm",OFF,75000);print("FM",oir(4),flush=True)
poner(D,"dab",0,800000);print("DAB",oir(SEG,True),flush=True)
poner(F,"bcfm",OFF,75000);print("FM otra vez",oir(4),flush=True);o.salir_bien()
