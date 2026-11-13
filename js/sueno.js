// El sueño: lo que aparece en la sala a medida que giras y suena la música.
//
// "flujo" (0..1) sube mientras las cariocas giran (más rápido con música) y baja al parar. Es la fase de la luna:
//   luna nueva → se abren los lotos → suben las medusas → aurora → los koi salen del agua → luna llena: pasa la ballena.
// Cada cosa reacciona al sonido: las medusas laten con el pulso, la aurora dibuja el espectro, la luna suelta
// anillos en cada golpe, la lluvia sube en vez de caer y cada vuelta deja una estrella que se une a la anterior.
import * as THREE from 'three';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// luz pura: suma color sin tocar la transparencia del fondo (en realidad mixta, lo negro no tapa la sala)
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/* ---------- medusas ---------- */
function geoMedusa() {
  const pos = [], aV = [], aP = [], aA = [], idx = [];
  const SEG = 14, RINGS = 6;
  for (let i = 0; i <= RINGS; i++) {
    const v = i / RINGS, ang = v * Math.PI / 2, r = Math.sin(ang), y = Math.cos(ang) * 0.75;
    for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); aV.push(v); aP.push(0); aA.push(a); }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + SEG + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const T = 7, S = 8;
  for (let k = 0; k < T; k++) {
    const a = k / T * Math.PI * 2 + 0.3, base = pos.length / 3, rr = k % 2 ? 0.7 : 0.45;
    for (let s = 0; s <= S; s++) {
      const v = s / S, w = 0.04 * (1 - v * 0.7);
      for (const e of [-1, 1]) { pos.push(Math.cos(a) * rr - Math.sin(a) * w * e, -v, Math.sin(a) * rr + Math.cos(a) * w * e); aV.push(v); aP.push(1); aA.push(a); }
      if (s < S) { const q = base + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aV', new THREE.Float32BufferAttribute(aV, 1));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 1));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(aA, 1));
  g.setIndex(idx);
  return g;
}
const MED_VS = `attribute float aV; attribute float aP; attribute float aA; uniform float uT; uniform float uFase; uniform float uGolpe;
varying vec3 vN; varying vec3 vVw; varying float vV; varying float vP; varying float vA;
void main() {
  vec3 p = position; vec3 n = normalize(position + vec3(0.0, 0.2, 0.0));
  float c = 0.16 * sin(uFase) - 0.22 * uGolpe;
  if (aP < 0.5) { p.xz *= 1.0 + c * aV; p.y *= 1.0 - 0.6 * c; }
  else {
    p.xz *= 1.0 + c;
    p.y = -aV * (1.7 + 0.3 * sin(uFase - 1.2));
    p.x += sin(uT * 1.3 + aV * 5.0 + aA * 3.0) * 0.14 * aV;
    p.z += cos(uT * 1.1 + aV * 4.0 + aA * 2.0) * 0.14 * aV;
  }
  vV = aV; vP = aP; vA = aA;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * n); vVw = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const MED_FS = `uniform vec3 uC1; uniform vec3 uC2; uniform float uInt; varying vec3 vN; varying vec3 vVw; varying float vV; varying float vP; varying float vA;
void main() {
  vec3 col;
  if (vP < 0.5) {
    float rim = 1.0 - abs(dot(normalize(vN), normalize(vVw)));
    float ribs = pow(abs(sin(vA * 7.0)), 14.0) * vV;
    col = uC1 * (0.08 + 1.1 * rim * rim + 0.2 * vV * vV) + uC2 * ribs * 0.6;
  } else col = mix(uC1, uC2, vV) * (1.0 - vV) * 0.4;
  gl_FragColor = vec4(col * uInt, 1.0);
}`;

/* ---------- lotos de papel ---------- */
// cada pétalo: position = (lado -1..1, a lo largo 0..1, pliegue); aPet = (ángulo, anillo)
function geoLoto() {
  const pos = [], pet = [];
  const RING = [[8, 0], [6, 0.39]];
  RING.forEach(([n, off], k) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + off;
      const B = [0, 0, 0], ML = [-1, 0.45, 0], MC = [0, 0.5, 1], MR = [1, 0.45, 0], T = [0, 1, 0];
      for (const tri of [[B, MC, ML], [B, MR, MC], [ML, MC, T], [MC, MR, T]]) for (const v of tri) { pos.push(...v); pet.push(a, k); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPet', new THREE.Float32BufferAttribute(pet, 2));
  return g;
}
const LOTO_VS = `attribute vec2 aPet; attribute float aOpen; attribute float aGlow; varying float vT; varying float vS; varying float vK; varying float vGlow; varying float vFold;
void main() {
  float s = position.x, t = position.y, k = aPet.y;
  float el = mix(mix(1.38, 1.5, k), mix(0.22, 0.85, k), aOpen) + 0.35 * t * (1.0 - 0.6 * aOpen);
  float L = mix(1.0, 0.72, k);
  float d = 0.06 + L * t * cos(el), y = L * t * sin(el) - position.z * 0.07;
  float lat = s * 0.3 * L;
  float ca = cos(aPet.x), sa = sin(aPet.x);
  vec3 p = vec3(d * ca - lat * sa, y, d * sa + lat * ca);
  vT = t; vS = abs(s); vK = k; vGlow = aGlow; vFold = position.z;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
}`;
const LOTO_FS = `uniform vec3 uBase; uniform vec3 uTip; varying float vT; varying float vS; varying float vK; varying float vGlow; varying float vFold;
void main() {
  vec3 col = mix(uBase, uTip, clamp(vT * 0.9 + vK * 0.25, 0.0, 1.0));
  col *= 0.78 + 0.22 * vFold + 0.12 * vK - 0.1 * vS;
  col += uTip * vGlow * (0.25 + 0.5 * vT);
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------- aurora ---------- */
function geoAurora() {
  const SEG = 48, ang = [], v = [], idx = [];
  for (let i = 0; i <= SEG; i++) { const t = i / SEG; ang.push(t, t); v.push(0, 1); if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(ang, 1));
  g.setAttribute('aV', new THREE.Float32BufferAttribute(v, 1));
  g.setIndex(idx);
  return g;
}
const AUR_VS = `attribute float aT; attribute float aV; uniform float uT; uniform float uSeed; uniform float uR; varying float vT; varying float vV; varying float vA;
void main() {
  float a = (aT - 0.5) * 2.6 + uSeed;
  float r = uR + 0.3 * sin(a * 3.0 + uT * 0.25 + uSeed) + 0.12 * sin(a * 7.0 - uT * 0.4);
  vec3 p = vec3(sin(a) * r, 1.75 + aV * 1.0 + 0.12 * sin(a * 5.0 + uT * 0.5), -cos(a) * r);
  vT = aT; vV = aV; vA = a;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const AUR_FS = `uniform float uB[8]; uniform vec3 uC1; uniform vec3 uC2; uniform float uInt; uniform float uT; varying float vT; varying float vV; varying float vA;
void main() {
  float b = 0.0;
  for (int i = 0; i < 8; i++) b += uB[i] * max(0.0, 1.0 - abs(vT * 7.0 - float(i)));
  float rays = 0.55 + 0.45 * sin(vA * 60.0 + sin(vA * 13.0 + uT * 0.7) * 3.0);
  float h = smoothstep(0.0, 0.1, vV) * pow(1.0 - vV, 1.0 + 2.2 * (1.0 - b));
  float ends = smoothstep(0.0, 0.14, vT) * smoothstep(1.0, 0.86, vT);
  vec3 col = mix(uC1, uC2, clamp(vV * 1.3 + 0.2 * sin(vA * 4.0 + uT * 0.3), 0.0, 1.0));
  gl_FragColor = vec4(col * h * rays * ends * uInt * (0.3 + 0.9 * b), 1.0);
}`;

/* ---------- luna ---------- */
const LUNA_VS = `varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LUNA_FS = `uniform vec3 uCol; uniform float uFase; uniform float uPulso; uniform float uAnillo; uniform float uInt; varying vec2 vUv;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = vUv / 0.42; float r = length(q);
  vec3 col = vec3(0.0);
  if (r < 1.0) {
    vec3 n = vec3(q, sqrt(1.0 - r * r));
    float ps = 3.14159 * uFase;
    float lit = smoothstep(-0.05, 0.25, dot(n, vec3(sin(ps), 0.0, -cos(ps))));
    float mar = 0.75 + 0.25 * n2(q * 3.0 + 4.0) - 0.18 * smoothstep(0.5, 0.7, n2(q * 1.6));
    col = uCol * (0.04 + lit * mar * (0.9 + 0.3 * uPulso)) * smoothstep(1.0, 0.97, r);
  }
  float halo = exp(-max(r - 0.96, 0.0) * 3.4) * (0.05 + 0.3 * uFase + 0.25 * uPulso) * smoothstep(0.9, 1.0, r);
  float ar = 1.0 + uAnillo * 1.25;
  float ring = exp(-pow((r - ar) * 14.0, 2.0)) * (1.0 - uAnillo) * 0.7 * step(0.001, uAnillo);
  col += uCol * (halo + ring);
  col *= smoothstep(1.0, 0.8, length(vUv)) * uInt;
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------- ballena de luz ---------- */
function geoBallena() {
  const pos = [], aU = [], aS = [];
  const perfil = (u) => 0.165 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.75) * (1 - 0.35 * u) + 0.012;
  const add = (x, y, z, u) => { pos.push(x, y, z); aU.push(u); aS.push(Math.random()); };
  for (let i = 0; i < 1500; i++) {
    const u = Math.pow(Math.random(), 0.9), a = Math.random() * Math.PI * 2, h = perfil(u), sy = Math.sin(a);
    add(Math.cos(a) * h * 0.85, sy * h * (sy < 0 ? 0.8 : 1), 0.5 - u * 0.92, u);
  }
  for (let i = 0; i < 240; i++) {            // cola
    const s = i % 2 ? 1 : -1, t = Math.random(), c = Math.random();
    add(s * t * 0.27, 0.012 * Math.sin(t * 3), -0.45 - t * 0.09 - c * 0.1 * (1 - t * 0.7), 1 + t * 0.08);
  }
  for (let i = 0; i < 200; i++) {            // aletas
    const s = i % 2 ? 1 : -1, t = Math.random(), c = Math.random();
    add(s * (0.1 + t * 0.24), -0.08 - t * 0.09, 0.2 - t * 0.2 - c * 0.07 * (1 - t), 0.3);
  }
  for (let i = 0; i < 50; i++) { const t = Math.random(), c = Math.random(); add(0, perfil(0.68) + t * 0.035, 0.5 - 0.68 * 0.92 - c * 0.05 - t * 0.03, 0.68); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  return g;
}
const BAL_VS = `attribute float aU; attribute float aS; uniform float uT; uniform float uPx; uniform float uAgudos; varying float vU; varying float vTw;
void main() {
  vec3 p = position;
  p.y += sin(uT * 1.4 - aU * 3.2) * 0.055 * pow(aU, 1.5);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vU = aU; vTw = 0.55 + 0.45 * sin(uT * (2.0 + aS * 3.0) + aS * 40.0);
  gl_PointSize = uPx * (0.022 + 0.03 * aS + 0.025 * uAgudos * aS) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const BAL_FS = `uniform vec3 uC1; uniform vec3 uC2; uniform float uInt; varying float vU; varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(mix(uC1, uC2, clamp(vU, 0.0, 1.0)) * a * vTw * uInt, 1.0);
}`;

export const SUENO_MODOS = ['Apagado', 'Auto', 'Siempre'];

// c: { scene, world, renderer, GLOW, pois, mus, paleta(), agua: { pos, R, visible(), altura(x, z) } }
export function crearSueno(c) {
  const { scene, world, mus, pois } = c;
  const s = { modo: 1, flujo: 0, vuelo: 0, ballenaT: -1, vueltas: 0 };
  let espera = 0, tLuna = 9;

  /* medusas */
  const medGeo = geoMedusa();
  const medusas = Array.from({ length: 7 }, (_, i) => {
    const u = { uT: { value: 0 }, uFase: { value: i * 1.3 }, uGolpe: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uInt: { value: 0 } };
    const mesh = new THREE.Mesh(medGeo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: MED_VS, fragmentShader: MED_FS, side: THREE.DoubleSide, ...ADD }));
    mesh.frustumCulled = false; mesh.visible = false;
    world.add(mesh);
    const a = (35 + i * 48 + (i * 37) % 23) * Math.PI / 180;
    return { mesh, u, a, r: 1.7 + ((i * 0.37) % 1) * 1.0, y: 1.0 + ((i * 0.61) % 1) * 1.1, size: 0.1 + ((i * 0.29) % 1) * 0.07,
      vel: (i % 2 ? 1 : -1) * (0.02 + 0.02 * ((i * 0.53) % 1)), flash: 0, t0: 0, tint: new THREE.Color(), amp: 0 };
  });

  /* lotos */
  const LOTOS = 9;
  const lotoGeo = geoLoto();
  const lOpen = new THREE.InstancedBufferAttribute(new Float32Array(LOTOS), 1).setUsage(THREE.DynamicDrawUsage);
  const lGlow = new THREE.InstancedBufferAttribute(new Float32Array(LOTOS), 1).setUsage(THREE.DynamicDrawUsage);
  lotoGeo.setAttribute('aOpen', lOpen); lotoGeo.setAttribute('aGlow', lGlow);
  const lotoU = { uBase: { value: new THREE.Color() }, uTip: { value: new THREE.Color() } };
  const lotos = new THREE.InstancedMesh(lotoGeo, new THREE.ShaderMaterial({ uniforms: lotoU, vertexShader: LOTO_VS, fragmentShader: LOTO_FS, side: THREE.DoubleSide }), LOTOS);
  lotos.frustumCulled = false; lotos.visible = false;
  scene.add(lotos);
  const lotoP = Array.from({ length: LOTOS }, (_, i) => {
    const a = i * 2.399 + 0.6, r = 0.62 + ((i * 0.618) % 1) * 0.72;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, rot: i * 1.7, size: 0.085 + ((i * 0.41) % 1) * 0.05, open: 0, glow: 0 };
  });
  const lucesPos = new Float32Array(LOTOS * 3);
  const lucesGeo = new THREE.BufferGeometry();
  lucesGeo.setAttribute('position', new THREE.BufferAttribute(lucesPos, 3).setUsage(THREE.DynamicDrawUsage));
  const luces = new THREE.Points(lucesGeo, new THREE.PointsMaterial({ size: 0.09, map: c.GLOW, color: 0xffe9a8, ...ADD }));
  luces.frustumCulled = false; luces.visible = false;
  scene.add(luces);
  const _o = new THREE.Object3D();

  /* aurora */
  const aurGeo = geoAurora();
  const auroras = [0, 2.1, 4.2].map((seed, i) => {
    const u = { uT: { value: 0 }, uSeed: { value: seed }, uR: { value: 2.7 + i * 0.35 }, uB: { value: mus.bandas }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uInt: { value: 0 } };
    const mesh = new THREE.Mesh(aurGeo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: AUR_VS, fragmentShader: AUR_FS, side: THREE.DoubleSide, ...ADD }));
    mesh.frustumCulled = false; mesh.visible = false;
    world.add(mesh);
    return { mesh, u };
  });

  /* luna */
  const lunaU = { uCol: { value: new THREE.Color() }, uFase: { value: 0 }, uPulso: { value: 0 }, uAnillo: { value: 0 }, uInt: { value: 0 } };
  const luna = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({ uniforms: lunaU, vertexShader: LUNA_VS, fragmentShader: LUNA_FS, ...ADD }));
  luna.position.set(1.15, 2.3, -2.9);
  luna.visible = false;
  world.add(luna);

  /* ballena */
  const balU = { uT: { value: 0 }, uPx: { value: 500 }, uAgudos: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uInt: { value: 0 } };
  const ballena = new THREE.Points(geoBallena(), new THREE.ShaderMaterial({ uniforms: balU, vertexShader: BAL_VS, fragmentShader: BAL_FS, ...ADD }));
  ballena.frustumCulled = false; ballena.visible = false;
  ballena.scale.setScalar(3.4);
  world.add(ballena);
  const BAL_DUR = 44;

  /* estrellas: una por vuelta, unidas en constelación */
  const ST = 40, ST_VIDA = 14;
  const stPos = new Float32Array(ST * 3).fill(9999), stCol = new Float32Array(ST * 3), stLin = new Float32Array(ST * 6), stLinC = new Float32Array(ST * 6);
  const stGeo = new THREE.BufferGeometry(), stLGeo = new THREE.BufferGeometry();
  stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3).setUsage(THREE.DynamicDrawUsage));
  stGeo.setAttribute('color', new THREE.BufferAttribute(stCol, 3).setUsage(THREE.DynamicDrawUsage));
  stLGeo.setAttribute('position', new THREE.BufferAttribute(stLin, 3).setUsage(THREE.DynamicDrawUsage));
  stLGeo.setAttribute('color', new THREE.BufferAttribute(stLinC, 3).setUsage(THREE.DynamicDrawUsage));
  const stPts = new THREE.Points(stGeo, new THREE.PointsMaterial({ size: 0.075, map: c.GLOW, vertexColors: true, ...ADD }));
  const stLines = new THREE.LineSegments(stLGeo, new THREE.LineBasicMaterial({ vertexColors: true, ...ADD }));
  stPts.frustumCulled = stLines.frustumCulled = false;
  scene.add(stPts, stLines);
  const stars = Array.from({ length: ST }, () => ({ t: -99, prev: -1, col: new THREE.Color(), seed: Math.random() * 9 }));
  const stLast = [-1, -1];
  let stNext = 0;

  /* lluvia que sube */
  const RAIN = 140;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }), RAIN);
  rain.frustumCulled = false; rain.visible = false;
  const rPos = Array.from({ length: RAIN }, () => new THREE.Vector3()), rVel = new Float32Array(RAIN), rLife = new Float32Array(RAIN);
  const _rc = new THREE.Color();
  for (let n = 0; n < RAIN; n++) rain.setColorAt(n, _rc.set(0xffffff));
  scene.add(rain);
  let rNext = 0;
  function llover(n, pal) {
    for (let k = 0; k < n; k++) {
      const i = rNext; rNext = (rNext + 1) % RAIN;
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (c.agua.R - 0.1);
      rPos[i].set(c.agua.pos.x + Math.sin(a) * r, c.agua.pos.y, c.agua.pos.z + Math.cos(a) * r);
      rVel[i] = 0.5 + Math.random() * 0.9; rLife[i] = 3.2;
      rain.setColorAt(i, _rc.copy(pal.medusa[k % 3]).lerp(_rc2, 0.5));
    }
    rain.instanceColor.needsUpdate = true;
  }
  const _rc2 = new THREE.Color(0xffffff);

  const _w = new THREE.Vector3(), _cam = new THREE.Vector3();

  // onda de luz desde un punto: llega antes a las medusas cercanas
  s.pulso = (from, color, now) => {
    for (const m of medusas) {
      m.mesh.getWorldPosition(_w);
      m.t0 = now + _w.distanceTo(from) / 4;
      m.tint.copy(color);
    }
  };
  // una vuelta completa de una carioca: estrella nueva, campana y un poco más de sueño
  s.vuelta = (i, at, color, now) => {
    if (!s.modo) return;
    s.vueltas++;
    if (s.modo === 1) s.flujo = Math.min(1, s.flujo + 0.004);
    mus.campana(s.vueltas % 7 + (i ? 2 : 0), 0.07);
    const k = stNext; stNext = (stNext + 1) % ST;
    const st = stars[k];
    st.t = now; st.col.copy(color);
    const prev = stLast[i];
    st.prev = prev >= 0 && now - stars[prev].t < 6 ? prev : -1;
    stPos[k * 3] = at.x; stPos[k * 3 + 1] = at.y; stPos[k * 3 + 2] = at.z;
    stLast[i] = k;
  };
  s.setModo = (m) => { s.modo = m; if (m === 0) { s.ballenaT = -1; } };

  s.actualizar = (dt, now, camPos) => {
    const pal = c.paleta(), on = s.modo > 0;
    // cuánto se mueven las cariocas
    let e = 0, n = 0;
    for (const p of pois) if (p.active) { e += p.energy; n++; }
    e = n ? e / n : 0;
    mus.energia = e;
    if (s.modo === 2) s.flujo += (1 - s.flujo) * Math.min(1, dt * 0.6);
    else if (s.modo === 0) s.flujo = 0;
    else if (s.ballenaT < 0) {
      if (e > 0.25) s.flujo += dt * (0.011 + 0.014 * mus.nivel) * (0.5 + e);
      else if (e < 0.12) s.flujo -= dt * 0.02;
      s.flujo = Math.min(1, Math.max(0, s.flujo));
    }
    const f = s.flujo, golpe = mus.golpe && on;

    // luna llena → ballena
    espera -= dt;
    if (on && f >= 0.995 && s.ballenaT < 0 && espera <= 0) { s.ballenaT = 0; mus.cantoBallena(); }
    if (s.ballenaT >= 0) {
      const prev = s.ballenaT;
      s.ballenaT += dt;
      if (prev < 16 && s.ballenaT >= 16 || prev < 30 && s.ballenaT >= 30) mus.cantoBallena();
      if (s.ballenaT > BAL_DUR) { s.ballenaT = -1; espera = 25; if (s.modo === 1) s.flujo = 0.62; }
    }
    const kv = (f > 0.72 || s.ballenaT >= 0) && on ? 1 : f < 0.6 || !on ? 0 : s.vuelo > 0.5 ? 1 : 0;
    s.vuelo += (kv - s.vuelo) * Math.min(1, dt * 0.7);

    /* luna */
    luna.visible = on;
    if (on) {
      if (golpe && tLuna > 0.5 && f > 0.1) tLuna = 0;
      tLuna += dt * 0.9;
      lunaU.uCol.value.copy(pal.luna);
      lunaU.uFase.value = 0.08 + 0.92 * f;
      lunaU.uPulso.value = mus.pulso * (0.3 + 0.7 * f);
      lunaU.uAnillo.value = tLuna < 1 ? tLuna : 0;
      lunaU.uInt.value += (1 - lunaU.uInt.value) * Math.min(1, dt);
      luna.scale.setScalar(1 + 0.05 * mus.graves * f);
      luna.lookAt(camPos);
    } else lunaU.uInt.value = 0;

    /* medusas */
    const km = on ? sstep(0.2, 0.42, f) : 0;
    for (const m of medusas) {
      const u = m.u;
      u.uInt.value += (km - u.uInt.value) * Math.min(1, dt * 0.8);
      m.mesh.visible = u.uInt.value > 0.01;
      if (!m.mesh.visible) continue;
      if (m.t0 && now >= m.t0) { m.amp = 1; m.t0 = 0; }
      m.amp *= Math.exp(-dt * 3);
      m.a += m.vel * dt;
      const rise = u.uInt.value;
      m.mesh.position.set(Math.sin(m.a) * m.r, 0.45 + (m.y - 0.45) * rise * rise + 0.08 * Math.sin(now * 0.4 + m.a * 3), -Math.cos(m.a) * m.r);
      m.mesh.rotation.set(0.15 * Math.sin(now * 0.3 + m.a), m.a, 0.15 * Math.cos(now * 0.37 + m.a * 2));
      m.mesh.scale.setScalar(m.size * (1 + 0.25 * m.amp));
      u.uT.value = now;
      u.uFase.value += dt * (1.4 + 2.5 * mus.nivel);
      u.uGolpe.value = mus.pulso;
      const k = medusas.indexOf(m);
      u.uC1.value.copy(pal.medusa[k % 3]).lerp(m.tint, m.amp).multiplyScalar(0.75 + 0.5 * mus.medios + 1.2 * m.amp);
      u.uC2.value.copy(pal.medusa[(k + 1) % 3]);
    }

    /* lotos */
    const hayAgua = on && c.agua.visible();
    lotos.visible = luces.visible = hayAgua;
    if (hayAgua) {
      lotoU.uBase.value.copy(pal.loto[0]); lotoU.uTip.value.copy(pal.loto[1]);
      luces.material.color.copy(pal.luna);
      let op = 0;
      lotoP.forEach((l, i) => {
        const want = Math.min(1, Math.max(0, (f * 1.5 - i * 0.07) / 0.3)) * (0.9 + 0.1 * Math.sin(now * 0.7 + i)) + 0.07 * mus.nivel;
        l.open += (want - l.open) * Math.min(1, dt * 1.2);
        if (golpe && (i + s.vueltas + Math.floor(now * 2)) % 3 === 0) l.glow = 1;
        l.glow *= Math.exp(-dt * 3.5);
        const x = c.agua.pos.x + l.x, z = c.agua.pos.z + l.z, y = c.agua.altura(x, z) + 0.022;
        _o.position.set(x, y, z);
        _o.rotation.set(0, l.rot + now * 0.05, 0);
        _o.scale.setScalar(l.size * (1 + 0.06 * l.glow));
        _o.updateMatrix();
        lotos.setMatrixAt(i, _o.matrix);
        lOpen.array[i] = Math.min(1, l.open); lGlow.array[i] = l.glow * l.open;
        lucesPos[i * 3] = x; lucesPos[i * 3 + 1] = y + 0.03 * l.size / 0.1; lucesPos[i * 3 + 2] = z;
        op += l.open;
      });
      luces.material.opacity = Math.min(1, op / LOTOS * 1.2) * (0.5 + 0.5 * mus.pulso);
      lotos.instanceMatrix.needsUpdate = lOpen.needsUpdate = lGlow.needsUpdate = true;
      lucesGeo.attributes.position.needsUpdate = true;
    }

    /* aurora */
    const ka = on ? sstep(0.45, 0.72, f) * (0.35 + 0.65 * Math.min(1, mus.nivel * 1.6)) * (0.6 + 0.4 * Math.min(1, e * 1.5 + (s.modo === 2 ? 1 : 0))) : 0;
    for (const a of auroras) {
      a.u.uInt.value += (ka * 0.55 - a.u.uInt.value) * Math.min(1, dt * 1.5);
      a.mesh.visible = a.u.uInt.value > 0.005;
      a.u.uT.value = now;
      a.u.uC1.value.copy(pal.aurora[0]); a.u.uC2.value.copy(pal.aurora[1]);
    }

    /* ballena */
    ballena.visible = s.ballenaT >= 0;
    if (ballena.visible) {
      const t = s.ballenaT, u = t / BAL_DUR, th = -2.5 + 5.0 * u, R = 2.9;
      ballena.position.set(Math.sin(th) * R, 1.25 + 0.55 * Math.sin(u * Math.PI) + 0.08 * Math.sin(t * 0.6), -Math.cos(th) * R);
      ballena.rotation.set(-0.12 * Math.cos(u * Math.PI) + 0.05 * Math.sin(t * 1.4), Math.atan2(Math.cos(th), Math.sin(th)), 0.12, 'YXZ');
      const rt = c.renderer.getRenderTarget();
      balU.uPx.value = (rt ? rt.height : c.renderer.domElement.height) * 0.5 * 1.7;
      balU.uT.value = now; balU.uAgudos.value = mus.agudos;
      balU.uC1.value.copy(pal.luna); balU.uC2.value.copy(pal.medusa[1]);
      balU.uInt.value = Math.min(1, t / 5, (BAL_DUR - t) / 5) * (0.9 + 0.5 * mus.pulso);
    }

    /* lluvia que sube */
    if (golpe && hayAgua && (f > 0.6 || s.ballenaT >= 0)) llover(s.ballenaT >= 0 ? 8 : 4, pal);
    let any = false;
    for (let i = 0; i < RAIN; i++) {
      if (rLife[i] <= 0) continue;
      any = true;
      rLife[i] -= dt;
      rVel[i] *= Math.exp(-dt * 0.5);
      rPos[i].y += rVel[i] * dt;
      _o.position.copy(rPos[i]);
      _o.rotation.set(rLife[i] * 2, rLife[i] * 1.5, 0);
      _o.scale.setScalar(rLife[i] > 0 ? Math.min(1, rLife[i] * 0.8) * Math.min(1, (3.2 - rLife[i]) * 4) : 0);
      _o.updateMatrix();
      rain.setMatrixAt(i, _o.matrix);
    }
    rain.visible = any;
    if (any) rain.instanceMatrix.needsUpdate = true;

    /* estrellas */
    let nl = 0;
    for (let k = 0; k < ST; k++) {
      const st = stars[k], age = now - st.t, j = k * 3;
      let b = 0;
      if (age < ST_VIDA && on) b = Math.min(1, age * 4) * Math.min(1, (ST_VIDA - age) / 4) * (0.55 + 0.45 * Math.sin(now * 3 + st.seed) + 0.6 * mus.agudos);
      st.b = b;
      stCol[j] = st.col.r * b; stCol[j + 1] = st.col.g * b; stCol[j + 2] = st.col.b * b;
    }
    for (let k = 0; k < ST; k++) {
      const st = stars[k];
      if (st.prev < 0 || st.b <= 0 || stars[st.prev].b <= 0) continue;
      const p = st.prev, b = Math.min(st.b, stars[p].b) * 0.45, q = nl * 6;
      for (let d = 0; d < 3; d++) { stLin[q + d] = stPos[k * 3 + d]; stLin[q + 3 + d] = stPos[p * 3 + d]; }
      stLinC[q] = stLinC[q + 3] = st.col.r * b; stLinC[q + 1] = stLinC[q + 4] = st.col.g * b; stLinC[q + 2] = stLinC[q + 5] = st.col.b * b;
      nl++;
    }
    stLGeo.setDrawRange(0, nl * 2);
    stGeo.attributes.color.needsUpdate = stGeo.attributes.position.needsUpdate = true;
    stLGeo.attributes.position.needsUpdate = stLGeo.attributes.color.needsUpdate = true;
  };

  return s;
}
