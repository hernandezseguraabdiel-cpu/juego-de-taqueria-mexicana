// ¡Sale con todo! — Motor de la jornada. Sin DOM: solo reglas, para poder probarlo aparte.
'use strict';
if (typeof module !== 'undefined') Object.assign(globalThis, require('./datos.js'));

const firma = x => x.base + ':' + [...x.rell].sort().join('+') + '|' + [...x.tops].sort().join('+');
const LIMITE_PERDIDOS = 3, LUGARES_TABLA = 6, LUGARES_CLIENTE = 3;

function textoTops(tops, abiertos) {
  const falta = abiertos.filter(t => !tops.includes(t));
  const n = t => NOMBRE[t].toLowerCase();
  if (!falta.length) return 'con todo';
  if (!tops.length) return 'sin nada';
  const f = falta.join();
  if (f === 'cebolla,cilantro') return 'sin verdura';
  if (f === 'verde,roja') return 'sin salsa';
  if (falta.length <= 2) return 'sin ' + falta.map(n).join(' ni ');
  return 'solo con ' + tops.map(n).join(' y ');
}
function textoLinea(l, abiertos) {
  const m = MENU[l.plato];
  return `${l.n} ${l.n > 1 && m.varios ? m.varios : m.uno}`;
}

class Jornada {
  constructor(dia, mejoras = {}, avisa = () => {}, azar = Math.random, opc = {}) {
    this.dia = dia; this.azar = azar; this.avisa = avisa; this.cfg = configDia(dia);
    const m = this.mejoras = { comal: 0, trompo: 0, recipientes: 0, caja: 0, deco: [], ...mejoras };
    this.abiertos = Object.keys(ABRE).filter(k => ABRE[k] <= dia);
    this.tops = TOPS.filter(t => ABRE[t] <= dia);
    this.comal = Array(MEJORAS.comal.valor[m.comal]).fill(null);
    this.tabla = Array(LUGARES_TABLA).fill(null);
    this.sel = new Set(); this.historia = [];
    [this.trompoMax, this.trompoSeg] = MEJORAS.trompo.valor[m.trompo];
    this.trompo = this.trompoMax; this.trompoT = 0;
    this.finito = dia >= DIA_STOCK;
    this.cap = {}; this.stock = {}; this.pend = {};
    for (const k of this.abiertos) this.stock[k] = this.cap[k] = Math.round(INSUMO[k].cap * MEJORAS.recipientes.valor[m.recipientes]);
    const deco = m.deco.map(k => DECO[k]);
    this.bonoPropina = 1 + deco.reduce((s, d) => s + (d.propina || 0), 0);
    this.bonoPac = 1 + deco.reduce((s, d) => s + (d.pac || 0), 0);
    this.limite = LIMITE_PERDIDOS + deco.reduce((s, d) => s + (d.vida || 0), 0);
    // Los primeros días la comida aguanta más antes de quemarse
    this.fVentana = Math.max(1, 1.7 - dia * .1);
    this.clientes = Array(LUGARES_CLIENTE).fill(null);
    this.elegido = null; this.nid = 1; this.t = 0;
    this.ventas = 0; this.propinas = 0; this.gastos = 0;
    this.perdidos = 0; this.atendidos = 0; this.perfectos = 0; this.errores = 0; this.racha = 0; this.quemados = 0;
    this.fin = null;
    this.poderes = (opc.poderes || []).slice(0, MAX_EQUIPADOS);
    this.carga = CARGA.inicio; this.poder = null; this.recarga = {}; this.usos = {};
    this.evento = null; this.anuncio = null;
    this.robo = null; this.robado = 0; this.roboEn = null;
    // Para el tutorial
    this.congelar = false; this.sinQuemar = false; this.sinLlegadas = false;
    // Si hoy toca el Mapache, ocupa el lugar del último evento para no amontonarlos
    if (opc.robo && dia >= ROBO.dia && azar() < ROBO.prob) this.roboEn = Math.floor(this.cfg.clientes * (dia < DIA_PICO ? .35 + azar() * .3 : .7)) + (dia < DIA_PICO ? 0 : 1);
    this.cola = this.generarClientes(); this.total = this.cola.length;
    this.posible = this.cola.reduce((s, c) => s + this.cuenta(c), 0);
    this.meta = Math.round(this.posible * this.cfg.meta / 5) * 5;
    this.espera = 1; this.llegaron = 0;
  }

  // ---------- Clientes y pedidos ----------
  generarClientes() {
    const r = this.azar, c = this.cfg, cola = [];
    const platos = Object.keys(MENU).filter(k => MENU[k].dia <= this.dia);
    const nuevos = platos.filter(k => MENU[k].dia === this.dia);
    const bolsa = platos.flatMap(k => Array(nuevos.includes(k) ? 3 : k.startsWith('quesa') && k !== 'quesadilla' ? 1 : 2).fill(k));
    const uno = a => a[Math.floor(r() * a.length)];
    for (let i = 0; i < c.clientes; i++) {
      const lineas = [];
      if (i === 0) lineas.push({ plato: uno(nuevos.length ? nuevos : platos), n: 1, tops: [...this.tops] });
      else {
        // Los pedidos grandes aparecen conforme avanza la jornada
        const tope = Math.max(1, Math.round(c.max * Math.min(1, .55 + i / c.clientes)));
        let quedan = 1 + Math.floor(r() * tope);
        const reng = 1 + Math.floor(r() * c.reng);
        for (let g = 0; g < reng && quedan > 0; g++) {
          const plato = uno(bolsa), n = g === reng - 1 ? quedan : 1 + Math.floor(r() * quedan);
          const l = { plato, n, tops: this.topsAlAzar() };
          const f = firma({ ...MENU[plato], tops: l.tops }), igual = lineas.find(x => firma({ ...MENU[x.plato], tops: x.tops }) === f);
          if (igual) igual.n += n; else lineas.push(l);
          quedan -= n;
        }
      }
      const total = lineas.reduce((s, l) => s + l.n, 0);
      const llevar = this.dia >= DIA_LLEVAR && i > 0 && r() < .3;
      const max = (c.pac + 8 * (total - 1)) * (llevar ? .88 : 1) * this.bonoPac;
      cola.push({ id: 'c' + i, lineas, llevar, max, p: max, cara: i, errores: 0, estado: 'espera' });
    }
    const base = Math.floor(r() * 10); cola.forEach((x, i) => { x.cara = (base + i) % 10; });
    this.programarEventos(cola, platos);
    return cola;
  }
  // Reparte los eventos: a media jornada la hora pico o la cena, y a los lados otros, siempre con un respiro entre ellos
  programarEventos(cola, platos) {
    const r = this.azar, n = cola.length, d = this.dia, plan = this.plan = [];
    const pon = (k, ini, cuantos) => {
      const g = cola.slice(ini, ini + cuantos); if (!g.length) return;
      plan.push({ k, ini }); g.forEach(c => { c.ev = k; c.evId = k + ini; this.ajustaPorEvento(c, k, cola, platos); });
    };
    const lados = ['metro', 'siempre', 'oficina', 'lluvia'].filter(k => EVENTOS[k].dia <= d); if (!lados.length) return;
    const largo = k => EVENTOS[k].duro ? 3 : 1, uno = a => a[Math.floor(r() * a.length)];
    const primero = lados.find(k => EVENTOS[k].dia === d) || uno(lados);
    if (d < DIA_PICO) return pon(primero, Math.floor(n * .4), largo(primero));
    const a = Math.floor(n * .4), b = Math.floor(n * .7), centro = d === EVENTOS.cena.dia || (d > DIA_PICO && r() < .5) ? 'cena' : 'pico';
    pon(primero, 1, Math.min(largo(primero), a - 2)); pon(centro, a, b - a);
    if (d === DIA_PICO || this.roboEn !== null) return;
    const resto = lados.filter(k => k !== primero && !(EVENTOS[k].duro && EVENTOS[primero].duro));
    if (resto.length) { const k = uno(resto); pon(k, b + 1, largo(k)); }
  }
  ajustaPorEvento(c, k, cola, platos) {
    const r = this.azar, cara = x => { // que no salgan dos iguales seguidos
      const i = cola.indexOf(c), otro = cola.find((y, h) => y !== c && Math.abs(h - i) < 3 && y.cara === x); if (otro) otro.cara = c.cara; c.cara = x;
    };
    const pac = (l, f) => { c.lineas = l; c.max = c.p = (this.cfg.pac + 8 * (l.reduce((s, x) => s + x.n, 0) - 1)) * f * this.bonoPac; };
    if (k === 'metro') pac([{ ...c.lineas[0], n: Math.min(2, c.lineas[0].n) }], 1);
    else if (k === 'lluvia') { c.llevar = true; pac(c.lineas, 1); }
    else if (k === 'cena') c.bono = 1.25;
    else if (k === 'oficina') {
      const total = Math.min(LUGARES_TABLA, this.cfg.max + 2), x = platos[Math.floor(r() * platos.length)], y = platos.filter(p => p !== x)[Math.floor(r() * (platos.length - 1))];
      c.llevar = this.dia >= DIA_LLEVAR; c.bono = 1.35; cara(5);
      pac([{ plato: x, n: Math.ceil(total / 2), tops: [...this.tops] }, { plato: y, n: Math.floor(total / 2), tops: this.topsAlAzar() }], 1.6);
    } else if (k === 'siempre') {
      c.llevar = false; c.siempre = true; cara(2);
      pac([{ plato: LO_DE_SIEMPRE.plato, n: LO_DE_SIEMPRE.n, tops: this.tops.filter(t => t !== LO_DE_SIEMPRE.sin) }], 1.15);
    }
  }
  topsAlAzar() {
    const r = this.azar, t = this.tops;
    if (r() > this.cfg.mod) return [...t];
    const x = r();
    if (x < .12) return [];
    if (x < .25 && t.length > 3) return t.filter(k => k !== 'verde' && k !== 'roja');
    if (x < .4 && t.length > 3) return t.filter(k => k !== 'cebolla' && k !== 'cilantro');
    const fuera = t[Math.floor(r() * t.length)];
    return t.filter(k => k !== fuera);
  }
  cuenta(c) { return Math.round(c.lineas.reduce((s, l) => s + l.n * MENU[l.plato].precio, 0) * (c.llevar ? 1.15 : 1) * (c.bono || 1)); }
  cliente(id) { return this.clientes.find(c => c && c.id === id) || null; }
  elegir(id) { if (this.cliente(id)) { this.elegido = id; this.avisa('elige'); } }

  // Compara la tabla con el pedido. Devuelve cuántos hay de cada renglón y qué platillos se usan.
  avance(c) {
    const usados = new Set();
    const hay = c.lineas.map(l => {
      const f = firma({ ...MENU[l.plato], tops: l.tops }); let n = 0;
      for (const x of this.tabla) if (x && n < l.n && !usados.has(x.id) && this.terminado(x) && firma(x) === f) { n++; usados.add(x.id); }
      return n;
    });
    return { hay, usados, completo: hay.every((n, i) => n === c.lineas[i].n) };
  }
  terminado(x) { return !x.cerrada && !x.queso; } // queso = quesadilla todavía sin doblar

  // ---------- Reloj ----------
  tic(dt) {
    if (this.fin) return;
    if (this.robo) return this.ticRobo(dt); // todo lo demás queda en pausa
    this.t += dt; this.ticPoder(dt);
    this.comal.forEach((x, i) => {
      if (!x) return;
      const antes = this.estadoComal(x);
      const doble = antes === 'crudo' && this.activo('turbo') && !CARNES.includes(x.que);
      if (!(this.sinQuemar && antes === 'listo')) x.t += dt * (doble ? 2 : 1);
      const ahora = this.estadoComal(x);
      if (ahora !== antes) { if (ahora === 'quemado') this.quemados++; this.avisa(ahora === 'quemado' ? 'quemado' : ahora, { i }); }
    });
    if (this.abiertos.includes('pastor')) {
      const tope = this.topeTrompo();
      if (this.trompo < tope && (this.trompoT += dt) >= this.trompoSeg) { this.trompoT = 0; this.trompo++; this.avisa('trompo'); }
    }
    for (const k in this.pend) if ((this.pend[k] -= dt) <= 0) { delete this.pend[k]; this.stock[k] = this.cap[k]; this.avisa('surtido', { k }); }
    this.clientes.forEach((c, i) => {
      if (!c) return;
      if (c.estado === 'empacando') { if ((c.bolsa -= dt) <= 0) { c.estado = 'empacado'; this.avisa('empacado', { c }); } return; }
      if (this.congelar) return;
      c.p -= dt * (c.estado === 'empacado' ? .4 : 1);
      if (c.p <= 0) {
        this.clientes[i] = null; this.perdidos++; this.racha = 0;
        this.avisa('perdido', { c, i }); this.reelegir(c);
        if (this.perdidos >= this.limite) this.terminar(false, 'clientes');
      }
    });
    if (this.fin) return;
    if (this.cola.length && !this.sinLlegadas) {
      const sig = this.cola[0], libre = this.clientes.indexOf(null), nadie = this.clientes.every(c => !c), avisado = sig.evId && this.anuncio === sig.evId;
      this.espera -= dt;
      if (nadie && !avisado && this.espera > 1.5) this.espera = 1.5; // sin tiempos muertos
      const nuevo = sig.evId && !avisado && !(this.evento && this.evento.id === sig.evId);
      if (nuevo && this.espera <= 5) { // primero se anuncia y luego empieza
        this.anuncio = sig.evId; this.espera = Math.max(this.espera, 4); this.avisa('evento', { k: sig.ev, fase: 'anuncio' });
      } else if (this.espera <= 0 && libre >= 0) {
        const c = this.cola.shift(); this.clientes[libre] = c; this.llegaron++;
        if (c.evId && !(this.evento && this.evento.id === c.evId)) { this.acabaEvento(); this.evento = { k: c.ev, id: c.evId }; this.anuncio = null; this.avisa('evento', { k: c.ev, fase: 'empieza' }); }
        this.espera = this.intervalo(c, this.cola[0]);
        this.avisa('llega', { c, i: libre });
        if (!this.elegido) this.elegido = c.id;
      }
    }
    const e = this.evento; if (e && ![...this.cola, ...this.clientes].some(c => c && c.evId === e.id)) this.acabaEvento();
    if (this.roboEn !== null && this.llegaron >= this.roboEn && !this.evento && !this.anuncio && this.cola.length && this.ganado() >= 60) this.empiezaRobo();
    if (!this.cola.length && this.clientes.every(c => !c)) this.terminar(this.ventas >= this.meta, 'ventas');
  }
  intervalo(c, sig) {
    const cada = this.cfg.cada; if (!sig) return cada;
    if (sig.ev === 'metro' && c.ev === 'metro') return 3;
    if (c.ev === 'metro' || c.ev === 'oficina') return cada * 1.4; // respiro después del apuro
    return cada * (sig.ev === 'pico' ? .6 : sig.ev === 'cena' ? .65 : 1);
  }
  acabaEvento() { if (!this.evento) return; const k = this.evento.k; this.evento = null; this.avisa('evento', { k, fase: 'termina' }); }
  ganado() { return Math.max(0, this.ventas + this.propinas - Math.round(this.gastos)); }

  // ---------- Poderes ----------
  activo(k) { return !!this.poder && this.poder.k === k; }
  // Un solo lugar decide si se puede usar; la interfaz lo consulta para pintar el botón
  estadoPoder(k) {
    const p = PODERES[k];
    if (this.activo(k)) return 'activo';
    if ((this.usos[k] || 0) >= MAX_USOS) return 'agotado';
    if (this.recarga[k] > 0) return 'recarga';
    if (this.carga < p.costo) return 'carga';
    return this.poder ? 'espera' : 'listo';
  }
  usarPoder(k) {
    if (this.fin || this.robo || !this.poderes.includes(k)) return false;
    const p = PODERES[k], e = this.estadoPoder(k);
    if (e === 'activo') return this.no('Ese poder ya está activo.');
    if (e === 'agotado') return this.no(`${p.c}: ya lo usaste ${MAX_USOS} veces hoy.`);
    if (e === 'recarga') return this.no(`${p.c}: faltan ${Math.ceil(this.recarga[k])} segundos.`);
    if (e === 'carga') return this.no('Falta carga. Entrega pedidos correctos y seguidos.');
    if (e === 'espera') return this.no('Solo un poder a la vez.');
    const esperan = this.clientes.filter(c => c && c.p < c.max * .95);
    if (k === 'jefe' && !esperan.length) return this.no('Todos están contentos: guárdalo para después.');
    if (k === 'paro' && !this.finito) return this.no('Hoy tienes ingredientes de sobra.');
    if (k === 'pastor' && !this.abiertos.includes('pastor')) return this.no('Hoy no hay trompo.');
    this.carga -= p.costo; this.usos[k] = (this.usos[k] || 0) + 1;
    if (p.dura) this.poder = { k, t: p.dura, usos: p.usos || 0, pausa: 0 };
    else this.recarga[k] = p.recarga;
    if (k === 'jefe') esperan.forEach(c => { c.p = Math.min(c.max, c.p + c.max * p.sube); });
    this.avisa('poder', { k }); return true;
  }
  ticPoder(dt) {
    for (const k in this.recarga) this.recarga[k] = Math.max(0, this.recarga[k] - dt);
    const p = this.poder; if (!p) return;
    p.t -= dt; p.pausa -= dt;
    if (p.k === 'pastor') this.trompo = this.topeTrompo();
    else if (p.k === 'paro') {
      const falta = this.abiertos.filter(x => !(x in this.pend) && this.stock[x] <= this.cap[x] * .6);
      if (falta.length) this.surte(falta, PODERES.paro.llega);
    } else if (p.k === 'manos' && p.pausa <= 0 && this.armaTaco()) { p.pausa = .4; p.usos--; this.avisa('manos', { quedan: p.usos }); }
    if (p.t <= 0 || (p.k === 'manos' && p.usos <= 0)) { this.poder = null; this.recarga[p.k] = PODERES[p.k].recarga; this.avisa('poderFin', { k: p.k }); }
  }
  // Manos de taquero: termina un taco de la tabla que alguien esté esperando. Gasta ingredientes como siempre.
  armaTaco() {
    const cs = this.clientes.filter(c => c && c.estado === 'espera').sort((a, b) => (b.id === this.elegido) - (a.id === this.elegido) || a.p - b.p);
    const ocupados = new Set(cs.flatMap(c => [...this.avance(c).usados]));
    for (const c of cs) {
      const { hay } = this.avance(c);
      for (const [i, l] of c.lineas.entries()) {
        const m = MENU[l.plato]; if (m.base !== 'taco' || hay[i] >= l.n) continue;
        const x = this.tabla.filter(y => y && y.base === 'taco' && !y.queso && !ocupados.has(y.id) && y.rell.every(k => m.rell.includes(k)) && y.tops.every(k => l.tops.includes(k)))
          .sort((a, b) => b.rell.length + b.tops.length - a.rell.length - a.tops.length)[0];
        if (!x) continue;
        const carnes = m.rell.filter(k => !x.rell.includes(k)), tops = l.tops.filter(k => !x.tops.includes(k));
        const monton = k => this.comal.findIndex(y => y && y.que === k && this.estadoComal(y) === 'listo');
        if (!tops.every(k => this.hay(k)) || !carnes.every(k => k === 'pastor' ? this.trompo >= 1 && this.hay('pastor') : monton(k) >= 0)) continue;
        for (const k of carnes) {
          if (k === 'pastor') { this.trompo--; this.usar('pastor'); } else { const h = monton(k); if (--this.comal[h].porc <= 0) this.comal[h] = null; }
          x.rell.push(k);
        }
        tops.forEach(k => { x.tops.push(k); this.usar(k); });
        return true;
      }
    }
    return false;
  }
  // Tortilla turbo: además del complemento tocado, pone el siguiente que pide el cliente elegido
  siguienteTop(x) {
    const c = this.cliente(this.elegido); if (!c || c.estado !== 'espera') return null;
    const l = c.lineas.find(y => MENU[y.plato].base === x.base && MENU[y.plato].rell.every(k => x.rell.includes(k)) && x.rell.every(k => MENU[y.plato].rell.includes(k)) && x.tops.every(k => y.tops.includes(k)) && x.tops.length < y.tops.length);
    return l ? l.tops.find(k => !x.tops.includes(k) && this.hay(k)) || null : null;
  }

  // ---------- “Ya te la sabes, carnal” ----------
  empiezaRobo() {
    const a = .3 + this.azar() * (.4 - ROBO.zona / 2);
    this.roboEn = null; this.robo = { fase: 'alerta', t: 0, pos: 0, zona: [a, a + ROBO.zona], gano: null, perdida: 0 }; this.avisa('robo', { fase: 'alerta' });
  }
  faseRobo(f) { this.robo.fase = f; this.robo.t = 0; this.avisa('robo', { fase: f }); }
  ticRobo(dt) {
    const x = this.robo; x.t += dt;
    if (x.fase === 'alerta' && x.t >= ROBO.alerta) this.faseRobo('explica'); // espera a que el jugador diga “listo”
    else if (x.fase === 'juego') {
      const v = x.t / ROBO.cruce; x.pos = v % 2 < 1 ? v % 1 : 1 - v % 1;
      if (v >= ROBO.cruces) this.resuelveRobo(false);
    } else if (x.fase === 'final' && x.t >= ROBO.final) this.faseRobo('prep');
    else if (x.fase === 'prep' && x.t >= ROBO.prep) { this.robo = null; this.avisa('robo', { fase: 'fin' }); }
  }
  roboListo() { if (this.robo && this.robo.fase === 'explica') this.faseRobo('juego'); }
  roboAlerta() { const x = this.robo; if (x && x.fase === 'juego') this.resuelveRobo(x.pos >= x.zona[0] && x.pos <= x.zona[1]); }
  resuelveRobo(gano) {
    const x = this.robo; x.gano = gano;
    if (!gano) this.robado = x.perdida = Math.floor(this.ganado() * MEJORAS.caja.valor[this.mejoras.caja]);
    this.faseRobo('final');
  }

  terminar(gano, motivo) {
    this.fin = { gano, motivo };
    const estrellas = gano ? 1 + (this.perdidos === 0) + (this.errores === 0 && this.quemados <= 2) : 0;
    const neto = Math.max(0, this.ganado() - this.robado);
    this.fin = { gano, motivo, estrellas, neto, premio: gano ? neto : Math.round(neto / 2) };
    this.avisa('fin', this.fin);
  }
  topeTrompo() { return Math.min(this.trompoMax, this.finito ? this.stock.pastor : 99); }
  estadoComal(x) {
    const c = COCCION[x.que], v = c.ventana * this.fVentana;
    return x.t < c.listo ? 'crudo' : x.t < c.listo + v ? 'listo' : 'quemado';
  }
  // 0..1 cocción y 0..1 riesgo de quemarse
  progreso(x) {
    const c = COCCION[x.que];
    return { coc: Math.min(1, x.t / c.listo), quema: Math.max(0, Math.min(1, (x.t - c.listo) / (c.ventana * this.fVentana))) };
  }

  // ---------- Ingredientes ----------
  hay(k) { return !this.finito || this.stock[k] > 0; }
  usar(k, n = 1) { if (this.finito) { this.stock[k] = Math.max(0, this.stock[k] - n); if (k === 'pastor') this.trompo = Math.min(this.trompo, this.stock.pastor); } }
  no(msg) { this.avisa('no', { msg }); return false; }
  reponer(k) {
    if (!this.finito) return this.no('Hoy tienes ingredientes de sobra.');
    const lista = (k ? [k] : this.abiertos).filter(x => !(x in this.pend) && this.stock[x] <= this.cap[x] / 2);
    if (!lista.length) return this.no(Object.keys(this.pend).length ? 'El mandado ya viene en camino.' : 'Todavía hay suficiente de todo.');
    this.surte(lista, T_REPONER); return true;
  }
  surte(lista, seg) {
    let costo = 0;
    for (const x of lista) { costo += (this.cap[x] - this.stock[x]) * INSUMO[x].costo; this.pend[x] = seg; }
    this.gastos += costo; this.avisa('repone', { costo: Math.round(costo), lista, solo: this.activo('paro') });
  }
  vacio(k) {
    if (k in this.pend) return this.no(`${NOMBRE[k]}: ya viene en camino.`);
    this.reponer(k); return false;
  }

  // Un solo gesto por ingrediente: lo que va al comal va al comal; lo demás cae en lo elegido de la tabla.
  tocarInsumo(k, destino) {
    if (this.fin || this.bloqueado()) return false;
    if (k === 'pastor') return this.cortarPastor(destino);
    if (!this.hay(k)) return this.vacio(k);
    if (k === 'tortilla' || k === 'gordita' || CARNES.includes(k)) {
      const i = this.comal.indexOf(null);
      if (i < 0) return this.no('El comal está lleno.');
      this.usar(k);
      this.comal[i] = { id: this.nid++, que: k, t: 0, porc: CARNES.includes(k) ? PORCIONES : 0, rell: [], tops: [] };
      this.avisa('alComal', { i, k }); return true;
    }
    return k === 'queso' ? this.ponerQueso(destino) : this.ponerTop(k, destino);
  }
  bloqueado() { return !!this.robo && this.robo.fase !== 'prep'; }
  objetivos(destino) { return this.tabla.filter(x => x && (destino ? x.id === destino : this.sel.has(x.id))); }
  sinObjetivo() {
    if (this.tabla.every(x => !x)) return this.no('Primero pasa una tortilla caliente a la tabla.');
    return this.no('Toca un platillo de la tabla para elegirlo.');
  }
  ponerQueso(destino) {
    const o = this.objetivos(destino); if (!o.length) return this.sinObjetivo();
    let v = o.filter(x => x.base === 'taco' && !x.queso);
    if (!v.length) return this.no('El queso va sobre una tortilla abierta.');
    if (this.finito) v = v.slice(0, this.stock.queso);
    this.guardar(); v.forEach(x => { x.queso = true; }); this.usar('queso', v.length);
    this.avisa('agrega', { k: 'queso', ids: v.map(x => x.id) }); return true;
  }
  ponerTop(k, destino) {
    const o = this.objetivos(destino); if (!o.length) return this.sinObjetivo();
    const a = o.filter(x => !x.cerrada); if (!a.length) return this.no('Toca la gordita para abrirla.');
    let v = a.filter(x => !x.tops.includes(k));
    this.guardar();
    const extra = () => { if (this.activo('turbo')) a.forEach(x => { const t = this.siguienteTop(x); if (t) { x.tops.push(t); this.usar(t); } }); };
    if (!v.length && this.activo('turbo')) { extra(); this.avisa('agrega', { k, ids: a.map(x => x.id) }); return true; } // en turbo tocar de más no quita nada
    if (!v.length) { a.forEach(x => { x.tops = x.tops.filter(t => t !== k); }); this.avisa('quita', { k }); return true; }
    if (this.finito) v = v.slice(0, this.stock[k]);
    v.forEach(x => x.tops.push(k)); this.usar(k, v.length); extra();
    this.avisa('agrega', { k, ids: v.map(x => x.id) }); return true;
  }
  // Devuelve cuántas porciones de relleno se usaron
  rellenar(k, max, destino) {
    const o = this.objetivos(destino); if (!o.length) { this.sinObjetivo(); return 0; }
    const a = o.filter(x => !x.cerrada && x.base !== 'quesadilla');
    if (!a.length) { this.no(o[0].cerrada ? 'Toca la gordita para abrirla.' : 'La quesadilla ya está cerrada.'); return 0; }
    const v = a.filter(x => !x.rell.includes(k) && x.rell.length < 2).slice(0, max);
    if (!v.length) { this.no('Ya tiene su carne. Usa “Deshacer” si te equivocaste.'); return 0; }
    this.guardar(); v.forEach(x => { x.rell.push(k); });
    this.avisa('agrega', { k, ids: v.map(x => x.id) }); return v.length;
  }
  cortarPastor(destino) {
    if (this.finito && this.stock.pastor <= 0) return this.vacio('pastor');
    if (this.trompo < 1) return this.no('Espera a que se dore el trompo.');
    const n = this.rellenar('pastor', this.trompo, destino); if (!n) return false;
    this.trompo -= n; this.usar('pastor', n); if (this.activo('pastor')) this.trompo = this.topeTrompo(); this.avisa('corte'); return true;
  }

  // ---------- Comal ----------
  tocarComal(i, destino) {
    const x = this.comal[i]; if (!x || this.fin || this.bloqueado()) return false;
    const e = this.estadoComal(x);
    if (e === 'quemado') { this.comal[i] = null; this.avisa('raspa', { i }); return true; }
    if (e === 'crudo') return this.no(x.que === 'quesadilla' ? 'Falta que se derrita el queso.' : 'Todavía le falta.');
    if (CARNES.includes(x.que)) {
      const n = this.rellenar(x.que, x.porc, destino); if (!n) return false;
      if ((x.porc -= n) <= 0) this.comal[i] = null;
      this.avisa('comal'); return true;
    }
    const base = x.que === 'tortilla' ? 'taco' : x.que;
    if (!this.aTabla({ id: this.nid++, base, rell: x.rell, tops: x.tops, queso: false, cerrada: base === 'gordita' })) return false;
    this.comal[i] = null; this.avisa('aTabla'); return true;
  }
  tirarComal(i) { if (this.comal[i]) { this.comal[i] = null; this.avisa('tira'); } }

  // ---------- Tabla ----------
  aTabla(x) {
    const i = this.tabla.indexOf(null); if (i < 0) return this.no('La tabla está llena. Entrega o tira algo.');
    // Si lo elegido es idéntico, se suma al grupo; si no, el nuevo queda elegido solo.
    const igual = y => firma(y) === firma(x) && y.queso === x.queso && y.cerrada === x.cerrada;
    const s = this.objetivos(); if (!s.every(igual)) this.sel.clear();
    this.tabla[i] = x; this.sel.add(x.id); return true;
  }
  tocarTabla(id) {
    const i = this.tabla.findIndex(x => x && x.id === id); if (i < 0) return false;
    const x = this.tabla[i];
    if (x.cerrada) {
      x.cerrada = false;
      const s = this.objetivos().filter(y => y.id !== id);
      if (!s.every(y => y.base === 'gordita' && !y.cerrada && firma(y) === firma(x))) this.sel.clear();
      this.sel.add(id); this.avisa('abre', { id }); return true;
    }
    if (x.queso) return this.doblar(id);
    if (this.sel.has(id)) this.sel.delete(id); else this.sel.add(id);
    this.avisa('sel'); return true;
  }
  doblar(id) {
    const i = this.tabla.findIndex(x => x && x.id === id), x = this.tabla[i];
    if (!x || !x.queso) return false;
    const h = this.comal.indexOf(null); if (h < 0) return this.no('Haz lugar en el comal para la quesadilla.');
    this.tabla[i] = null; this.sel.delete(id);
    this.comal[h] = { id: this.nid++, que: 'quesadilla', t: 0, porc: 0, rell: x.rell, tops: x.tops };
    this.avisa('dobla', { i: h }); return true;
  }
  guardar() {
    this.historia.push(this.tabla.filter(Boolean).map(x => ({ id: x.id, rell: [...x.rell], tops: [...x.tops], queso: x.queso })));
    if (this.historia.length > 20) this.historia.shift();
  }
  deshacer() {
    while (this.historia.length) {
      const h = this.historia.pop(); let cambio = false;
      for (const v of h) {
        const x = this.tabla.find(y => y && y.id === v.id);
        if (x && (firma(x) !== firma({ ...x, ...v }) || x.queso !== v.queso)) { Object.assign(x, { rell: v.rell, tops: v.tops, queso: v.queso }); cambio = true; }
      }
      if (cambio) { this.avisa('deshace'); return true; }
    }
    return this.no('No hay nada que deshacer.');
  }
  tirar(id) {
    const v = this.objetivos(id); if (!v.length) return this.no('Elige en la tabla lo que quieres tirar.');
    v.forEach(x => { this.tabla[this.tabla.indexOf(x)] = null; this.sel.delete(x.id); });
    this.avisa('tira'); return true;
  }

  // ---------- Entrega y cobro ----------
  entregar(id = this.elegido) {
    const c = this.cliente(id); if (this.bloqueado()) return false; if (!c || this.fin) return this.no('Elige a un cliente.');
    this.elegido = id;
    if (c.estado === 'empacando') return this.no('Se está empacando…');
    if (c.estado === 'espera') {
      const a = this.avance(c);
      if (!a.completo) {
        if (!a.usados.size && this.tabla.every(x => !x)) return this.no('Todavía no hay nada en la tabla.');
        c.errores++; this.errores++; this.racha = 0; c.p = Math.max(3, c.p - c.max * .1);
        const f = c.lineas.findIndex((l, i) => a.hay[i] < l.n), l = c.lineas[f];
        this.avisa('mal', { c, msg: `Así no es. Falta: ${textoLinea({ ...l, n: l.n - a.hay[f] })}, ${textoTops(l.tops, this.tops)}` });
        return false;
      }
      this.tabla = this.tabla.map(x => x && a.usados.has(x.id) ? null : x); a.usados.forEach(u => this.sel.delete(u));
      if (c.llevar) { c.estado = 'empacando'; c.bolsa = 1.6; this.avisa('empaca', { c }); return true; }
    }
    const i = this.clientes.indexOf(c), venta = this.cuenta(c), rapido = c.p / c.max;
    this.racha = c.errores ? 0 : this.racha + 1;
    const picosa = this.activo('salsa') && !c.errores;
    if (!c.errores && this.poderes.length) this.carga = Math.min(CARGA.max, this.carga + CARGA.pedido + CARGA.combo * Math.min(CARGA.topeCombo, this.racha - 1));
    const propina = Math.round(venta * (.04 + .26 * rapido) * (c.errores ? .35 : 1) * (c.siempre ? 1.3 : 1) * (picosa ? PODERES.salsa.propina : 1) * this.bonoPropina) + Math.min(5, Math.max(0, this.racha - 1)) * 2;
    this.clientes[i] = null; this.ventas += venta; this.propinas += propina; this.atendidos++;
    if (!c.errores) this.perfectos++;
    this.avisa('cobro', { c, i, venta, propina, rapido, racha: this.racha, picosa }); this.reelegir(c);
    return true;
  }
  reelegir(c) {
    if (this.elegido !== c.id) return;
    const s = this.clientes.filter(Boolean).sort((a, b) => a.p - b.p)[0];
    this.elegido = s ? s.id : null;
  }
}
if (typeof module !== 'undefined') module.exports = { Jornada, firma, textoLinea, textoTops };
