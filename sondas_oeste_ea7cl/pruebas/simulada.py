# Sin red: vuelo inventado Huelva -> este, mensaje a mensaje
import importlib.util,json,sys,os,tempfile,threading
from datetime import timedelta
s=importlib.util.spec_from_file_location('s',sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
D=tempfile.mkdtemp();m.CACHE=D+'/c.json';m.DESTINO=D+'/d.json'
T=m.lee_iso('2026-12-23T23:14:00Z');R=[T];m.utc=lambda:R[0]
class M:
    def __init__(s): s.sus=[]
    def subscribe(s,x): s.sus+= [a for a,_ in x]
class Msg:
    def __init__(s,t,p): s.topic,s.payload=t,json.dumps(p).encode()
def nuevo():
    c={'lanz':m.lanzamientos(R[0],[])};l=next(q for q in c['lanz'] if q['lanza']==m.iso(T))
    v=m.Vuelo.__new__(m.Vuelo);v.c,v.l,v.cerrojo,v.unido,v.sondas,v.sabe,v.m=c,l,threading.Lock(),True,{},False,M();v.recibida={};v.radio_unida=True;return v
def pos(a): # minutos -> lat lon alt vv
    return (37.28-.002*a,-6.91+.02*a,20+288*a if a<109 else max(100,31400-700*(a-109)),4.8 if a<109 else -11)
def tele(a,serie='X1',f=402.5,**k):
    la,lo,al,vv=pos(a);d=dict(serial=serie,type='RS41',lat=la,lon=lo,alt=al,vel_v=vv,frequency=f,datetime=m.iso(R[0]));d.update(k);return d
def pred(a): return {'data':[{'time':int((T+timedelta(minutes=q)).timestamp()),'lat':pos(q)[0],'lon':pos(q)[1],'alt':pos(q)[2]} for q in range(int(a),154)]}
ok=[]
def ver(n,b): ok.append(b);print('BIEN' if b else 'MAL ',n)
# 1 horario
v=nuevo();L=v.c['lanz'];ver('horario 48 h, solo Huelva, tipico',len(L)==4 and all(x['estimado'] for x in L) and L[0]['desde']=='2026-12-24T00:04:00Z')
ver('sin consulta la web se fia del horario',(v.paso(R[0]),'vuelo_ok' not in v.c)[1])
# 2 vuelo
v.consulta_unica=lambda:v.c.update(consulta=v.l['lanza']) or setattr(v,'sabe',True)
R[0]=T+timedelta(minutes=3);v.al_llegar(0,0,Msg('sondes-new/X1',tele(3)));ver('sonda nueva: se suscribe a ella',v.m.sus==['sondes/X1','prediction/X1'])
v.al_llegar(0,0,Msg('sondes-new/USA',tele(3,'USA',lat=34,lon=-120)));ver('sonda lejana ignorada','USA' not in v.sondas)
v.al_llegar(0,0,Msg('prediction/X1',pred(3)));d0=v.l['desde'];print('   previsto',v.l['desde'],v.l['hasta'],v.l['nivel'],v.l['km'])
ver('horas reales de la trayectoria','estimado' not in v.l and d0 and v.l['hasta']>d0)
oida=None
for a in range(4,152,2):
    R[0]=T+timedelta(minutes=a);v.al_llegar(0,0,Msg('sondes/X1',tele(a)));v.al_llegar(0,0,Msg('prediction/X1',pred(a)));sigue=v.paso(R[0])
    if v.l.get('oida') and not oida: oida=m.iso(R[0])
print('   oida',oida,'horas finales',v.l['desde'],v.l['hasta'])
ver('la hora prevista coincide con la real',abs((m.lee_iso(oida)-m.lee_iso(d0)).total_seconds())<=180)
ver('desde no se mueve al avanzar',v.l['desde']==d0)
for t in ('sondes/X1','prediction/X1','sondes-new/Z'):
    for p in ({},[],None,{'data':'x'},{'serial':'Z','lat':None},[1]): v.al_llegar(0,0,Msg(t,p))
ver('mensajes rotos no rompen nada',True)
d=json.load(open(m.DESTINO));ver('datos.json valido',d['hecho']==m.iso(R[0]) and d['vuelo_ok']==m.iso(R[0]) and d['lanz'][0]['nivel']!='')
R[0]=T+timedelta(minutes=193);ver('se cierra al acabar',v.paso(R[0]) is False and v.c['vuelo']==[])
# 3 lisboa sin alcance no sale; fuera de alcance
R[0]=T+timedelta(minutes=20);v=nuevo();v.sabe=True;v.c['consulta']=v.l['lanza']
v.al_llegar(0,0,Msg('sondes-new/L',tele(1,'L',403.4,lat=38.77,lon=-9.13)));v.paso(R[0]);ver('Lisboa no se muestra',v.c['vuelo']==[])
v.al_llegar(0,0,Msg('sondes-new/O',tele(1,'O',lon=-8)));v.al_llegar(0,0,Msg('prediction/O',{'data':json.dumps([{'time':int(T.timestamp()),'lat':37.3,'lon':-9.5,'alt':3000}])}))
ver('trayectoria hacia el oeste: no llega',v.l['desde'] is None and v.l['nivel']=='dificil')
# 3b lo que decodifica este receptor
R[0]=T+timedelta(minutes=60);v=nuevo();v.sabe=True;v.c['consulta']=v.l['lanza'];v.al_llegar(0,0,Msg('sondes-new/X1',tele(60)))
v.paso(R[0]);ver('sin recibirla no lo dice',v.c['vuelo'][0]['rx'] is None)
def radio(**k): d=dict(mode='SONDE',source='X1',lat=37.2,lon=-5.7,altitude=17000,vspeed=5,freq=402500000,device='RS41-SGP');d.update(k);v.al_recibir(0,0,Msg('openwebrx/SONDE',d))
radio();v.paso(R[0]);f=v.c['vuelo'][0];ver('recibida: lo dice y toma su posicion',f['rx']==m.iso(R[0]) and f['alt']==17000 and f['sitio']=='Huelva' and f['mhz']==402.5)
v.sondas={};v.recibida={};radio(source='N1');v.paso(R[0]);ver('recibida que SondeHub no ha dicho',[q['id'] for q in v.c['vuelo']]==['N1'] and v.c['vuelo'][0]['rx'])
radio(source='N1',lat=None);v.al_recibir(0,0,Msg('openwebrx/SONDE',[1]));v.al_recibir(0,0,Msg('openwebrx/SONDE',{}));v.paso(R[0]);ver('mensajes de radio rotos no rompen nada',len(v.c['vuelo'])==1)
# 4 consulta unica aunque falle
v=nuevo();n=[0]
def falla(*a,**k): n[0]+=1;raise OSError('403')
m.urllib.request.urlopen=falla
for a in range(0,60): R[0]=T+timedelta(minutes=a);v.paso(R[0])
v2=nuevo();v2.c.update(consulta=json.load(open(m.CACHE))['consulta']);v2.paso(R[0])
ver('una sola consulta aunque falle y se reinicie',n[0]==1 and not v.sabe)
print('TODO BIEN' if all(ok) else 'HAY FALLOS');sys.exit(not all(ok))
