// ¡Sale con todo! — Interfaz: pantallas, controles táctiles, tutorial, tienda y guardado.
'use strict';
{
const $ = id => document.getElementById(id), pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
const CLAVE = 'sale-con-todo.v1';
const nuevo = () => ({ dia: 1, dinero: 0, mejoras: { comal: 0, trompo: 0, recipientes: 0, caja: 0, deco: [] }, estrellas: {}, tutorial: false, poderes: [], vistos: [], robo: true, marcas: {}, vib: true, historia: false, mudo: false, vE: .8, vM: .7 });
let P = nuevo();
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) P = { ...P, ...g, mejoras: { ...P.mejoras, ...g.mejoras } }; if (g && g.efectos === false) P.vE = 0; if (g && g.musica === false) P.vM = 0; delete P.efectos; delete P.musica; } catch (e) { /* sin almacenamiento: se juega igual */ }
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch (e) { /* nada */ } };
Sonido.efectos = P.vE; Sonido.musica = P.vM; Sonido.mudo = P.mudo; Sonido.quiere = 'menu';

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
  const e = Object.values(P.estrellas).reduce((a, b) => a + b, 0), c = new Jornada(diaSel, P.mejoras);
  hoja(`<h2>Jornadas</h2><div class="avance"><span>${ICONO.estrella()}</span><i><u style="width:${e / n / 3 * 100}%"></u></i><b>${e} de ${n * 3}</b></div><div class="dias">` + Array.from({ length: n }, (_, i) => i + 1).map(d => `<button data-b="irDia:${d}" class="${d === diaSel ? 'on' : ''}" ${d > P.dia ? 'disabled' : ''} aria-label="Día ${d}: ${configDia(d).titulo}">${d > P.dia ? ICONO.candado() : `<b>${d}</b>${estrellitas(P.estrellas[d] || 0)}`}</button>`).join('') + `</div><div class="detalle"><h3>Día ${diaSel}: ${c.cfg.titulo}</h3><div><span>Clientes<b>${c.total}</b></span><span>Límite de perdidos<b>${c.limite}</b></span><span>Tu marca<b>${P.marcas[diaSel] ? pesos(P.marcas[diaSel]) : 'Sin marca'}</b></span></div></div><div class="acc">${boton('jugar', `Jugar el día ${diaSel}`, 1)}${boton('inicio', 'Volver')}</div>`);
}
// Poderes ya desbloqueados. Los nuevos se equipan solos mientras haya lugar.
const misPoderes = () => Object.keys(PODERES).filter(k => PODERES[k].dia <= P.dia);
let estrena = [];
function equipa(k) {
  if (P.poderes.includes(k)) P.poderes = P.poderes.filter(x => x !== k);
  else if (P.poderes.length < MAX_EQUIPADOS) P.poderes.push(k);
  else { Sonido.toca('no'); const m = $('eqMsg'); m.textContent = `Solo caben ${MAX_EQUIPADOS}. Quita uno para cambiarlo.`; m.className = 'ojo'; return; }
  guarda(); const y = $('hoja').scrollTop; hojaDia(); $('hoja').scrollTop = y;
}
const noSirve = k => k === 'paro' && !siguiente.finito ? 'Hoy no hace falta' : k === 'pastor' && !siguiente.abiertos.includes('pastor') ? 'Hoy no hay trompo' : '';
function hojaPoderes() {
  const mios = misPoderes(); if (!mios.length || diaSel < 2) return '';
  const sig = Object.values(PODERES).find(p => p.dia > P.dia);
  return `<h3 class="tit">Tus poderes: ${P.poderes.length} de ${MAX_EQUIPADOS}</h3><p id="eqMsg">${mios.length > MAX_EQUIPADOS ? 'Elige los tres que más te sirvan hoy.' : 'Se cargan con pedidos correctos y seguidos.'}</p><div class="eqs">${mios.map(k => { const p = PODERES[k], on = P.poderes.includes(k); return `<button data-b="equipa:${k}" class="eq ${on ? 'on' : ''}" aria-pressed="${on}">${ICONO['p_' + k]()}<span><b>${p.n}</b>${estrena.includes(k) ? '<em>¡Nuevo!</em>' : ''}<small>${p.e}</small><small class="dur">${p.usos ? `${p.usos} tacos, hasta ${p.dura} s` : p.dura ? `Dura ${p.dura} s` : 'Al instante'} · Recarga ${p.recarga} s</small>${noSirve(k) ? `<small class="nosirve">${noSirve(k)}</small>` : ''}</span><i>${on ? ICONO.si() : ''}</i></button>`; }).join('')}</div>${sig ? `<p class="sig">Siguiente poder: ${sig.n}, en el día ${sig.dia}.</p>` : ''}`;
}
function hojaEventos() {
  if (!siguiente.plan || !siguiente.plan.length) return '';
  return `<h3 class="tit">Se espera hoy</h3>` + siguiente.plan.map(x => `<div class="evt">${ICONO['e_' + x.k]()}<p><b>${EVENTOS[x.k].n}.</b> ${EVENTOS[x.k].e}</p></div>`).join('');
}
function presentar() {
  estrena = misPoderes().filter(k => !P.vistos.includes(k));
  for (const k of estrena) { P.vistos.push(k); if (P.poderes.length < MAX_EQUIPADOS) P.poderes.push(k); }
  if (estrena.length) guarda();
  siguiente = new Jornada(diaSel, P.mejoras, undefined, Math.random, { robo: P.robo });
  hojaDia();
}
function hojaDia() {
  const nov = NOVEDADES[diaSel] || [], prueba = siguiente;
  j = null; pausado = true; Sonido.atenua(false); if (Sonido.quiere !== 'menu') Sonido.pon('menu');
  hoja(VINETAS.banda('h1', 62) + `<h2>Día ${diaSel}: ${prueba.cfg.titulo}</h2><p>Vende <b>${pesos(prueba.meta)}</b> y no dejes que se vayan <b>${prueba.limite} clientes</b>. Hoy llegan ${prueba.total}.</p>` +
    nov.map(n => `<div class="nov">${(ICONO['m_' + n.i] || ICONO[n.i])()}<div><h3>${n.t}</h3><ol class="${n.p.length < 2 ? 'u' : ''}">${n.p.map(x => `<li>${x}</li>`).join('')}</ol></div></div>`).join('') + hojaEventos() + hojaPoderes() +
    `<div class="acc fija">${boton('empezar', '¡A darle!', 1)}${boton('inicio', 'Volver')}</div>`);
}
let siguiente = null;
// La historia sale sola la primera vez y después se puede repetir desde Ajustes
function cuentaHistoria() {
  cierra(); Sonido.pon(null);
  Historia.abre((prende, quita) => {
    P.historia = true; P.mudo = Sonido.mudo; if (prende) { P.tutorial = false; diaSel = 1; } guarda();
    if (!prende) { quita(); return inicio(); }
    telon(() => { quita(); siguiente = new Jornada(1, P.mejoras); abrePuesto(); }); // directo al primer pedido
  });
}
function empezar() { telon(abrePuesto); }
function abrePuesto() {
  if (!siguiente) return; j = siguiente; siguiente = null; j.avisa = suceso; j.poderes = diaSel < 2 ? [] : P.poderes.filter(k => PODERES[k].dia <= P.dia).slice(0, MAX_EQUIPADOS); cierra(); pantalla('juego');
  $('calle').innerHTML = `<svg viewBox="0 0 400 290" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${fondoJuego(P.mejoras.deco)}</svg><svg viewBox="0 0 400 290" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${frenteJuego(P.mejoras.deco)}</svg>`;
  $('fx').innerHTML = ''; $('aviso').className = ''; $('cartel').className = ''; $('chip').className = ''; $('robo').className = ''; $('robo').innerHTML = ''; $('escena').className = ''; delete $('juego').dataset.poder;
  vistosC = new Set(); ventaV = 0; arma(); pausado = false; guia = null; $('globo').classList.remove('ve');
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
function ajustes() { hoja(`<h2>Ajustes</h2><button class="interr" data-b="apagaMudo" role="switch" aria-checked="${!P.mudo}"><span><b>Sonido</b></span><i></i></button>${volumenes()}${navigator.vibrate ? `<button class="interr" style="margin-top:8px" data-b="apagaVib" role="switch" aria-checked="${P.vib}"><span><b>Vibración</b></span><i></i></button>` : ''}<h3 class="tit">Accesibilidad</h3><button class="interr" data-b="apagaRobo" role="switch" aria-checked="${P.robo}"><span><b>Evento “Ya te la sabes, carnal”</b><small>Pide tocar un botón en el momento justo. Si lo apagas, el Mapache nunca aparece.</small></span><i></i></button><div class="acc">${boton('inicio', 'Listo', 1)}${boton('historia', 'Ver la historia')}${boton('repiteTutorial', 'Repetir el tutorial')}${boton('borrar', 'Borrar mi progreso')}</div><p class="cred">Un juego de AB Studio. Música original con instrumentos FluidR3 de Frank Wen (licencia MIT).</p>`); }
function seguir() { cierra(); pausado = false; previo = 0; Sonido.atenua(false); }

function resultados(f) {
  pausado = true; Sonido.chispas(0); Sonido.remate(f.gano ? 'gana' : 'pierde');
  if (f.gano) for (let i = 0; i < f.estrellas; i++) setTimeout(() => Sonido.toca('estrella'), 350 + i * 300);
  P.dinero += f.premio; const antes = P.marcas[j.dia] || 0, marca = f.gano && antes && f.neto > antes; if (f.gano) P.marcas[j.dia] = Math.max(antes, f.neto);
  if (f.gano) { P.estrellas[j.dia] = Math.max(P.estrellas[j.dia] || 0, f.estrellas); P.dia = Math.max(P.dia, j.dia + 1); diaSel = j.dia + 1; }
  guarda();
  const okV = j.ventas >= j.meta, okC = j.perdidos < j.limite;
  const por = f.gano ? `Vendiste lo suficiente y conservaste a tu clientela.` : !okC ? `Se fueron ${j.perdidos} clientes sin comer y ese era el límite.` : `Te faltaron ${pesos(j.meta - j.ventas)} para llegar a la meta de ventas.`;
  const tip = f.gano ? '' : !okC ? 'Atiende primero a quien tenga la barra en rojo.' : j.quemados > 4 ? 'Se te quemaron muchas cosas: pon al comal solo lo que vas a usar.' : 'Deja un montón de carne listo antes de que lleguen los pedidos.';
  hoja(`<h2>${f.gano ? '¡Jornada lograda!' : 'Hoy no se logró'}</h2>
  ${f.gano ? `<div class="heroe"><img src="${ARTE.nico}" alt=""></div>` : `<div class="heroe mal" data-animo="0">${persona(ultimo)}</div>`}
  ${f.gano ? `<div class="estG">${[1, 2, 3].map(i => `<span class="${i > f.estrellas ? 'no' : ''}">${ICONO.estrella()}</span>`).join('')}</div>` : ''}
  ${marca ? '<div class="record">¡Nueva marca!</div>' : ''}<p class="cen">${por} ${tip}</p>
  <div class="cond">${ICONO[okV ? 'si' : 'mal']()}<span>Meta de ventas</span><b>${pesos(j.ventas)} de ${pesos(j.meta)}</b></div>
  <div class="cond">${ICONO[okC ? 'si' : 'mal']()}<span>Clientes perdidos</span><b>${j.perdidos} (límite ${j.limite})</b></div>
  ${f.gano && f.estrellas < 3 ? `<p style="font-size:15px">Para más estrellas: ${[j.perdidos ? 'que no se vaya nadie' : '', j.errores || j.quemados > 2 ? 'sin entregas equivocadas y máximo dos quemados' : ''].filter(Boolean).join('; ')}.</p>` : ''}
  <div class="cta"><div><span>Ventas</span><span>${pesos(j.ventas)}</span></div><div><span>Propinas</span><span>${pesos(j.propinas)}</span></div>${j.gastos ? `<div><span>Ingredientes repuestos</span><span>−${pesos(j.gastos)}</span></div>` : ''}${j.robado ? `<div><span>Se lo llevó el Mapache</span><span>−${pesos(j.robado)}</span></div>` : ''}${f.gano ? '' : `<div><span>Jornada sin meta: te quedas la mitad</span><span>−${pesos(f.neto - f.premio)}</span></div>`}<div class="tot"><span>Ganaste</span><span id="rTot">${pesos(f.premio)}</span></div></div>
  <div class="acc">${f.gano ? boton('jugar', 'Siguiente día', 1) : boton('jugar', 'Intentar de nuevo', 1)}<div class="dos">${boton('tienda', 'Mi puesto')}${boton('inicio', 'Inicio')}</div></div>`);
  cuentaHasta($('rTot'), f.premio, 1100, 500);
}
// Sube el número poco a poco; si la hoja se cierra, se detiene solo
function cuentaHasta(el, n, ms, espera) {
  if (reducido || !n) return; const t0 = performance.now() + espera; el.textContent = pesos(0);
  const paso = t => { if (!el.isConnected) return; const f = Math.max(0, Math.min(1, (t - t0) / ms)); el.textContent = pesos(n * (1 - (1 - f) ** 3)); if (f < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}

function tienda() {
  const abierto = d => P.dia >= d;
  const m = Object.entries(MEJORAS).map(([k, x]) => {
    const n = P.mejoras[k], pr = x.precios[n], ico = k === 'trompo' ? svg(dibujaTrompo(n), '0 0 120 140') : k === 'comal' ? svg(`<ellipse cx="32" cy="38" rx="30" ry="18" fill="#7e8b8e"/><ellipse cx="32" cy="35" rx="30" ry="18" fill="#3a4144"/><g transform="translate(6 16) scale(.4)">${TORTILLA}</g><g transform="translate(31 20) scale(.45 .4)">${RELLENO.suadero(22, 16, 32)}</g>`) : k === 'caja' ? ICONO.caja() : ICONO.cebolla();
    return `<div class="mej">${ico}<div><h3>${x.n}</h3><p>${pr ? (n ? '' : 'Ahora: ' + x.efecto[n] + '. ') + 'Mejora a: ' + x.efecto[n + 1] : x.efecto[n]}.</p><div class="niv">${x.precios.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>${!pr ? '<button disabled>Al máximo</button>' : !abierto(x.dia) ? `<button disabled>Desde el día ${x.dia}</button>` : `<button data-b="compra:${k}" ${P.dinero < pr ? 'disabled' : ''}>${pesos(pr)}</button>`}</div>`;
  }).join('');
  const ID = { papel: svg(PAPEL(0, 68), '2 -8 66 50'), luces: svg(FOCOS(14, 1, 64, ['#e4117f', '#ff9a00', '#1fb5a8'], 24)), letrero: svg('<rect x="2" y="16" width="60" height="32" rx="7" fill="#22060f"/><rect x="5" y="19" width="54" height="26" rx="5" fill="none" stroke="#ff3d9a" stroke-width="2.5"/><text x="32" y="38" text-anchor="middle" font-family="Lilita,Impact" font-size="12" fill="#ffe16b">LUCHA</text>'), bocina: svg('<rect x="14" y="3" width="36" height="58" rx="5" fill="#17171c"/><circle cx="32" cy="42" r="13" fill="#3a3a44"/><circle cx="32" cy="42" r="5" fill="#e4117f"/><circle cx="32" cy="16" r="8" fill="#3a3a44"/><circle cx="32" cy="16" r="3" fill="#ffd23f"/>'), altar: svg('<path d="M14 60V24Q32-6 50 24v36z" fill="#1f77d0"/><path d="M20 58V26q12-22 24 0v32z" fill="#ffe9a3"/><path d="M25 56q-3-26 7-32 10 6 7 32z" fill="#1fb5a8"/><circle cx="32" cy="29" r="5" fill="#b9784a"/><circle cx="17" cy="56" r="7" fill="#ff7a1f"/><circle cx="32" cy="58" r="7" fill="#ffcf33"/><circle cx="47" cy="56" r="7" fill="#e4117f"/>') };
  const d = Object.entries(DECO).map(([k, x]) => `<div class="mej">${ID[k]}<div><h3>${x.n}</h3><p>${x.efecto}.</p></div>${P.mejoras.deco.includes(k) ? '<button disabled>Ya es tuyo</button>' : `<button data-b="deco:${k}" ${P.dinero < x.precio ? 'disabled' : ''}>${pesos(x.precio)}</button>`}</div>`).join('');
  const y = $('hoja').scrollTop;
  hoja(VINETAS.banda('h5', 20) + `<h2>Mejora tu puesto</h2><div class="cartera">${ICONO.pesos()}${pesos(P.dinero)}</div>${m}<h3 class="sec">Decoración</h3>${d}<div class="acc">${boton('jugar', `Jugar el día ${diaSel}`, 1)}${boton('inicio', 'Inicio')}</div>`);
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
  hoja(VINETAS.banda('h2', 28) + `<h2>Recetario</h2>
  ${f(ICONO.tortilla(), 'Al comal', 'Toca o arrastra tortillas, gorditas y carnes. Anillo amarillo: le falta. Verde: listo. Cuando se pinta de rojo, está por quemarse.')}
  ${f(dibujaPlato('suadero', []), 'A la tabla', 'Toca lo que ya esté listo. Lo que agregues cae en los platillos iluminados; toca uno para elegirlo o soltarlo.')}
  ${f(dibujaPlato('suadero', TOPS), 'Con todo', 'Lleva todos los complementos que tengas en la barra. Si dice “sin cebolla”, van todos menos ese.')}
  ${P.dia >= 5 ? f(dibujaPlato('quesadilla'), 'Quesadillas', 'Tortilla caliente, queso y, si la piden, carne. Tócala para doblarla y espera a que se derrita.') : ''}
  ${P.dia >= 7 ? f(dibujaPlato('gordita'), 'Gorditas', 'Calienta, pásala a la tabla, tócala para abrirla y rellénala.') : ''}
  ${f(ICONO.mal(), 'Si te equivocas', 'Usa Deshacer, toca otra vez un complemento para quitarlo, o tira el platillo. Una entrega equivocada baja la paciencia y la propina.')}
  ${f(ICONO.pesos(), 'Propinas', 'Suben si entregas rápido, sin errores y en racha.')}
  ${P.dia >= 2 ? `<h3 class="tit">Poderes de taquero</h3><p>La barra del chile se carga con cada pedido correcto, y más si vas en racha. Llevas tres por jornada, se usa uno a la vez y cada uno sirve hasta ${MAX_USOS} veces al día.</p>` + misPoderes().map(k => f(ICONO['p_' + k](), PODERES[k].n, PODERES[k].e)).join('') : ''}
  ${P.dia >= 3 ? '<h3 class="tit">Eventos del barrio</h3>' + Object.entries(EVENTOS).filter(([, e]) => e.dia <= P.dia).map(([k, e]) => f(ICONO['e_' + k](), e.n, e.e)).join('') + f(mapache(), 'Ya te la sabes, carnal', 'A veces se aparece el Mapache. Toca ¡Alerta! cuando la flecha pase por lo verde. Si fallas, se lleva como máximo 10% de lo ganado en el día, nunca tus ahorros.') : ''}
  <div class="acc fija">${boton(j ? 'pausaHoja' : 'inicio', 'Volver', 1)}</div>`);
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
  const pd = $('poderes'); pd.className = j.poderes.length ? 've' : '';
  pd.innerHTML = !j.poderes.length ? '' : `<div id="carga" role="img" aria-label="Carga de poderes">${ICONO.chile()}<i><u></u></i><b></b></div>` + j.poderes.map(k => `<button class="pod" data-a="poder:${k}" id="pod-${k}" aria-label="${PODERES[k].n} ${PODERES[k].e}">${ICONO['p_' + k]()}<span><b>${PODERES[k].c}</b><small></small></span><i><u></u></i></button>`).join('');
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
  $('hBarra').style.transform = `scaleX(${Math.min(1, j.ventas / j.meta)})`;
  document.querySelector('.venta').classList.toggle('ok', j.ventas >= j.meta);
  $('hCli').textContent = `${j.llegaron}/${j.total}`; $('hPer').setAttribute('aria-label', `${j.perdidos} clientes perdidos de ${j.limite}`);
  pon('hPer', Array.from({ length: j.limite }, (_, i) => `<span class="${i >= j.limite - j.perdidos ? 'no' : ''}">${ICONO.corazon()}</span>`).join(''));
  $('hRacha').textContent = j.racha > 1 ? `×${j.racha}` : ''; $('hRacha').className = j.racha > 1 ? 've' : '';
  // Clientes: cada lugar se redibuja solo si cambia, para no repetir la animación de entrada
  const cl = $('clientes'); while (cl.children.length < 3) cl.insertAdjacentHTML('beforeend', '<div></div>');
  j.clientes.forEach((c, i) => {
    const h = cl.children[i], clave = c ? c.id + c.estado : '';
    if (h.dataset.k !== clave) {
      h.dataset.k = clave;
      h.innerHTML = !c ? '' : `<button class="cli" data-a="cliente:${c.id}" data-z="cliente:${c.id}" aria-label="Pedido: ${c.lineas.map(l => textoLinea(l) + ' ' + textoTops(l.tops, j.tops)).join(', ')}"><div class="nota">${c.siempre ? `<div class="ped siem"><b>${c.lineas[0].n}</b>${dibujaPlato(c.lineas[0].plato, c.lineas[0].tops)}<span>“Lo de siempre”</span></div>` : c.lineas.map(l => `<div class="ped"><b>${l.n}</b>${dibujaPlato(l.plato, [])}<span>${modsIcono(l.tops)}</span></div>`).join('')}<div class="pac"><u></u></div></div>${persona(c.cara)}${c.llevar ? `<div class="llevar">${ICONO.bolsa()}<em>${c.estado === 'empacado' ? '¡Lista!' : 'Llevar'}</em></div>` : ''}</button>`;
    }
    if (c) h.firstChild.classList.toggle('sel', c.id === j.elegido);
  });
  // Comanda del cliente elegido
  const c = j.cliente(j.elegido), a = c && j.avance(c), bE = $('bEntregar');
  if (!c) { pon('plato', ''); $('cTexto').className = ''; pon('cTexto', j.cola.length ? 'Ya viene el siguiente cliente…' : ''); bE.className = ''; bE.textContent = 'Entregar'; }
  else {
    const emp = c.estado !== 'espera';
    $('cTexto').className = 'n' + c.lineas.length;
    pon('cTexto', emp ? (c.estado === 'empacando' ? 'Empacando el pedido…' : 'La bolsa está lista. ¡Entrégala!') : c.siempre ? `<p class="${a.hay[0] === c.lineas[0].n ? 'ok' : ''} siem"><em>${a.hay[0]}/${c.lineas[0].n}</em><span>“Lo de siempre, joven”<span class="pista">${[...MENU[c.lineas[0].plato].rell, ...c.lineas[0].tops].map(t => ICONO[t]()).join('')}</span></span></p>` : c.lineas.map((l, i) => `<p class="${a.hay[i] === l.n ? 'ok' : ''}"><em>${a.hay[i]}/${l.n}</em><span>${corto(textoLinea(l), c.lineas.length)} <span class="mods">${corto(textoTops(l.tops, j.tops), c.lineas.length)}</span></span></p>`).join(''));
    const sale = c.estado === 'empacado' || (!emp && a.completo); bE.className = sale ? 'ok' : ''; pon('plato', guia && sale ? platoServido(c.lineas) : ''); bE.textContent = c.llevar && !emp ? 'Empacar' : 'Entregar';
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
  rebotes();
}
// Lo recién llegado al comal o a la tabla cae con un rebote
let vistosC = new Set(), ventaV = 0;
const rebota = el => { if (el && !reducido) el.animate([{ transform: 'translateY(-22px) scale(1.18)' }, { transform: 'translateY(0) scale(1.1,.86)', offset: .55 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); };
function rebotes() {
  const hay = new Set();
  j.comal.forEach((x, i) => { if (x) { hay.add('c' + x.id); if (!vistosC.has('c' + x.id)) rebota($('cm-' + i)); } });
  j.tabla.forEach(x => { if (x) { const k = 't' + x.id, n = k + ':' + (x.tops.length + x.rell.length); hay.add(k); hay.add(n); if (!vistosC.has(n)) rebota(document.querySelector(`[data-a="tabla:${x.id}"] svg`)); } });
  vistosC = hay;
}
function pintaPoderes() {
  if (!j.poderes.length) return;
  const f = j.carga / CARGA.max, g = $('carga'); g.querySelector('u').style.transform = `scaleX(${f})`; g.querySelector('b').textContent = Math.floor(j.carga);
  for (const k of j.poderes) {
    const b = $('pod-' + k), p = PODERES[k], e = j.estadoPoder(k), a = j.poder;
    const t = e === 'activo' ? (p.usos ? `Quedan ${a.usos}` : `${Math.ceil(a.t)} s`) : e === 'recarga' ? `En ${Math.ceil(j.recarga[k])} s` : e === 'carga' ? `${Math.floor(j.carga)} de ${p.costo}` : e === 'agotado' ? 'Ya no hoy' : e === 'espera' ? 'En fila' : '¡Listo!';
    if (b.dataset.e !== e) b.dataset.e = e; const s = b.querySelector('small'); if (s.textContent !== t) s.textContent = t;
    b.querySelector('i u').style.transform = `scaleX(${e === 'activo' ? a.t / p.dura : e === 'recarga' ? 1 - j.recarga[k] / p.recarga : e === 'agotado' ? 0 : Math.min(1, j.carga / p.costo)})`;
  }
}
function pintaBarras() {
  ventaV = Math.abs(j.ventas - ventaV) < 1 || reducido || j.ventas < ventaV ? j.ventas : ventaV + (j.ventas - ventaV) * .14; const tv = `${pesos(ventaV)} de ${pesos(j.meta)}`; if ($('hVenta').textContent !== tv) $('hVenta').textContent = tv;
  pintaPoderes(); pintaRobo();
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

// ---------- “Ya te la sabes, carnal” ----------
function abreRobo(fase) {
  const r = $('robo'), x = j.robo;
  if (fase === 'fin') { r.className = ''; r.innerHTML = ''; Sonido.atenua(false); aviso('¡Seguimos!', 'pico', 1200); return; }
  r.className = 've ' + fase;
  if (fase === 'alerta') { Sonido.atenua(true); Sonido.chispas(0); Sonido.toca('ojo'); r.innerHTML = `<div class="cinta">¡Ojo!<small>El puesto queda en pausa</small></div>`; }
  else if (fase === 'explica') r.innerHTML = `<div class="mapa">${mapache()}<div class="dice">Ya te la sabes, carnal</div></div><div class="caja"><h3>El Mapache quiere tu propina</h3><p>La flecha va y viene. Toca <b>¡Alerta!</b> cuando pase por <b class="v">lo verde</b> y la banda lo espanta.</p><button data-a="roboListo" class="hoja-b pri">¡Va!</button></div>`;
  else if (fase === 'juego') { const [a, b] = x.zona; r.innerHTML = `<div class="mapa">${mapache()}<div class="dice">Tranqui, nomás ando viendo…</div></div><div class="caja"><div class="medidor"><u style="left:${a * 100}%;width:${(b - a) * 100}%"></u><s id="flecha"></s></div><button data-a="alerta" class="alerta">¡Alerta!</button></div>`; }
  else if (fase === 'final') {
    Sonido.toca(x.gano ? 'banda' : 'huye');
    r.innerHTML = `<div class="mapa ${x.gano ? 'huye' : 'escapa'}">${mapache(x.gano ? 'susto' : 'listo')}<div class="dice">${x.gano ? '¡Ay, nanita! ¡Ya me voy!' : '¡Gracias por la cooperacha!'}</div></div>${x.gano ? `<div class="ruido" aria-hidden="true"><b>¡Clan, clan!</b><b>¡Fiuuu!</b><b>¡Sáquese!</b></div>` : ''}<div class="caja"><h3>${x.gano ? '¡La banda hizo ruido!' : `Se llevó ${pesos(x.perdida)}`}</h3><p>${x.gano ? 'El Mapache salió corriendo. No perdiste ni un peso.' : 'Solo de lo ganado hoy. Tus ahorros y mejoras están a salvo.'}</p></div>`;
  }
  else if (fase === 'prep') { Sonido.atenua(false); r.innerHTML = `<div class="prep"><b id="cuenta"></b><span>Prepárate: ya vuelven los pedidos</span></div>`; }
}
function pintaRobo() {
  const x = j.robo; if (!x) return;
  if (x.fase === 'juego') { const f = $('flecha'); if (f) f.style.left = x.pos * 100 + '%'; }
  if (x.fase === 'prep') { const n = Math.max(1, Math.ceil(ROBO.prep - x.t)), c = $('cuenta'); if (c && +c.textContent !== n) { c.textContent = n; Sonido.toca('cuenta'); } }
}

// ---------- Efectos ----------
let tAviso;
let tCartel;
function cartel(k, d) { const c = $('cartel'), e = EVENTOS[k]; c.innerHTML = `${ICONO['e_' + k]()}<div><b>${e.n}</b><span>${d || e.e}</span></div>`; c.className = 've'; clearTimeout(tCartel); tCartel = setTimeout(() => { c.className = ''; }, 4000); }
function aviso(t, cl = '', ms = 1900) { const a = $('aviso'); a.textContent = t; a.className = 've ' + cl; clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = cl; }, ms); }
const centro = el => { const r = el.getBoundingClientRect(), o = $('app').getBoundingClientRect(); return [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2]; };
function brota(cl, x, y, html = '', ms = 1300, vars = '') { const d = document.createElement('div'); d.className = cl; d.style.cssText = `left:${x}px;top:${y}px;${vars}`; d.innerHTML = html; $('fx').append(d); setTimeout(() => d.remove(), ms); return d; }
function confeti(x, y) { if (reducido) return; const c = ['#e4117f', '#ffd23f', '#1fb5a8', '#ff7a1f', '#6cb33f', '#fff']; for (let i = 0; i < 18; i++) { const a = Math.random() * 6.3, d = 50 + Math.random() * 90; brota('conf', x, y, '', 900, `background:${c[i % 6]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 20}px`); } }
const vibra = p => { if (P.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
const sacude = el => { if (!reducido) el.animate([0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320 }); };
// El cliente se despide: feliz hacia un lado o molesto hacia el otro
function despide(i, bien) {
  const p = $('clientes').children[i] && $('clientes').children[i].querySelector('.persona'); if (!p || reducido) return;
  const r = p.getBoundingClientRect(), o = $('escena').getBoundingClientRect(), d = document.createElement('div');
  d.className = 'adios'; d.dataset.animo = bien ? 2 : 0; d.style.cssText = `left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px`; d.append(p.cloneNode(true)); $('escena').append(d);
  const l = i < 1 || (i < 2 && !bien) ? -1 : 1;
  d.animate(bien ? [{ transform: 'none' }, { transform: 'translateY(-16px)', offset: .22 }, { transform: 'none', offset: .4 }, { transform: `translateX(${l * o.width * .6}px)`, opacity: 0 }] : [{ transform: 'none' }, { transform: `translateX(${l * o.width * .6}px)`, opacity: 0 }], { duration: bien ? 850 : 700, easing: 'ease-in' }).onfinish = () => d.remove();
}
// El plato terminado sube de la tabla al cliente
function sirve(c, x, y) {
  if (reducido) return; const d = document.createElement('div'), [tx, ty] = centro($('tabla')); d.className = 'sale-plato';
  d.innerHTML = platoServido(c.lineas) + `<svg class="rayos" viewBox="0 0 64 30"><path d="M12 26L4 12M32 22V3M52 26l8-14" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M12 26L4 12M32 22V3M52 26l8-14" stroke="#ffd91a" stroke-width="5.5" stroke-linecap="round"/></svg>`;
  $('fx').append(d); d.animate([{ transform: `translate(${tx}px,${ty}px) scale(.5)`, opacity: 0 }, { transform: `translate(${x}px,${y + 34}px) scale(1.12)`, opacity: 1, offset: .35 }, { transform: `translate(${x}px,${y + 34}px) scale(1)`, opacity: 1, offset: .8 }, { transform: `translate(${x}px,${y + 10}px) scale(.6)`, opacity: 0 }], { duration: 1050, easing: 'ease-out', fill: 'both' }).onfinish = () => d.remove();
}
function monedas(x, y) {
  if (reducido) return; const [a, b] = centro($('hVenta'));
  for (let i = 0; i < 7; i++) { const m = brota('moneda', x, y, ICONO.pesos(), 1400), dx = (Math.random() - .5) * 90, dy = -20 - Math.random() * 50;
    m.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(1.1)`, offset: .35, easing: 'ease-in' }, { transform: `translate(calc(-50% + ${a - x}px),calc(-50% + ${b - y}px)) scale(.6)` }], { duration: 620 + i * 60, fill: 'forwards', easing: 'ease-out' }).onfinish = () => m.remove(); }
  setTimeout(() => { const v = document.querySelector('.venta'); v.animate([{ transform: 'none' }, { transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 260 }); }, 640);
}
const VIBRA = { mal: [40, 40, 40], quemado: 60, perdido: [70, 50, 70], cobro: [12, 30, 24], aTabla: 8, agrega: 8, alComal: 8, corte: 12, poder: 35 };
function suceso(t, d = {}) {
  sucio = true; if (VIBRA[t]) vibra(VIBRA[t]); const S = k => Sonido.toca(k);
  if (t === 'no') { S('no'); aviso(d.msg); }
  else if (t === 'mal') { S('mal'); sacude($('comanda')); aviso(d.msg, 'malo', 3200); }
  else if (t === 'alComal' || t === 'dobla') { S('comal'); const [x, y] = centro($('comal').children[d.i]); if (!reducido) brota('humo', x - 13, y - 20, '', 800); }
  else if (t === 'listo') S('listo');
  else if (t === 'quemado') { S('quemado'); sacude($('comal')); aviso('¡Se quemó! Toca para rasparlo.', 'malo'); }
  else if (t === 'agrega') S(d.k === 'verde' || d.k === 'roja' ? 'salsa' : 'agrega');
  else if (t === 'corte' || t === 'abre') S('corte');
  else if (t === 'aTabla') S('tabla');
  else if (t === 'tira' || t === 'raspa') S('tira');
  else if (t === 'quita' || t === 'deshace') { S('tabla'); if (d.k) aviso(`Quitaste: ${NOMBRE[d.k].toLowerCase()}.`); }
  else if (t === 'llega') S('llega');
  else if (t === 'repone' && d.solo) { S('bolsa'); aviso(`La banda surtió: ${d.lista.map(k => NOMBRE[k].toLowerCase()).slice(0, 2).join(' y ')}${d.lista.length > 2 ? ' y más' : ''}, ${pesos(d.costo)}.`); }
  else if (t === 'repone') { S('bolsa'); aviso(`El chalán fue por el mandado: ${pesos(d.costo)}.`); }
  else if (t === 'surtido') S('tabla');
  else if (t === 'empaca') S('bolsa');
  else if (t === 'empacado') S('listo');
  else if (t === 'evento') {
    const pr = d.k === 'pico' || d.k === 'cena', E = $('escena');
    if (d.fase === 'anuncio') { S('evento'); cartel(d.k); }
    else if (d.fase === 'empieza') { E.className = 'ev-' + d.k; $('chip').innerHTML = ICONO['e_' + d.k](); $('chip').setAttribute('aria-label', EVENTOS[d.k].n); $('chip').className = 've'; if (pr) { S('pico'); Sonido.pon('pico'); } }
    else { E.className = ''; $('chip').className = ''; if (pr) Sonido.pon('partida'); }
  }
  else if (t === 'poder') {
    S(d.k === 'jefe' ? 'jefe' : 'poder'); if (PODERES[d.k].dura) $('juego').dataset.poder = d.k;
    const [x, y] = centro($('escena')); brota('dia pd', x, y, `${PODERES[d.k].n}`, 1500);
    if (d.k === 'jefe') j.clientes.forEach((c, i) => { if (c) { const [a, b] = centro($('clientes').children[i]); brota('pop', a, b, '+Paciencia'); } });
  }
  else if (t === 'poderFin') { S('poderFin'); delete $('juego').dataset.poder; aviso(`Se acabó: ${PODERES[d.k].n.replace(/[¡!]/g, '')}.`); }
  else if (t === 'manos') { S('agrega'); const [x, y] = centro($('tabla')); brota('pop', x, y, '¡Taco armado!'); }
  else if (t === 'robo') abreRobo(d.fase);
  else if (t === 'perdido') { ultimo = d.c.cara; despide(d.i, false); S('perdido'); aviso(`Se fue un cliente sin comer (${j.perdidos} de ${j.limite}).`, 'malo', 2800); }
  else if (t === 'cobro') {
    S('cobro'); const [x, y] = centro($('clientes').children[d.i]); confeti(x, y); monedas(x, y); sirve(d.c, x, y); despide(d.i, true);
    brota('pop', Math.max(80, Math.min($('app').clientWidth - 80, x)), y, `+${pesos(d.venta)}<small>+${pesos(d.propina)} propina${d.picosa ? ' con salsa' : ''}</small>${d.racha > 1 ? `<small>Racha de ${d.racha}</small>` : ''}`);
  }
  else if (t === 'fin') { const f = d; pausado = true; Sonido.pon(null); setTimeout(() => { if (j && j.fin === f) resultados(f); }, 900); }
}

// ---------- Controles: tocar o arrastrar ----------
const dedos = new Map();
function accion(a, destino) {
  const [q, v] = a.split(':');
  if (q === 'pausa') return pausa();
  if (pausado || !j) return;
  if (q === 'roboListo') { Sonido.toca('boton'); return j.roboListo(); }
  if (q === 'alerta') return j.roboAlerta();
  if (j.bloqueado()) return;
  if (q === 'poder') j.usarPoder(v); else if (q === 'insumo') j.tocarInsumo(v, destino); else if (q === 'trompo') j.cortarPastor(destino);
  else if (q === 'comal') j.tocarComal(+v, destino); else if (q === 'tabla') j.tocarTabla(+v);
  else if (q === 'cliente') { if (guia) guia.pregunto = guia.i === 5 || guia.pregunto; j.elegir(v); Sonido.toca('boton'); }
  else if (q === 'tirar') j.tirar(); else if (q === 'deshacer') j.deshacer(); else if (q === 'reponer') j.reponer(); else if (q === 'entregar') j.entregar();
  sucio = true;
}
const arrastrable = a => /^(insumo|comal|tabla|trompo)/.test(a);
function soltar(a, x, y) {
  if (pausado || !j || j.bloqueado()) return;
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
  if (b.dataset.a === 'alerta') { e.preventDefault(); return accion('alerta'); } // cuenta al instante, no al levantar el dedo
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
  apagaVib: () => { P.vib = !P.vib; guarda(); ajustes(); vibra(40); },
  apagaRobo: () => { P.robo = !P.robo; guarda(); ajustes(); },
  repiteTutorial: () => { P.tutorial = false; diaSel = 1; guarda(); presentar(); },
  borrar: () => hoja(`<h2>¿Borrar tu progreso?</h2><p>Vas a perder ${pesos(P.dinero)}, tus mejoras y los días que ya abriste.</p><div class="acc">${boton('ajustes', 'No, conservarlo', 1)}${boton('borrarSi', 'Sí, borrar todo')}</div>`),
  borrarSi: () => { P = { ...nuevo(), vE: P.vE, vM: P.vM, robo: P.robo, vib: P.vib, mudo: P.mudo }; diaSel = 1; guarda(); cuentaHistoria(); },
  historia: cuentaHistoria, apagaMudo: () => { P.mudo = Sonido.mudo = !P.mudo; Sonido.volumen(); guarda(); ajustes(); },
  gSigue: () => { if (guia) guia.visto = true; }, gSalta: () => terminaGuia(),
};
$('app').addEventListener('click', e => {
  const b = e.target.closest('[data-b]'); if (!b || b.disabled) return; Sonido.abrir(); Sonido.toca('boton');
  const [f, v] = b.dataset.b.split(':'); if (f === 'compra') compra(v); else if (f === 'deco') compra(v, true); else if (f === 'equipa') equipa(v); else if (f === 'irDia') { diaSel = +v; pintaDia(); jornadas(); } else BOTON[f]();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); if (Sonido.ctx) document.hidden ? Sonido.ctx.suspend() : Sonido.ctx.resume(); });
// El navegador solo permite sonido después del primer toque
for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => Sonido.abrir());

// ---------- Tutorial: cada paso mira el estado real de la partida ----------
const enComal = k => j.comal.find(x => x && x.que === k), listoC = k => { const x = enComal(k); return x && j.estadoComal(x) === 'listo'; };
const enTabla = () => j.tabla.filter(x => x && x.base === 'taco'), conCarne = () => enTabla().filter(x => x.rell.length), faltaTop = () => j.tops.find(t => conCarne().length < 2 || conCarne().some(x => !x.tops.includes(t)));
const enComalN = k => j.comal.filter(x => x && x.que === k).length, primerListo = k => $('cm-' + j.comal.findIndex(x => x && x.que === k && j.estadoComal(x) === 'listo'));
// Primer pedido de la historia: doña Lucha acompaña con mensajes breves (m) y debajo va la instrucción (t)
const PASOS = [
  { m: 'Primero las tortillas, mijo.', t: 'Son dos: toca la tortilla dos veces.', el: () => $('in-tortilla'), ok: () => enComalN('tortilla') + enTabla().length >= 2 },
  { m: 'Ahora sí, ponles su carnita.', t: 'Toca el suadero para echarlo al comal.', el: () => $('in-suadero'), ok: () => enComal('suadero') || conCarne().length },
  { t: 'El anillo verde dice que ya está. Si se llena de rojo, se quema.', el: () => $('comal'), ok: () => listoC('tortilla') || enTabla().length },
  { t: 'Pasa las dos tortillas a la tabla.', el: () => primerListo('tortilla'), ok: () => enTabla().length >= 2 },
  { t: 'Espera el verde del suadero y tócalo: cae en los dos tacos.', el: () => $('cm-' + j.comal.indexOf(enComal('suadero'))), ok: () => conCarne().length >= 2 },
  { m: 'Pregúntale cuál salsa quiere.', t: 'Toca al cliente.', el: () => $('clientes').children[j.clientes.findIndex(Boolean)], ok: () => guia.pregunto },
  { m: '“De la verde, joven.”', t: 'Ponles cebolla, cilantro y salsa verde.', don: 1, el: () => { const f = faltaTop(); return f && $('in-' + f); }, ok: () => !faltaTop() },
  { t: 'Quedaron bien bonitos. Toca Entregar.', el: () => $('bEntregar'), ok: () => j.atendidos > 0 },
  { m: '¡Eso! Ya salió tu primera orden.', t: 'La barra de cada nota es su paciencia: entre más rápido, mejor propina.', el: () => $('escena'), boton: 1 },
];
const CARA_DON = 2;
function iniciaGuia() {
  const c = j.cola[0]; c.lineas = [{ plato: 'suadero', n: 2, tops: [...j.tops] }]; const otro = j.cola.find(x => x !== c && x.cara === CARA_DON); if (otro) otro.cara = c.cara; c.cara = CARA_DON; // el mismo vecino de la historia
  guia = { i: 0 }; j.congelar = j.sinQuemar = true; j.sinLlegadas = false; j.espera = 0;
}
function terminaGuia() { if (j) { j.congelar = j.sinQuemar = j.sinLlegadas = false; } guia = null; P.tutorial = true; guarda(); $('globo').classList.remove('ve'); document.querySelectorAll('.guia').forEach(e => e.classList.remove('guia')); }
function mueveGuia() {
  if (!guia || !j.llegaron) return; j.sinLlegadas = true;
  let p = PASOS[guia.i];
  while (p && (p.boton ? guia.visto : p.ok())) { guia.visto = false; p = PASOS[++guia.i]; }
  if (!p) return terminaGuia();
  const el = p.el(), g = $('globo');
  document.querySelectorAll('.guia').forEach(e => e !== el && e.classList.remove('guia')); if (el) el.classList.add('guia');
  if (guia.pint !== guia.i) { guia.pint = guia.i; $('gTexto').innerHTML = p.m ? `<b>${p.m}</b>${p.t}` : p.t; $('gCara').innerHTML = VINETAS.retrato(p.don ? 'don' : 'lucha'); $('gCara').dataset.animo = 2; $('gSigue').style.display = p.boton ? '' : 'none'; }
  g.classList.add('ve');
  if (el) { const o = $('app').getBoundingClientRect(), r = el.getBoundingClientRect(), arriba = r.top - o.top - g.offsetHeight - 16; g.style.top = (el.id === 'escena' || arriba < 50 ? Math.min(r.bottom - o.top + 14, o.height - g.offsetHeight - 8) : arriba) + 'px'; }
}

// ---------- Ciclo ----------
function ciclo(t) {
  const dt = previo ? Math.min(.1, (t - previo) / 1000) : 0; previo = t;
  if (j && !pausado) {
    j.tic(dt * (window.__vel || 1)); if (sucio) pinta(); pintaBarras(); mueveGuia();
    Sonido.chispas(j.bloqueado() ? 0 : j.comal.filter(Boolean).length);
  } else if (j && sucio && $('juego').classList.contains('activa')) pinta();
  requestAnimationFrame(ciclo);
}
$('iPesos').innerHTML = ICONO.pesos(); $('bAjustes').innerHTML = ICONO.ajustes(); $('iPuesto').innerHTML = ICONO.puesto(); $('iLibro').innerHTML = ICONO.libro(); $('iDias').innerHTML = ICONO.estrella();
$('telon').innerHTML = `<svg viewBox="0 0 400 760" preserveAspectRatio="none">${TOLDO(0, 370)}</svg>`;
$('chispas').innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${62 + i * 37 % 36}%;animation-delay:-${i * .47}s;animation-duration:${3 + i % 4 * .7}s"></i>`).join('');
// Presentación del estudio: breve y se salta con un toque
{ const e = $('estudio'), fuera = () => { if (e.className) return; e.className = 'fuera'; $('inicio').classList.add('entra'); if (!P.historia) cuentaHistoria(); setTimeout(() => e.remove(), 450); }; e.addEventListener('pointerdown', fuera); setTimeout(fuera, reducido ? 700 : 1700); }
inicio(); requestAnimationFrame(ciclo);
window.saleConTodo = { get jornada() { return j; }, get progreso() { return P; } }; // útil para pruebas
}
