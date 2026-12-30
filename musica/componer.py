# Música original de ¡Sale con todo! Genera js/musica-*.js
# Requiere: fluidsynth, fluid-soundfont-gm, ffmpeg y pip install mido
import mido, random, subprocess, base64, os, sys, tempfile, re
from concurrent.futures import ThreadPoolExecutor
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; AQUI=os.path.dirname(os.path.abspath(__file__)); TPB=480
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nota(s): return N[s[0]]+(1 if '#' in s else 0)+12*(int(s[-1])+1)
def frase(t):
    r=[]
    for x in t.split():
        a,d=x.split(':') if ':' in x else (x,'1'); r.append((None if a=='-' else nota(a),float(d)))
    return r
class Pista:
    def __init__(s,semilla=3): s.ev=[]; s.r=random.Random(semilla)
    def n(s,c,t,d,p,v,h=.008):  # t y d en negras; h = humanización
        t=max(0,t+s.r.uniform(-h,h)); v=int(max(1,min(127,v+s.r.randint(-5,5))))
        s.ev+= [(t,1,mido.Message('note_on',channel=c,note=p,velocity=v)),(t+d*.96,0,mido.Message('note_off',channel=c,note=p))]
    def mel(s,c,t,fr,u,v,esc=None,oct=0,lig=.92):
        # u = duración de la unidad en negras; esc = escala para armonizar una tercera abajo
        for p,d in fr:
            if p is not None:
                s.n(c,t,d*u*lig,p+oct,v)
                if esc: 
                    q=p-1;k=0
                    while True:
                        if q%12 in esc: k+=1
                        if k==2: break
                        q-=1
                    s.n(c,t,d*u*lig,q+oct,v-14)
            t+=d*u
def guarda(p,inst,bpm,ruta):
    m=mido.MidiFile(ticks_per_beat=TPB); tr=mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
    for c,(prog,vol,pan,rev) in inst.items():
        if c!=9: tr.append(mido.Message('program_change',channel=c,program=prog))
        for cc,v in ((7,vol),(10,pan),(91,rev)): tr.append(mido.Message('control_change',channel=c,control=cc,value=v))
    a=0
    for t,_,e in sorted(p.ev,key=lambda x:(x[0],x[1])):
        k=round(t*TPB); tr.append(e.copy(time=k-a)); a=k
    m.save(ruta)
AC={'Am':(45,[57,60,64]),'Dm':(50,[57,62,65]),'E7':(40,[56,62,64]),'C':(48,[55,60,64]),'G':(43,[55,59,62]),'F':(41,[57,60,65]),'D':(50,[57,62,66]),'A7':(45,[55,61,64]),'Gm':(43,[59,62,67])}
MENOR={9,11,0,2,4,5,8}; DO={0,2,4,5,7,9,11}; RE={2,4,6,7,9,11,1}

# ---- Cumbia de la partida ----
TEMA=['- E5 A5 B5 C6 B5 A5:2','- E5 A5 B5 C6 A5 E5:2','- F5 A5 B5 C6 D6 C6:2','- D6 C6 B5 A5 F5 D5:2','- E5 G#5 B5 D6 C6 B5:2','- D6 C6 B5 A5 G#5 B5:2','A5 C6 B5 A5 E5 C5 E5:2','A5:3 - E5 F5 G#5:2']
CORO=['G5:1.5 G5:.5 E5 G5 C6:2 B5 A5','G5:3 - E5 F5 G5:2','D6:1.5 D6:.5 B5 G5 F5:2 G5 A5','B5:3 - G5 A5 B5:2','C6:1.5 C6:.5 A5 C6 A5:2 B5 C6','G5:3 - E5 G5 C6:2','B5 B5 D6 B5 G#5 B5 E5:2','A5:2 E5 A5 -:4']
SOLO=['A5:.5 B5:.5 C6 A5 E5 A5:.5 B5:.5 C6 E6:2','D6 C6 B5 A5 C6:2 A5:2','F5:.5 A5:.5 D6 C6 A5 F5:.5 A5:.5 D6 F6:2','E6 D6 C6 A5 D6:2 A5:2','E5:.5 G#5:.5 B5 D6 B5 G#5:.5 B5:.5 E6 D6:2','C6 B5 A5 G#5 B5:2 E5:2','A5 E5 C5 E5 A5 B5 C6 D6','E6:2 E5 G#5 A5:2 -:2']
AA=['Am','Am','Dm','Dm','E7','E7','Am','Am']; AC2=['C','C','G','G','F','C','E7','Am']
CUMBIA={0:(33,112,60,20),1:(21,104,50,45),2:(61,84,78,60),3:(56,92,82,60),4:(24,72,36,40),5:(16,44,98,50),9:(0,108,64,35)}
def cumbia(p,t0,partes,pico=False):
    t=t0
    for sec in partes:
        ac=AC2 if sec=='coro' else AA
        for b,a in enumerate(ac):
            bajo,vo=AC[a]; q=t+b*4
            quinta=bajo+7 if bajo<48 else bajo-5; ter=bajo+(3 if a in('Am','Dm') else 4)
            p.n(0,q,1.5,bajo,104); p.n(0,q+2,.9,ter,92); p.n(0,q+3,.9,quinta,96)
            if b==7: p.n(0,q+3.5,.45,bajo-1,88)
            for k in range(4):
                # güira, congas, maracas y campana
                p.n(9,q+k,.4,74,84); p.n(9,q+k+.5,.2,73,66); p.n(9,q+k+.75,.2,73,76)
                p.n(9,q+k+.5,.2,63,78); p.n(9,q+k+.75,.2,64 if k%2 else 63,88)
                p.n(9,q+k,.2,36,92 if k%2==0 else 64)
                for m in (0,.5): p.n(9,q+k+m,.1,70,46)
                if sec=='coro' or pico: p.n(9,q+k,.3,56,66)
                if pico: p.n(9,q+k+.5,.1,54,60)
                # guitarra y órgano a contratiempo
                for i,x in enumerate(vo):
                    p.n(4,q+k+.5+i*.012,.3,x,72); p.n(5,q+k+.5,.22,x+12,60)
            if b in(3,7):
                for i,x in enumerate([65,65,66,66]): p.n(9,q+3+i*.25,.2,x,80+i*8)
            if b==0: p.n(9,q,2,49,62)
            if sec=='tema': p.mel(1,q,frase(TEMA[b]),.5,100,MENOR)
            if sec=='tema2':
                p.mel(1,q,frase(TEMA[b]),.5,98,MENOR)
                if b%2:  # metales contestan
                    for d,v in ((3,96),(3.5,104)):
                        for x in vo: p.n(2,q+d,.3,x+12,v)
            if sec=='coro':
                p.mel(3,q,frase(CORO[b]),.5,100,MENOR if a in('E7','Am') else DO)
                if b==7: p.mel(1,q+2,frase('E5:.5 F5:.5 G#5:.5 A5:.5 B5:.5 C6:.5 D6:.5 E6:.5'),.5,100)
                elif b%2:
                    for x in vo: p.n(1,q+1.5,.4,x+12,84); p.n(1,q+2.5,.4,x+12,84)
            if sec=='solo':
                p.mel(1,q,frase(SOLO[b]),.5,104)
                for x in vo: p.n(2,q,3.6,x,54)
        t+=len(ac)*4
    return t
# ---- Son del menú (6/8 contra 3/4) ----
SON=['A5 A5 A5 F#5 G5 A5','D6:3 A5:3','B5 B5 B5 G5 A5 B5','C#6:3 A5:3','A5 B5 C#6 E6 D6 C#6','B5:3 G5:3','F#5 G5 A5 B5 C#6 A5','D6:4 -:2',
     'G5 B5 D6 D6:3','B5:2 D6 B5:3','F#5 A5 D6 D6:3','A5:2 D6 A5:3','C#6 B5 A5 G5 F#5 E5','G5:3 A5 B5 C#6','D6:2 A5 F#5:2 A5','D6:3 -:3']
SAC=['D','D','A7','A7','A7','A7','D','D','G','G','D','D','A7','A7','D','D']
MENU={0:(32,122,58,30),1:(56,100,46,62),2:(48,78,84,70),3:(24,94,40,40),4:(25,80,92,40),5:(21,60,70,50),9:(0,84,64,35)}
def son(p,t0,vueltas=2):
    t=t0
    for v in range(vueltas):
        for b,a in enumerate(SAC):
            q=t+b*3; bajo,vo=AC[a]; bajo-=12 if bajo>45 else 0; qn=bajo+7
            for d,x in (((0,bajo),(1,qn),(2,bajo+12)) if b%2==0 else ((0,bajo),(1.5,qn))): p.n(0,q+d,.9,x,104); p.n(0,q+d,.9,x+12,70)
            for k,vel in (((0,96),(.5,58),(1,84),(1.5,62),(2,88),(2.5,60)) if b%2==0 else ((0,98),(.5,56),(1,66),(1.5,96),(2,60),(2.5,74))):
                for i,x in enumerate(vo+[vo[0]+12]):
                    p.n(3,q+k+i*.014,.3,x,vel-6); p.n(4,q+k+(3-i)*.012,.25,x+12,vel-22)
            p.n(9,q,.2,75,50); p.n(9,q+(1 if b%2==0 else 1.5),.2,75,42)
            for k in range(6): p.n(9,q+k*.5,.1,70,40 if k%2 else 52)
            p.mel(1 if v==0 or b>=8 else 2,q,frase(SON[b]),.5,102,RE,0 if v==0 or b>=8 else 0)
            if v==1:
                if b<8: p.mel(5,q,frase(SON[b]),.5,80,RE,-12)
                else: 
                    for x in vo: p.n(2,q,2.9,x+12,62)
        t+=48
    return t

def corre(c): subprocess.run(c,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def hornea(nom,ev,inst,bpm,negras,bucle=True,lufs=-17):
    d=tempfile.mkdtemp(); mid,wav,cor,mp3=[f'{d}/{x}' for x in('a.mid','a.wav','b.wav','c.mp3')]
    guarda(ev,inst,bpm,mid); corre(['fluidsynth','-ni','-g','.45','-r','44100','-o','synth.reverb.room-size=.45','-o','synth.reverb.level=.5','-F',wav,SF,mid])
    L=negras*60/bpm; ini,dur=(L-.5,L+1.2) if bucle else (0,L+2.2)
    base=f'atrim={ini}:{ini+dur},asetpts=N/SR/TB,highpass=f=35,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=4500:t=q:w=1:g=2,acompressor=threshold=-18dB:ratio=2.5:attack=12:release=160'
    e=subprocess.run(['ffmpeg','-i',wav,'-af',base+',ebur128','-f','null','-'],capture_output=True,text=True).stderr
    g=lufs-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
    fin='' if bucle else f',afade=t=out:st={dur-.8}:d=0.8'
    corre(['ffmpeg','-y','-i',wav,'-af',f'{base},volume={g}dB,alimiter=limit=.89:level=0{fin}','-b:a','96k',mp3])
    b=open(mp3,'rb').read(); print(nom,round(L,2),'s',len(b)//1024,'KB ganancia',round(g,1),flush=True)
    return dict(nom=nom,L=L if bucle else 0,b=base64.b64encode(b).decode(),mp3=mp3)
def jingle(gana):
    p=Pista()
    if gana:
        for q,s,d in ((0,'D5 F#5 A5',1),(1,'D5 F#5 A5',.5),(1.5,'E5 G5 B5',.5),(2,'F#5 A5 D6',1.5),(3.5,'E5 G5 C#6',.5),(4,'F#5 A5 D6',3)):
            for x in s.split(): p.n(1,q,d*.95,nota(x),110)
        for q,a in ((0,'D'),(1,'D'),(2,'D'),(3,'A7'),(4,'D')):
            for i,x in enumerate(AC[a][1]): p.n(3,q+i*.015,.8 if q<4 else 2.5,x+12,100)
            p.n(0,q,.9 if q<4 else 2.5,AC[a][0]-12,110)
        for i in range(8): p.n(9,3+i*.125,.1,65,60+i*7)
        p.n(9,4,2,49,96)
    else:
        for q,s in ((0,'E5'),(1,'D#5'),(2,'D5'),(3,'C#5')):
            p.n(1,q,.9 if q<3 else 2.6,nota(s),92); p.n(1,q,.9 if q<3 else 2.6,nota(s)-4,78); p.n(0,q,.9 if q<3 else 2.4,nota(s)-36,100)
        p.n(9,3,2,49,50)
    return p
def tareas():
    a=Pista(); t=0
    for _ in range(3): t=cumbia(a,t,['tema','tema2','coro','solo'])
    b=Pista(5); t=0
    for _ in range(3): t=cumbia(b,t,['tema2','coro'],True)
    c=Pista(7); t=0
    for _ in range(3): t=son(c,t)
    return [('partida',a,CUMBIA,98,128),('pico',b,CUMBIA,122,64),('menu',c,MENU,176,96),('gana',jingle(True),MENU,132,7,False,-15),('pierde',jingle(False),{**MENU,1:(59,110,60,60)},112,5.6,False,-16)]
if __name__=='__main__':
    with ThreadPoolExecutor(5) as ex: R={r['nom']:r for r in ex.map(lambda x:hornea(*x),tareas())}
    for arch,ks in (('menu',['menu','gana','pierde']),('partida',['partida']),('pico',['pico'])):
        with open(f'{AQUI}/../js/musica-{arch}.js','w') as f:
            f.write('// Generado por musica/componer.py. Música original; instrumentos FluidR3 (MIT).\nwindow.MUSICA = window.MUSICA || {};\n')
            for k in ks: f.write(f"MUSICA.{k} = {{ dura: {R[k]['L']:.5f}, mp3: '{R[k]['b']}' }};\n")
    if len(sys.argv)>1:
        for k,r in R.items(): os.replace(r['mp3'],f'{sys.argv[1]}/{k}.mp3')
