// Música de Carioca de Luz: música generativa propia, radios de internet y archivo local,
// todo pasado por un analizador para que el mundo reaccione al sonido.
//
// Cada fotograma, analizar() deja en el objeto:
//   nivel, graves, medios, agudos (0..1) · bandas[8] (espectro) · golpe (true el fotograma del pulso) · pulso (1 → 0)
// Las radios que no dan permiso de análisis (CORS) suenan igual, con un pulso de reserva.

const laut = (...st) => st.map((n) => 'https://stream.laut.fm/' + n);
const soma = (n) => [1, 2, 3].map((k) => 'https://ice' + k + '.somafm.com/' + n + '-128-mp3');

export const MUSICA = [
  { nombre: 'Sueño generativo', corto: 'Generativa', tipo: 'gen' },
  { nombre: 'Radio · Ambient (SomaFM Drone Zone)', corto: 'Radio Ambient', tipo: 'radio', urls: soma('dronezone') },
  { nombre: 'Radio · Chill (SomaFM Groove Salad)', corto: 'Radio Chill', tipo: 'radio', urls: soma('groovesalad') },
  { nombre: 'Radio · Trance (SomaFM The Trip)', corto: 'Radio Trance', tipo: 'radio', urls: soma('thetrip') },
  { nombre: 'Radio · Techno (laut.fm)', corto: 'Radio Techno', tipo: 'radio', urls: laut('techno', 'technoparty') },
  { nombre: 'Radio · Minimal (laut.fm)', corto: 'Radio Minimal', tipo: 'radio', urls: laut('minimal', 'techno') },
  { nombre: 'Tema propio (cancion.mp3)', corto: 'Tema propio', tipo: 'archivo', urls: ['cancion.mp3'] },
];

// música generativa: 96 pulsos por minuto, un acorde cada dos compases, escala pentatónica de re menor
const BPM = 96, PASO = 60 / BPM / 4;
const ACORDES = [
  { bajo: 38, notas: [57, 60, 64, 65] },
  { bajo: 34, notas: [57, 62, 64, 65] },
  { bajo: 41, notas: [57, 60, 64, 67] },
  { bajo: 36, notas: [55, 57, 62, 64] },
];
const ESCALA = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// bandas del espectro (índices del analizador, ~47 Hz cada uno)
const LIM = [1, 3, 6, 11, 20, 38, 72, 136, 256];

export function crearAudio() {
  const elA = new Audio(), elB = new Audio();     // elA pasa por el analizador; elB es la reserva sin análisis
  elA.crossOrigin = 'anonymous';
  elA.preload = elB.preload = 'none';

  const m = {
    el: elA, elementos: [elA, elB], indice: 0, tipo: 'gen', ok: false, iniciado: false, estado: '',
    nivel: 0, graves: 0, medios: 0, agudos: 0, golpe: false, pulso: 0, bandas: new Float32Array(8), real: false,
    energia: 0,          // 0..1: cuánto se mueven las cariocas (lo pone el juego); abre la música generativa
    ctx: null, salida: null,
    alCambiar: null,     // aviso de cambio de estado o de fuente
  };
  let nodos = null, intentos = [], genOn = true, intensidad = 0, paso = 0, tSig = 0, ruido = null;

  const decir = (t) => { m.estado = t; if (m.alCambiar) m.alCambiar(); };

  function crearCtx() {
    if (m.ctx) return;
    let ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    m.ctx = ctx;
    const mezcla = ctx.createGain(), an = ctx.createAnalyser(), comp = ctx.createDynamicsCompressor(), master = ctx.createGain();
    an.fftSize = 1024; an.smoothingTimeConstant = 0.55;
    master.gain.value = 0.9;
    mezcla.connect(an); mezcla.connect(comp); comp.connect(master); master.connect(ctx.destination);
    const gMedio = ctx.createGain();
    ctx.createMediaElementSource(elA).connect(gMedio).connect(mezcla);
    const gen = ctx.createGain(); gen.gain.value = 0; gen.connect(mezcla);
    const fx = ctx.createGain(); fx.connect(mezcla);
    // eco para campanas y cantos
    const envio = ctx.createGain(), eco = ctx.createDelay(1.5), ecoF = ctx.createBiquadFilter(), ecoG = ctx.createGain();
    eco.delayTime.value = PASO * 3; ecoF.type = 'lowpass'; ecoF.frequency.value = 2600; ecoG.gain.value = 0.42;
    envio.connect(eco); eco.connect(ecoF); ecoF.connect(ecoG); ecoG.connect(eco);
    const ecoGen = ctx.createGain(), ecoFx = ctx.createGain();
    ecoF.connect(ecoGen).connect(gen);
    const envioFx = ctx.createGain(), eco2 = ctx.createDelay(1.5), eco2G = ctx.createGain();
    eco2.delayTime.value = 0.61; eco2G.gain.value = 0.5;
    envioFx.connect(eco2); eco2.connect(eco2G); eco2G.connect(eco2); eco2.connect(ecoFx).connect(fx);
    const padF = ctx.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 600; padF.Q.value = 0.7;
    padF.connect(gen);
    const efectos = ctx.createGain(); efectos.connect(comp);       // sonidos del juego: no entran en el análisis
    m.salida = efectos;
    nodos = { an, gen, fx, envio, envioFx, padF };
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /* ---------- voces de la música generativa ---------- */
  function env(g, t, a, pico, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function pad(ac, t, dur) {
    const { ctx } = m;
    for (const n of ac.notas) for (const det of [-8, 8]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.04, t + 1.8);
      g.gain.setValueAtTime(0.04, t + dur);
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 2.2);
      o.connect(g).connect(nodos.padF);
      o.start(t); o.stop(t + dur + 2.3);
    }
  }
  function bombo(t, v) {
    const { ctx } = m, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    env(g, t, 0.004, 0.75 * v, 0.3);
    o.connect(g).connect(nodos.gen); o.start(t); o.stop(t + 0.36);
  }
  function bajo(n, t, v) {
    const { ctx } = m, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz(n);
    f.type = 'lowpass'; f.frequency.value = 420;
    env(g, t, 0.012, 0.3 * v, 0.55);
    o.connect(f).connect(g).connect(nodos.gen); o.start(t); o.stop(t + 0.62);
  }
  function plato(t, v) {
    const { ctx } = m, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 7500;
    env(g, t, 0.002, 0.06 * v, 0.05);
    s.connect(f).connect(g).connect(nodos.gen); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
  }
  function campana(n, t, v) {
    const { ctx } = m, f0 = hz(n);
    for (const [k, vol, d] of [[1, 1, 1.5], [2.76, 0.22, 0.5], [5.4, 0.08, 0.25]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f0 * k;
      env(g, t, 0.004, v * vol, d);
      o.connect(g); g.connect(nodos.gen); g.connect(nodos.envio);
      o.start(t); o.stop(t + d + 0.05);
    }
  }
  function tocarPaso(p, t) {
    const en = p % 16, ac = ACORDES[Math.floor(p / 32) % ACORDES.length], I = intensidad;
    if (p % 32 === 0) pad(ac, t, PASO * 32);
    // quietas: solo un latido por compás; al girar entra el bombo a negras, el plato y el arpegio
    if (en === 0) bombo(t, 0.45 + 0.4 * I);
    else if (en % 4 === 0 && I > 0.22) bombo(t, 0.25 + 0.6 * I);
    if (en === 0 || en === 10) bajo(ac.bajo, t, 0.6 + 0.4 * I);
    if (en % 4 === 2 && I > 0.45) plato(t, I);
    if (en % 2 === 0 && Math.random() < 0.1 + 0.6 * I) {
      const n = Math.random() < 0.6 ? ac.notas[Math.floor(Math.random() * 4)] + 12 : ESCALA[Math.floor(Math.random() * ESCALA.length)];
      campana(n, t, 0.05 + 0.07 * I);
    }
  }
  function planificar(dt) {
    const { ctx } = m;
    intensidad += (m.energia - intensidad) * Math.min(1, dt * 0.8);
    nodos.padF.frequency.setTargetAtTime(520 + 2100 * intensidad, ctx.currentTime, 0.4);
    if (!genOn) return;
    if (tSig < ctx.currentTime) { tSig = ctx.currentTime + 0.05; paso = Math.ceil(paso / 32) * 32; }
    while (tSig < ctx.currentTime + 0.3) { tocarPaso(paso, tSig); paso++; tSig += PASO; }
  }
  function fundirGen() {
    if (nodos) nodos.gen.gain.setTargetAtTime(genOn ? 0.85 : 0, m.ctx.currentTime, 0.5);
  }

  /* ---------- sonidos que pide el juego ---------- */
  // campana al completar una vuelta (solo con la música generativa, para no desafinar con la radio)
  m.campana = (grado, vel) => {
    if (!nodos || !genOn || m.ctx.state !== 'running') return;
    campana(ESCALA[((grado % ESCALA.length) + ESCALA.length) % ESCALA.length], m.ctx.currentTime + 0.01, vel);
  };
  m.cantoBallena = () => {
    if (!nodos || m.ctx.state !== 'running') return;
    const { ctx } = m, t = ctx.currentTime + 0.05;
    for (const [f0, f1, f2, t0] of [[150, 340, 205, 0], [230, 410, 290, 2.6]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.frequency.setValueAtTime(f0, t + t0);
      o.frequency.exponentialRampToValueAtTime(f1, t + t0 + 1.1);
      o.frequency.exponentialRampToValueAtTime(f2, t + t0 + 2.6);
      l.frequency.value = 5.5; lg.gain.value = 5; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t + t0);
      g.gain.exponentialRampToValueAtTime(0.1, t + t0 + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + t0 + 2.8);
      o.connect(g); g.connect(nodos.fx); g.connect(nodos.envioFx);
      o.start(t + t0); l.start(t + t0); o.stop(t + t0 + 2.9); l.stop(t + t0 + 2.9);
    }
  };

  /* ---------- fuentes ---------- */
  function siguiente() {
    const it = intentos.shift();
    if (!it) {
      // nada responde: vuelve la música generativa para no dejar el mundo en silencio
      const era = m.tipo;
      m.elegir(0);
      decir(era === 'radio' ? 'la radio no responde · suena la música generativa' : 'no encuentro el archivo · suena la música generativa');
      return;
    }
    m.el = it[1] ? elA : elB;
    m.ok = false;
    m.el.src = it[0];
    decir(m.iniciado ? 'cargando…' : 'suena con el primer clic o tecla');
    if (m.iniciado) m.reproducir();
  }
  m.reproducir = () => {
    const el = m.el;
    el.play().catch((e) => { if (e.name === 'NotAllowedError' && el === m.el) decir('pulsa cualquier tecla o clic para que suene'); });
  };
  for (const el of [elA, elB]) {
    el.addEventListener('playing', () => { if (el === m.el && m.tipo !== 'gen') { m.ok = true; decir('♪ sonando'); } });
    el.addEventListener('error', () => { if (el === m.el && m.tipo !== 'gen') { console.warn('Música: no carga', el.src); siguiente(); } });
  }
  function parar() { elA.pause(); elB.pause(); m.ok = false; }
  m.elegir = (i) => {
    const s = MUSICA[i];
    m.indice = i; m.tipo = s.tipo;
    parar();
    genOn = s.tipo === 'gen';
    fundirGen();
    if (genOn) { intentos = []; decir(m.iniciado ? '♪ música generativa' : 'suena con el primer clic o tecla'); return; }
    // radios: primero con análisis; si la emisora no lo permite, sin él
    intentos = s.tipo === 'radio' ? s.urls.flatMap((u) => [[u, true], [u, false]]) : s.urls.map((u) => [u, true]);
    siguiente();
  };
  m.archivo = (file) => {
    m.indice = -1; m.tipo = 'archivo';
    parar();
    genOn = false; fundirGen();
    intentos = [[URL.createObjectURL(file), true]];
    m.iniciado = true;
    m.desbloquear();
    siguiente();
  };
  // el navegador solo deja sonar audio tras un clic o tecla
  m.desbloquear = () => {
    const primera = !m.iniciado;
    m.iniciado = true;
    crearCtx();
    if (m.ctx && m.ctx.state === 'suspended') m.ctx.resume();
    fundirGen();
    if (genOn) { if (primera) decir('♪ música generativa'); } else if (m.el.paused && m.el.src) m.reproducir();
  };
  // ¿suena un archivo con el que sincronizar el replay?
  m.esArchivo = () => m.tipo === 'archivo' && m.ok;
  m.nombre = () => (m.indice < 0 ? 'Archivo' : MUSICA[m.indice].corto);

  /* ---------- análisis ---------- */
  const bins = new Uint8Array(512), crudo = new Float32Array(8);
  let pico = 0.3, medG = 0, ultimo = -9, mudo = 0, fase = 0;
  m.analizar = (dt, now) => {
    m.golpe = false;
    let real = false;
    if (nodos && m.ctx.state === 'running') {
      planificar(dt);
      nodos.an.getByteFrequencyData(bins);
      let tot = 0;
      for (let b = 0; b < 8; b++) {
        let s = 0;
        for (let i = LIM[b]; i < LIM[b + 1]; i++) s += bins[i];
        crudo[b] = s / (LIM[b + 1] - LIM[b]) / 255;
        tot += crudo[b];
      }
      real = tot > 0.03;
    }
    mudo = real ? 0 : mudo + dt;
    const suena = genOn ? !!nodos : m.ok && !m.el.paused;
    let g, md, ag;
    if (real) {
      let mx = 0;
      for (let b = 0; b < 8; b++) mx = Math.max(mx, crudo[b]);
      pico = Math.max(pico * Math.exp(-dt * 0.08), mx, 0.12);
      for (let b = 0; b < 8; b++) {
        const v = Math.pow(Math.min(1, crudo[b] / pico), 1.8);
        m.bandas[b] += (v - m.bandas[b]) * Math.min(1, dt * (v > m.bandas[b] ? 30 : 7));
      }
      g = Math.min(1, (crudo[0] + crudo[1]) * 0.5 / pico);
      md = Math.min(1, (crudo[2] + crudo[3] + crudo[4]) / 3 / pico);
      ag = Math.min(1, (crudo[5] + crudo[6] + crudo[7]) / 3 / pico * 1.6);
      if (g > medG * 1.25 + 0.07 && now - ultimo > 0.26) { m.golpe = true; ultimo = now; }
      medG += (g - medG) * Math.min(1, dt * 1.5);
    } else if (suena && mudo > 1.2) {
      // suena pero no se puede analizar: pulso de reserva a 124 por minuto
      fase += dt * 124 / 60;
      if (fase >= 1) { fase -= 1; m.golpe = true; }
      g = 0.15 + 0.6 * Math.exp(-fase * 5);
      md = 0.35 + 0.15 * Math.sin(now * 0.7);
      ag = 0.3 + 0.2 * Math.sin(now * 1.9);
      for (let b = 0; b < 8; b++) {
        const v = b < 2 ? g : 0.3 + 0.25 * Math.sin(now * (1.1 + b * 0.43) + b * 1.7);
        m.bandas[b] += (v - m.bandas[b]) * Math.min(1, dt * 12);
      }
    } else {
      // silencio: una respiración lenta para que el mundo no se quede quieto
      g = md = ag = 0.1 + 0.06 * Math.sin(now * 0.8);
      for (let b = 0; b < 8; b++) m.bandas[b] += (0.08 + 0.06 * Math.sin(now * 0.6 + b) - m.bandas[b]) * Math.min(1, dt * 3);
    }
    const k = Math.min(1, dt * 14);
    m.graves += (g - m.graves) * k; m.medios += (md - m.medios) * k; m.agudos += (ag - m.agudos) * k;
    m.nivel += ((g + md + ag) / 3 - m.nivel) * Math.min(1, dt * 4);
    m.pulso = m.golpe ? 1 : m.pulso * Math.exp(-dt * 6);
    m.real = real;
  };

  return m;
}
