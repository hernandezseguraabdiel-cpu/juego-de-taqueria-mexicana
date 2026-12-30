// ¡Sale con todo! — Datos y balance. Aquí se ajusta casi todo lo jugable.
'use strict';

// Tiempos en segundos. listo = cuánto tarda en cocinarse; ventana = cuánto aguanta antes de quemarse.
const COCCION = {
  tortilla:   { listo: 3.5, ventana: 11 },
  gordita:    { listo: 6,   ventana: 13 },
  quesadilla: { listo: 6,   ventana: 12 },
  suadero:    { listo: 6,   ventana: 26 },
  longaniza:  { listo: 7,   ventana: 24 },
  tripa:      { listo: 10,  ventana: 22 }, // tarda más: hay que dejarla dorar
  chicharron: { listo: 5,   ventana: 26 },
};
const CARNES = ['suadero', 'longaniza', 'tripa', 'chicharron'];
const PORCIONES = 3; // cada montón de carne alcanza para tres platillos

const TOPS = ['cebolla', 'cilantro', 'verde', 'roja', 'limon'];
const NOMBRE = {
  tortilla: 'Tortilla', gordita: 'Gordita', queso: 'Queso', suadero: 'Suadero', longaniza: 'Longaniza',
  tripa: 'Tripa', chicharron: 'Chicharrón', pastor: 'Pastor',
  cebolla: 'Cebolla', cilantro: 'Cilantro', limon: 'Limón', verde: 'Salsa verde', roja: 'Salsa roja',
};

// cap = cuánto cabe en el recipiente; costo = pesos por unidad al reponer
const INSUMO = {
  tortilla: { cap: 14, costo: 1 }, gordita: { cap: 6, costo: 4 }, queso: { cap: 6, costo: 4 },
  suadero: { cap: 4, costo: 12 }, longaniza: { cap: 4, costo: 12 }, tripa: { cap: 4, costo: 15 },
  chicharron: { cap: 4, costo: 12 }, pastor: { cap: 12, costo: 4 },
  cebolla: { cap: 14, costo: .5 }, cilantro: { cap: 14, costo: .5 }, limon: { cap: 14, costo: .5 },
  verde: { cap: 14, costo: .5 }, roja: { cap: 14, costo: .5 },
};
const T_REPONER = 5;

// Platillos del menú. rell siempre en orden alfabético.
const MENU = {
  suadero:    { base: 'taco', rell: ['suadero'], precio: 18, uno: 'de suadero', dia: 1 },
  pastor:     { base: 'taco', rell: ['pastor'], precio: 18, uno: 'de pastor', dia: 2 },
  longaniza:  { base: 'taco', rell: ['longaniza'], precio: 18, uno: 'de longaniza', dia: 3 },
  campechano: { base: 'taco', rell: ['longaniza', 'suadero'], precio: 24, uno: 'campechano', varios: 'campechanos', dia: 3 },
  quesadilla: { base: 'quesadilla', rell: [], precio: 26, uno: 'quesadilla de queso', varios: 'quesadillas de queso', dia: 5 },
  quesaLonga: { base: 'quesadilla', rell: ['longaniza'], precio: 36, uno: 'quesadilla con longaniza', varios: 'quesadillas con longaniza', dia: 6 },
  quesaPastor:{ base: 'quesadilla', rell: ['pastor'], precio: 36, uno: 'quesadilla con pastor', varios: 'quesadillas con pastor', dia: 6 },
  quesaSuad:  { base: 'quesadilla', rell: ['suadero'], precio: 36, uno: 'quesadilla con suadero', varios: 'quesadillas con suadero', dia: 6 },
  gordita:    { base: 'gordita', rell: ['chicharron'], precio: 30, uno: 'gordita de chicharrón', varios: 'gorditas de chicharrón', dia: 7 },
  tripa:      { base: 'taco', rell: ['tripa'], precio: 24, uno: 'de tripa', dia: 8 },
};

// Día en que se abre cada ingrediente
const ABRE = { tortilla: 1, suadero: 1, cebolla: 1, cilantro: 1, verde: 1, pastor: 2, roja: 2, longaniza: 3, limon: 3, queso: 5, gordita: 7, chicharron: 7, tripa: 8 };
const DIA_STOCK = 4, DIA_PICO = 6, DIA_LLEVAR = 8;

const DIAS = [
  // clientes, intervalo entre llegadas, paciencia base, platillos máx., renglones máx., prob. de modificar, meta (parte de la venta posible)
  { titulo: 'Se abre el puesto',   clientes: 5,  cada: 22, pac: 95, max: 2, reng: 1, mod: .15, meta: .55 },
  { titulo: 'Llegó el trompo',     clientes: 6,  cada: 21.5, pac: 93, max: 2, reng: 1, mod: .3,  meta: .58 },
  { titulo: 'Noche de campechanos',clientes: 7,  cada: 21, pac: 92, max: 3, reng: 2, mod: .35, meta: .6 },
  { titulo: 'Se acaba el mandado', clientes: 8,  cada: 21, pac: 92, max: 3, reng: 2, mod: .4,  meta: .6 },
  { titulo: 'Con queso, por favor',clientes: 8,  cada: 22, pac: 93, max: 3, reng: 2, mod: .4,  meta: .62 },
  { titulo: 'Hora pico',           clientes: 10, cada: 22, pac: 92, max: 3, reng: 2, mod: .45, meta: .62 },
  { titulo: 'Gorditas recién hechas', clientes: 10, cada: 21, pac: 90, max: 4, reng: 2, mod: .5, meta: .64 },
  { titulo: 'Tripa y para llevar', clientes: 11, cada: 20.5, pac: 88, max: 4, reng: 3, mod: .5,  meta: .65 },
  { titulo: 'Sábado de futbol',    clientes: 12, cada: 19.5, pac: 84, max: 4, reng: 3, mod: .55, meta: .66 },
  { titulo: 'Viernes de quincena', clientes: 14, cada: 18.5, pac: 80, max: 5, reng: 3, mod: .6,  meta: .68 },
];
function configDia(d) {
  if (d <= DIAS.length) return { ...DIAS[d - 1] };
  const e = Math.min(d - DIAS.length, 12); // después del día 10 sigue subiendo poco a poco, con tope
  return { titulo: 'La fama del barrio', clientes: 14 + Math.floor(e / 2), cada: 18 - e * .3, pac: 79 - e * 1.3, max: 5, reng: 3, mod: .6, meta: .68 + e * .005 };
}

const NOVEDADES = {
  2: [{ i: 'pastor', t: 'Tacos al pastor', p: ['Calienta la tortilla y pásala a la tabla.', 'Toca el trompo para cortar la carne: cae directo en el taco.', 'Cada corte gasta un punto. Espera a que se vuelva a dorar.'] },
      { i: 'roja', t: 'Salsa roja', p: ['“Con todo” ahora también lleva salsa roja.'] }],
  3: [{ i: 'campechano', t: 'Campechanos', p: ['Llevan suadero y longaniza en el mismo taco.', 'Pon los dos montones en el comal y agrega uno después del otro.'] },
      { i: 'limon', t: 'Limón', p: ['“Con todo” ahora también lleva limón.'] }],
  4: [{ i: 'chalan', t: 'Los ingredientes se acaban', p: ['La rayita de cada recipiente indica cuánto queda.', 'Toca “Reponer” para surtir todo lo que esté a la mitad o menos.', 'Tarda unos segundos y cuesta, así que pídelo antes de que se acabe.'] }],
  5: [{ i: 'quesadilla', t: 'Quesadillas', p: ['Calienta la tortilla, pásala a la tabla y ponle queso.', 'Tócala en la tabla: se dobla y regresa al comal.', 'Déjala ahí hasta que se derrita el queso.'] }],
  6: [{ i: 'quesaLonga', t: 'Quesadillas con carne', p: ['Agrega la carne antes de doblarla.'] },
      { i: 'pico', t: 'Hora pico', p: ['A media jornada los clientes llegan casi al mismo tiempo. Deja carne lista en el comal.'] }],
  7: [{ i: 'gordita', t: 'Gorditas de chicharrón', p: ['Calienta la gordita y pásala a la tabla.', 'Tócala para abrirla.', 'Rellénala con chicharrón prensado caliente.'] }],
  8: [{ i: 'tripa', t: 'Tacos de tripa', p: ['Tarda más en dorarse. Ponla al comal con tiempo.'] },
      { i: 'bolsa', t: 'Pedidos para llevar', p: ['Primero toca “Empacar” y luego entrega la bolsa.', 'Estos clientes traen prisa, pero pagan un poco más.'] }],
};

const MEJORAS = {
  comal: { n: 'Comal más grande', precios: [220, 520], efecto: ['6 lugares', '8 lugares', '10 lugares'], valor: [6, 8, 10], dia: 1 },
  trompo: { n: 'Mejor trompo', precios: [180, 420], efecto: ['3 cortes, se dora en 3.5 s', '4 cortes, se dora en 2.6 s', '6 cortes, se dora en 1.8 s'], valor: [[3, 3.5], [4, 2.6], [6, 1.8]], dia: 2 },
  caja: { n: 'Caja de seguridad', precios: [150, 360], efecto: ['El Mapache se lleva hasta 10%', 'Se lleva 6% como máximo', 'Se lleva 3% como máximo'], valor: [.1, .06, .03], dia: 3 },
  recipientes: { n: 'Recipientes amplios', precios: [160, 380], efecto: ['Capacidad normal', 'Cabe 50% más', 'Cabe el doble'], valor: [1, 1.5, 2], dia: 4 },
};
const DECO = {
  papel:   { n: 'Papel picado', precio: 120, efecto: 'Propinas 10% más altas', propina: .1 },
  luces:   { n: 'Serie de luces', precio: 160, efecto: 'Clientes 8% más pacientes', pac: .08 },
  letrero: { n: 'Letrero de Doña Lucha', precio: 260, efecto: 'Propinas 15% más altas', propina: .15 },
  bocina:  { n: 'Bocina con cumbias', precio: 320, efecto: 'Clientes 10% más pacientes', pac: .1 },
  altar:   { n: 'Altarcito con flores', precio: 400, efecto: 'Puedes perder un cliente más', vida: 1 },
};

// ---------- Poderes de taquero ----------
// dia = cuándo se desbloquea; costo = carga que gasta (la barra llega a 100); dura y recarga en segundos.
// Reglas contra el abuso: tres equipados, uno activo a la vez y tres usos de cada uno por jornada.
const PODERES = {
  turbo:  { n: '¡Tortilla turbo!', c: 'Turbo', dia: 2, costo: 45, dura: 10, recarga: 30, e: 'Las tortillas se calientan al doble y cada toque pone dos complementos.' },
  jefe:   { n: '¡Ahorita sale, jefe!', c: 'Ahorita', dia: 3, costo: 55, dura: 0, recarga: 45, e: 'Todos los clientes recuperan parte de su paciencia.', sube: .35 },
  pastor: { n: 'El pastor legendario', c: 'Pastor', dia: 4, costo: 40, dura: 8, recarga: 30, e: 'El trompo da porciones listas sin esperar.' },
  salsa:  { n: 'Salsa de la buena', c: 'Salsa', dia: 5, costo: 45, dura: 15, recarga: 35, e: 'Los pedidos correctos dejan 60% más propina.', propina: 1.6 },
  paro:   { n: 'Paro de la banda', c: 'Paro', dia: 6, costo: 35, dura: 12, recarga: 35, e: 'Un ayudante repone los ingredientes solo y más rápido.', llega: 2 },
  manos:  { n: 'Manos de taquero', c: 'Manos', dia: 7, costo: 60, dura: 25, usos: 3, recarga: 45, e: 'Los siguientes 3 tacos de la tabla se arman solos si hay ingredientes listos.' },
};
const MAX_EQUIPADOS = 3, MAX_USOS = 3, CARGA = { max: 100, inicio: 20, pedido: 14, combo: 4, topeCombo: 4 };

// ---------- Eventos del barrio ----------
// duro = no se junta con otro evento duro en la misma parte de la jornada
const EVENTOS = {
  metro:   { n: 'Salió el Metro', dia: 3, duro: true, e: 'Llega una bolita de clientes casi al mismo tiempo, con pedidos chicos.' },
  siempre: { n: 'El cliente de siempre', dia: 4, e: 'Pide “lo de siempre”. Fíjate en el dibujo: ahí viene todo lo que lleva.' },
  oficina: { n: 'Pedido de la oficina', dia: 5, e: 'Una orden grande. Paga 35% más y espera más tiempo.' },
  pico:    { n: 'Hora pico', dia: 6, duro: true, e: 'Llegan muchos clientes seguidos. Deja carne lista en el comal.' },
  cena:    { n: 'Hora de la cena', dia: 7, duro: true, e: 'Llega más gente, pero todo se paga 25% mejor.' },
  lluvia:  { n: 'Se soltó la lluvia', dia: 8, duro: true, e: 'Todos quieren su pedido para llevar. Primero empaca y luego entrega.' },
};
const LO_DE_SIEMPRE = { plato: 'campechano', n: 2, sin: 'cebolla' }; // siempre pide lo mismo: el jugador se lo aprende

// “Ya te la sabes, carnal”: máximo una vez por jornada y nunca más de 10% de lo ganado ese día
const ROBO = { dia: 3, prob: .4, alerta: 1.6, cruce: 1.5, cruces: 6, zona: .28, final: 2.8, prep: 3.5 };
if (typeof module !== 'undefined') module.exports = { PODERES, MAX_EQUIPADOS, MAX_USOS, CARGA, EVENTOS, LO_DE_SIEMPRE, ROBO, COCCION, CARNES, PORCIONES, TOPS, NOMBRE, INSUMO, T_REPONER, MENU, ABRE, DIA_STOCK, DIA_PICO, DIA_LLEVAR, DIAS, configDia, NOVEDADES, MEJORAS, DECO };
