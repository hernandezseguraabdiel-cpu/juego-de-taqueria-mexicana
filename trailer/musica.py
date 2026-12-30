# Música del tráiler: 1 compás de entrada para el logo del estudio, 8 de cumbia colombiana (98 bpm) que revientan en 16 de salsa (192 bpm).
# Uso: python3 trailer/musica.py carpeta_salida
import sys, os, shutil
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musica'))
from componer import *
B=98; K=B/192  # una negra de salsa medida en negras de cumbia
INS={**CUMBIA,6:(0,112,40,30),7:(56,106,74,55),8:(57,96,54,55),10:(66,88,90,45),11:(32,120,64,15)}
LLAM=['A5 - C6 - B5 A5 - E5','- F5 A5:2 D6:2 C6 A5','B5 - D6 - C6 B5 - G#5','- A5 C6 E6:3 -:2','E6 - E6 D6 - C6 - A5','D6 - D6 C6 - A5 - F5','G#5 B5 D6 - C6 - B5 -','A5:2 - E5 G#5 A5 B5 D6']
MAMBO=['A4 C5 E5 - A5 - E5 -','D5 F5 A5 - D5 - F5 -','E5 G#5 B5 - D5 - B4 -','A4 C5 E5 A5:2 - G5 E5']
def salsa(p,t0):
    AR=['Am','Dm','E7','Am']; e=lambda b,k:t0+(b*4+k*.5)*K
    n=lambda c,b,k,d,x,v:p.n(c,e(b,k),d*.5*K,x,v,.003)
    for b in range(16):
        bajo,vo=AC[AR[b%4]]; sig=AC[AR[(b+1)%4]][0]; corte=b==15
        f=lambda x:x-12 if x>47 else x
        if corte: # todos juntos sobre la clave
            for k in (0,3,6):
                for c,o,v in((7,0,118),(8,0,112),(6,0,110),(6,12,110)):
                    for x in vo: n(c,b,k,1.2,x+o,v)
                n(11,b,k,1.5,f(bajo),118); n(9,b,k,1,36,115); n(9,b,k,2,49,90)
            for k in range(7,8): n(9,b,k,1,65,110)
            continue
        if b==0: n(11,b,0,3,f(bajo),116); n(9,b,0,6,49,112)
        if b==8: n(9,b,0,6,57,108)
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
        for x in AC['Am'][1]: n(c,16,0,9,x+o,v)
    n(11,16,0,9,33,120); n(9,16,0,9,49,120); n(9,16,0,2,36,120)
# Cumbia colombiana de acordeón: bajo "tum, tum-tum", llamador a contratiempo, tambora, alegre y guacharaca.
# Melodía original. El acordeón lleva la voz en registro medio, a terceras.
INS.update({0:(32,124,64,12),1:(21,116,58,32),4:(25,84,36,30),7:(56,84,74,55),8:(57,104,54,50)})
ACI=['Am','Am','E7','Am','Dm','Am','E7','Am']
ACOR=['E4 A4 C5 E5 - E5 D5 C5','E5:1.5 E5:.5 C5 A4 - C5 E5:2','D5 D5 - B4 G#4 B4 D5:2','C5 B4 A4 E4 A4:2 -:2',
 'F5 F5 - D5 A4 D5 F5:2','E5 E5 - C5 A4 C5 E5:2','D5:.5 E5:.5 D5 B4 G#4 E4 G#4 B4 D5','C5 B4 C5 A4 - A4 A4:2']
RESP={'Am':'- - - - A3 C4 E4 A4','E7':'- - - - G#3 B3 E4 G#4','Dm':'- - - - A3 D4 F4 A4'}
def tambores(p,q,lleno,corte=False):
    for k in range(4):
        # guacharaca: chu-chucu
        p.n(9,q+k,.4,74,78); p.n(9,q+k+.5,.2,73,56); p.n(9,q+k+.75,.2,73,70)
        p.n(9,q+k+.5,.2,63,104) # llamador
        if lleno: p.n(9,q+k,.1,70,44)
    # tambora: parche grave y golpe de madera
    for k,v in ((1.5,92),(3,112),(3.5,98)): p.n(9,q+k,.4,41,v); p.n(9,q+k,.3,36,v-6)
    for k in (0,1,2): p.n(9,q+k,.1,76 if k==0 else 77,50)
    if not corte: # alegre
        for k,x,v in ((0,64,82),(.75,62,70),(1,64,84),(1.75,62,72),(2,64,88),(2.25,62,64),(2.75,62,76),(3.25,62,66)): p.n(9,q+k,.2,x,v)
    else:
        for i in range(8): p.n(9,q+2+i*.25,.2,(64,62,62,64,62,64,64,64)[i],82+i*5)
def bajeo(p,q,a):
    bajo=AC[a][0]; quinta=bajo+7 if bajo<43 else bajo-5; ter=bajo+(4 if a=='E7' else 3)
    p.n(0,q,1.7,bajo,120); p.n(0,q+2,.85,ter if a!='E7' else quinta,108); p.n(0,q+3,.85,quinta if a!='E7' else ter,112)
def rasgueo(p,q,a):
    for k in range(4):
        for i,x in enumerate(AC[a][1]): p.n(4,q+k+.5+i*.01,.25,x,78)
def entrada(p):
    # logo del estudio: llamado de acordeón, una nota larga por pieza, y repique de tambor
    tambores(p,0,False,True)
    for k,(b,m) in enumerate(((45,69),(50,74),(40,76))):
        p.n(0,k,.8 if k<2 else 1.6,b,120,.003)
        p.mel(1,k,[(m,1)],.85 if k<2 else 1.5,112,MENOR if k==2 else DO)
def sonidera(p,t0):
    for b,a in enumerate(ACI):
        q=t0+b*4; lleno=b>3
        bajeo(p,q,a); tambores(p,q,lleno,b in(3,7)); rasgueo(p,q,a)
        p.mel(1,q,frase(ACOR[b]),.5,112,MENOR if a=='E7' else DO,0,.86)
        if lleno: p.mel(8,q,frase(RESP[a]),.5,74) # bombardino contesta
        else:
            for x in AC[a][1][:2]: p.n(1,q,3.6,x-12,58) # bajos del acordeón
    return t0+32
if __name__=='__main__':
    p=Pista(11); entrada(p); t=sonidera(p,4)
    for k in range(8): p.n(9,t-1+k*.125,.1,65 if k<4 else 66,70+k*7)
    salsa(p,t)
    r=hornea('trailer',p,INS,B,t+64*K+1.2,False,-14); sal=sys.argv[1]+'/trailer.mp3'
    # calienta la mezcla: menos agudos y más bajo, y repone el volumen
    eq='equalizer=f=3200:t=q:w=.8:g=-5,highshelf=f=6000:g=-5,equalizer=f=90:t=q:w=1:g=2.5'
    m=subprocess.run(['ffmpeg','-i',r['mp3'],'-af',eq+',ebur128','-f','null','-'],capture_output=True,text=True).stderr
    g=-14.5-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1])
    corre(['ffmpeg','-y','-i',r['mp3'],'-af',f'{eq},volume={g}dB,alimiter=limit=.84:level=0','-b:a','192k',sal])
