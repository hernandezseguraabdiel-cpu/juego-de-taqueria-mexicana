# Música del tráiler: 1 compás de entrada para el logo del estudio, 8 de cumbia rebajada (85.6 bpm) que revientan en 20 de salsa (192 bpm).
# Uso: python3 trailer/musica.py carpeta_salida
import sys, os, shutil
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musica'))
from componer import *
B=85.6; K=B/192  # una negra de salsa medida en negras de cumbia
INS={**CUMBIA,6:(0,112,40,30),7:(56,106,74,55),8:(57,96,54,55),10:(66,88,90,45),11:(32,120,64,15)}
LLAM=['A5 - C6 - B5 A5 - E5','- F5 A5:2 D6:2 C6 A5','B5 - D6 - C6 B5 - G#5','- A5 C6 E6:3 -:2','E6 - E6 D6 - C6 - A5','D6 - D6 C6 - A5 - F5','G#5 B5 D6 - C6 - B5 -','A5:2 - E5 G#5 A5 B5 D6']
MAMBO=['A4 C5 E5 - A5 - E5 -','D5 F5 A5 - D5 - F5 -','E5 G#5 B5 - D5 - B4 -','A4 C5 E5 A5:2 - G5 E5']
def salsa(p,t0):
    AR=['Am','Dm','E7','Am']; e=lambda b,k:t0+(b*4+k*.5)*K
    n=lambda c,b,k,d,x,v:p.n(c,e(b,k),d*.5*K,x,v,.003)
    for b in range(20):
        bajo,vo=AC[AR[b%4]]; sig=AC[AR[(b+1)%4]][0]; corte=b==19
        f=lambda x:x-12 if x>47 else x
        if corte: # todos juntos sobre la clave
            for k in (0,3,6):
                for c,o,v in((7,0,118),(8,0,112),(6,0,110),(6,12,110)):
                    for x in vo: n(c,b,k,1.2,x+o,v)
                n(11,b,k,1.5,f(bajo),118); n(9,b,k,1,36,115); n(9,b,k,2,49,90)
            for k in range(7,8): n(9,b,k,1,65,110)
            continue
        if b==0: n(11,b,0,3,f(bajo),116); n(9,b,0,6,49,112)
        if b in(8,16): n(9,b,0,6,57,108)
        n(11,b,3,2.6,f(bajo)+7 if f(bajo)<43 else f(bajo)-5,108); n(11,b,6,4.5,f(sig),114)
        # montuno de piano en octavas
        for k,i in (((0,0),(2,2),(3,1),(5,0),(6,2),(7,1)) if b%2==0 else ((1,0),(3,2),(4,1),(5,0),(7,2))):
            for o in (0,12,24): n(6,b,k,.9,vo[i]+o,100-o//4)
        for k in range(8): n(9,b,k,.4,70,62 if k%2==0 else 46)
        for k,x,v in((0,62,58),(1,62,46),(2,62,96),(3,62,44),(4,62,58),(5,62,46),(6,63,104),(7,63,98)): n(9,b,k,.8,64 if b%2 and k>5 else x,v)
        for k in ((0,2,3,5,7) if b%2==0 else (0,2,4,5,7)): n(9,b,k,.4,66 if b<8 else 56,60 if b<8 else 74)
        for k in ((2,4) if b%2==0 else (0,3,6)): n(9,b,k,.4,75,96)
        for k in (0,4): n(9,b,k,.8,36,88); n(9,b,k,.8,74,60)
        if b%4==3:
            for k,x in enumerate((65,65,66,65)): n(9,b,6+k*.5,.4,x,90+k*8)
        if b<8: p.mel(7,e(b,0),frase(LLAM[b]),.5*K,104,MENOR,-12)
        else:
            p.mel(10,e(b,0),frase(MAMBO[b%4]),.5*K,104); p.mel(8,e(b,0),frase(MAMBO[b%4]),.5*K,98,None,-12)
            for k in ((3,5) if b<12 else (1,3,5,6)):
                for x in vo: n(7,b,k,.7,x,104)
        if b in (3,7):
            for k in (3,6):
                for x in vo: n(8,b,k,1,x,100)
    for c,o,v in((7,0,120),(8,0,115),(6,0,115),(6,12,112),(1,12,90)):
        for x in AC['Am'][1]: n(c,20,0,9,x+o,v)
    n(11,20,0,9,33,120); n(9,20,0,9,49,120); n(9,20,0,2,36,120)
# Cumbia rebajada (85.6 bpm): acordeón solo en la entrada y luego cae la banda.
# Bombo en cada tiempo, bajo que rebota en corcheas, güira marcada y dos acordes que se turnan. Melodía original.
INS.update({0:(33,124,64,12),1:(21,114,58,38),4:(25,72,36,30),7:(56,84,74,55),8:(57,104,54,50)})
ACI=['Am','E7','Am','E7','Am','Dm','E7','Am']
ACOR=['E4 A4 C5 E5 - E5 D5 C5','D5 D5 - B4 G#4 B4 D5:2','E5:1.5 E5:.5 C5 A4 - C5 E5:2','D5 C5 B4 G#4 E4 G#4 B4:2',
 'E5 E5 - C5 A4 C5 E5:2','F5 F5 - D5 A4 D5 F5:2','D5:.5 E5:.5 D5 B4 G#4 E4 G#4 B4 D5','C5 B4 C5 A4 - A4 A4:2']
RESP={'Am':'- - - - A3 C4 E4 A4','E7':'- - - - G#3 B3 E4 G#4','Dm':'- - - - A3 D4 F4 A4'}
def tambores(p,q,lleno,corte=False):
    for k in range(4):
        p.n(9,q+k,.3,36,122); p.n(9,q+k+.5,.2,36,58)                    # bombo
        p.n(9,q+k,.3,41 if k%2 else 45,56); p.n(9,q+k+.5,.3,45,50)       # tambora
        p.n(9,q+k,.4,74,112); p.n(9,q+k+.5,.1,73,62); p.n(9,q+k+.75,.2,73,108) # guira
        p.n(9,q+k,.1,70,84); p.n(9,q+k+.75,.1,70,80)
        if not(corte and k==3):
            p.n(9,q+k,.2,62,92); p.n(9,q+k+.5,.2,64,88); p.n(9,q+k+.75,.2,64 if k%2 else 63,82)
        if lleno: p.n(9,q+k,.3,56,58)
def bajeo(p,q,a):
    bajo=AC[a][0]; quinta=bajo+7 if bajo<43 else bajo-5; ter=bajo+(4 if a=='E7' else 3)
    for k,x in enumerate((bajo,ter,quinta,bajo)):
        p.n(0,q+k,.5,x,122,.003); p.n(0,q+k+.5,.4,quinta if k!=2 else bajo+12,94,.003)
def rasgueo(p,q,a):
    for k in range(4):
        for i,x in enumerate(AC[a][1]): p.n(4,q+k+.5+i*.01,.25,x,78)
def entrada(p):
    # logo del estudio: acordeon solo, una nota por pieza y una bajadita antes de que caiga la banda
    for k,m in enumerate((69,72,76)): p.mel(1,k,[(m,1)],.9,112,DO)
    p.mel(1,3,frase('D5 C5 B4 G#4'),.25,108,MENOR)
def sonidera(p,t0):
    for b,a in enumerate(ACI):
        q=t0+b*4; lleno=b>3
        bajeo(p,q,a); tambores(p,q,lleno,b in(3,7)); rasgueo(p,q,a)
        p.mel(1,q,frase(ACOR[b]),.5,112,MENOR if a=='E7' else DO,0,.86)
        if lleno: p.mel(8,q,frase(RESP[a]),.5,74) # trombon contesta
        if b in(0,4): p.n(9,q,2,49,70)
    return t0+32
if __name__=='__main__':
    p=Pista(11); entrada(p); t=sonidera(p,4)
    for k in range(8): p.n(9,t-1+k*.125,.1,65 if k<4 else 66,70+k*7)
    salsa(p,t)
    r=hornea('trailer',p,INS,B,t+80*K+1.2,False,-14); sal=sys.argv[1]+'/trailer.mp3'
    # calienta la mezcla: menos agudos y más bajo, y repone el volumen
    c=t*60/B # la salsa se suaviza más que la cumbia, donde la güira debe oírse
    eq=f"equalizer=f=3200:t=q:w=.8:g=-5:enable='gte(t,{c})',highshelf=f=6000:g=-5:enable='gte(t,{c})',equalizer=f=2800:t=q:w=.8:g=-3:enable='lt(t,{c})',highshelf=f=6000:g=3:enable='lt(t,{c})',equalizer=f=90:t=q:w=1:g=2.5,equalizer=f=85:t=q:w=.9:g=3.5:enable='lt(t,{c})',equalizer=f=280:t=q:w=1:g=-2.5:enable='lt(t,{c})'"
    m=subprocess.run(['ffmpeg','-i',r['mp3'],'-af',eq+',ebur128','-f','null','-'],capture_output=True,text=True).stderr
    g=-14.5-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1])
    corre(['ffmpeg','-y','-i',r['mp3'],'-af',f'{eq},volume={g}dB,alimiter=limit=.84:level=0','-b:a','192k',sal])
