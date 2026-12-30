// Graba jugadas reales cuadro por cuadro. Uso: node trailer/grabar.js salida [toma]
const { foto, BANDERAS } = require('./foto.js');
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), SAL = process.argv[2], SOLO = process.argv[3], FPS = 30;
const bot = fs.readFileSync(RAIZ + '/pruebas/bot.js', 'utf8'), accion = bot.slice(bot.indexOf('function poder'), bot.indexOf('if (require.main'));
const TODO = { comal: 2, trompo: 2, recipientes: 2, deco: ['papel', 'luces', 'letrero', 'bocina', 'altar'] }, NADA = { comal: 0, trompo: 0, recipientes: 0, deco: ['papel'] };
// dia, mejoras, segundos, ritmo del bot y preparación de la escena
const TOMAS = {
  tacos: { dia: 3, mej: NADA, s: 3, ritmo: .21, pre: `C([['campechano',2,T]],.95,0);C([['pastor',2,T.slice(1)]],.9,2);M('tortilla',5);M('tortilla',5);M('suadero',9,3);M('longaniza',9,3);` },
  salsa: { dia: 3, mej: NADA, s: 3, ritmo: .24, pre: `C([['pastor',3,T]],.6,3);C([['longaniza',2,T]],.9,6);for(let i=0;i<3;i++)B('taco',['pastor'],[]);M('tortilla',4);M('tortilla',4);M('longaniza',9,3);` },
  pico2: { dia: 10, mej: TODO, s: 2.7, ritmo: .13, pre: `C([['suadero',3,T]],.4,4);C([['campechano',2,T]],.5,0);C([['tripa',1,T]],.6,9);for(let i=0;i<3;i++)B('taco',['suadero'],['cebolla','cilantro']);B('taco',['suadero'],[]);B('taco',['suadero'],[]);M('longaniza',9,2);M('tortilla',4);M('tripa',12,3);M('suadero',9,3);M('longaniza',2,3);`, luego: `j.avisa('evento',{k:'pico',fase:'empieza'});` },
  quesadilla: { dia: 6, mej: { ...NADA, comal: 1 }, s: 3, ritmo: .17, pre: `COCCION.quesadilla.listo=.7;C([['quesaLonga',2,['roja']]],.7,1);C([['suadero',2,T]],.8,3);M('tortilla',5);M('tortilla',5);M('longaniza',9,3);` },
  gordita: { dia: 7, mej: { ...NADA, comal: 1 }, s: 3, ritmo: .19, pre: `C([['gordita',2,T]],.7,7);C([['pastor',1,T]],.8,6);M('gordita',8);M('gordita',8);M('chicharron',9,3);` },
  pico: { dia: 10, mej: TODO, s: 2.7, ritmo: .14, pre: `C([['suadero',3,T],['tripa',1,T]],.7,4);C([['pastor',3,T]],.5,8);C([['quesaPastor',1,[]],['longaniza',2,T]],.35,9);for(const k of ['tortilla','tortilla','tortilla','tortilla'])M(k,5);M('suadero',9,3);M('tripa',12,3);M('longaniza',9,3);`, luego: `j.avisa('evento',{k:'pico',fase:'empieza'});` },
  quema: { dia: 9, mej: { ...NADA, comal: 1 }, s: 2.8, ritmo: 99, pre: `C([['tripa',2,T]],.26,2);C([['suadero',2,T]],.24,5);C([['pastor',2,T]],.22,8);M('tortilla',COCCION.tortilla.listo+COCCION.tortilla.ventana*j.fVentana-1.1);M('gordita',COCCION.gordita.listo+COCCION.gordita.ventana*j.fVentana-1.5);M('suadero',COCCION.suadero.listo+COCCION.suadero.ventana*j.fVentana-1.9,3);M('quesadilla',COCCION.quesadilla.listo+COCCION.quesadilla.ventana*j.fVentana-1.3);` },
  tienda: { dia: 10, mej: { comal: 1, trompo: 1, recipientes: 1, deco: ['papel'] }, s: 2.7, tienda: 1 },
  gana: { dia: 10, mej: TODO, s: 2.7, gana: 1 },
};
async function toma(b, n, t) {
  const dir = `${SAL}/${n}`; fs.mkdirSync(dir, { recursive: true });
  const p = await b.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 }); p.on('pageerror', e => console.log(n, 'ERR', e.message));
  await p.clock.install({ time: 1e12 });
  await p.addInitScript(([d, m]) => { localStorage.setItem('sale-con-todo.v1', JSON.stringify({ dia: d, dinero: 2650, mejoras: m, estrellas: { 1: 3 }, tutorial: true, robo: false, historia: true, vE: 0, vM: 0 })); let s = 5; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }, [t.dia, t.mej]);
  await p.goto('file://' + RAIZ + '/index.html'); await p.evaluate(() => document.fonts.ready); await p.clock.pauseAt(1e12 + 6e4);
  await p.clock.runFor(200);
  if (t.tienda) { await p.evaluate(() => document.querySelector('.tres [data-b=tienda]').click()); await p.clock.runFor(400); }
  else {
    await p.evaluate(() => document.querySelector('[data-b=jugar]').click()); await p.clock.runFor(200);
    await p.evaluate(() => document.querySelector('[data-b=empezar]').click()); await p.clock.runFor(900);
    await p.evaluate(`void 0;${accion};window.__ac=accion;{const j=saleConTodo.jornada;let id=500;const T=[...j.tops];j.clientes=[null,null,null];j.comal.fill(null);j.elegido=null;j.espera=3;
      const C=(l,f,c)=>{const i=j.clientes.indexOf(null);j.clientes[i]={id:'t'+id++,lineas:l.map(([plato,n,tops])=>({plato,n,tops:[...tops]})),llevar:false,max:90,p:90*f,cara:c,errores:0,estado:'espera'};j.llegaron++;j.elegido=j.elegido||j.clientes[i].id};
      const M=(que,t,porc=0)=>{j.comal[j.comal.indexOf(null)]={id:id++,que,t,porc,rell:[],tops:[]}};const B=(base,rell,tops)=>{const x={id:id++,base,rell,tops:[...tops],queso:false,cerrada:false};j.tabla[j.tabla.indexOf(null)]=x;j.sel.add(x.id)};document.getElementById('telon').remove();document.querySelectorAll('#fx .dia').forEach(e=>e.remove());${t.pre || ''}
      // marca de dedo en cada toque
      const dedo=e=>{if(!e)return;const r=e.getBoundingClientRect(),d=document.createElement('div');d.style.cssText='position:absolute;z-index:50;width:54px;height:54px;margin:-27px;border-radius:50%;border:5px solid #fff;background:#fff8;pointer-events:none;left:'+(r.left+r.width/2)+'px;top:'+(r.top+r.height/2)+'px';document.getElementById('app').append(d);d.animate([{transform:'scale(.5)',opacity:1},{transform:'scale(1.25)',opacity:0}],{duration:330,fill:'forwards'});setTimeout(()=>d.remove(),330)};
      const q=(m,f)=>{const o=j[m].bind(j);j[m]=(...a)=>{dedo(f(...a));return o(...a)}};
      q('tocarInsumo',k=>k==='pastor'?document.getElementById('trompo'):document.getElementById('in-'+k));q('tocarComal',i=>document.getElementById('cm-'+i));q('tocarTabla',i=>document.querySelector('[data-a="tabla:'+i+'"]'));q('entregar',()=>document.getElementById('bEntregar'));j.avisa('sel');${t.luego || ''}}`);
    await p.clock.runFor(34);
  }
  if (t.gana) { await p.evaluate(() => { const j = saleConTodo.jornada; j.ventas = 860; j.propinas = 214; j.atendidos = 14; j.terminar(true, 'ventas'); }); await p.clock.runFor(920); }
  let prox = .15, compras = [[.5, 'compra:comal'], [1.05, 'compra:trompo'], [1.6, 'deco:luces'], [2.1, 'deco:letrero']];
  for (let i = 0; i < t.s * FPS; i++) {
    const s = i / FPS;
    if (t.tienda && compras.length && s >= compras[0][0]) await p.evaluate(b => document.querySelector(`[data-b="${b}"]`)?.click(), compras.shift()[1]);
    if (!t.tienda && !t.gana && s >= prox) { prox += t.ritmo; await p.evaluate(() => { const j = saleConTodo.jornada; if (j && !j.fin) window.__ac(j); }); }
    await p.clock.runFor(i % 3 ? 33 : 34);
    // Las animaciones CSS avanzan al mismo paso que el reloj del juego
    await p.evaluate(() => { for (const a of document.getAnimations()) { a.__t = (a.__t === undefined ? 0 : a.__t) + 33.33; a.pause(); const f = a.effect.getComputedTiming().endTime; try { if (a.__t >= f) a.finish(); else a.currentTime = a.__t; } catch (e) { a.currentTime = a.__t; } } });
    await foto(p, `${dir}/${String(i).padStart(4, '0')}.jpg`, 92);
  }
  await p.close(); console.log(n, 'lista');
}
(async () => { const b = await chromium.launch({ args: BANDERAS }); await Promise.all(Object.entries(TOMAS).filter(([n]) => !SOLO || SOLO.split(',').includes(n)).map(([n, t]) => toma(b, n, t))); await b.close(); })();
