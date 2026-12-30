// Pruebas de reglas: node pruebas/reglas.js
const assert = require('assert'); const { Jornada, textoTops } = require('../js/motor.js');
const dia = (d, lineas, extra = {}) => { const j = new Jornada(d); j.sinLlegadas = true; j.cola = [{}]; j.clientes[0] = { id: 'x', lineas, llevar: false, max: 500, p: 500, errores: 0, estado: 'espera', ...extra }; j.elegido = 'x'; j.meta = 1; return j; };
const pasa = (j, s) => { for (let i = 0; i < s * 20; i++) j.tic(.05); };
const listo = (j, q) => j.comal.findIndex(x => x && x.que === q && j.estadoComal(x) === 'listo');
const T = {
  'dos de pastor sin cebolla'() {
    const j = dia(3, [{ plato: 'pastor', n: 2, tops: ['cilantro', 'verde', 'roja', 'limon'] }]);
    j.tocarInsumo('tortilla'); j.tocarInsumo('tortilla'); pasa(j, 4); j.tocarComal(0); j.tocarComal(1); assert.equal(j.sel.size, 2);
    j.tocarInsumo('pastor'); ['cilantro', 'verde', 'roja', 'limon'].forEach(t => j.tocarInsumo(t));
    assert(j.entregar()); assert.equal(j.ventas, 36); assert(j.propinas > 0); assert.equal(j.perfectos, 1);
  },
  'pedido equivocado: no se cobra, se corrige y baja la propina'() {
    const j = dia(2, [{ plato: 'suadero', n: 1, tops: ['cilantro', 'verde', 'roja'] }]);
    j.tocarInsumo('tortilla'); j.tocarInsumo('suadero'); pasa(j, 6.5); j.tocarComal(0); j.tocarComal(1); j.tops.forEach(t => j.tocarInsumo(t));
    assert(!j.entregar()); assert.equal(j.ventas, 0); assert.equal(j.errores, 1);
    j.tocarInsumo('cebolla'); assert(j.entregar()); assert.equal(j.ventas, 18); assert.equal(j.perfectos, 0);
  },
  'campechano y deshacer carne'() {
    const j = dia(3, [{ plato: 'campechano', n: 1, tops: [] }]);
    ['tortilla', 'suadero', 'longaniza'].forEach(k => j.tocarInsumo(k)); pasa(j, 7.5); j.tocarComal(0);
    j.cortarPastor(); j.deshacer(); assert.equal(j.tabla[0].rell.length, 0);
    j.tocarComal(2); j.tocarComal(1); assert(j.entregar()); assert.equal(j.ventas, 24);
  },
  'quesadilla: se dobla, vuelve al comal y se derrite'() {
    const j = dia(6, [{ plato: 'quesaLonga', n: 1, tops: ['roja'] }]);
    j.tocarInsumo('tortilla'); j.tocarInsumo('longaniza'); pasa(j, 7.5); j.tocarComal(0); j.tocarInsumo('queso'); j.tocarComal(1); j.tocarInsumo('roja');
    assert(!j.avance(j.clientes[0]).completo, 'sin derretir no cuenta'); j.tocarTabla(j.tabla[0].id);
    const i = j.comal.findIndex(x => x && x.que === 'quesadilla'); assert(!j.tocarComal(i)); pasa(j, 6.2); assert(j.tocarComal(i)); assert(j.entregar()); assert.equal(j.ventas, 36);
  },
  'gordita: se calienta, se abre y se rellena'() {
    const j = dia(7, [{ plato: 'gordita', n: 1, tops: ['cebolla'] }]);
    j.tocarInsumo('gordita'); j.tocarInsumo('chicharron'); pasa(j, 6.5); j.tocarComal(0); assert(!j.tocarComal(1), 'cerrada no acepta relleno');
    j.tocarTabla(j.tabla[0].id); j.tocarComal(1); j.tocarInsumo('cebolla'); assert(j.entregar());
  },
  'la comida se quema y estorba hasta rasparla'() { const j = dia(1, [{ plato: 'suadero', n: 1, tops: [] }]); j.tocarInsumo('tortilla'); pasa(j, 25); assert.equal(j.estadoComal(j.comal[0]), 'quemado'); j.tocarComal(0); assert(j.tabla.every(x => !x)); assert(!j.comal[0]); },
  'se acaba y se repone'() { const j = dia(4, [{ plato: 'suadero', n: 1, tops: [] }]); j.stock.suadero = 0; assert(!j.tocarInsumo('suadero')); assert(j.gastos > 0); pasa(j, 5.2); assert.equal(j.stock.suadero, j.cap.suadero); assert(j.tocarInsumo('suadero')); },
  'para llevar: primero se empaca'() { const j = dia(8, [{ plato: 'tripa', n: 1, tops: [] }], { llevar: true }); j.tabla[0] = { id: 99, base: 'taco', rell: ['tripa'], tops: [] }; j.entregar(); assert.equal(j.ventas, 0); pasa(j, 2); j.entregar(); assert.equal(j.ventas, 28); },
  'perder tres clientes termina el día'() { const j = new Jornada(1); pasa(j, 600); assert.equal(j.fin.gano, false); assert.equal(j.fin.motivo, 'clientes'); assert.equal(j.perdidos, 3); },
  'las mejoras cambian la partida'() { const a = new Jornada(5), b = new Jornada(5, { comal: 2, trompo: 2, recipientes: 2, deco: ['altar', 'luces', 'papel'] }); assert.equal(b.comal.length, 10); assert.equal(b.trompoMax, 6); assert.equal(b.cap.suadero, 8); assert.equal(b.limite, a.limite + 1); assert(b.bonoPac > 1 && b.bonoPropina > 1); },
  'textos'() { const t = ['cebolla', 'cilantro', 'verde', 'roja', 'limon']; assert.equal(textoTops(t, t), 'con todo'); assert.equal(textoTops(t.slice(1), t), 'sin cebolla'); assert.equal(textoTops(['cebolla', 'cilantro', 'limon'], t), 'sin salsa'); },
};
let mal = 0; for (const n in T) try { T[n](); console.log('bien  ' + n); } catch (e) { mal++; console.log('FALLA ' + n + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); } process.exit(mal ? 1 : 0);
