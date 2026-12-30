// Juega jornadas completas a velocidad humana para revisar el balance.
// Uso: node pruebas/bot.js [segundos por acción]
const { Jornada, firma } = require('../js/motor.js');
const RITMO = +process.argv[2] || .8;
let semilla = 7; const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };

function poder(j) {
  const puede = k => j.poderes.includes(k) && j.estadoPoder(k) === 'listo', cs = j.clientes.filter(Boolean);
  if (puede('jefe') && cs.some(c => c.p < c.max * .35)) return j.usarPoder('jefe');
  if (puede('manos') && j.tabla.filter(x => x && x.base === 'taco' && !x.tops.length).length) return j.usarPoder('manos');
  if (puede('turbo') && cs.length > 1) return j.usarPoder('turbo');
  if (puede('salsa') && cs.length > 1) return j.usarPoder('salsa');
  if (puede('pastor') && j.trompo < 1) return j.usarPoder('pastor');
  if (puede('paro') && Object.keys(j.stock).some(k => j.stock[k] <= j.cap[k] * .4)) return j.usarPoder('paro');
}
function accion(j) {
  if (j.robo) { if (j.robo.fase === 'explica') j.roboListo(); else if (j.robo.fase === 'juego' && j.robo.pos > .5) j.roboAlerta(); if (j.bloqueado()) return; }
  if (poder(j)) return;
  const est = x => j.estadoComal(x);
  let i = j.comal.findIndex(x => x && est(x) === 'quemado'); if (i >= 0) return j.tocarComal(i);
  if (j.finito && Object.keys(j.stock).some(k => j.stock[k] <= j.cap[k] * .3 && !(k in j.pend))) return j.reponer();
  const cs = j.clientes.filter(Boolean).sort((a, b) => a.p - b.p);
  for (const c of cs) if (c.estado === 'empacado' || (c.estado === 'espera' && j.avance(c).completo)) return j.entregar(c.id);
  const usados = new Set(), comUs = new Set();
  for (const c of cs) {
    if (c.estado !== 'espera') continue;
    for (const l of c.lineas) {
      const m = MENU[l.plato], meta = { ...m, tops: l.tops };
      const cabe = x => x.rell.every(r => m.rell.includes(r)) && x.tops.every(t => l.tops.includes(t)) &&
        (m.base === 'quesadilla' ? (x.base === 'quesadilla' ? x.rell.length === m.rell.length : x.base === 'taco') : x.base === m.base && !x.queso);
      const mios = j.tabla.filter(x => x && !usados.has(x.id) && cabe(x)).sort((a, b) => (firma(b) === firma(meta)) - (firma(a) === firma(meta))).slice(0, l.n);
      mios.forEach(x => usados.add(x.id));
      const cer = mios.find(x => x.cerrada); if (cer) return j.tocarTabla(cer.id);
      let faltan = l.n - mios.length;
      const quesas = j.comal.filter(x => x && x.que === 'quesadilla' && !comUs.has(x.id) && m.base === 'quesadilla' && x.rell.join() === m.rell.join()).slice(0, faltan);
      quesas.forEach(x => comUs.add(x.id)); 
      for (const x of quesas) if (est(x) === 'listo') return j.tocarComal(j.comal.indexOf(x));
      faltan -= quesas.length;
      const crudo = m.base === 'gordita' ? 'gordita' : 'tortilla';
      const enC = j.comal.filter(x => x && x.que === crudo && !comUs.has(x.id)).slice(0, faltan); enC.forEach(x => comUs.add(x.id));
      const elige = v => { const q = new Set(v.map(x => x.id)); if (q.size !== j.sel.size || [...q].some(x => !j.sel.has(x))) { j.sel = q; return true; } };
      const listo = enC.find(x => est(x) === 'listo');
      if (listo && j.tabla.includes(null)) return j.tocarComal(j.comal.indexOf(listo));
      if (enC.length < faltan && j.comal.includes(null) && j.hay(crudo)) return j.tocarInsumo(crudo);
      for (const r of m.rell) {
        const sin = mios.filter(x => !x.rell.includes(r) && x.base !== 'quesadilla');
        if (r === 'pastor') { if (sin.length && j.trompo > 0) return elige(sin) || j.tocarInsumo('pastor'); continue; }
        const mont = j.comal.find(x => x && x.que === r && est(x) !== 'quemado');
        if (!mont) { if ((sin.length || faltan || enC.length) && j.comal.includes(null) && j.hay(r)) return j.tocarInsumo(r); }
        else if (sin.length && est(mont) === 'listo') return elige(sin) || j.tocarComal(j.comal.indexOf(mont));
      }
      const lleno = mios.filter(x => x.rell.length === m.rell.length);
      if (m.base === 'quesadilla') {
        const sq = lleno.filter(x => x.base === 'taco' && !x.queso); if (sq.length && j.hay('queso')) return elige(sq) || j.tocarInsumo('queso');
        const q = lleno.find(x => x.queso); if (q && j.comal.includes(null)) return j.tocarTabla(q.id);
      }
      const fin = lleno.filter(x => x.base === m.base);
      for (const t of l.tops) { const s = fin.filter(x => !x.tops.includes(t)); if (s.length && j.hay(t)) return elige(s) || j.tocarInsumo(t); }
    }
  }
}
if (require.main === module) {
  console.log('Ritmo', RITMO, 's por acción');
  const todo = { comal: 2, trompo: 2, recipientes: 2, caja: 2, deco: Object.keys(DECO) }, T = d => Object.keys(PODERES).filter(k => PODERES[k].dia <= d);
  const EQ = { 'primeros 3': d => T(d).slice(0, 3), 'últimos 3': d => T(d).slice(-3) };
  for (const [nom, mej, eq] of [['sin mejoras ni poderes', {}, () => []], ...Object.keys(EQ).map(k => ['sin mejoras, ' + k + ' poderes', {}, EQ[k]]), ['todo mejorado con poderes', todo, EQ['últimos 3']]]) {
    console.log('\n' + nom + '\ndía  gana%  perdidos  venta/meta  neto  dura(s)  quemados  poderes  robos');
    for (let d = +process.argv[3] || 1; d <= (+process.argv[4] || 14); d++) { // argumentos: ritmo, primer día, último día
      const N = 60, s = { g: 0, p: 0, r: 0, n: 0, t: 0, q: 0, u: 0, w: 0 };
      for (let k = 0; k < N; k++) {
        const j = new Jornada(d, mej, () => {}, azar, { poderes: eq(d), robo: true }); let a = 0;
        while (!j.fin && j.t < 1500) { j.tic(.05); if ((a += .05) >= RITMO) { a = 0; accion(j); } }
        if (!j.fin) throw Error('jornada sin fin, día ' + d);
        s.g += j.fin.gano; s.p += j.perdidos; s.r += j.ventas / j.meta; s.n += j.fin.premio; s.t += j.t; s.q += j.quemados; s.u += Object.values(j.usos).reduce((a, b) => a + b, 0); s.w += j.robado > 0;
      }
      console.log(String(d).padStart(3), String(Math.round(s.g / N * 100)).padStart(5), (s.p / N).toFixed(1).padStart(8), (s.r / N).toFixed(2).padStart(10), String(Math.round(s.n / N)).padStart(8), String(Math.round(s.t / N)).padStart(7), (s.q / N).toFixed(1).padStart(8), (s.u / N).toFixed(1).padStart(8), (s.w / N).toFixed(2).padStart(7));
    }
  }
}
module.exports = { accion };
