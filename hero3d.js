/* =========================================================
   3D hero: a photo-real 360° turntable of Rimas.
   Six real photographed angles sit on soft 3D relief meshes.
   As he turns, the next photo dissolves in ON TOP of the current
   one (never two see-through ghosts), and each view leans with
   the turn. A real cast shadow and a contact shadow ground him.
   Orbit rings and app icons pass properly in FRONT of and BEHIND
   him: everything is split into a back layer and a front layer.
   ========================================================= */
import * as THREE from "./assets/js/three.module.min.js";

const stage = document.getElementById("stage");
const spot = document.getElementById("spot");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const deg = THREE.MathUtils.degToRad;

const loadImage = src => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
});

// angle of each photo: + turns him to face the viewer's right
// (4 photographed angles; the right side is the left side mirrored)
const VIEWS = [
  { k: "front", a: 0 },
  { k: "q-front", a: -45 },
  { k: "left", a: -90 },
  { k: "back", a: 180 },
  { k: "left", a: 90, mirror: true },
  { k: "q-front", a: 45, mirror: true },
];

// draw order: back layer < shadow < figure < front layer
const ORDER = { back: 1, shadow: 2, figure: 5, front: 9 };

async function init() {
  const keys = [...new Set(VIEWS.map(v => v.k))];
  const imgs = {};
  await Promise.all([
    ...keys.flatMap(k => [
      loadImage(`assets/img/views/v-${k}.webp`).then(i => imgs["v" + k] = i),
      loadImage(`assets/img/views/d-${k}.png`).then(i => imgs["d" + k] = i),
    ]),
    loadImage("assets/img/procreate.webp").then(i => imgs.procreate = i).catch(() => {}),
    loadImage("assets/img/capcut.svg").then(i => imgs.capcut = i).catch(() => {}),
  ]);
  await document.fonts.load('100px "Bebas Neue"').catch(() => {});

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const rig = new THREE.Group(); scene.add(rig);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  // clip planes in world space: keep only the half behind / in front of him
  const BACK_HALF = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  const FRONT_HALF = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)];

  /* ---------- one relief mesh per view ---------- */
  const H = 3.2;
  const first = imgs["vfront"];
  const W = H * first.width / first.height;
  const SX = 80, SY = 220, DEPTH = 0.24;
  const reliefGeo = (depthImg, mirror) => {
    const g = new THREE.PlaneGeometry(W, H, SX, SY);
    const c = document.createElement("canvas"); c.width = SX + 1; c.height = SY + 1;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); }
    x.drawImage(depthImg, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, d[i * 4] / 255 * DEPTH);
    return g;
  };
  // soft studio light baked in the shader: a warm key from the upper left,
  // a cool blue rim on the right edge, a touch darker towards the feet
  const lit = mat => {
    mat.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `
        #include <map_fragment>
        float a0 = texture2D(map, vMapUv).a;
        float aR = texture2D(map, vMapUv + vec2(0.005, 0.0)).a;
        float aL = texture2D(map, vMapUv - vec2(0.005, 0.0)).a;
        float rimR = clamp(a0 - aR, 0.0, 1.0);
        float rimL = clamp(a0 - aL, 0.0, 1.0);
        // thin cool rim from the blue page on the right, a soft shadowed edge on the left
        diffuseColor.rgb += vec3(0.16, 0.36, 0.85) * rimR * 0.22;
        diffuseColor.rgb *= 1.0 - rimL * 0.18;
        diffuseColor.rgb *= mix(0.86, 1.04, smoothstep(0.0, 0.55, vMapUv.y));
      `);
    };
    return mat;
  };
  const shadowTex = {};
  const makeShadowTex = (img, mirror) => {
    const key = img.src + mirror;
    if (shadowTex[key]) return shadowTex[key];
    const c = document.createElement("canvas"); c.width = 160; c.height = 440;
    const x = c.getContext("2d");
    x.filter = "blur(7px) brightness(0)";
    if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); }
    x.drawImage(img, 10, 10, 140, 420);
    const t = new THREE.CanvasTexture(c); return (shadowTex[key] = t);
  };
  const meshes = VIEWS.map(v => {
    const tex = new THREE.Texture(imgs["v" + v.k]);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    if (v.mirror) { tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; }
    tex.needsUpdate = true;
    const m = new THREE.Mesh(reliefGeo(imgs["d" + v.k], v.mirror),
      lit(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.02 })));
    m.visible = false;
    rig.add(m);
    // cast shadow of this pose, lying on the floor, thrown back and to the right
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(W, H * 0.55),
      new THREE.MeshBasicMaterial({ map: makeShadowTex(imgs["v" + v.k], v.mirror), transparent: true, opacity: 0, depthWrite: false }));
    sm.geometry.translate(0, H * 0.275, 0);       // pivot at the feet
    sm.rotation.set(-Math.PI / 2, 0, -0.55);
    sm.position.y = -H / 2 + 0.004;
    sm.renderOrder = ORDER.shadow;
    rig.add(sm);
    return { ...v, m, sm };
  });
  const sorted = [...meshes].sort((p, q) => p.a - q.a);

  /* ---------- helpers ---------- */
  const radial = (stops, size = 256) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = size;
    const g = cv.getContext("2d"), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };

  /* ---------- halo + floor ---------- */
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radial([[0, "rgba(90,160,255,.16)"], [.5, "rgba(47,140,255,.08)"], [1, "rgba(47,140,255,0)"]]),
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halo.scale.set(3.4, 4.2, 1); halo.position.set(0, 0.35, -0.9); halo.renderOrder = 0;
  rig.add(halo);
  const floorY = -H / 2;
  // lit stage disc: bright enough that the shadows on it read clearly
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({
    map: radial([[0, "rgba(255,236,150,.75)"], [.22, "rgba(255,224,27,.45)"], [.5, "rgba(47,140,255,.18)"], [1, "rgba(47,140,255,0)"]]),
    transparent: true, depthWrite: false,
  }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = floorY; glow.renderOrder = 0; rig.add(glow);
  // contact shadow right under the shoes: what makes him "stand" on the floor
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.62), new THREE.MeshBasicMaterial({
    map: radial([[0, "rgba(0,0,0,.85)"], [.45, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]),
    transparent: true, depthWrite: false,
  }));
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, floorY + 0.006, 0.02); contact.renderOrder = ORDER.shadow;
  rig.add(contact);

  /* ---------- text ribbon around his legs ---------- */
  const ringCanvas = document.createElement("canvas");
  const rc = ringCanvas.getContext("2d");
  const FONT = '104px "Bebas Neue", Impact, sans-serif';
  const words = ["CONTENT CREATION", "LOGO DESIGN", "BRANDING", "MOTION GRAPHICS", "VIDEO EDITING"];
  // canvas exactly two word-cycles long, so the loop seam never cuts a word
  rc.font = FONT;
  const cycle = words.reduce((s, w) => s + rc.measureText(w).width + 36 + 96, 0);
  const RW = Math.ceil(cycle * 2);
  ringCanvas.width = RW; ringCanvas.height = 200;
  const band = rc.createLinearGradient(0, 0, 0, 200);
  band.addColorStop(0, "rgba(11,29,54,0)"); band.addColorStop(.2, "rgba(11,29,54,.82)");
  band.addColorStop(.8, "rgba(11,29,54,.82)"); band.addColorStop(1, "rgba(11,29,54,0)");
  rc.fillStyle = band; rc.fillRect(0, 0, RW, 200);
  rc.fillStyle = "#ffe01b"; rc.fillRect(0, 34, RW, 3); rc.fillRect(0, 163, RW, 3);
  rc.font = FONT; rc.textBaseline = "middle";
  let x = 0, k = 0;
  while (k < words.length * 2) {
    const w = words[k % words.length];
    rc.shadowColor = "rgba(255,224,27,.8)"; rc.shadowBlur = 14;
    rc.fillStyle = k % 2 ? "#ffffff" : "#ffe01b";
    rc.fillText(w, x, 102);
    x += rc.measureText(w).width + 36;
    rc.shadowBlur = 0; rc.fillStyle = "#2f8cff"; rc.fillText("✦", x, 102);
    x += 96; k++;
  }
  const ringTex = new THREE.CanvasTexture(ringCanvas);
  ringTex.colorSpace = THREE.SRGBColorSpace; ringTex.wrapS = THREE.RepeatWrapping; ringTex.anisotropy = 8;
  const ringGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.26, 160, 1, true);
  const ringFront = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.FrontSide, depthWrite: false }));
  const ringBack = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.BackSide, opacity: 0.35, depthWrite: false }));
  ringBack.renderOrder = ORDER.back; ringFront.renderOrder = ORDER.front;
  const ring = new THREE.Group(); ring.add(ringBack, ringFront);
  ring.position.y = -0.75; ring.rotation.set(0.14, 0, -0.08);
  rig.add(ring);

  /* ---------- two slim orbits that wrap round his body ----------
     Each is drawn twice with clip planes: the far half before him,
     the near half after him, so they truly go behind and in front. */
  const orbit = (r, color, tiltX, tiltZ, y) => {
    const g = new THREE.Group();
    const geo = new THREE.TorusGeometry(r, 0.0045, 6, 220);
    const mk = (clip, order, op) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: clip,
      }));
      m.renderOrder = order; return m;
    };
    const spin = new THREE.Group();
    spin.add(mk(BACK_HALF, ORDER.back, 0.35), mk(FRONT_HALF, ORDER.front, 0.85));
    // spark that runs along the orbit
    const sparkMat = new THREE.SpriteMaterial({
      map: radial([[0, "rgba(255,255,255,1)"], [.25, color === 0xffe01b ? "rgba(255,224,27,.9)" : "rgba(80,160,255,.9)"], [1, "rgba(0,0,0,0)"]], 64),
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const spark = new THREE.Sprite(sparkMat); spark.scale.setScalar(0.16); spark.position.x = r;
    spin.add(spark);
    g.add(spin);
    g.rotation.set(Math.PI / 2 + tiltX, 0, tiltZ); g.position.y = y;
    rig.add(g);
    return { g, spin, spark };
  };
  const orbitA = orbit(0.92, 0xffe01b, -0.32, 0.18, 0.05);
  const orbitB = orbit(1.0, 0x2f8cff, 0.26, -0.22, -0.2);

  /* ---------- software icons orbiting below his face ---------- */
  const iconTex = (draw, label) => {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 316;
    const g = cv.getContext("2d");
    g.save(); g.beginPath(); g.roundRect(14, 14, 228, 228, 52); g.clip();
    draw(g); g.restore();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 4;
    g.beginPath(); g.roundRect(14, 14, 228, 228, 52); g.stroke();
    g.font = '600 38px Inter, Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(11,29,54,.75)"; const tw = g.measureText(label).width + 26;
    g.beginPath(); g.roundRect(128 - tw / 2, 260, tw, 50, 25); g.fill();
    g.fillStyle = "#fff"; g.fillText(label, 128, 286);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const adobe = (txt, bg, fg) => g => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = fg; g.lineWidth = 10; g.beginPath(); g.roundRect(30, 30, 196, 196, 30); g.stroke();
    g.fillStyle = fg; g.font = "bold 110px Inter, Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 136);
  };
  // the official CapCut icon (assets/img/capcut.svg)
  const capcut = g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
    if (imgs.capcut) g.drawImage(imgs.capcut, 0, 0, 256, 256);
  };
  const cc = g => {
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, "#ff4a3d"); gr.addColorStop(1, "#c4001a");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    // three linked rings, the Creative Cloud idea
    g.strokeStyle = "#fff"; g.lineWidth = 18;
    [[96, 140, 38], [160, 140, 38], [128, 96, 34]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); });
  };
  const procreate = g => {
    g.fillStyle = "#1c1c1e"; g.fillRect(0, 0, 256, 256);
    if (imgs.procreate) g.drawImage(imgs.procreate, 0, 0, 256, 256);
    else { g.fillStyle = "#fff"; g.font = "bold 90px Inter"; g.textAlign = "center"; g.fillText("P", 128, 160); }
  };
  const ICONS = [
    [adobe("Ps", "#001e36", "#31a8ff"), "Photoshop"],
    [adobe("Ai", "#330000", "#ff9a00"), "Illustrator"],
    [adobe("Pr", "#00005b", "#9999ff"), "Premiere Pro"],
    [adobe("Ae", "#00005b", "#d291ff"), "After Effects"],
    [adobe("Lr", "#001e36", "#31a8ff"), "Lightroom"],
    [cc, "Creative Cloud"],
    [capcut, "CapCut"],
    [procreate, "Procreate"],
  ];
  const orbiters = ICONS.map(([draw, label], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(draw, label), transparent: true, depthWrite: false }));
    s.scale.set(0.3, 0.3 * 316 / 256, 1);
    rig.add(s);
    // two lanes: chest height and hip height, evenly spaced around him
    const lane = i % 2;
    return { s, r: lane ? 1.42 : 1.3, y: lane ? -0.45 : 0.35, a: (i / ICONS.length) * Math.PI * 2, sp: 0.32 };
  });

  /* ---------- floating particles ---------- */
  const PN = 140, pGeo = new THREE.BufferGeometry(), pArr = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.9 + Math.random() * 1.8;
    pArr.set([Math.cos(a) * r, (Math.random() - 0.5) * H * 1.2, Math.sin(a) * r], i * 3);
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffe01b, size: 0.022, transparent: true, opacity: 0.7, depthWrite: false }));
  particles.renderOrder = ORDER.back;
  rig.add(particles);

  /* ---------- layout ---------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const mobile = w < 760;
    const visH = H / (mobile ? 0.66 : 0.84);
    // camera a little above his waist, looking slightly down: the floor
    // shadow becomes visible and he reads as standing in a real space
    const dist = visH / 2 / Math.tan(deg(camera.fov / 2));
    camera.position.set(0, 0.55, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    rig.position.y = -visH / 2 + H / 2 + visH * (mobile ? 0.03 : 0.04);
  }
  resize();
  addEventListener("resize", resize);

  /* ---------- interaction ---------- */
  let mx = 0, my = 0, lastMove = 0;
  addEventListener("mousemove", e => {
    mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; lastMove = performance.now();
  });
  let dragging = false, px = 0, spin = 0, vel = 0, lastDrag = 0;
  stage.addEventListener("pointerdown", e => { dragging = true; px = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx = e.clientX - px; px = e.clientX; vel = dx * 0.011; spin += vel; lastDrag = performance.now();
  });
  const endDrag = () => { dragging = false; lastDrag = performance.now(); };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  /* ---------- pick + blend the two nearest photos ---------- */
  const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wrap = x => { x %= 360; if (x > 180) x -= 360; if (x <= -180) x += 360; return x; };
  function showAngle(rad) {
    const d = wrap(THREE.MathUtils.radToDeg(rad));
    let lo = sorted[sorted.length - 1], hi = sorted[0];
    for (let i = 0; i < sorted.length - 1; i++) {
      if (d >= sorted[i].a && d < sorted[i + 1].a) { lo = sorted[i]; hi = sorted[i + 1]; break; }
    }
    let span = hi.a - lo.a; if (span <= 0) span += 360;
    let off = d - lo.a; if (off < 0) off += 360;
    const t = smooth(0.32, 0.68, off / span);
    meshes.forEach(v => { v.m.visible = false; v.sm.material.opacity = 0; });
    // lo stays solid while hi dissolves in on top; then lo fades out underneath
    const oLo = Math.min(1, 2 * (1 - t)), oHi = Math.min(1, 2 * t);
    const lean = o => deg(wrap(o)) * 0.42;
    [[lo, oLo, off, 0], [hi, oHi, off - span, 1]].forEach(([v, op, o, layer]) => {
      if (op < 0.01) return;
      v.m.visible = true;
      v.m.material.opacity = op;
      v.m.renderOrder = ORDER.figure + layer;
      v.m.rotation.y = lean(o);
      v.sm.material.opacity = Math.max(v.sm.material.opacity, 0.6 * (layer ? t : 1 - t));
    });
  }

  /* ---------- loop ---------- */
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  const clock = new THREE.Clock();
  const wp = new THREE.Vector3();
  let rotY = 0, rotX = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, now = performance.now();
    if (!dragging) {
      spin += vel; vel *= 0.94;
      if (now - lastDrag > 1500 && Math.abs(vel) < 0.002) {
        const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
        spin += (home - spin) * 0.04;
      }
    }
    const idle = now - lastMove > 2500;
    spot.style.setProperty("--sx", (50 + mx * 30) + "%");
    spot.style.setProperty("--sy", (45 + my * 25) + "%");
    const sp = Math.min(1, scrollY / innerHeight);
    rig.scale.setScalar(1 - sp * 0.12);
    const sway = idle && !reduce ? Math.sin(t * 0.5) * 0.3 : 0;
    const targetY = (idle ? sway : mx * 1.1) + spin + sp * 1.4;
    rotY += (targetY - rotY) * 0.08;
    rotX += ((idle ? 0 : my * 0.05) - rotX) * 0.08;
    showAngle(rotY);
    rig.rotation.x = rotX;

    const run = reduce ? 0 : 1;
    ring.rotation.y = t * 0.3 * run + rotY * 0.3;
    orbitA.spin.rotation.z = -t * 0.7 * run;
    orbitB.spin.rotation.z = t * 0.5 * run;
    orbiters.forEach(o => {
      const a = o.a + t * o.sp * run + rotY * 0.5;
      o.s.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 1.3 + o.a) * 0.05, Math.sin(a) * o.r);
      // behind him -> drawn before him and dimmed; in front -> after him
      o.s.getWorldPosition(wp);
      const front = wp.z > 0;
      o.s.renderOrder = front ? ORDER.front : ORDER.back;
      o.s.material.opacity = front ? 1 : 0.55;
      o.s.scale.set(0.3 * (front ? 1 : 0.85), 0.3 * 316 / 256 * (front ? 1 : 0.85), 1);
    });
    particles.rotation.y = t * 0.05;
    const p = pGeo.attributes.position;
    for (let i = 0; i < PN; i++) { let y = p.getY(i) + dt * 0.1; if (y > H * 0.6) y = -H * 0.6; p.setY(i, y); }
    p.needsUpdate = true;
    renderer.render(scene, camera);
  }
  frame();
  stage.classList.add("ready");
}

init().catch(err => console.warn("3D hero disabled:", err));
