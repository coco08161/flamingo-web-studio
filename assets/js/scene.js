// Flamingo Web Studio, Concept 1 "The Kinetic Monogram": the 3D stage.
// A white clay swoosh F, the studio logo (Blender GLB, 6 named parts), floats in a magenta infinity cove.
// Everything the story animates lives in the plain object `S`; main.js tweens it with GSAP.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const span = (t, a, b) => clamp01((t - a) / (b - a));
const io3 = (t) => (t = clamp01(t), t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // power3.inOut
const out3 = (t) => 1 - Math.pow(1 - clamp01(t), 3);                                            // power3.out

const C = {
  cove: '#B80A5C', bg: '#D1126A', clay: '#F7F4F1', ink: '#161616',
  pink: '#FC2F64', wing: '#FBC1D5', blush: '#FAD3E0', white: '#FFFFFF', magenta: '#D1126A',
};
const FLOOR = -1.42;

// How each part leaves the sculpture, and which UI piece it turns into.
// off = offset from home (world units, the bird is 2 tall), rot = degrees, board = Design-phase spot.
const PARTS = {
  head:    { off: [0.55, 0.62, 0.15],   rot: [10, -20, 6],    wire: 'hero',   card: 'gradient', size: [1.5, 1.0],   board: [0.0, 0.1, -0.2],    phone: [0.0, 0.5, -0.2] },
  beak:    { off: [0.85, 0.0, 0.55],    rot: [12, -35, -16],  wire: 'button', card: 'button',   size: [0.66, 0.24], board: [1.2, -0.5, 0.3],    phone: [0.55, -0.86, 0.3] },
  neck:    { off: [-0.75, 0.55, 0.35],  rot: [-12, 22, 10],   wire: 'text',   card: 'swatch',   size: [0.9, 0.6],   board: [-1.3, 0.85, 0.1],   phone: [-0.5, 1.55, 0.1] },
  bend:    { off: [-0.85, -0.15, -0.2], rot: [4, 18, -6],     wire: 'image',  card: 'type',     size: [1.0, 0.72],  board: [1.35, 0.75, 0.1],   phone: [0.42, 1.5, 0.1] },
  mid_bar: { off: [0.75, -0.6, 0.45],   rot: [6, -22, 10],    wire: 'nav',    card: 'grid',     size: [1.4, 0.24],  board: [0.0, -0.75, 0.2],   phone: [-0.05, -1.22, 0.2] },
  stem:    { off: [0.6, -0.22, 0.5],    rot: [18, 12, -14],   wire: 'column', card: 'photo',    size: [0.55, 1.0],  board: [-1.5, -0.2, 0.2],   phone: [-0.62, -0.35, 0.2] },
};
const ORDER = ['head', 'beak', 'neck', 'bend', 'mid_bar', 'stem'];
// the beak lifts a little out of the logo during the intro (same pose as LIFT in the Blender still)
const LIFT = { off: [0.12, 0.04, 0.18], rot: [4, -18, -6] };

export async function createStage({ canvas, modelUrl, shots, onFirstFrame, onSlow }) {
  // ------------------------------------------------------------------ renderer
  // Quality tier: phones and small or older machines start lighter. The governor further down then
  // lowers the resolution if frames still run slow, and calls onSlow (still page) if nothing helps.
  const coarse = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
  const dpr = window.devicePixelRatio || 1;
  // soft = no graphics card in use (software rendering, flagged by the check in <head>): fewer pixels, no MSAA
  const soft = document.documentElement.dataset.gpu === 'soft';
  const low = soft || coarse || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: !soft && !(coarse && dpr >= 2), powerPreference: 'high-performance',
  });
  const PR_MAX = soft ? Math.min(dpr, 0.75) : Math.min(dpr, low ? 1.25 : 1.5);
  const PR_MIN = Math.min(PR_MAX, soft ? 0.5 : 0.6);
  let pr = PR_MAX;
  // software rendering has no MSAA and draws below full size, so edges step. Once the picture stops
  // changing, draw it once at a higher pixel ratio: the browser scales it down, which smooths the edges.
  const REST_PR = soft ? Math.min(2, Math.max(1.5, dpr * 1.5)) : 0;
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // redrawn only when the sculpture moves (see draw)

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const target = new THREE.Vector3();

  // ------------------------------------------------------------------ studio: infinity cove + light
  const cove = new THREE.Mesh(coveGeometry(), new THREE.MeshStandardMaterial({ color: C.cove, roughness: 0.96, metalness: 0, envMapIntensity: 0.22 }));
  cove.receiveShadow = true;
  scene.add(cove);

  const key = new THREE.DirectionalLight(0xffffff, 3.1);
  key.position.set(-4.4, 5.2, 6.2);
  key.castShadow = true;
  const sm = low ? 1024 : 2048;               // lighter shadows on phones and small machines
  key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -5, near: 1, far: 24 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8206f, 0.55));

  const root = new THREE.Group();   // tilts with the cursor
  scene.add(root);

  // soft contact shadow under the floating sculpture (ambient occlusion feel)
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.2),
    new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x5c0030, transparent: true, depthWrite: false, opacity: 0.5 }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(-0.05, FLOOR + 0.003, 0.05);
  scene.add(blob);

  // ------------------------------------------------------------------ the sculpture
  const gltf = await new GLTFLoader().loadAsync(modelUrl);
  const clay = low
    ? new THREE.MeshStandardMaterial({ color: C.clay, roughness: 0.62, metalness: 0, envMapIntensity: 0.8 })
    : new THREE.MeshPhysicalMaterial({
    color: C.clay, roughness: 0.62, metalness: 0,
    sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffffff), envMapIntensity: 0.8,
  });
  const found = [];
  gltf.scene.traverse((o) => { if (o.isMesh && PARTS[o.name]) found.push(o); });
  if (found.length !== ORDER.length) throw new Error('flamingo.glb: expected ' + ORDER.length + ' parts, got ' + found.length);
  const parts = ORDER.map((name, i) => {
    const mesh = found.find((o) => o.name === name);
    mesh.material = clay;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return { name, i, mesh, cfg: PARTS[name], home: mesh.position.clone(), homeQ: mesh.quaternion.clone(), pos: new THREE.Vector3() };
  });

  // ------------------------------------------------------------------ UI pieces (wireframes, glowing cards, browser frames, grids)
  if (document.fonts && document.fonts.load) {
    await Promise.race([
      Promise.all([document.fonts.load('800 64px Archivo'), document.fonts.load('600 32px Figtree')]),
      new Promise((r) => setTimeout(r, 1500)),
    ]).catch(() => {});
  }
  const ui = new THREE.Group();
  root.add(ui);

  const grids = [
    { size: [6.2, 3.6], pos: [0, 0.25, -1.5], rot: [0, 0, 0] },
    { size: [7, 4.4], pos: [0, FLOOR + 0.006, 0.6], rot: [-90, 0, 0] },
    { size: [3.2, 2.6], pos: [2.5, 0.15, -0.5], rot: [0, -52, 0] },
  ].map((g, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...g.size),
      new THREE.MeshBasicMaterial({ map: gridTexture(g.size[0] / g.size[1], i === 1 ? 16 : 12), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(...g.pos);
    m.rotation.set(g.rot[0] * DEG, g.rot[1] * DEG, g.rot[2] * DEG);
    m.renderOrder = 1;
    m.visible = false;
    scene.add(m);
    return m;
  });

  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const pieces = parts.map((p, i) => {
    const [w, h] = p.cfg.size;
    const wire = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: wireTexture(p.cfg.wire, w / h), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    wire.renderOrder = 2;
    const pad = 0.16;
    const card = new THREE.Mesh(cardGeo, cardMaterial(p.cfg.card, w, h, pad, i));
    card.scale.set(w + pad * 2, h + pad * 2, 1);
    card.renderOrder = 3;
    wire.visible = card.visible = false;
    ui.add(wire, card);
    return { wire, card };
  });

  const frameData = await Promise.all(shots.map(async (s) => ({ ...s, tex: await browserTexture(s.src, s.url) })));
  const FW = 2.4;
  const frames = frameData.map((f, i) => {
    const h = FW * f.tex.image.height / f.tex.image.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(FW, h),
      new THREE.MeshBasicMaterial({ map: f.tex, transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthTest: false }));
    m.renderOrder = 4;
    m.visible = false;
    scene.add(m);
    return m;
  });

  // ------------------------------------------------------------------ state + layout
  const S = {
    intro: 0,       // 0 = dead-on flat logo, 1 = settled 3D orbit
    lift: 0,        // beak lifted a little out of the logo
    hero: 1,        // 1 = hero framing (sculpture beside the placard), 0 = story framing
    yaw: 22, pitch: 8, fov: 30, frame: 1,
    cursor: 1,
    explode: 0, morph: 0, card: 0, drift: 0, launch: 0, frames: 0, grids: 0,
  };
  const L = {};
  const P = { x: 0, y: 0, tx: 0, ty: 0 };

  function layout() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const aspect = w / h;
    const narrow = aspect < 0.9;
    L.narrow = narrow;
    L.baseH = 2.9;
    L.baseW = 2.75;                     // the mark is 2.22 wide and 2 tall
    const fit = Math.max(L.baseH, L.baseW / aspect);
    // hero: sculpture above the placard on narrow screens; on wide ones it sits in the space
    // right of the placard (and left of the step list), shrinking if that space is tight
    L.heroScale = 1;
    if (narrow) {
      L.heroScale = 1.1;                // a little side margin round the wide mark
      L.heroTx = 0;
      L.heroTy = -0.17 * fit;
    } else {
      const pad = Math.min(56, Math.max(20, w * 0.04));
      const left = pad + Math.min(440, w - 2 * pad) + 28;
      const right = w - pad - (w > 1020 ? 110 : 10);
      const avail = Math.max(220, right - left);
      // px per world unit. Turned toward the camera with its beak lifted, the 2.22-wide mark takes ~2.65 units
      // on screen, and its middle sits ~0.12 right of centre (the near, right side looks bigger)
      const ppu = Math.min(h / fit, avail / 2.65);
      L.heroScale = h / ppu / fit;
      L.heroTx = -((left + avail / 2) - w / 2) / ppu + 0.12;
      L.heroTy = 0.02;
    }
    L.storyTx = 0;
    L.storyTy = narrow ? -0.1 * fit : 0.05;
    L.offX = narrow ? 0.3 : 1;          // the exploded layout is compressed sideways on phones
    L.offY = narrow ? 1.45 : 1;
    L.sketchFrame = narrow ? 1.12 : 1.2;
    L.structFrame = narrow ? 1.4 : Math.max(1.3, 4.9 / aspect / L.baseH);
    L.designFrame = narrow ? 1.12 : Math.max(1.3, 4.9 / aspect / L.baseH);
    const sideX = aspect < 1.4 ? 1.8 : 2.1;
    L.launchFrame = narrow ? 1.02 : Math.max(1.42, (2 * sideX + 2.0) / (aspect * L.baseH));
    L.launchTx = 0;
    L.launchTy = narrow ? -0.036 * fit : -0.02;
    L.frames = narrow
      ? [{ p: [0.1, 1.1, 0.25], ry: 0, s: 0.66 }, { p: [-0.1, 0.0, 0.05], ry: 0, s: 0.66 }, { p: [0.1, -1.1, 0.3], ry: 0, s: 0.66 }]
      : [{ p: [0, 0.05, 0.6], ry: 0, s: 1 }, { p: [-sideX, -0.1, -0.35], ry: 22, s: 0.8 }, { p: [sideX, -0.1, -0.35], ry: -22, s: 0.8 }];
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
  }
  layout();
  const ro = new ResizeObserver(() => { layout(); lastKey = ''; if (!running) draw(0, performance.now() / 1000); });
  ro.observe(canvas);

  // ------------------------------------------------------------------ per frame
  const q = new THREE.Quaternion(), e = new THREE.Euler(), qCam = new THREE.Quaternion(), qRootInv = new THREE.Quaternion();
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const cardTime = [];
  pieces.forEach((pc) => cardTime.push(pc.card.material.uniforms.uTime));

  function draw(dt, t) {
    const k = 1 - Math.exp(-dt * 3.5);      // damped cursor
    P.x += (P.tx - P.x) * k;
    P.y += (P.ty - P.y) * k;

    // camera: dolly zoom from a near-orthographic front view into a 3D orbit
    const intro = S.intro;
    const fov = lerp(4, S.fov, intro);
    const fit = Math.max(L.baseH, L.baseW / camera.aspect) * S.frame * lerp(1, L.heroScale, S.hero);
    const dist = fit / (2 * Math.tan(fov * DEG / 2));
    const yaw = (S.yaw + P.x * 9 * S.cursor) * intro * DEG;
    const pitch = (S.pitch - P.y * 5 * S.cursor) * intro * DEG;
    const tx = lerp(lerp(L.storyTx, L.heroTx, S.hero), L.launchTx, S.frames);
    const ty = lerp(lerp(L.storyTy, L.heroTy, S.hero), L.launchTy, S.frames);
    target.set(tx, ty, 0);
    camera.fov = fov;
    camera.position.set(tx + dist * Math.sin(yaw) * Math.cos(pitch), ty + dist * Math.sin(pitch), dist * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(target);
    camera.near = Math.max(0.05, dist - 9);
    camera.far = dist + 40;
    camera.updateProjectionMatrix();

    // subtle tilt of the whole piece toward the cursor
    root.rotation.set(P.y * 0.06 * S.cursor * intro, P.x * 0.1 * S.cursor * intro, 0);
    qRootInv.copy(root.quaternion).invert();
    qCam.copy(qRootInv).multiply(camera.quaternion);   // camera rotation in root space

    const ex = S.explode;
    blob.material.opacity = 0.5 * (1 - io3(ex * 1.4)) * (0.6 + 0.4 * intro);

    for (const p of parts) {
      const c = p.cfg, i = p.i;
      let ox = c.off[0] * ex * L.offX, oy = c.off[1] * ex * L.offY, oz = c.off[2] * ex;
      let rx = c.rot[0] * ex, ry = c.rot[1] * ex, rz = c.rot[2] * ex;
      const s = 1;
      if (p.name === 'beak') {
        const lo = out3(S.lift);
        ox += LIFT.off[0] * lo; oy += LIFT.off[1] * lo; oz += LIFT.off[2] * lo;
        rx += LIFT.rot[0] * lo; ry += LIFT.rot[1] * lo; rz += LIFT.rot[2] * lo;
      }
      // gentle drift while apart
      ox += Math.sin(t * 0.55 + i * 1.7) * 0.025 * ex;
      oy += Math.cos(t * 0.45 + i * 2.3) * 0.035 * ex;

      const m = io3(span(S.morph, i * 0.06, i * 0.06 + 0.58));      // part -> UI piece
      p.pos.set(p.home.x + ox, p.home.y + oy, p.home.z + oz);
      const ps = s * (1 - m);
      p.mesh.visible = ps > 0.002;
      p.mesh.position.copy(p.pos);
      p.mesh.quaternion.copy(p.homeQ).multiply(q.setFromEuler(e.set(rx * DEG, ry * DEG, rz * DEG)));
      p.mesh.scale.setScalar(Math.max(ps, 0.0001));

      // UI twins: appear where the part was, then drift to the design board, then fly into the browser frame
      const pc = pieces[i];
      const dr = io3(span(S.drift, i * 0.04, i * 0.04 + 0.7));
      const lk = io3(span(S.launch, i * 0.05, i * 0.05 + 0.6));
      const board = L.narrow ? c.phone : c.board;
      tmp.set(lerp(p.pos.x, board[0], dr), lerp(p.pos.y, board[1], dr), lerp(p.pos.z, board[2], dr));
      const fr = L.frames[0].p;
      tmp2.set(fr[0], fr[1], fr[2] - 0.2);
      tmp.lerp(tmp2, lk);
      const tilt = (1 - dr * 0.7);
      q.setFromEuler(e.set(rx * 0.35 * tilt * DEG, ry * 0.35 * tilt * DEG, rz * 0.35 * tilt * DEG));
      const uiScale = m * (1 - lk) * (L.narrow ? 0.85 : 1);
      const cardIn = io3(span(S.card, i * 0.05, i * 0.05 + 0.55));
      const wo = m * (1 - cardIn);
      pc.wire.visible = wo > 0.003 && uiScale > 0.003;
      pc.wire.material.opacity = wo;
      pc.wire.position.copy(tmp);
      pc.wire.quaternion.copy(qCam).multiply(q);
      pc.wire.scale.setScalar(Math.max(uiScale, 0.0001));
      const co = cardIn * m * (1 - lk);
      pc.card.visible = co > 0.003;
      pc.card.material.uniforms.uOpacity.value = co;
      pc.card.position.copy(tmp);
      pc.card.quaternion.copy(pc.wire.quaternion);
      const [cw, chh] = c.size, pad = 0.16;
      const cs = Math.max(uiScale * lerp(0.92, 1, cardIn), 0.0001);
      pc.card.scale.set((cw + pad * 2) * cs, (chh + pad * 2) * cs, 1);
    }
    for (const u of cardTime) u.value = t;

    const gO = S.grids * 0.45;
    for (const g of grids) { g.material.opacity = gO; g.visible = gO > 0.003; }

    frames.forEach((m, i) => {
      const f = L.frames[i];
      const kf = out3(span(S.frames, i * 0.14, i * 0.14 + 0.72));
      m.visible = kf > 0.003;
      m.material.opacity = kf;
      m.position.set(f.p[0], lerp(f.p[1] - 1.7, f.p[1], kf), lerp(f.p[2] - 0.9, f.p[2], kf));
      m.rotation.set(lerp(-28, 0, kf) * DEG, f.ry * DEG, 0);
      m.scale.setScalar(f.s * lerp(0.9, 1, kf));
    });

    // the shadow map only needs redrawing when the sculpture itself moved
    const sk = S.explode + '|' + S.lift + '|' + S.morph + '|' + S.intro + '|' + S.cursor + '|' + P.x.toFixed(4) + '|' + P.y.toFixed(4) + '|' + (ex > 0.001 ? t.toFixed(3) : 0);
    if (sk !== shadowKey) { shadowKey = sk; renderer.shadowMap.needsUpdate = true; }

    renderer.render(scene, camera);
    stats.rendered++;
  }
  let shadowKey = '';

  // ------------------------------------------------------------------ loop control
  let running = false, raf = 0, last = 0, firstDone = false, lastKey = '';
  const stats = { rendered: 0, skipped: 0, slowest: 0, sharp: 0 };
  let rested = false, stillSince = 0;
  // everything the picture depends on, except time and the cursor (checked separately)
  const stateKey = () => [S.intro, S.lift, S.hero, S.yaw, S.pitch, S.fov, S.frame, S.cursor, S.explode,
    S.morph, S.card, S.drift, S.launch, S.frames, S.grids, camera.aspect, pr].join('|');

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    if (now - last > 600) gFresh = true;   // a pause (hidden tab, throttled window), not a slow frame
    last = now;
    // nothing would change on screen (resting hero, paused scroll): skip the frame, the GPU rests
    const moving = Math.abs(P.tx - P.x) > 1e-4 || Math.abs(P.ty - P.y) > 1e-4;
    const alive = S.explode > 0.001 && S.launch < 0.999;   // loose parts drift and cards shimmer over time
    const key = stateKey();
    if (firstDone && !moving && !alive && key === lastKey) {
      stats.skipped++; gFresh = true;
      if (REST_PR && !rested && now - stillSince > 250) {   // at rest: one sharp frame
        rested = true;
        renderer.setPixelRatio(REST_PR);
        draw(0, now / 1000);
        stats.sharp++;
      }
      return;
    }
    if (rested) { rested = false; renderer.setPixelRatio(pr); }   // moving again: back to light frames
    stillSince = now;
    lastKey = key;
    draw(dt, now / 1000);
    govern(now);
    if (!firstDone) { firstDone = true; onFirstFrame && onFirstFrame(); }
  }
  function start() { if (running) return; running = true; gFresh = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // ------------------------------------------------------------------ performance governor
  // Times real frames while the scene is drawing. Slow: draw fewer pixels (the soft clay scene
  // still looks fine slightly upscaled). Still slow at the lowest setting: hand over to onSlow.
  let gT0 = 0, gN = 0, gFresh = true, warm = 0, good = 0, bad = 0, gaveUp = false;
  function setPR(v) {
    v = Math.max(PR_MIN, Math.min(PR_MAX, v));
    if (Math.abs(v - pr) < 0.01) return;
    pr = v;
    renderer.setPixelRatio(pr);   // also resizes the drawing buffer
  }
  function govern(now) {
    if (warm < 3) { warm++; gFresh = true; return; }        // first frames upload textures
    if (gFresh) { gFresh = false; gT0 = now; gN = 0; return; }
    gN++;
    const span = now - gT0;
    if (span < 900 || gN < 4) return;
    const avg = span / gN;
    gT0 = now; gN = 0;
    stats.slowest = Math.max(stats.slowest, avg);
    if (avg > 26) {                                         // under ~38 fps
      good = 0;
      if (pr > PR_MIN + 0.01) { setPR(pr * 0.78); bad = 0; }
      else if (avg > 45 && ++bad >= 2 && !gaveUp) { gaveUp = true; onSlow && onSlow('frames too slow (' + Math.round(avg) + ' ms)'); }
    } else if (avg < 18 && pr < PR_MAX - 0.01) {            // smooth again: creep back up, slowly
      if (++good >= 4) { good = 0; setPR(pr * 1.12); }
    } else good = 0;
  }

  // compile shaders up front so the first scroll does not hitch
  const hidden = [];
  scene.traverse((o) => { if (o.isMesh && !o.visible) { hidden.push(o); o.visible = true; } });
  renderer.compile(scene, camera);
  hidden.forEach((o) => { o.visible = false; });

  return {
    S, L, start, stop,
    setPointer(x, y) { P.tx = x; P.ty = y; },
    renderOnce() { draw(0, performance.now() / 1000); },
    info: () => ({ pr: +pr.toFixed(2), max: PR_MAX, rest: REST_PR, low, soft, ...stats }),
    destroy() { stop(); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

// ==================================================================== geometry + textures
function coveGeometry({ width = 70, back = -3.2, r = 2.4, front = 18, top = 26, n = 40 } = {}) {
  // profile (z, y): floor toward the camera, a quarter-circle sweep, then the back wall
  const prof = [[front, FLOOR], [back + r, FLOOR]];
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI / 2;
    prof.push([back + r - r * Math.sin(a), FLOOR + r - r * Math.cos(a)]);
  }
  prof.push([back, FLOOR + r], [back, top]);
  const pos = [], idx = [];
  prof.forEach(([z, y]) => pos.push(-width / 2, y, z, width / 2, y, z));
  for (let i = 0; i < prof.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return canvasTex(c);
}

// layout grid: column bands, rows and a frame, white lines on transparent
function gridTexture(aspect, cols) {
  const W = 1024, H = Math.round(W / aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const m = 36, gut = 14, cw = (W - m * 2 - gut * (cols - 1)) / cols;
  g.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 0; i < cols; i++) g.fillRect(m + i * (cw + gut), m, cw, H - m * 2);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
  for (let i = 0; i <= cols; i++) {
    const x = m + i * (cw + gut) - (i ? gut / 2 : 0);
    g.beginPath(); g.moveTo(x, m); g.lineTo(x, H - m); g.stroke();
  }
  const rows = Math.round((H - m * 2) / 48);
  g.strokeStyle = 'rgba(255,255,255,.25)';
  for (let j = 1; j < rows; j++) {
    const y = m + j * (H - m * 2) / rows;
    g.beginPath(); g.moveTo(m, y); g.lineTo(W - m, y); g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
  g.strokeRect(m, m, W - m * 2, H - m * 2);
  // corner ticks like a drafting sheet
  g.lineWidth = 2;
  for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) {
    g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x + 18, y); g.moveTo(x, y - 18); g.lineTo(x, y + 18); g.stroke();
  }
  return canvasTex(c);
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// wireframe UI components, drawn like a designer's line sketch
function wireTexture(type, aspect) {
  const W = 640, H = Math.round(W / aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ink = 'rgba(255,255,255,.95)', soft = 'rgba(255,255,255,.5)';
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = ink; g.lineWidth = 4;
  g.fillStyle = 'rgba(255,255,255,.08)';
  rr(g, 4, 4, W - 8, H - 8, Math.min(22, H / 4)); g.fill(); g.stroke();
  const bar = (x, y, w, h = 12) => { g.fillStyle = soft; rr(g, x, y, w, h, h / 2); g.fill(); };
  const xbox = (x, y, w, h) => { g.lineWidth = 3; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); };
  const pill = (x, y, w, h) => { g.lineWidth = 3; rr(g, x, y, w, h, h / 2); g.stroke(); };
  switch (type) {
    case 'hero': {
      bar(36, 30, 70, 14); [0, 1, 2].forEach((i) => bar(W - 260 + i * 70, 31, 46, 12));
      g.beginPath(); g.moveTo(20, 66); g.lineTo(W - 20, 66); g.lineWidth = 2; g.stroke();
      bar(40, 110, W * 0.5, 30); bar(40, 156, W * 0.36, 30); bar(40, 214, W * 0.42); bar(40, 238, W * 0.3);
      pill(40, 286, 170, 48);
      xbox(W * 0.6, 100, W * 0.34, H - 140);
      break;
    }
    case 'image': {
      xbox(30, 30, W - 60, H - 60);
      g.beginPath(); g.arc(W * 0.72, H * 0.33, 34, 0, Math.PI * 2); g.stroke();
      break;
    }
    case 'text': {
      bar(36, 40, W * 0.55, 30);
      [0.84, 0.9, 0.78, 0.88, 0.6].forEach((f, i) => bar(36, 100 + i * 42, (W - 72) * f, 14));
      break;
    }
    case 'button': {
      pill(24, 24, W - 48, H - 48); bar(W * 0.28, H / 2 - 9, W * 0.44, 18);
      break;
    }
    case 'card': {
      g.beginPath(); g.arc(80, 86, 40, 0, Math.PI * 2); g.stroke();
      bar(140, 66, W * 0.4, 18); bar(140, 98, W * 0.26, 12);
      xbox(36, 156, W - 72, H * 0.38);
      [0.8, 0.86, 0.5].forEach((f, i) => bar(36, 156 + H * 0.38 + 34 + i * 34, (W - 72) * f, 12));
      pill(36, H - 92, 180, 50);
      break;
    }
    case 'nav': {
      g.beginPath(); g.arc(H / 2 + 6, H / 2, H * 0.24, 0, Math.PI * 2); g.stroke();
      [0, 1, 2, 3].forEach((i) => bar(H + 40 + i * 78, H / 2 - 7, 56, 14));
      pill(W - 170, H / 2 - 24, 140, 48);
      break;
    }
    case 'column': {
      xbox(30, 30, W - 60, H * 0.42);
      bar(30, H * 0.42 + 66, W * 0.66, 24);
      [0.9, 0.82, 0.86, 0.6].forEach((f, i) => bar(30, H * 0.42 + 120 + i * 36, (W - 60) * f, 12));
      pill(30, H - 96, W * 0.5, 56);
      break;
    }
  }
  return canvasTex(c);
}

// glowing design cards: rounded rect + soft gradient/noise + optional label, with a halo
function cardMaterial(type, w, h, pad, seed) {
  const looks = {
    type:     [C.white, C.blush, C.wing],
    button:   [C.pink, '#FF6E93', C.blush],
    swatch:   [C.white, C.blush, C.white],
    gradient: [C.blush, C.pink, C.wing],
    motion:   [C.white, C.wing, C.blush],
    grid:     [C.wing, C.white, C.blush],
    photo:    [C.blush, C.white, C.wing],
  }[type];
  const label = cardLabel(type, w / h);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }, uOpacity: { value: 0 }, uSeed: { value: seed * 1.7 },
      uSize: { value: new THREE.Vector2(w, h) }, uPlane: { value: new THREE.Vector2(w + pad * 2, h + pad * 2) },
      uRadius: { value: Math.min(0.09, h * 0.3) },
      uA: { value: new THREE.Color(looks[0]) }, uB: { value: new THREE.Color(looks[1]) }, uC: { value: new THREE.Color(looks[2]) },
      uLabel: { value: label }, uHasLabel: { value: label ? 1 : 0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uOpacity, uSeed, uRadius, uHasLabel;
      uniform vec2 uSize, uPlane;
      uniform vec3 uA, uB, uC;
      uniform sampler2D uLabel;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main() {
        vec2 p = (vUv - 0.5) * uPlane;
        float d = sdBox(p, uSize * 0.5, uRadius);
        float inside = 1.0 - smoothstep(-0.004, 0.004, d);
        vec2 cuv = p / uSize + 0.5;
        float n = noise(cuv * 2.4 + vec2(uTime * 0.07, uSeed)) * 0.65 + noise(cuv * 5.1 - vec2(uSeed, uTime * 0.05)) * 0.35;
        float g = clamp(cuv.y * 0.9 + (n - 0.5) * 0.6, 0.0, 1.0);
        vec3 col = mix(uB, uA, smoothstep(0.0, 1.0, g));
        col = mix(col, uC, smoothstep(0.5, 1.0, n) * 0.5);
        col += 0.12 * (1.0 - smoothstep(0.0, 0.9, distance(cuv, vec2(0.22, 0.82))));
        col += 0.16 * smoothstep(-0.03, 0.0, d) * inside;
        vec4 L = texture2D(uLabel, cuv);
        col = mix(col, L.rgb, L.a * uHasLabel * inside);
        float glow = exp(-max(d, 0.0) * 20.0) * (1.0 - inside) * 0.55;
        vec3 outc = mix(vec3(1.0, 0.86, 0.92), col, inside);
        gl_FragColor = vec4(outc, max(inside, glow) * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
}

function cardLabel(type, aspect) {
  if (type === 'gradient') return null;
  const W = 640, H = Math.round(W / aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ink = '#161616', mag = '#D1126A';
  g.textBaseline = 'alphabetic';
  switch (type) {
    case 'type':
      g.fillStyle = ink; g.font = '800 190px Archivo, Arial Black, sans-serif'; g.fillText('Aa', 44, H * 0.66);
      g.fillStyle = mag; g.font = '600 30px Figtree, sans-serif'; g.fillText('Archivo + Figtree', 50, H * 0.66 + 58);
      break;
    case 'button':
      g.fillStyle = '#fff'; g.font = '700 64px Figtree, sans-serif'; g.textAlign = 'center';
      g.fillText('Book a visit →', W / 2, H / 2 + 22);
      break;
    case 'swatch': {
      const sw = ['#FC2F64', '#FF5A86', '#FBC1D5', '#161616'];
      sw.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(90 + i * 150, H * 0.42, 54, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = ink; g.font = '600 26px Figtree, sans-serif';
      ['FC2F64', 'FF5A86', 'FBC1D5', '161616'].forEach((t, i) => { g.textAlign = 'center'; g.fillText('#' + t, 90 + i * 150, H * 0.42 + 100); });
      break;
    }
    case 'motion': {
      g.strokeStyle = 'rgba(22,22,22,.18)'; g.lineWidth = 2; g.strokeRect(60, 110, W - 120, H - 260);
      g.strokeStyle = mag; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 60; i++) { const t = i / 60, y = 1 - Math.pow(1 - t, 3); const px = 60 + t * (W - 120), py = H - 150 - y * (H - 260); i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
      g.fillStyle = ink; g.font = '700 34px Figtree, sans-serif'; g.fillText('power3.out', 60, 78);
      break;
    }
    case 'grid': {
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(209,18,106,.5)' : 'rgba(209,18,106,.32)'; g.fillRect(30 + i * ((W - 60) / 12), 22, (W - 60) / 12 - 6, H - 44); }
      break;
    }
    case 'photo': {
      g.fillStyle = 'rgba(209,18,106,.85)';
      g.beginPath(); g.arc(W * 0.68, H * 0.25, 46, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(22,22,22,.8)';
      g.beginPath(); g.moveTo(40, H * 0.62); g.lineTo(W * 0.38, H * 0.32); g.lineTo(W * 0.62, H * 0.5); g.lineTo(W * 0.78, H * 0.4); g.lineTo(W - 40, H * 0.62); g.closePath(); g.fill();
      [0.86, 0.7].forEach((f, i) => { g.fillStyle = 'rgba(22,22,22,.35)'; rr(g, 40, H * 0.72 + i * 40, (W - 80) * f, 16, 8); g.fill(); });
      break;
    }
  }
  return canvasTex(c);
}

// browser window with a real client screenshot
async function browserTexture(src, url) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const W = 1280, bar = 54, ih = Math.round(W * img.naturalHeight / img.naturalWidth), H = ih + bar;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  rr(g, 0, 0, W, H, 22); g.save(); g.clip();
  g.fillStyle = '#F3EEF0'; g.fillRect(0, 0, W, bar);
  ['#FC2F64', '#FBC1D5', '#E3D7DC'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(34 + i * 26, bar / 2, 8, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = '#fff'; rr(g, 130, 12, W - 260, bar - 24, 15); g.fill();
  g.fillStyle = '#55555A'; g.font = '500 20px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(url, W / 2, bar / 2 + 1);
  g.drawImage(img, 0, bar, W, ih);
  g.restore();
  const t = canvasTex(c);
  t.anisotropy = 8;
  return t;
}
