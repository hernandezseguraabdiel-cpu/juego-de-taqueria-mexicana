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
  // ---------- Poderes ----------
  'poderes: tres equipados, uno a la vez, con recarga y máximo de usos'() {
    const j = new Jornada(9, {}, () => {}, Math.random, { poderes: ['turbo', 'salsa', 'jefe', 'manos'] }); assert.equal(j.poderes.length, 3); j.sinLlegadas = true;
    assert(!j.usarPoder('manos')); assert(!j.usarPoder('turbo')); // no equipado; sin carga
    j.carga = 100; assert(j.usarPoder('turbo')); assert.equal(j.carga, 55); assert.equal(j.estadoPoder('salsa'), 'espera'); assert(!j.usarPoder('salsa'));
    pasa(j, 10.1); assert.equal(j.poder, null); assert.equal(j.estadoPoder('turbo'), 'recarga'); j.carga = 100; assert(!j.usarPoder('turbo'));
    for (let i = 0; i < 2; i++) { pasa(j, 31); j.carga = 100; assert(j.usarPoder('turbo')); pasa(j, 10.1); }
    pasa(j, 60); j.carga = 100; assert.equal(j.estadoPoder('turbo'), 'agotado'); assert(!j.usarPoder('turbo'));
  },
  'la carga sube con pedidos correctos y combos, no con errores'() {
    const entrega = (racha, errores) => { const j = dia(2, [{ plato: 'suadero', n: 1, tops: [] }], { errores }); j.poderes = ['turbo']; j.carga = 0; j.racha = racha; j.tabla[0] = { id: 1, base: 'taco', rell: ['suadero'], tops: [], cerrada: false }; assert(j.entregar()); return j.carga; };
    assert.equal(entrega(0, 0), 14); assert.equal(entrega(2, 0), 22); assert.equal(entrega(50, 0), 30); assert.equal(entrega(3, 1), 0);
  },
  'turbo: tortillas al doble, la carne igual, y dos complementos por toque'() {
    const j = dia(3, [{ plato: 'suadero', n: 1, tops: ['cebolla', 'cilantro', 'verde'] }]); j.poderes = ['turbo']; j.carga = 100; j.usarPoder('turbo');
    j.tocarInsumo('tortilla'); j.tocarInsumo('suadero'); pasa(j, 1); assert(Math.abs(j.comal[0].t - 2) < .01); assert(Math.abs(j.comal[1].t - 1) < .01);
    j.tabla[0] = { id: 90, base: 'taco', rell: ['suadero'], tops: [], cerrada: false }; j.sel = new Set([90]); j.tocarInsumo('cebolla'); assert.deepEqual(j.tabla[0].tops, ['cebolla', 'cilantro']); j.tocarInsumo('cilantro'); assert.deepEqual(j.tabla[0].tops, ['cebolla', 'cilantro', 'verde']);
  },
  'pastor legendario: porciones sin espera, pero gasta ingrediente'() {
    const j = dia(4, [{ plato: 'pastor', n: 1, tops: [] }]); j.poderes = ['pastor']; j.carga = 100; j.trompo = 0; const antes = j.stock.pastor; j.usarPoder('pastor'); pasa(j, .1); assert(j.trompo >= 1);
    for (let i = 0; i < 4; i++) { j.tabla[i] = { id: 90 + i, base: 'taco', rell: [], tops: [], cerrada: false }; j.sel = new Set([90 + i]); j.tocarInsumo('pastor'); } assert.equal(j.stock.pastor, antes - 4); pasa(j, 9); assert.equal(j.poder, null);
  },
  'manos: arma tres tacos como máximo y solo si hay ingredientes'() {
    const j = dia(4, [{ plato: 'pastor', n: 4, tops: ['cebolla', 'verde'] }]); j.poderes = ['manos']; j.carga = 100; j.trompoMax = j.trompo = 6; for (let i = 0; i < 4; i++) j.tabla[i] = { id: 90 + i, base: 'taco', rell: [], tops: [], cerrada: false };
    j.stock.cebolla = 0; j.usarPoder('manos'); pasa(j, 2); assert.equal(j.tabla.filter(x => x && x.rell.length).length, 0);
    j.stock.cebolla = 9; pasa(j, 3); assert.equal(j.tabla.filter(x => x && x.rell.includes('pastor') && x.tops.length === 2).length, 3); assert.equal(j.stock.cebolla, 6); assert.equal(j.poder, null);
  },
  'ahorita sale: recupera paciencia sin pasar del máximo'() {
    const j = dia(3, [{ plato: 'suadero', n: 1, tops: [] }], { max: 100, p: 20 }); j.clientes[1] = { ...j.clientes[0], id: 'y', p: 90 }; j.poderes = ['jefe']; j.carga = 100; j.usarPoder('jefe'); assert.equal(j.clientes[0].p, 55); assert.equal(j.clientes[1].p, 100);
    j.clientes[0].p = j.clientes[1].p = 100; j.recarga = {}; j.carga = 100; assert(!j.usarPoder('jefe')); assert.equal(j.carga, 100);
  },
  'salsa: más propina solo en pedidos correctos'() {
    const cobra = (s, errores) => { const j = dia(8, [{ plato: 'suadero', n: 3, tops: [] }], { errores }); if (s) { j.poderes = ['salsa']; j.carga = 100; j.usarPoder('salsa'); } for (let i = 0; i < 3; i++) j.tabla[i] = { id: i, base: 'taco', rell: ['suadero'], tops: [], cerrada: false }; assert(j.entregar()); return j.propinas; };
    assert(cobra(true, 0) > cobra(false, 0) * 1.4); assert.equal(cobra(true, 1), cobra(false, 1));
  },
  'paro de la banda: repone solo y se cobra'() {
    const j = dia(6, [{ plato: 'suadero', n: 1, tops: [] }]); j.poderes = ['paro']; j.carga = 100; j.stock.cebolla = 0; j.stock.suadero = 1; j.usarPoder('paro'); pasa(j, 2.2); assert.equal(j.stock.cebolla, j.cap.cebolla); assert.equal(j.stock.suadero, j.cap.suadero); assert(j.gastos > 0); pasa(j, 10); assert.equal(j.poder, null);
  },
  // ---------- “Ya te la sabes, carnal” ----------
  'el robo pausa todo y se lleva 10% como máximo; la caja lo baja'() {
    const roba = caja => { const j = dia(5, [{ plato: 'suadero', n: 1, tops: [] }]); j.mejoras.caja = caja; j.poderes = ['salsa']; j.carga = 100; j.usarPoder('salsa'); j.tocarInsumo('tortilla'); j.ventas = 190; j.propinas = 15; j.empiezaRobo();
      const foto = () => JSON.stringify([j.t, j.comal, j.clientes, j.poder, j.trompo]); const a = foto(); pasa(j, 30); assert.equal(j.robo.fase, 'explica'); j.roboListo(); j.tic(.01); j.roboAlerta(); assert.equal(j.robo.gano, false); assert(!j.tocarInsumo('suadero')); assert(!j.usarPoder('salsa'));
      pasa(j, 3); assert.equal(j.robo.fase, 'prep'); assert.equal(foto(), a); pasa(j, 3.6); assert.equal(j.robo, null); pasa(j, .5); assert.notEqual(foto(), a); j.terminar(true); assert.equal(j.fin.neto, 205 - j.robado); return j.robado; };
    assert.deepEqual([0, 1, 2].map(roba), [20, 12, 6]);
  },
  'el robo se gana en la zona verde y se pierde si no se toca'() {
    const j = dia(5, [{ plato: 'suadero', n: 1, tops: [] }]); j.ventas = 200; j.empiezaRobo(); pasa(j, 2); j.roboListo(); while (j.robo.pos < j.robo.zona[0] + .02) j.tic(.02); j.roboAlerta(); assert.equal(j.robo.gano, true); assert.equal(j.robado, 0);
    pasa(j, 8); j.empiezaRobo(); pasa(j, 2); j.roboListo(); pasa(j, 9.2); assert.equal(j.robo.gano, false); assert.equal(j.robado, 20);
  },
  'el robo: nunca en el tutorial, ni apagado, ni dos veces, ni encima de otro evento'() {
    let hubo = 0;
    for (let v = 0; v < 400; v++) for (const [d, robo] of [[1, true], [2, true], [6, false], [3 + v % 9, true]]) {
      let n = 0; const j = new Jornada(d, {}, (t, x) => { if (t === 'robo' && x.fase === 'alerta') { n++; assert(!j.evento && !j.anuncio); } }, Math.random, { robo }); j.ventas = 300;
      for (let i = 0; i < 9000 && !j.fin; i++) { j.tic(.1); if (j.robo) { j.roboListo(); j.roboAlerta(); } j.clientes.forEach((c, h) => { if (c && c.p < c.max * .7) j.clientes[h] = null; }); }
      assert(n <= 1); if (d < 3 || !robo) assert.equal(n, 0); else hubo += n;
    }
    assert(hubo > 60 && hubo < 260, 'salió ' + hubo + ' de 400');
  },
  // ---------- Eventos del barrio ----------
  'eventos: se anuncian antes, van de uno en uno y los duros no se juntan'() {
    const vistos = {};
    for (let v = 0; v < 600; v++) {
      const d = 1 + v % 14, av = []; let act = null; const j = new Jornada(d, {}, (t, x) => { if (t !== 'evento') return; if (x.fase === 'anuncio') av.push([x.k, j.t]); if (x.fase === 'empieza') { assert.equal(act, null); const a = av[av.length - 1]; assert.equal(a[0], x.k); assert(j.t - a[1] >= 3.9); act = x.k; vistos[x.k] = 1; } if (x.fase === 'termina') { assert.equal(act, x.k); act = null; } });
      const { EVENTOS } = require('../js/datos.js'); if (d < 3) assert(!j.plan || !j.plan.length); (j.plan || []).forEach(x => assert(EVENTOS[x.k].dia <= d));
      const cola = [...j.cola], tipo = cola.map(c => c.ev || ''); for (let i = 1; i < tipo.length; i++) if (tipo[i] && tipo[i - 1] && tipo[i] !== tipo[i - 1]) assert(!(EVENTOS[tipo[i]].duro && EVENTOS[tipo[i - 1]].duro), d + ':' + tipo);
      cola.forEach(c => { assert(c.lineas.reduce((s, l) => s + l.n, 0) <= 6); if (c.ev === 'lluvia') assert(c.llevar); if (c.ev === 'siempre') assert.deepEqual(c.lineas[0].tops, j.tops.filter(t => t !== 'cebolla')); });
      for (let i = 0; i < 9000 && !j.fin; i++) { j.tic(.1); j.clientes.forEach((c, h) => { if (c && c.p < c.max * .75) j.clientes[h] = null; }); }
    }
    assert.equal(Object.keys(vistos).length, 6);
  },
};
let mal = 0; for (const n in T) try { T[n](); console.log('bien  ' + n); } catch (e) { mal++; console.log('FALLA ' + n + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); } process.exit(mal ? 1 : 0);
