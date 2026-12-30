# Voces de los clientes. Uso: python3 trailer/voces.py carpeta_tomas
# Mezcla trailer/voces/*.wav sobre trailer.mp3 y escribe mezcla.mp3 (la música baja mientras hablan).
# Las frases ya vienen grabadas en trailer/voces. Para rehacerlas: voz(personaje, texto), que requiere
# pip install piper-tts soundfile numpy y los modelos Piper de español de México
# vits-piper-es_MX-ald-medium (Unlicense) y vits-piper-es_MX-claude-high (Apache 2.0), de
# https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models en la carpeta MODELOS.
import sys, subprocess, tempfile, glob, os, json
import numpy as np, soundfile as sf
AQUI=os.path.dirname(os.path.abspath(__file__)); SR=44100; C=60/85.6*4; S0=9*C; D=1.25; V={}
def motor(n):
    from piper import PiperVoice
    if n not in V: V[n]=PiperVoice.load(glob.glob(f"{os.environ['MODELOS']}/**/{n}.onnx",recursive=True)[0])
    return V[n]
A,B='es_MX-ald-medium','es_MX-claude-high'
# personaje: (voz, semitonos, velocidad, filtro extra)
P={'joven':(A,1.5,1,''),'senor':(A,-1,1,''),'luchador':(A,-2.5,.95,'equalizer=f=160:t=q:w=1:g=4'),
   'mujer':(B,0,1,''),'chava':(B,2.5,1,''),'abuela':(B,-1.5,.95,'')}
# archivo: (inicio, personaje, texto)
G={'tacos':(5*C+.35,'mujer','¡Dos campechanos con todo!'),'pastor':(6*C+.35,'chava','¡Tres de pastor, porfa!'),
 'quesadilla':(7*C+.35,'joven','Dos quesadillas con longaniza.'),'gordita':(8*C+.3,'abuela','Dos gorditas de chicharrón, mijo.'),
 'orden':(S0+.55,'luchador','¡Joven, mi orden!'),'tarde':(S0+2*D+.45,'chava','¡Ándele, que ya es tarde!'),
 'tarjeta':(S0+4*D+.35,'joven','¿Aceptan tarjeta?'),'pique':(S0+6*D+.35,'abuela','¡Que no pique, mijo!'),'harta':(S0+8*D+.35,'luchador','¡Con harta salsa!'),
 'todos':(S0+10*D+.7,'todos','¡Queremos tacos!'),'quema':(S0+13*D+.45,'senor','¡Aguas, se le quema!')}
def voz(quien,txt,var=.6):
    from piper import SynthesisConfig
    m,st,vel,fx=P[quien]; f=2**(st/12)
    a=list(motor(m).synthesize(txt,SynthesisConfig(length_scale=1/vel,noise_scale=var,noise_w_scale=var))); sr=a[0].sample_rate
    x=np.concatenate([c.audio_float_array for c in a]); n=np.where(abs(x)>.015)[0]; x=x[max(0,n[0]-200):n[-1]+900]
    if quien=='abuela': # tantito temblor de voz
        t=np.arange(len(x))/sr; x=np.interp(t+.0006*np.sin(2*np.pi*5.5*t),t,x)
    t=tempfile.mktemp('.wav'); o=tempfile.mktemp('.wav'); sf.write(t,x,sr)
    af=f'asetrate={round(sr*f)},aresample={SR},atempo={1/f:.4f},'+(fx+',' if fx else '')+'highpass=f=90,acompressor=threshold=-22dB:ratio=4:attack=4:release=80:makeup=2,equalizer=f=2600:t=q:w=1:g=2.5'
    subprocess.run(['ffmpeg','-y','-v','error','-i',t,'-af',af,'-ac','1',o],check=True); y,_=sf.read(o)
    return y/np.sqrt((y**2).mean())*.115
def mezcla(sal):
    mus=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sal+'/trailer.mp3','-ar',str(SR),'-ac','2','-f','f32le','-'],capture_output=True).stdout,'f4').reshape(-1,2)
    pista=np.zeros(len(mus)); duck=np.zeros(len(mus))
    for n,(t,*_) in G.items():
        y,_=sf.read(f'{AQUI}/voces/{n}.wav'); i=int(t*SR); pista[i:i+len(y)]+=y; duck[max(0,i-int(.06*SR)):i+len(y)]=1
    w=int(.12*SR); duck=np.convolve(duck,np.hanning(w)/np.hanning(w).sum(),'same')
    eco=np.zeros_like(pista)
    for ms,g in((37,.14),(71,.09),(113,.05)): k=int(ms*SR/1000); eco[k:]+=pista[:-k]*g # un poco de calle
    x=mus*(1-.62*duck)[:,None]+(pista+eco)[:,None]*1.3
    n=SR//30; e=np.sqrt((pista[:len(pista)//n*n].reshape(-1,n)**2).mean(1)); json.dump([round(float(min(1,x/.2)),2) for x in e],open(sal+'/boca.json','w')) # volumen por cuadro, para mover la boca
    sf.write(sal+'/voces.wav',pista,SR); t=tempfile.mktemp('.wav'); sf.write(t,x.astype('f4'),SR,subtype='FLOAT')
    subprocess.run(['ffmpeg','-y','-v','error','-i',t,'-af','alimiter=limit=.84:level=0','-b:a','192k',sal+'/mezcla.mp3'],check=True)
if __name__=='__main__': mezcla(sys.argv[1])
