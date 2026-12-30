// ¡Sale con todo! — Interfaz: pantallas, controles táctiles, tutorial, tienda y guardado.
'use strict';
{
const $ = id => document.getElementById(id), pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
const CLAVE = 'sale-con-todo.v1';
const nuevo = () => ({ dia: 1, dinero: 0, mejoras: { comal: 0, trompo: 0, recipientes: 0, deco: [] }, estrellas: {}, tutorial: false, vE: .8, vM: .7 });
let P = nuevo();
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) P = { ...P, ...g, mejoras: { ...P.mejoras, ...g.mejoras } }; if (g && g.efectos === false) P.vE = 0; if (g && g.musica === false) P.vM = 0; delete P.efectos; delete P.musica; } catch (e) { /* sin almacenamiento: se juega igual */ }
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch (e) { /* nada */ } };
Sonido.efectos = P.vE; Sonido.musica = P.vM; Sonido.quiere = 'menu';

let ultimo = 0, j = null, pausado = true, diaSel = P.dia, guia = null, previo = 0, sucio = true;
const reducido = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Navegación ----------
function pantalla(id) { document.querySelectorAll('.pantalla').forEach(p => p.classList.toggle('activa', p.id === id)); }
function hoja(html) { $('hoja').innerHTML = html; $('capa').classList.add('ve'); $('hoja').scrollTop = 0; }
function cierra() { $('capa').classList.remove('ve'); }
const boton = (b, t, pri) => `<button class="hoja-b ${pri ? 'pri' : ''}" data-b="${b}">${t}</button>`;
const estrellitas = n => `<span class="est" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => svg('<path d="M32 4l8.5 18 19.5 2.5-14.5 13.5 4 19.500L32 48l-17.5 9.5 4-19.500L4 24.5 23.5 22z" fill="currentColor"/>', '0 0 64 64', i > n ? 'no' : '')).join('')}</span>`;

// Telón de toldo entre pantallas
let bajando = false;
function telon(f) {
  if (bajando) return; if (reducido) return f();
  bajando = true; $('telon').className = 'baja'; Sonido.toca('telon');
  setTimeout(f, 330); setTimeout(() => { $('telon').className = ''; bajando = false; }, 760);
}
function inicio() {
  j = null; pausado = true; cierra(); pantalla('inicio'); Sonido.atenua(false); Sonido.pon('menu'); Sonido.chispas(0); pintaDia();
}
function pintaDia() {
  const e = P.estrellas[diaSel] || 0;
  $('diaElegido').innerHTML = `<b>Día ${diaSel}</b><span>${configDia(diaSel).titulo}</span>${estrellitas(e)}`; $('mDinero').textContent = pesos(P.dinero);
  document.querySelector('[data-b=diaMenos]').disabled = diaSel <= 1; document.querySelector('[data-b=diaMas]').disabled = diaSel >= P.dia;
}
function jornadas() {
  const n = Math.max(DIAS.length, P.dia);
  hoja(`<h2>Jornadas</h2><p>Llevas ${Object.values(P.estrellas).reduce((a, b) => a + b, 0)} estrellas. Repite un día para mejorar tu marca.</p><div class="dias">` + Array.from({ length: n }, (_, i) => i + 1).map(d => `<button data-b="irDia:${d}" class="${d === diaSel ? 'on' : ''}" ${d > P.dia ? 'disabled' : ''} aria-label="Día ${d}: ${configDia(d).titulo}">${d > P.dia ? ICONO.candado() : `<b>${d}</b>${estrellitas(P.estrellas[d] || 0)}`}</button>`).join('') + `</div><div class="acc">${boton('inicio', 'Volver')}</div>`);
}
function presentar() {
  const nov = NOVEDADES[diaSel] || [], prueba = new Jornada(diaSel, P.mejoras);
  j = null; pausado = true; siguiente = prueba; Sonido.atenua(false); if (Sonido.quiere !== 'menu') Sonido.pon('menu');
  hoja(`<h2>Día ${diaSel}: ${prueba.cfg.titulo}</h2><p>Vende <b>${pesos(prueba.meta)}</b> y no dejes que se vayan <b>${prueba.limite} clientes</b>. Hoy llegan ${prueba.total}.</p>` +
    nov.map(n => `<div class="nov">${(ICONO['m_' + n.i] || ICONO[n.i])()}<div><h3>${n.t}</h3><ol class="${n.p.length < 2 ? 'u' : ''}">${n.p.map(x => `<li>${x}</li>`).join('')}</ol></div></div>`).join('') +
    `<div class="acc">${boton('empezar', '¡A darle!', 1)}${boton('inicio', 'Volver')}</div>`);
}
let siguiente = null;
function empezar() { telon(abrePuesto); }
function abrePuesto() {
  if (!siguiente) return; j = siguiente; siguiente = null; j.avisa = suceso; cierra(); pantalla('juego');
  $('calle').innerHTML = `<svg viewBox="0 0 400 290" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${fondoJuego(P.mejoras.deco)}</svg><svg viewBox="0 0 400 290" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${frenteJuego(P.mejoras.deco)}</svg>`;
  $('fx').innerHTML = ''; $('aviso').className = ''; $('escena').classList.remove('pico');
  arma(); pausado = false; guia = null; $('globo').classList.remove('ve');
  if (diaSel === 1 && !P.tutorial) iniciaGuia();
  Sonido.pon('partida'); sucio = true; const [x, y] = centro($('escena')); if (!guia) brota('dia', x, y, `Día ${j.dia}<small>¡A darle!</small>`, 1500);
}
function pausa() {
  if (!j || j.fin || pausado) return; pausado = true; Sonido.atenua(true); Sonido.chispas(0); hojaPausa();
}
function hojaPausa() {
  hoja(`<h2>Pausa</h2><p>Día ${j.dia}. Llevas ${pesos(j.ventas)} de ${pesos(j.meta)}.</p>
  ${volumenes()}
  <div class="acc">${boton('seguir', 'Seguir', 1)}${boton('ayuda', 'Recetario')}${boton('reiniciar', 'Reiniciar el día')}${boton('inicio', 'Salir al inicio')}</div>`);
}
const volumenes = () => [['vM', 'Música'], ['vE', 'Efectos']].map(([k, t]) => `<label class="vol"><span>${t}</span><input type="range" id="${k}" min="0" max="1" step=".05" value="${P[k]}"></label>`).join('');
$('hoja').addEventListener('input', e => { const k = e.target.id; if (k !== 'vM' && k !== 'vE') return; P[k] = +e.target.value; Sonido.musica = P.vM; Sonido.efectos = P.vE; Sonido.volumen(); guarda(); });
$('hoja').addEventListener('change', e => { if (e.target.id === 'vE') Sonido.toca('cobro'); });
function ajustes() { hoja(`<h2>Ajustes</h2>${volumenes()}<div class="acc">${boton('inicio', 'Listo', 1)}${boton('repiteTutorial', 'Repetir el tutorial')}${boton('borrar', 'Borrar mi progreso')}</div><p class="cred">Música original con instrumentos FluidR3 de Frank Wen (licencia MIT).</p>`); }
function seguir() { cierra(); pausado = false; previo = 0; Sonido.atenua(false); }

function resultados(f) {
  pausado = true; Sonido.chispas(0); Sonido.remate(f.gano ? 'gana' : 'pierde');
  if (f.gano) for (let i = 0; i < f.estrellas; i++) setTimeout(() => Sonido.toca('estrella'), 350 + i * 300);
  P.dinero += f.premio;
  if (f.gano) { P.estrellas[j.dia] = Math.max(P.estrellas[j.dia] || 0, f.estrellas); P.dia = Math.max(P.dia, j.dia + 1); diaSel = j.dia + 1; }
  guarda();
  const okV = j.ventas >= j.meta, okC = j.perdidos < j.limite;
  const por = f.gano ? `Vendiste lo suficiente y conservaste a tu clientela.` : !okC ? `Se fueron ${j.perdidos} clientes sin comer y ese era el límite.` : `Te faltaron ${pesos(j.meta - j.ventas)} para llegar a la meta de ventas.`;
  const tip = f.gano ? '' : !okC ? 'Atiende primero a quien tenga la barra en rojo.' : j.quemados > 4 ? 'Se te quemaron muchas cosas: pon al comal solo lo que vas a usar.' : 'Deja un montón de carne listo antes de que lleguen los pedidos.';
  hoja(`<h2>${f.gano ? '¡Jornada lograda!' : 'Hoy no se logró'}</h2>
  ${f.gano ? '<div class="heroe"><img src="img/taquero.webp" alt=""></div>' : `<div class="heroe mal" data-animo="0">${persona(ultimo)}</div>`}
  ${f.gano ? `<div class="estG">${[1, 2, 3].map(i => `<span class="${i > f.estrellas ? 'no' : ''}">${ICONO.estrella()}</span>`).join('')}</div>` : ''}
  <p>${por} ${tip}</p>
  <div class="cond">${ICONO[okV ? 'si' : 'mal']()}<span>Meta de ventas</span><b>${pesos(j.ventas)} de ${pesos(j.meta)}</b></div>
  <div class="cond">${ICONO[okC ? 'si' : 'mal']()}<span>Clientes perdidos</span><b>${j.perdidos} (límite ${j.limite})</b></div>
  ${f.gano && f.estrellas < 3 ? `<p style="font-size:15px">Para más estrellas: ${[j.perdidos ? 'que no se vaya nadie' : '', j.errores || j.quemados > 2 ? 'sin entregas equivocadas y máximo dos quemados' : ''].filter(Boolean).join('; ')}.</p>` : ''}
  <div class="cta"><div><span>Ventas</span><span>${pesos(j.ventas)}</span></div><div><span>Propinas</span><span>${pesos(j.propinas)}</span></div>${j.gastos ? `<div><span>Ingredientes repuestos</span><span>−${pesos(j.gastos)}</span></div>` : ''}${f.gano ? '' : `<div><span>Jornada sin meta: te quedas la mitad</span><span>−${pesos(f.neto - f.premio)}</span></div>`}<div class="tot"><span>Ganaste</span><span>${pesos(f.premio)}</span></div></div>
  <div class="acc">${f.gano ? boton('jugar', 'Siguiente día', 1) : boton('jugar', 'Intentar de nuevo', 1)}${boton('tienda', 'Mejorar el puesto')}${boton('inicio', 'Inicio')}</div>`);
}

function tienda() {
  const abierto = d => P.dia >= d;
  const m = Object.entries(MEJORAS).map(([k, x]) => {
    const n = P.mejoras[k], pr = x.precios[n], ico = k === 'trompo' ? svg(dibujaTrompo(n), '0 0 120 140') : k === 'comal' ? svg(`<ellipse cx="32" cy="38" rx="30" ry="18" fill="#7e8b8e"/><ellipse cx="32" cy="35" rx="30" ry="18" fill="#3a4144"/><g transform="translate(6 16) scale(.4)">${TORTILLA}</g><g transform="translate(31 20) scale(.45 .4)">${RELLENO.suadero(22, 16, 32)}</g>`) : ICONO.cebolla();
    return `<div class="mej">${ico}<div><h3>${x.n}</h3><p>${pr ? (n ? '' : 'Ahora: ' + x.efecto[n] + '. ') + 'Mejora a: ' + x.efecto[n + 1] : x.efecto[n]}.</p><div class="niv">${x.precios.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>${!pr ? '<button disabled>Al máximo</button>' : !abierto(x.dia) ? `<button disabled>Desde el día ${x.dia}</button>` : `<button data-b="compra:${k}" ${P.dinero < pr ? 'disabled' : ''}>${pesos(pr)}</button>`}</div>`;
  }).join('');
  const ID = { papel: svg(PAPEL(0, 68), '2 -8 66 50'), luces: svg(FOCOS(14, 1, 64, ['#e4117f', '#ff9a00', '#1fb5a8'], 24)), letrero: svg('<rect x="2" y="16" width="60" height="32" rx="7" fill="#22060f"/><rect x="5" y="19" width="54" height="26" rx="5" fill="none" stroke="#ff3d9a" stroke-width="2.5"/><text x="32" y="38" text-anchor="middle" font-family="Chango,Impact" font-size="15" fill="#ffe16b">24 h</text>'), bocina: svg('<rect x="14" y="3" width="36" height="58" rx="5" fill="#17171c"/><circle cx="32" cy="42" r="13" fill="#3a3a44"/><circle cx="32" cy="42" r="5" fill="#e4117f"/><circle cx="32" cy="16" r="8" fill="#3a3a44"/><circle cx="32" cy="16" r="3" fill="#ffd23f"/>'), altar: svg('<path d="M14 60V24Q32-6 50 24v36z" fill="#1f77d0"/><path d="M20 58V26q12-22 24 0v32z" fill="#ffe9a3"/><path d="M25 56q-3-26 7-32 10 6 7 32z" fill="#1fb5a8"/><circle cx="32" cy="29" r="5" fill="#b9784a"/><circle cx="17" cy="56" r="7" fill="#ff7a1f"/><circle cx="32" cy="58" r="7" fill="#ffcf33"/><circle cx="47" cy="56" r="7" fill="#e4117f"/>') };
  const d = Object.entries(DECO).map(([k, x]) => `<div class="mej">${ID[k]}<div><h3>${x.n}</h3><p>${x.efecto}.</p></div>${P.mejoras.deco.includes(k) ? '<button disabled>Ya es tuyo</button>' : `<button data-b="deco:${k}" ${P.dinero < x.precio ? 'disabled' : ''}>${pesos(x.precio)}</button>`}</div>`).join('');
  const y = $('hoja').scrollTop;
  hoja(`<h2>Mejora tu puesto</h2><div class="cartera">${ICONO.pesos()}${pesos(P.dinero)}</div><div style="height:8px"></div>${m}<h3 style="margin:14px 0 8px">Decoración</h3>${d}<div class="acc">${boton('jugar', `Jugar el día ${diaSel}`, 1)}${boton('inicio', 'Inicio')}</div>`);
  return y;
}
function compra(k, deco) {
  const pr = deco ? DECO[k].precio : MEJORAS[k].precios[P.mejoras[k]];
  if (!pr || P.dinero < pr || (deco && P.mejoras.deco.includes(k))) return;
  P.dinero -= pr; if (deco) P.mejoras.deco.push(k); else P.mejoras[k]++;
  guarda(); Sonido.toca('compra'); $('hoja').scrollTop = tienda();
}
function ayuda() {
  const f = (i, t, x) => `<div class="nov">${i}<div><h3>${t}</h3><p style="margin:2px 0 0">${x}</p></div></div>`;
  hoja(`<h2>Recetario</h2>
  ${f(ICONO.tortilla(), 'Al comal', 'Toca o arrastra tortillas, gorditas y carnes. Anillo amarillo: le falta. Verde: listo. Cuando se pinta de rojo, está por quemarse.')}
  ${f(dibujaPlato('suadero', []), 'A la tabla', 'Toca lo que ya esté listo. Lo que agregues cae en los platillos iluminados; toca uno para elegirlo o soltarlo.')}
  ${f(dibujaPlato('suadero', TOPS), 'Con todo', 'Lleva todos los complementos que tengas en la barra. Si dice “sin cebolla”, van todos menos ese.')}
  ${P.dia >= 5 ? f(dibujaPlato('quesadilla'), 'Quesadillas', 'Tortilla caliente, queso y, si la piden, carne. Tócala para doblarla y espera a que se derrita.') : ''}
  ${P.dia >= 7 ? f(dibujaPlato('gordita'), 'Gorditas', 'Calienta, pásala a la tabla, tócala para abrirla y rellénala.') : ''}
  ${f(ICONO.mal(), 'Si te equivocas', 'Usa Deshacer, toca otra vez un complemento para quitarlo, o tira el platillo. Una entrega equivocada baja la paciencia y la propina.')}
  ${f(ICONO.pesos(), 'Propinas', 'Suben si entregas rápido, sin errores y en racha.')}
  <div class="acc">${boton(j ? 'pausaHoja' : 'inicio', 'Volver', 1)}</div>`);
}

// ---------- Construcción y dibujo de la partida ----------
const cache = {};
function pon(id, html) { if (cache[id] !== html) { $(id).innerHTML = cache[id] = html; } }
function arma() {
  for (const k in cache) delete cache[k];
  $('bPausa').innerHTML = ICONO.pausa(); $('iDes').innerHTML = ICONO.deshacer(); $('iTir').innerHTML = ICONO.tirar();
  const b = k => `<button data-a="insumo:${k}" id="in-${k}" aria-label="${NOMBRE[k]}">${ICONO[k]()}${j.finito ? '<span class="st"><u></u></span>' : ''}<small>${k === 'longaniza' ? 'Longa' : k === 'chicharron' ? 'Prensado' : k === 'verde' ? 'Verde' : k === 'roja' ? 'Roja' : NOMBRE[k]}</small></button>`;
  $('crudos').innerHTML = ['tortilla', 'gordita', 'queso', ...CARNES].filter(k => j.abiertos.includes(k)).map(b).join('');
  $('tops').innerHTML = j.tops.map(b).join('') + (j.finito ? `<button data-a="reponer" id="reponer" class="chalan">${ICONO.chalan()}<small>Reponer</small></button>` : '');
  $('trompo').className = j.abiertos.includes('pastor') ? '' : 'cerrado';
  $('trompo').innerHTML = `<svg viewBox="0 0 120 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${dibujaTrompo(P.mejoras.trompo)}</svg><div class="pts" id="pts"></div>`;
}
function modsIcono(tops) {
  const falta = j.tops.filter(t => !tops.includes(t));
  const mini = (t, no) => `<i class="tx ${no ? 'no' : ''}">${ICONO[t]()}</i>`;
  if (!falta.length) return 'con todo'; if (!tops.length) return 'sin nada';
  return falta.length <= 2 ? falta.map(t => mini(t, 1)).join('') : 'solo ' + tops.map(t => mini(t)).join('');
}
// Con dos o tres renglones usamos nombres cortos para que todo quepa sin encoger la letra
const corto = (t, n) => n < 2 ? t : t.replace(/quesadilla(s?) con/, 'quesa$1 con').replace(/(gorditas?) de chicharrón/, '$1').replace('sin salsa verde', 'sin verde').replace('sin salsa roja', 'sin roja');
function pinta() {
  sucio = false;
  $('hVenta').textContent = `${pesos(j.ventas)} de ${pesos(j.meta)}`; $('hBarra').style.transform = `scaleX(${Math.min(1, j.ventas / j.meta)})`;
  document.querySelector('.venta').classList.toggle('ok', j.ventas >= j.meta);
  $('hCli').textContent = `${j.llegaron}/${j.total}`; $('hPer').textContent = `${j.perdidos}/${j.limite}`; $('hPer').parentNode.classList.toggle('mal', j.perdidos > 0);
  // Clientes: cada lugar se redibuja solo si cambia, para no repetir la animación de entrada
  const cl = $('clientes'); while (cl.children.length < 3) cl.insertAdjacentHTML('beforeend', '<div></div>');
  j.clientes.forEach((c, i) => {
    const h = cl.children[i], clave = c ? c.id + c.estado : '';
    if (h.dataset.k !== clave) {
      h.dataset.k = clave;
      h.innerHTML = !c ? '' : `<button class="cli" data-a="cliente:${c.id}" data-z="cliente:${c.id}" aria-label="Pedido: ${c.lineas.map(l => textoLinea(l) + ' ' + textoTops(l.tops, j.tops)).join(', ')}"><div class="nota">${c.lineas.map(l => `<div class="ped"><b>${l.n}</b>${dibujaPlato(l.plato, [])}<span>${modsIcono(l.tops)}</span></div>`).join('')}<div class="pac"><u></u></div></div>${persona(c.cara)}${c.llevar ? `<div class="llevar">${ICONO.bolsa()}<em>${c.estado === 'empacado' ? '¡Lista!' : 'Llevar'}</em></div>` : ''}</button>`;
    }
    if (c) h.firstChild.classList.toggle('sel', c.id === j.elegido);
  });
  // Comanda del cliente elegido
  const c = j.cliente(j.elegido), a = c && j.avance(c), bE = $('bEntregar');
  if (!c) { $('cTexto').className = ''; pon('cTexto', j.cola.length ? 'Ya viene el siguiente cliente…' : ''); bE.className = ''; bE.textContent = 'Entregar'; }
  else {
    const emp = c.estado !== 'espera';
    $('cTexto').className = 'n' + c.lineas.length;
    pon('cTexto', emp ? (c.estado === 'empacando' ? 'Empacando el pedido…' : 'La bolsa está lista. ¡Entrégala!') : c.lineas.map((l, i) => `<p class="${a.hay[i] === l.n ? 'ok' : ''}"><em>${a.hay[i]}/${l.n}</em><span>${corto(textoLinea(l), c.lineas.length)} <span class="mods">${corto(textoTops(l.tops, j.tops), c.lineas.length)}</span></span></p>`).join(''));
    bE.className = c.estado === 'empacado' || (!emp && a.completo) ? 'ok' : ''; bE.textContent = c.llevar && !emp ? 'Empacar' : 'Entregar';
  }
  pon('tabla', j.tabla.map(x => !x ? '<div class="pl vac"></div>' : `<button class="pl ${j.sel.has(x.id) ? 'sel' : ''}" data-a="tabla:${x.id}" data-z="plato:${x.id}" aria-pressed="${j.sel.has(x.id)}" aria-label="${x.base}">${dibujaItem(x)}${x.cerrada ? '<span class="haz">Abrir</span>' : x.queso ? '<span class="haz">Doblar</span>' : a && a.usados.has(x.id) ? `<span class="ok">${ICONO.si()}</span>` : ''}</button>`).join(''));
  pon('comal', j.comal.map((x, i) => {
    if (!x) return '<div class="cm vac"></div>'; const e = j.estadoComal(x);
    return `<button class="cm" data-a="comal:${i}" data-e="${e}" id="cm-${i}" aria-label="${NOMBRE[x.que] || 'Quesadilla'}, ${e}"><div class="co">${dibujaComal(x).replace('class=""', 'class="cosa"')}<svg class="an" viewBox="0 0 64 64"><circle class="f" cx="32" cy="32" r="28"/><circle class="c" cx="32" cy="32" r="28" pathLength="100" stroke-dasharray="100"/><circle class="q" cx="32" cy="32" r="28" pathLength="100" stroke-dasharray="100"/></svg>${e === 'quemado' ? '<span class="rot">Raspar</span>' : x.porc ? `<span class="por">×${x.porc}</span>` : ''}</div></button>`;
  }).join(''));
  if (j.abiertos.includes('pastor')) pon('pts', Array.from({ length: j.trompoMax }, (_, i) => `<i class="${i < j.trompo ? 'on' : ''}"></i>`).join(''));
  if (j.finito) {
    let bajo = false;
    for (const k of j.abiertos) {
      const f = j.stock[k] / j.cap[k], v = k in j.pend; if (f <= .25 && !v) bajo = true;
      const b = $('in-' + k); if (!b) continue;
      b.classList.toggle('poco', f <= .5); b.classList.toggle('nada', f <= 0); b.classList.toggle('viene', v && f <= 0); b.querySelector('u').style.transform = `scaleX(${f})`;
    }
    $('reponer').classList.toggle('urge', bajo);
  }
}
function pintaBarras() {
  j.comal.forEach((x, i) => {
    const b = x && $('cm-' + i); if (!b) return; const p = j.progreso(x), c = b.querySelectorAll('.an circle');
    c[1].style.strokeDashoffset = 100 - p.coc * 100; c[2].style.strokeDashoffset = 100 - p.quema * 100;
    b.classList.toggle('urge', p.quema > .7 && p.quema < 1);
  });
  j.clientes.forEach((c, i) => {
    const b = c && $('clientes').children[i].firstChild; if (!b) return; const f = c.p / c.max, u = b.querySelector('.pac u');
    u.style.transform = `scaleX(${f})`; u.style.background = f > .55 ? '#2f9e3a' : f > .28 ? '#f08a00' : '#c3121f'; b.dataset.animo = f > .55 ? 2 : f > .28 ? 1 : 0;
  });
}

// ---------- Efectos ----------
let tAviso;
function aviso(t, cl = '', ms = 1900) { const a = $('aviso'); a.textContent = t; a.className = 've ' + cl; clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = cl; }, ms); }
const centro = el => { const r = el.getBoundingClientRect(), o = $('app').getBoundingClientRect(); return [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2]; };
function brota(cl, x, y, html = '', ms = 1300, vars = '') { const d = document.createElement('div'); d.className = cl; d.style.cssText = `left:${x}px;top:${y}px;${vars}`; d.innerHTML = html; $('fx').append(d); setTimeout(() => d.remove(), ms); return d; }
function confeti(x, y) { if (reducido) return; const c = ['#e4117f', '#ffd23f', '#1fb5a8', '#ff7a1f', '#6cb33f', '#fff']; for (let i = 0; i < 18; i++) { const a = Math.random() * 6.3, d = 50 + Math.random() * 90; brota('conf', x, y, '', 900, `background:${c[i % 6]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 20}px`); } }
function suceso(t, d = {}) {
  sucio = true; const S = k => Sonido.toca(k);
  if (t === 'no') { S('no'); aviso(d.msg); }
  else if (t === 'mal') { S('mal'); aviso(d.msg, 'malo', 3200); }
  else if (t === 'alComal' || t === 'dobla') { S('comal'); const [x, y] = centro($('comal').children[d.i]); if (!reducido) brota('humo', x - 13, y - 20, '', 800); }
  else if (t === 'listo') S('listo');
  else if (t === 'quemado') { S('quemado'); aviso('¡Se quemó! Toca para rasparlo.', 'malo'); }
  else if (t === 'agrega') S(d.k === 'verde' || d.k === 'roja' ? 'salsa' : 'agrega');
  else if (t === 'corte' || t === 'abre') S('corte');
  else if (t === 'aTabla') S('tabla');
  else if (t === 'tira' || t === 'raspa') S('tira');
  else if (t === 'quita' || t === 'deshace') { S('tabla'); if (d.k) aviso(`Quitaste: ${NOMBRE[d.k].toLowerCase()}.`); }
  else if (t === 'llega') S('llega');
  else if (t === 'repone') { S('bolsa'); aviso(`El chalán fue por el mandado: ${pesos(d.costo)}.`); }
  else if (t === 'surtido') S('tabla');
  else if (t === 'empaca') S('bolsa');
  else if (t === 'empacado') S('listo');
  else if (t === 'pico') { $('escena').classList.toggle('pico', d.si); Sonido.pon(d.si ? 'pico' : 'partida'); if (d.si) { S('pico'); aviso('¡Hora pico!', 'pico', 2400); } }
  else if (t === 'perdido') { ultimo = d.c.cara; S('perdido'); aviso(`Se fue un cliente sin comer (${j.perdidos} de ${j.limite}).`, 'malo', 2800); }
  else if (t === 'cobro') {
    S('cobro'); const [x, y] = centro($('clientes').children[d.i]); confeti(x, y);
    brota('pop', Math.max(80, Math.min($('app').clientWidth - 80, x)), y, `+${pesos(d.venta)}<small>+${pesos(d.propina)} propina</small>${d.racha > 1 ? `<small>Racha de ${d.racha}</small>` : ''}`);
  }
  else if (t === 'fin') { const f = d; pausado = true; Sonido.pon(null); setTimeout(() => { if (j && j.fin === f) resultados(f); }, 900); }
}

// ---------- Controles: tocar o arrastrar ----------
const dedos = new Map();
function accion(a, destino) {
  const [q, v] = a.split(':');
  if (q === 'pausa') return pausa();
  if (pausado || !j) return;
  if (q === 'insumo') j.tocarInsumo(v, destino); else if (q === 'trompo') j.cortarPastor(destino);
  else if (q === 'comal') j.tocarComal(+v, destino); else if (q === 'tabla') j.tocarTabla(+v);
  else if (q === 'cliente') { j.elegir(v); Sonido.toca('boton'); }
  else if (q === 'tirar') j.tirar(); else if (q === 'deshacer') j.deshacer(); else if (q === 'reponer') j.reponer(); else if (q === 'entregar') j.entregar();
  sucio = true;
}
const arrastrable = a => /^(insumo|comal|tabla|trompo)/.test(a);
function soltar(a, x, y) {
  if (pausado || !j) return;
  const e = document.elementFromPoint(x, y), z = e && e.closest('[data-z]'); if (!z) return;
  const [zona, zid] = z.dataset.z.split(':'), [q, v] = a.split(':'), enTabla = zona === 'plato' || zona === 'tabla', plato = zona === 'plato' ? +zid : undefined;
  if (q === 'insumo') { const alComal = v === 'tortilla' || v === 'gordita' || CARNES.includes(v); if (alComal ? zona === 'comal' : enTabla) accion(a, plato); else if (alComal && enTabla) j.no('Primero va al comal.'); }
  else if (q === 'trompo') { if (enTabla) accion(a, plato); }
  else if (q === 'comal') { if (zona === 'tirar') j.tirarComal(+v); else if (enTabla) accion(a, plato); }
  else if (q === 'tabla') { const it = j.tabla.find(i => i && i.id === +v); if (zona === 'tirar') j.tirar(+v); else if (zona === 'cliente') j.entregar(zid); else if (zona === 'comal' && it) { if (it.queso) j.doblar(+v); else j.no('Solo las quesadillas regresan al comal.'); } }
  sucio = true;
}
const J = $('juego');
J.addEventListener('pointerdown', e => {
  Sonido.abrir(); const b = e.target.closest('[data-a]'); if (!b || e.button) return;
  e.preventDefault(); try { J.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
  dedos.set(e.pointerId, { a: b.dataset.a, x: e.clientX, y: e.clientY, dib: arrastrable(b.dataset.a) && (b.querySelector('.cosa') || b.querySelector('svg')), f: null });
});
J.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId); if (!d || !d.dib) return;
  if (!d.f && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) { d.f = document.createElement('div'); d.f.className = 'fantasma'; d.f.append(d.dib.cloneNode(true)); $('app').append(d.f); }
  if (d.f) { const o = $('app').getBoundingClientRect(); d.f.style.left = e.clientX - o.left + 'px'; d.f.style.top = e.clientY - o.top + 'px'; }
});
const suelta = e => {
  const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (d.f) d.f.remove();
  if (e.type === 'pointercancel') return;
  // Un arrastre muy corto (dedo tembloroso) cuenta como toque
  if (d.f && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 26) soltar(d.a, e.clientX, e.clientY); else accion(d.a);
};
J.addEventListener('pointerup', suelta); J.addEventListener('pointercancel', suelta);
J.addEventListener('keydown', e => { const b = e.target.closest('[data-a]'); if (b && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); accion(b.dataset.a); } });
J.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

const BOTON = {
  inicio, seguir, tienda, ayuda, empezar, jugar: presentar, pausaHoja: hojaPausa,
  reiniciar: () => presentar(),
  diaMenos: () => { diaSel = Math.max(1, diaSel - 1); pintaDia(); }, diaMas: () => { diaSel = Math.min(P.dia, diaSel + 1); pintaDia(); },
  ajustes, jornadas,
  repiteTutorial: () => { P.tutorial = false; diaSel = 1; guarda(); presentar(); },
  borrar: () => hoja(`<h2>¿Borrar tu progreso?</h2><p>Vas a perder ${pesos(P.dinero)}, tus mejoras y los días que ya abriste.</p><div class="acc">${boton('ajustes', 'No, conservarlo', 1)}${boton('borrarSi', 'Sí, borrar todo')}</div>`),
  borrarSi: () => { P = { ...nuevo(), vE: P.vE, vM: P.vM }; diaSel = 1; guarda(); inicio(); },
  gSigue: () => { if (guia) guia.visto = true; }, gSalta: () => terminaGuia(),
};
$('app').addEventListener('click', e => {
  const b = e.target.closest('[data-b]'); if (!b || b.disabled) return; Sonido.abrir(); Sonido.toca('boton');
  const [f, v] = b.dataset.b.split(':'); if (f === 'compra') compra(v); else if (f === 'deco') compra(v, true); else if (f === 'irDia') { diaSel = +v; inicio(); } else BOTON[f]();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); if (Sonido.ctx) document.hidden ? Sonido.ctx.suspend() : Sonido.ctx.resume(); });
// El navegador solo permite sonido después del primer toque
for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => Sonido.abrir());

// ---------- Tutorial: cada paso mira el estado real de la partida ----------
const enComal = k => j.comal.find(x => x && x.que === k), listoC = k => { const x = enComal(k); return x && j.estadoComal(x) === 'listo'; };
const taco = () => j.tabla.find(Boolean);
const PASOS = [
  { t: '¡Llegó tu primer cliente! Su nota dice qué quiere: un taco de suadero con todo.', el: () => $('clientes').children[j.clientes.findIndex(Boolean)], boton: 1 },
  { t: 'Toca la tortilla para ponerla en el comal.', el: () => $('in-tortilla'), ok: () => enComal('tortilla') || taco() },
  { t: 'Ahora el suadero. Un montón alcanza para tres tacos.', el: () => $('in-suadero'), ok: () => enComal('suadero') || (taco() && taco().rell.length) },
  { t: 'Espera a que el anillo se ponga verde. Si se llena de rojo, se quema.', el: () => $('comal'), ok: () => listoC('tortilla') || taco() },
  { t: '¡Lista! Toca la tortilla para pasarla a la tabla.', el: () => $('cm-' + j.comal.indexOf(enComal('tortilla'))), ok: () => taco() },
  { t: 'Cuando el suadero esté verde, tócalo: cae en el taco iluminado.', el: () => $('cm-' + j.comal.indexOf(enComal('suadero'))), ok: () => taco() && taco().rell.length },
  { t: 'Lo pidió con todo: ponle cebolla, cilantro y salsa verde.', el: () => { const f = j.tops.find(t => !taco() || !taco().tops.includes(t)); return f && $('in-' + f); }, ok: () => taco() && j.tops.every(t => taco().tops.includes(t)) },
  { t: 'Quedó perfecto. ¡Entrégalo y cobra!', el: () => $('bEntregar'), ok: () => j.atendidos > 0 },
  { t: 'Si piden varios iguales, pon todas las tortillas juntas: lo que agregues cae en todos los iluminados. Toca un platillo para soltarlo o elegirlo.', el: () => $('tabla'), boton: 1 },
  { t: 'La barra de cada nota es su paciencia. Entre más rápido y sin errores, mejor propina. ¡Suerte!', el: () => $('escena'), boton: 1 },
];
function iniciaGuia() { guia = { i: 0 }; j.congelar = j.sinQuemar = j.sinLlegadas = true; j.espera = 0; j.sinLlegadas = false; }
function terminaGuia() { if (j) { j.congelar = j.sinQuemar = j.sinLlegadas = false; } guia = null; P.tutorial = true; guarda(); $('globo').classList.remove('ve'); document.querySelectorAll('.guia').forEach(e => e.classList.remove('guia')); }
function mueveGuia() {
  if (!guia || !j.llegaron) return; j.sinLlegadas = true;
  let p = PASOS[guia.i];
  while (p && (p.boton ? guia.visto : p.ok())) { guia.visto = false; p = PASOS[++guia.i]; }
  if (!p) return terminaGuia();
  const el = p.el(), g = $('globo');
  document.querySelectorAll('.guia').forEach(e => e !== el && e.classList.remove('guia')); if (el) el.classList.add('guia');
  if (guia.pint !== guia.i) { guia.pint = guia.i; $('gTexto').textContent = p.t; $('gSigue').style.display = p.boton ? '' : 'none'; }
  g.classList.add('ve');
  if (el) { const o = $('app').getBoundingClientRect(), r = el.getBoundingClientRect(), arriba = r.top - o.top - g.offsetHeight - 16; g.style.top = (el.id === 'escena' || arriba < 50 ? Math.min(r.bottom - o.top + 14, o.height - g.offsetHeight - 8) : arriba) + 'px'; }
}

// ---------- Ciclo ----------
function ciclo(t) {
  const dt = previo ? Math.min(.1, (t - previo) / 1000) : 0; previo = t;
  if (j && !pausado) {
    j.tic(dt * (window.__vel || 1)); if (sucio) pinta(); pintaBarras(); mueveGuia();
    Sonido.chispas(j.comal.filter(Boolean).length);
  } else if (j && sucio && $('juego').classList.contains('activa')) pinta();
  requestAnimationFrame(ciclo);
}
$('iPesos').innerHTML = ICONO.pesos(); $('bAjustes').innerHTML = ICONO.ajustes(); $('iPuesto').innerHTML = ICONO.puesto(); $('iLibro').innerHTML = ICONO.libro(); $('iDias').innerHTML = ICONO.estrella();
$('telon').innerHTML = `<svg viewBox="0 0 400 760" preserveAspectRatio="none">${TOLDO(0, 370)}</svg>`;
$('chispas').innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${62 + i * 37 % 36}%;animation-delay:-${i * .47}s;animation-duration:${3 + i % 4 * .7}s"></i>`).join('');
inicio(); requestAnimationFrame(ciclo);
window.saleConTodo = { get jornada() { return j; }, get progreso() { return P; } }; // útil para pruebas
}
