# Música del tráiler: 1 compás de entrada para el logo del estudio, 8 de cumbia sonidera (98 bpm) que revientan en 16 de salsa (192 bpm).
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
                for c,o,v in((7,12,118),(8,0,112),(6,0,110),(6,12,110)):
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
        if b<8: p.mel(7,e(b,0),frase(LLAM[b]),.5*K,112,MENOR)
        else:
            p.mel(10,e(b,0),frase(MAMBO[b%4]),.5*K,104); p.mel(8,e(b,0),frase(MAMBO[b%4]),.5*K,98,None,-12)
            for k in ((3,5) if b<12 else (1,3,5,6)):
                for x in vo: n(7,b,k,.7,x+12,112)
        if b in (3,7):
            for k in (3,6):
                for x in vo: n(8,b,k,1,x,100)
    for c,o,v in((7,12,120),(8,0,115),(6,0,115),(6,12,112),(1,12,90)):
        for x in AC['Am'][1]: n(c,16,0,9,x+o,v)
    n(11,16,0,9,33,120); n(9,16,0,9,49,120); n(9,16,0,2,36,120)
INS.update({12:(12,120,44,45),13:(73,100,80,50),14:(48,70,64,70),15:(119,96,64,40)})
# Cumbia sonidera del inicio: 4 compases ligeros (flauta y marimba) y 4 a todo (acordeón y metales)
ACI=['Am','F','C','G','Am','F','E7','E7']
FLAUTA=['A5:3 E5 A5 B5 C6:2','C6:3 A5 F5 A5 C6:2','B5:2 G5 E5 - G5 C6 B5','D6:3 B5 G5 A5 B5:2']
ACOR=['E6 E6 - C6 A5 C6 E6:2','F6 E6 - C6 A5 C6 F5:2','G#5 B5 - D6 E6 D6 B5:2','E6 D6 B5 G#5 E5 G#5 B5 D6']
def entrada(p):
    # logo del estudio: subida de marimba, una por pieza, sobre cuerdas que crecen
    for k,(a,run) in enumerate((('Am',(57,64,69,72)),('F',(60,65,69,77)),('E7',(64,71,76,80)))):
        bajo,vo=AC[a]; fin=k==2
        p.n(0,k,.9 if not fin else 1.8,bajo,104,.003); p.n(9,k,.4,36,104,.003)
        for i,x in enumerate(run): p.n(12,k+i*.25,.5,x+12,88+i*7,.003)
        for x in vo: p.n(14,k,1 if not fin else 1.9,x+12,64+k*18,.003); p.n(4,k,.8,x+12,70,.003)
        for m in (.5,.75): p.n(9,k+m,.2,73,60+k*8)
    p.n(15,1,1,60,100,.003); p.n(9,2,2,49,96,.003)
    for x in AC['E7'][1]: p.n(2,2,.5,x+12,100,.003)
    for i,x in enumerate((65,65,66,66)): p.n(9,3+i*.25,.2,x,84+i*9,.003)
def sonidera(p,t0):
    for b,a in enumerate(ACI):
        bajo,vo=AC[a]; q=t0+b*4; lleno=b>3; esc=MENOR if a=='E7' else DO
        quinta=bajo+7; oct=bajo+12
        # bajo sincopado, distinto al de la partida
        for k,d,x in ((0,1.4,bajo),(1.5,.45,quinta),(2,.9,oct),(3,.45,quinta),(3.5,.45,bajo)): p.n(0,q+k,d,x,108)
        for k in range(4):
            p.n(9,q+k,.4,74,82); p.n(9,q+k+.5,.2,73,68); p.n(9,q+k+.75,.2,73,76)
            p.n(9,q+k,.2,36,98 if k%2==0 else 70)
            for i,x in enumerate(vo): p.n(4,q+k+.5+i*.012,.3,x+12,80); p.n(5,q+k+.5,.2,x+12,58)
            if b>1: p.n(9,q+k+.5,.2,63,80); p.n(9,q+k+.75,.2,64 if k%2 else 63,90)
            if lleno: p.n(9,q+k,.3,56,82); p.n(9,q+k+.5,.2,56,52)
        for x in vo: p.n(14,q,3.9,x+12,54 if lleno else 66)
        # marimba en arpegio
        ar=[vo[0],vo[1],vo[2],vo[1]+12,vo[2],vo[1],vo[2],vo[0]+12]
        for i,x in enumerate(ar): p.n(12,q+i*.5,.45,x+12,(74 if lleno else 92)+(8 if i%2==0 else 0))
        if b in (0,4): p.n(9,q,2,49,88 if lleno else 70)
        if not lleno: p.mel(13,q,frase(FLAUTA[b]),.5,104)
        else:
            p.mel(1,q,frase(ACOR[b-4]),.5,108,esc)
            for d in ((1,1.5,3.5) if b<7 else (0,.75,1.5,2,3)):
                for x in vo: p.n(2,q+d,.3,x+12,100)
        if b==3:
            for i in range(8): p.n(9,q+3+i*.125,.1,65 if i<4 else 66,74+i*6)
    return t0+32
if __name__=='__main__':
    p=Pista(11); entrada(p); t=sonidera(p,4)
    for k in range(8): p.n(9,t-1+k*.125,.1,65 if k<4 else 66,70+k*7)
    salsa(p,t)
    r=hornea('trailer',p,INS,B,t+64*K+1.2,False,-14); shutil.move(r['mp3'],sys.argv[1]+'/trailer.mp3')
