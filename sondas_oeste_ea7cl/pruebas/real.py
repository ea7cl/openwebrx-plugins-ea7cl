# Con red: sigue 45 s una sonda que vuele ahora, fingiendo que es la de Huelva
import importlib.util,json,sys,time,tempfile,urllib.request
from datetime import timedelta
s=importlib.util.spec_from_file_location('s',sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
D=tempfile.mkdtemp();m.CACHE=D+'/c.json';m.DESTINO=D+'/d.json'
m.API='https://api.v2.sondehub.org/sondes?last=300'
real=urllib.request.urlopen;tot=[0]
def uno(*a,**k):
    tot[0]+=1;r=real(*a,**k);t=r.read();d=json.loads(t)
    x=max((q for q in d.values() if float(q.get('alt') or 0)>1500),key=lambda q:q['datetime'])
    la,lo=float(x['lat']),float(x['lon']);m.RX=(la,lo+.3,50);m.ZONA=(la-1,la+1,lo-1,lo+1)
    m.SITIOS=[('08383','Huelva',float(x.get('frequency') or x['tx_frequency']),la,lo)];print('sigo una',x.get('type'),'a',x['alt'],'m')
    import io;return io.BytesIO(t)
urllib.request.urlopen=uno
a=m.utc();c={'lanz':[{'cod':'08383','sitio':'Huelva','mhz':1,'lanza':m.iso(a-timedelta(minutes=20)),'estimado':True,'nivel':'dudosa','desde':None,'hasta':None}]}
m.lanzamientos=lambda x,v:v
v=m.Vuelo(c,c['lanz'][0]);n={}
o=v.al_llegar
def cuenta(a,b,g): k=g.topic.split('/')[0];n[k]=n.get(k,0)+1;o(a,b,g)
v.m.on_message=cuenta
for i in range(14): v.paso(m.utc());time.sleep(5)
v.cierra();print('mensajes',n,'consultas',tot[0]);print(open(m.DESTINO).read())
