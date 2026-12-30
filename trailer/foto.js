// La página está congelada en cada cuadro: se acepta la captura cuando dos seguidas salen idénticas.
// Así no se cuelan bloques que el navegador todavía no terminaba de pintar.
const fs = require('fs');
exports.BANDERAS = ['--run-all-compositor-stages-before-draw', '--disable-checker-imaging'];
exports.foto = async (p, path, quality) => {
  let a = await p.screenshot({ type: 'jpeg', quality });
  for (let i = 0; i < 8; i++) { const b = await p.screenshot({ type: 'jpeg', quality }); if (a.equals(b)) break; a = b; }
  fs.writeFileSync(path, a);
};
