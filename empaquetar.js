// Junta todo en un solo HTML, para mandarlo por mensaje o abrirlo sin servidor: node empaquetar.js
const fs = require('fs'), path = require('path'), aqui = p => path.join(__dirname, p), lee = p => fs.readFileSync(aqui(p), 'utf8');
const css = lee('css/estilo.css').replace(/url\(\.\.\/((?:fonts|img)\/[^)]+)\)/g, (_, f) => `url(data:${f.endsWith('webp') ? 'image/webp' : 'font/woff2'};base64,${fs.readFileSync(aqui(f)).toString('base64')})`);
const html = lee('index.html').replace('<link rel="stylesheet" href="css/estilo.css">', () => `<style>${css}</style>`)
  
  .replace('<script src="js/sonido.js">', () => ['menu', 'partida', 'pico'].map(k => `<script src="js/musica-${k}.js"></script>\n`).join('') + '<script src="js/sonido.js">')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${lee(f)}</script>`)
  .replace(/img\/[\w-]+\.webp/g, f => `data:image/webp;base64,${fs.readFileSync(aqui(f)).toString('base64')}`);
fs.writeFileSync(aqui('sale-con-todo.html'), html); console.log('sale-con-todo.html', Math.round(html.length / 1024) + ' KB');
