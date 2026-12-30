// ¡Sale con todo! — Música grabada (carpeta musica/) y efectos de cocina con Web Audio.
'use strict';
const Sonido = {
  ctx: null, efectos: .8, musica: .7, baja: 1, mudo: false, quiere: null, actual: null, cintas: {},
  abrir() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = this.ctx = new A(), n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      // Todo pasa por un compresor: nada satura aunque suenen muchas cosas juntas
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination);
      this.sal = c.createGain(); this.sal.connect(comp); this.mus = c.createGain(); this.mus.connect(comp); this.volumen();
      // Chisporroteo continuo del comal
      const s = c.createBufferSource(), f = c.createBiquadFilter(); this.chis = c.createGain();
      s.buffer = b; s.loop = true; f.type = 'highpass'; f.frequency.value = 4200; this.chis.gain.value = 0;
      s.connect(f).connect(this.chis).connect(this.sal); s.start();
      if (this.quiere) this.pon(this.quiere);
    } catch (e) { this.ctx = null; }
  },
  nota(f, dur, tipo = 'sine', v = .2, t = 0, f2, sal) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t;
    o.type = tipo; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + dur);
    g.gain.setValueAtTime(.0001, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0001, a + dur);
    o.connect(g).connect(sal || this.sal); o.start(a); o.stop(a + dur + .02);
  },
  soplo(dur, fr, v = .2, t = 0, q = 1, tipo = 'bandpass', sal) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t;
    s.buffer = this.ruido; f.type = tipo; f.frequency.value = fr; f.Q.value = q;
    g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + dur);
    s.connect(f).connect(g).connect(sal || this.sal); s.start(a, Math.random()); s.stop(a + dur);
  },
  toca(k) {
    if (!this.ctx || !this.efectos) return;
    ({
      boton: () => this.nota(520, .07, 'triangle', .15),
      comal: () => { this.soplo(.7, 5200, .22, 0, .6, 'highpass'); this.nota(150, .07, 'sine', .25); },
      listo: () => { this.nota(880, .12, 'sine', .11); this.nota(1320, .16, 'sine', .09, .07); },
      agrega: () => { this.soplo(.07, 2400, .25, 0, 2); this.nota(380, .06, 'triangle', .1); },
      salsa: () => this.nota(300, .16, 'sine', .16, 0, 620),
      corte: () => { this.soplo(.14, 3600, .25, 0, 4); this.soplo(.12, 5000, .2, .09, 4); },
      tabla: () => this.nota(210, .07, 'triangle', .28, 0, 130),
      no: () => { this.nota(190, .1, 'square', .05); this.nota(150, .14, 'square', .05, .09); },
      mal: () => { this.nota(240, .18, 'sawtooth', .08, 0, 170); this.nota(180, .28, 'sawtooth', .08, .16, 110); },
      quemado: () => { this.soplo(.6, 900, .22, 0, .7); this.nota(170, .35, 'sawtooth', .06, 0, 80); },
      tira: () => this.soplo(.18, 600, .3),
      cobro: () => { this.soplo(.05, 5000, .2, 0, 3); [1046, 1318, 1568].forEach((f, i) => this.nota(f, .22, 'triangle', .13, .04 + i * .07)); },
      llega: () => { this.nota(660, .09, 'triangle', .1); this.nota(784, .13, 'triangle', .1, .1); },
      perdido: () => { this.nota(392, .2, 'triangle', .14); this.nota(311, .2, 'triangle', .14, .17); this.nota(233, .4, 'triangle', .14, .34); },
      pico: () => [0, .16, .32].forEach(t => this.nota(988, .1, 'square', .06, t)),
      bolsa: () => [0, .1, .22].forEach(t => this.soplo(.09, 3000, .2, t, .8)),
      estrella: () => { this.nota(1046, .3, 'triangle', .16); this.nota(1568, .4, 'sine', .1, .05); this.soplo(.3, 7000, .1, 0, 1, 'highpass'); },
      telon: () => this.soplo(.35, 1400, .2, 0, .8),
      poder: () => [523, 659, 784, 1046].forEach((f, i) => this.nota(f, .2, 'triangle', .14, i * .06)),
      jefe: () => { this.nota(440, .14, 'triangle', .14); this.nota(660, .3, 'triangle', .14, .12); },
      poderFin: () => this.nota(700, .22, 'triangle', .1, 0, 350),
      evento: () => [0, .14, .28].forEach((t, i) => this.nota([784, 784, 1046][i], .13, 'triangle', .13, t)),
      ojo: () => [0, .28].forEach(t => { this.nota(220, .22, 'triangle', .16, t, 165); }),
      // La banda del barrio: cazuelas, silbato y griterío de lámina
      banda: () => { for (let i = 0; i < 12; i++) { this.soplo(.09, 2600 + i % 3 * 900, .3, i * .11, 6); this.nota([1210, 940, 1480][i % 3], .1, 'square', .035, i * .11); } [0, .45, .9].forEach(t => this.nota(2300, .32, 'sine', .08, t, 2700)); },
      huye: () => [0, .12, .24, .36, .48].forEach((t, i) => this.nota(500 - i * 60, .1, 'triangle', .13, t, 300 - i * 30)),
      cuenta: () => this.nota(620, .09, 'triangle', .13),
      compra: () => [784, 988, 1175].forEach((f, i) => this.nota(f, .18, 'triangle', .13, i * .08)),
    }[k] || (() => {}))();
  },
  chispas(n) { if (this.ctx) this.chis.gain.setTargetAtTime(Math.min(.05, n * .009), this.ctx.currentTime, .2); },
  volumen() { if (!this.ctx) return; const t = this.ctx.currentTime; this.sal.gain.setTargetAtTime(this.mudo ? 0 : this.efectos, t, .05); this.mus.gain.setTargetAtTime(this.mudo ? 0 : this.musica * this.baja, t, .15); },
  // Ambiente de las viñetas: un fondo continuo suave y sonidos sueltos que se repiten. Devuelve cómo apagarlo.
  ambiente(k) {
    if (!this.ctx) return () => {};
    const c = this.ctx, g = c.createGain(), s = c.createBufferSource(), f = c.createBiquadFilter(), t0 = c.currentTime, fijos = [];
    const N = (fr, d, tipo, v, t = 0, f2) => this.nota(fr, d, tipo, v, t, f2, g), B = (d, fr, v, t = 0, q = 1, tipo) => this.soplo(d, fr, v, t, q, tipo, g);
    const [tipo, fr, vol] = { barrio: ['lowpass', 420, .16], recuerdo: ['highpass', 4200, .05], cerrado: ['lowpass', 260, .14], cuaderno: ['lowpass', 320, .07], reapertura: ['bandpass', 900, .05], cliente: ['highpass', 4000, .06] }[k];
    const gf = c.createGain(); gf.gain.value = vol; s.buffer = this.ruido; s.loop = true; f.type = tipo; f.frequency.value = fr; s.connect(f).connect(gf).connect(g); s.start();
    g.gain.value = 0; g.gain.setTargetAtTime(1, t0, .4); g.connect(this.sal);
    const cada = (ms, fn, ya) => { if (ya !== undefined) fijos.push(setTimeout(fn, ya)); fijos.push(setInterval(fn, ms)); };
    const grillo = () => [0, .07, .14].forEach(t => N(4300, .05, 'sine', .018, t)), pajaro = () => [0, .13, .3].forEach((t, i) => N(2300 + i * 350, .1, 'sine', .03, t, 3000)), chis = () => B(.5, 5200, .1, 0, .6, 'highpass');
    const platos = () => { N(1900, .12, 'sine', .035); N(2700, .1, 'sine', .025, .09); };
    if (k === 'barrio') { const o = c.createOscillator(), og = c.createGain(), of = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(74, t0); o.frequency.linearRampToValueAtTime(52, t0 + 6); of.type = 'lowpass'; of.frequency.value = 260; og.gain.setValueAtTime(.16, t0); og.gain.exponentialRampToValueAtTime(.001, t0 + 7); o.connect(of).connect(og).connect(g); o.start(); o.stop(t0 + 7.1); fijos.push(setTimeout(() => { for (let i = 0; i < 14; i++) B(.08, 1500 + i % 3 * 500, .16, i * .07, 3); }, 1300)); cada(4300, grillo, 2500); cada(5200, chis, 3600); }
    if (k === 'recuerdo') { cada(3100, chis, 300); cada(2600, platos, 1100); cada(5200, () => [523, 659, 784, 659].forEach((n, i) => N(n, .5, 'triangle', .03, i * .32)), 700); }
    if (k === 'cerrado') { for (let i = 0; i < 20; i++) B(.09, 1100 + i % 4 * 420, .2, .15 + i * .075, 3); N(90, .3, 'sine', .2, 1.7, 55); cada(4800, () => N(640, .28, 'sine', .014, 0, 520), 3200); }
    if (k === 'cuaderno') { B(.32, 2600, .16, .2, .7); B(.2, 3600, .1, .42, .8); cada(5600, () => B(.24, 3000, .06, 0, .7), 4200); cada(1000, () => N(1500, .02, 'square', .008)); }
    if (k === 'reapertura') { cada(3700, pajaro, 400); cada(900, () => B(.28, 2300, .07, 0, 1.2), 200); cada(4100, () => { N(170, .09, 'triangle', .16, 0, 110); N(150, .09, 'triangle', .12, .16, 100); }, 1500); }
    if (k === 'cliente') { for (let i = 0; i < 7; i++) N(1250 + i * 60, .04, 'square', .03, .5 + i * .16); cada(2700, chis, 900); cada(3900, grillo, 1600); cada(5200, platos, 2800); }
    return () => { fijos.forEach(x => { clearTimeout(x); clearInterval(x); }); g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .18); s.stop(c.currentTime + 1.2); };
  },
  // Voz grabada: baja sola el ambiente. Devuelve cómo callarla.
  voz(b64, alTerminar) {
    if (!this.ctx || !b64) return () => {}; let f = null, fin = false; const c = this.ctx, t = atob(b64), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
    c.decodeAudioData(b.buffer).then(a => { if (fin) return; f = c.createBufferSource(); const g = c.createGain(); g.gain.value = 1.5; f.buffer = a; f.onended = () => { if (!fin && alTerminar) alTerminar(); }; f.connect(g).connect(this.sal); f.start(); }).catch(() => {});
    return () => { fin = true; if (f) try { f.stop(); } catch (e) { /* ya acabó */ } };
  },
  atenua(si) { this.baja = si ? .35 : 1; this.volumen(); }, // en pausa la música baja, no se corta
  // Las pistas viven en js/musica-*.js y se cargan solo cuando hacen falta (así también sirven sin servidor)
  cinta(k) {
    return this.cintas[k] = this.cintas[k] || (async () => {
      if (!(window.MUSICA && window.MUSICA[k])) await new Promise((si, no) => { const s = document.createElement('script'); s.src = `js/musica-${k === 'gana' || k === 'pierde' ? 'menu' : k}.js`; s.onload = si; s.onerror = no; document.head.append(s); });
      const m = window.MUSICA[k], t = atob(m.mp3), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      m.mp3 = ''; return { dura: m.dura, audio: await new Promise((si, no) => this.ctx.decodeAudioData(b.buffer, si, no)) };
    })().catch(() => null);
  },
  suelta(s) { if (!s) return; const t = this.ctx.currentTime; s.g.gain.setTargetAtTime(0, t, .2); s.f.stop(t + 1.2); },
  async pon(k) {
    this.quiere = k; if (!this.ctx) return;
    if (this.actual && this.actual.k === k) return;
    this.suelta(this.actual); this.actual = null; if (!k) return;
    const c = await this.cinta(k); if (!c || this.quiere !== k || (this.actual && this.actual.k === k)) return;
    const f = this.ctx.createBufferSource(), g = this.ctx.createGain(); f.buffer = c.audio;
    // Cada pista trae audio de más en las orillas: el bucle cierra sin silencio
    f.loop = true; f.loopStart = .5; f.loopEnd = .5 + c.dura;
    g.gain.value = 0; g.gain.setTargetAtTime(1, this.ctx.currentTime, .12); f.connect(g).connect(this.mus); f.start(0, .5); this.actual = { k, f, g };
  },
  async remate(k) { // fanfarria de fin de jornada y luego el tema del menú
    this.pon(null); if (!this.ctx) return; const c = await this.cinta(k); if (!c || this.quiere) return;
    const f = this.ctx.createBufferSource(), g = this.ctx.createGain(); f.buffer = c.audio; f.connect(g).connect(this.mus); f.start(); this.actual = { k, f, g };
    f.onended = () => { if (this.actual && this.actual.f === f) { this.actual = null; this.pon('menu'); } };
  },
};
