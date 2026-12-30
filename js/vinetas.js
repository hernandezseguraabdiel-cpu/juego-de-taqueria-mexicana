// ¡Sale con todo! — Arte ilustrado: viñetas de la historia, retratos y encabezados de los menús.
'use strict';
const ARTE = { h1: 'img/h1.webp', h2: 'img/h2.webp', h2f: 'img/h2f.webp', h3: 'img/h3.webp', h3f: 'img/h3f.webp', h4: 'img/h4.webp', h5: 'img/h5.webp', h5f: 'img/h5f.webp', h6: 'img/h6.webp', h6b: 'img/h6b.webp', lucha: 'img/lucha.webp', don: 'img/don.webp', nico: 'img/nico.webp', plato: 'img/plato.webp' };
const VINETAS = (() => {
  // Cada viñeta: proporción, recorrido de la cámara (0 = pegada a la izquierda, 1 = a la derecha) y luces, chispas o humo en % del dibujo
  const luz = (x, y, r, i = 0, c = '') => `<i class="lz ${c}" style="left:${x}%;top:${y}%;--r:${r}%;--i:${i}"></i>`, focos = (y, ...x) => x.map((v, i) => luz(v, Array.isArray(y) ? y[i] : y, 15, i)).join('');
  const vaho = (x, y) => [0, 1, 2].map(i => `<i class="vh" style="left:${x + i * 3}%;top:${y}%;--i:${i}"></i>`).join(''), motas = n => Array.from({ length: n }, (_, i) => `<i class="mt" style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 20) % 90}%;--i:${i}"></i>`).join('');
  const brillo = (x, y, i) => `<i class="br" style="left:${x}%;top:${y}%;--i:${i}"></i>`;
  const V = {
    1: [1000 / 1058, .05, .95, focos([18, 19.5, 19, 17, 14.5, 38, 37], 18.5, 30, 42, 52, 64, 81, 96) + luz(16.5, 72, 24, 1, 'faro') + luz(42, 72, 24, 1, 'faro') + vaho(76, 62)],
    2: [1000 / 1047, 0, .85, focos(18, 16.5, 37, 75, 93) + vaho(78, 84)],
    3: [1000 / 1054, 0, .62, motas(14)],
    4: [1000 / 1058, 0, 1, motas(6)],
    5: [1000 / 1054, .95, .42, brillo(30, 88, 0) + brillo(76, 86, 1) + brillo(62, 92, 2)],
    6: [1000 / 924, .5, .12, focos(20, 4, 21, 48, 67)],
    '6b': [1000 / 935, .3, .85, focos(22, 17, 36, 98)],
  };
  const cuadro = k => { const [a, p, q, x] = V[k]; return `<div class="cam" style="--a:${a};--p:${p};--q:${q}"><img src="${ARTE['h' + k]}" alt="">${x}${ARTE[`h${k}f`] ? `<img class="cerca" src="${ARTE[`h${k}f`]}" alt="">` : ''}</div>`; };
  const retrato = (k = 'lucha') => `<img class="ret" src="${ARTE[k]}" alt="">`;
  const banda = (k, y = 40) => `<div class="banda" style="--y:${y}%"><img src="${ARTE[k]}" alt=""></div>`;
  return { cuadro, retrato, banda };
})();

// ---------- El plato que sale: tacos vistos de lado, con lo que pidió cada cliente ----------
const TACO_LADO = (rell, tops) => `<path d="M5 45Q4 8 36 7 62 9 61 40L40 50 14 54z" fill="#f2b448" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/><path d="M10 40Q12 13 36 12 55 14 57 35" fill="none" stroke="#ffe08a" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(1 5)">${rell.map(r => (RELLENO[r] || QUESO)(18, 9, 30)).join('')}</g><g transform="translate(1 -1)">${tops.filter(t => t !== 'limon').map(t => ENCIMA[t](15, 6, 28)).join('')}</g><path d="M5 45Q9 57 18 55 26 53 34 46 46 38 61 40 60 49 44 53 26 62 13 59 4 56 5 45z" fill="#ffcf6b" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 55l7-4M41 48l7-2" stroke="#b9692a" stroke-width="1.8" stroke-linecap="round"/>`;
function platoServido(lineas) {
  const it = lineas.flatMap(l => Array(l.n).fill(l)), igual = it.length === 2 && it.every(l => l.plato === 'suadero' && l.tops.includes('cebolla') && l.tops.includes('cilantro') && !l.tops.includes('roja'));
  if (igual) return `<img src="${ARTE.plato}" alt="">`;
  const v = it.slice(0, 3), w = v.length > 2 ? 40 : 52, x0 = 80 - (v.length - 1) * w / 2;
  return svg(`<ellipse cx="80" cy="54" rx="76" ry="24" fill="#120d1c" stroke="${INK}" stroke-width="3"/><ellipse cx="80" cy="48" rx="76" ry="23" fill="#6d6880" stroke="${INK}" stroke-width="3"/><ellipse cx="80" cy="48" rx="68" ry="18" fill="#2b2638"/>` + v.map((l, i) => { const m = MENU[l.plato]; return `<g transform="translate(${x0 + i * w - 32} ${i % 2 ? 2 : -2})">${m.base === 'taco' ? TACO_LADO(m.rell, l.tops) : dibujaPlato(l.plato, l.tops).replace('<svg', '<svg width="64" height="64"')}</g>`; }).join(''), '0 -6 160 88');
}
