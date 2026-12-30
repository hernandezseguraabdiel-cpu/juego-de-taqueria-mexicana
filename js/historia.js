// ¡Sale con todo! — Historia inicial: seis viñetas con cámara, ambiente, voces y subtítulos que se escriben solos.
'use strict';
const GUION = [
  { k: 'barrio', t: [['', 'En mi barrio, la noche empieza cuando suena el comal.']] },
  { k: 'recuerdo', t: [['', 'Mi jefa decía que uno puede llegar cansado, sin ganas de hablar… pero unos taquitos siempre le componen tantito el día.']] },
  { k: 'cerrado', t: [['', 'El puesto llevaba años cerrado. Un día vine por unas cosas… y terminé quedándome a limpiar.']] },
  { k: 'cuaderno', t: [['', 'Ahí seguían sus recetas. Y sus pendientes conmigo.']] },
  { k: 'reapertura', t: [['', 'Yo puse lo que tenía ahorrado. La banda puso mesas, bancos y como veinte opiniones sobre la salsa.']] },
  { k: 'cliente', t: [['Cliente', 'A ver, joven… dos de suadero con todo. Vamos a ver si aprendiste.'], ['Nico', '¡Órale, don! Ahorita salen.']] },
];
const Historia = {
  n: -1, l: 0, reloj: null, listo: true, calla: () => {}, apaga: () => {}, alSalir: null,
  // alSalir(true) = “Prender el comal”; alSalir(false) = se saltó la historia
  abre(alSalir) {
    this.alSalir = alSalir; this.n = -1; this.l = 0; const h = this.el = document.getElementById('historia');
    h.className = 've'; h.innerHTML = `<div class="hSon"><div class="mini">${VINETAS.retrato()}</div><h2>La historia de Nico</h2><p>Suena mejor con el sonido puesto: lleva voces y ambiente del barrio.</p><button class="hoja-b pri" data-h="con">Activar sonido</button><button class="hoja-b" data-h="sin">Ver sin sonido</button><button class="hSalta" data-h="salta">Saltar historia</button></div>`;
    h.onclick = e => { const b = e.target.closest('[data-h]'), k = b ? b.dataset.h : this.n >= 0 && !this.final ? 'sigue' : ''; if (k) this[k](); e.stopPropagation(); };
    this.final = false;
  },
  con() { Sonido.mudo = false; Sonido.abrir(); Sonido.volumen(); this.monta(); },
  sin() { Sonido.mudo = true; Sonido.volumen(); this.monta(); },
  monta() {
    this.el.innerHTML = `<div class="hTop"><button data-h="audio" id="hAudio"></button><div class="hPun">${GUION.map(() => '<i></i>').join('')}</div><button class="hSalta" data-h="salta">Saltar</button></div><div id="hCuadro"></div><div class="hSub"><b id="hQuien"></b><p><span id="hTexto" aria-hidden="true"></span><span class="oculto" id="hLee" aria-live="polite"></span></p><button data-h="sigue" id="hSigue">Siguiente</button></div>`;
    this.pintaAudio(); this.cuadro(0);
  },
  pintaAudio() { const b = document.getElementById('hAudio'); if (!b) return; b.setAttribute('aria-label', Sonido.mudo ? 'Activar sonido' : 'Quitar sonido'); b.innerHTML = svg(FI('M8 24h12l16-14v44L20 40H8z', '#fff', 0) + (Sonido.mudo ? '<path d="M44 24l14 16M58 24L44 40" stroke="#ff8a7a" stroke-width="6" stroke-linecap="round"/>' : '<path d="M44 22q8 10 0 20M52 14q15 18 0 36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>')); },
  audio() { Sonido.mudo = !Sonido.mudo; Sonido.abrir(); Sonido.volumen(); this.pintaAudio(); if (!Sonido.mudo) { this.suena(); if (!this.final) this.habla(); } },
  suena() { this.apaga(); this.apaga = Sonido.mudo ? () => {} : Sonido.ambiente(GUION[this.n].k); },
  habla() { this.calla(); this.calla = Sonido.mudo || !window.VOCES ? () => {} : Sonido.voz(VOCES[`v${this.n + 1}${this.l ? 'b' : ''}`]); },
  cuadro(n) {
    this.n = n; this.l = 0; const c = document.getElementById('hCuadro'), d = document.createElement('div'), viejo = c.lastElementChild;
    d.className = 'hV cam' + (n + 1); d.innerHTML = VINETAS.cuadros[n](); c.append(d); if (viejo) { viejo.classList.add('sale'); setTimeout(() => viejo.remove(), 700); }
    [...this.el.querySelectorAll('.hPun i')].forEach((x, i) => { x.className = i <= n ? 'on' : ''; });
    this.suena(); this.linea();
  },
  linea() {
    const [q, t] = GUION[this.n].t[this.l], x = document.getElementById('hTexto'), b = document.getElementById('hQuien'); clearInterval(this.reloj);
    b.textContent = q; b.className = q ? 've ' + (q === 'Nico' ? 'nico' : '') : ''; document.getElementById('hLee').textContent = t; x.innerHTML = `<span></span><span class="falta"></span>`;
    // El texto completo ya ocupa su lugar: solo se va revelando, sin que brinquen los renglones
    const [a, f] = x.children; let i = 0; this.listo = false; this.escribe = k => { i = Math.min(t.length, k); a.textContent = t.slice(0, i); f.textContent = t.slice(i); if (i >= t.length) { this.listo = true; clearInterval(this.reloj); document.getElementById('hSigue').className = 'late'; } };
    document.getElementById('hSigue').className = ''; this.escribe(matchMedia('(prefers-reduced-motion:reduce)').matches ? t.length : 0); if (!this.listo) this.reloj = setInterval(() => this.escribe(i + 1), 46);
    this.habla();
  },
  sigue() {
    if (this.n < 0 || this.final) return;
    if (!this.listo) return this.escribe(999);
    if (this.l + 1 < GUION[this.n].t.length) { this.l++; return this.linea(); }
    if (this.n + 1 < GUION.length) return this.cuadro(this.n + 1);
    this.titulo();
  },
  titulo() {
    this.final = true; this.calla(); clearInterval(this.reloj); Sonido.toca('estrella'); this.el.classList.add('final');
    const d = document.createElement('div'); d.className = 'hTit'; d.innerHTML = `<img src="${document.getElementById('portada').src}" alt="¡Sale con todo!"><button class="hoja-b pri" data-h="prende">Prender el comal</button>`; this.el.append(d);
  },
  prende() { Sonido.toca('comal'); this.cierra(true); },
  salta() { this.cierra(false); },
  cierra(si) { clearInterval(this.reloj); this.calla(); this.apaga(); this.apaga = this.calla = () => {}; this.n = -1; const f = this.alSalir; this.alSalir = null; if (f) f(si, () => { this.el.className = ''; this.el.innerHTML = ''; }); },
};
