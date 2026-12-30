# Voces de la historia. Uso: MODELOS=carpeta python3 musica/voces_historia.py
# Mismos modelos y requisitos que trailer/voces.py. Para usar grabaciones reales, reemplaza musica/historia/*.mp3
# (v1 a v6 y v6b) y corre este archivo con --juntar: solo rehace js/voces.js.
import sys, os, base64, json, subprocess, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = AQUI + '/historia'; os.makedirs(SAL, exist_ok=True)
sys.path.insert(0, AQUI + '/../trailer')
G = {'v1': ('nico', 'En mi barrio, la noche empieza cuando suena el comal.'),
 'v2': ('nico', 'Mi jefa decía que uno puede llegar cansado, sin ganas de hablar... pero unos taquitos siempre le componen tantito el día.'),
 'v3': ('nico', 'El puesto llevaba años cerrado. Un día vine por unas cosas... y terminé quedándome a limpiar.'),
 'v4': ('nico', 'Ahí seguían sus recetas. Y sus pendientes conmigo.'),
 'v5': ('nico', 'Yo puse lo que tenía ahorrado. La banda puso mesas, bancos, y como veinte opiniones sobre la salsa.'),
 'v6': ('vecino', 'A ver, joven... dos de suadero con todo. Vamos a ver si aprendiste.'),
 'v6b': ('nico', '¡Órale, don! Ahorita salen.')}
if '--juntar' not in sys.argv:
    import soundfile as sf, voces
    voces.P['nico'] = (voces.A, 1, .97, ''); voces.P['vecino'] = (voces.A, -2.5, .92, 'equalizer=f=160:t=q:w=1:g=3')
    for k, (q, t) in G.items():
        w = tempfile.mktemp('.wav'); sf.write(w, voces.voz(q, t, .5), voces.SR)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ar', '24000', '-ac', '1', '-b:a', '40k', f'{SAL}/{k}.mp3'], check=True)
open(AQUI + '/../js/voces.js', 'w').write('// Generado por musica/voces_historia.py\nwindow.VOCES = ' + json.dumps({k: base64.b64encode(open(f'{SAL}/{k}.mp3', 'rb').read()).decode() for k in G}) + ';\n')
