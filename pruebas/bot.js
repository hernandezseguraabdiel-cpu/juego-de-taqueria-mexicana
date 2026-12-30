// Juega jornadas completas a velocidad humana para revisar el balance.
// Uso: node pruebas/bot.js [segundos por acción]
const { Jornada, firma } = require('../js/motor.js');
const RITMO = +process.argv[2] || .8;
let semilla = 7; const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };

function accion(j) {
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
  for (const [nom, mej] of [['sin mejoras', {}], ['todo mejorado', { comal: 2, trompo: 2, recipientes: 2, deco: Object.keys(DECO) }]]) {
    console.log('\n' + nom + '\ndía  gana%  perdidos  venta/meta  neto  dura(s)  quemados');
    for (let d = 1; d <= 14; d++) {
      const N = 60, s = { g: 0, p: 0, r: 0, n: 0, t: 0, q: 0 };
      for (let k = 0; k < N; k++) {
        const j = new Jornada(d, mej, () => {}, azar); let a = 0;
        while (!j.fin && j.t < 1500) { j.tic(.05); if ((a += .05) >= RITMO) { a = 0; accion(j); } }
        if (!j.fin) throw Error('jornada sin fin, día ' + d);
        s.g += j.fin.gano; s.p += j.perdidos; s.r += j.ventas / j.meta; s.n += j.fin.premio; s.t += j.t; s.q += j.quemados;
      }
      console.log(String(d).padStart(3), String(Math.round(s.g / N * 100)).padStart(5), (s.p / N).toFixed(1).padStart(8), (s.r / N).toFixed(2).padStart(10), String(Math.round(s.n / N)).padStart(8), String(Math.round(s.t / N)).padStart(7), (s.q / N).toFixed(1).padStart(8));
    }
  }
}
module.exports = { accion };
