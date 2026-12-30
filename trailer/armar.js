// Compone el video. Uso: node trailer/armar.js carpeta_tomas portada.png salida.mp4   (para revisar cuadros: ... x --muestra t1,t2)
const { foto, BANDERAS } = require('./foto.js');
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), os = require('os');
const [T, PORT, OUT, modo, ts] = process.argv.slice(2), FPS = 30, DUR = 53.05, N = Math.round(FPS * DUR), dir = path.resolve(T, 'final'), W = Math.min(4, os.cpus().length);
fs.mkdirSync(dir, { recursive: true });
const FR = Object.fromEntries(fs.readdirSync(T).filter(d => fs.statSync(path.join(T, d)).isDirectory() && d !== 'final').map(d => [d, fs.readdirSync(path.join(T, d)).length]));
const BOCA = JSON.parse(fs.readFileSync(path.join(T, 'boca.json')));
(async () => {
  const b = await chromium.launch({ args: BANDERAS });
  const lista = modo ? ts.split(',').map(Number) : Array.from({ length: N }, (_, i) => i / FPS);
  await Promise.all(Array.from({ length: W }, async (_, w) => {
    const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: modo ? .5 : 2 }); p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(`file://${__dirname}/trailer.html?tomas=file://${path.resolve(T)}&portada=file://${path.resolve(PORT)}`); await p.evaluate(f => { window.FR = f[0]; window.BOCA = f[1]; return Promise.all([document.fonts.load('20px Lilita'), document.getElementById('port').decode(), ...[...document.querySelectorAll('.ab')].map(e => e.decode())]); }, [FR, BOCA]);
    for (let i = Math.floor(lista.length * w / W); i < Math.floor(lista.length * (w + 1) / W); i++) { await p.evaluate(t => render(t), lista[i] + 1e-4); await foto(p, `${dir}/${modo ? 'm' : ''}${String(i).padStart(5, '0')}.jpg`, 94); }
  }));
  await b.close(); if (modo) return;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', dir + '/%05d.jpg', '-i', T + '/mezcla.mp3', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-maxrate', '7M', '-bufsize', '12M', '-c:a', 'aac', '-b:a', '192k', '-t', String(DUR), '-af', `afade=t=out:st=${DUR - .7}:d=0.7`, '-movflags', '+faststart', OUT], { stdio: 'inherit' });
})();
