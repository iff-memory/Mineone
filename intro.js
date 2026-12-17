/* Cinematic intro: moon forms, Earth, India, garden, rose, name, portrait. */
(() => {
  "use strict";
  const NAME = "Sanvi";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const add = (tag, id, text) => { const e = document.createElement(tag); e.id = id; e.textContent = text || ""; document.body.appendChild(e); return e; };
  const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  if (!window.THREE || calm) { window.replayIntro = () => window.portraitStart?.(); return; }
  const T = THREE;
  const gl = new T.WebGLRenderer({ antialias: true }); gl.domElement.id = "space"; document.body.appendChild(gl.domElement);
  const cv = add("canvas", "titles"), c = cv.getContext("2d");
  const open = add("button", "bloom", "Loading…"), skip = add("button", "skip", "Skip");
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, 0.01, 100);
  const sun = new T.DirectionalLight(0xffffff, 1.25); sun.position.set(-2, 1, 3);
  scene.add(sun, new T.AmbientLight(0x334466, 0.55));

  const waits = [];
  const load = (url) => { const im = new Image(); im.crossOrigin = "anonymous"; waits.push(new Promise((r) => { im.onload = im.onerror = r; })); im.src = url; return im; };
  const base = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/";
  const gibs = (box) => "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=BlueMarble_ShadedRelief_Bathymetry&CRS=EPSG:4326&FORMAT=image/jpeg&WIDTH=2048&HEIGHT=2048&BBOX=" + box;
  const moonIm = load(base + "moon_1024.jpg"), earthIm = load(base + "earth_atmos_2048.jpg"), cloudIm = load(base + "earth_clouds_1024.png");
  const india = load(gibs("2,58,42,98")), north = load(gibs("19,71,33,85"));
  const garden = load("garden.jpg"), rose = load("rose.jpg");

  const ball = (r, im, extra) => {
    const tex = new T.Texture(im); waits.push(new Promise((res) => im.addEventListener("load", () => { tex.needsUpdate = true; res(); })));
    const m = new T.Mesh(new T.SphereGeometry(r, 96, 96), new T.MeshPhongMaterial({ map: tex, transparent: true, shininess: 4, ...extra }));
    scene.add(m); return m;
  };
  const moon = ball(0.8, moonIm), earth = ball(1, earthIm), clouds = ball(1.008, cloudIm, { depthWrite: false });
  const air = new T.Mesh(new T.SphereGeometry(1.045, 64, 64), new T.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, side: T.BackSide, blending: T.AdditiveBlending }));
  scene.add(air);

  const cloud = (n, at, size) => {
    const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(at(i), i * 3);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3));
    const p = new T.Points(g, new T.PointsMaterial({ size, color: 0xdfe6ff, transparent: true, depthWrite: false })); scene.add(p); return p;
  };
  const onSphere = (r) => { const y = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - y * y) * r; return [q * Math.cos(a), y * r, q * Math.sin(a)]; };
  cloud(2500, () => onSphere(30 + Math.random() * 20), 0.09);   // stars
  const homes = Array.from({ length: 6000 }, () => onSphere(0.8));
  const far = homes.map((h) => { const k = 2 + Math.random() * 5; return [h[0] * k + h[2] * 3, h[1] * k * 0.3, h[2] * k - h[0] * 3]; });
  const dust = cloud(homes.length, (i) => far[i], 0.018);

  let W, H, mode = "wait", t0 = 0, points = [], audio, rung = 0;
  function size() {
    W = innerWidth; H = innerHeight; const s = Math.min(devicePixelRatio || 1, 2);
    gl.setPixelRatio(s); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    cv.width = W * s; cv.height = H * s; c.setTransform(s, 0, 0, s, 0, 0);
  }

  function tone(freq, dur, vol, type = "sine", slide) {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + dur);
    g.gain.setValueAtTime(0.001, at); g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + dur);
  }
  // [time, sound] cues keep audio in step with the picture.
  const cues = [[0, () => tone(110, 5, 0.12)], [5, () => tone(60, 3, 0.18, "sine", 220)], [11, () => tone(80, 4, 0.15, "triangle", 320)], [17, () => tone(262, 5, 0.08)],
    ...[...NAME].map((_, i) => [25 + i * 0.55, () => tone([523, 659, 784, 988, 1175][i % 5], 1.6, 0.12)])];

  // Full-screen photo with a slow camera push.
  function shot(im, alpha, zoom, fx = 0.5, fy = 0.5) {
    if (alpha <= 0 || !im.naturalWidth) return;
    const s = Math.max(W / im.width, H / im.height) * zoom, w = im.width * s, h = im.height * s;
    c.globalAlpha = clamp(alpha); c.drawImage(im, (W - w) * fx, (H - h) * fy, w, h); c.globalAlpha = 1;
  }
  const fade = (t, a, b) => ease((t - a) / 0.9) * (1 - ease((t - b) / 0.9));
  const script = () => { c.font = `${Math.min(W * 0.34, 210)}px "Great Vibes", cursive`; c.textAlign = "center"; c.textBaseline = "middle"; };

  function namePoints() {
    const off = document.createElement("canvas"); off.width = W; off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true }); script(); o.font = c.font; o.textAlign = "center"; o.textBaseline = "middle"; o.fillText(NAME, W / 2, H / 2);
    const d = o.getImageData(0, 0, W, H).data, out = [];
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 128) out.push({ x, y });
    return out;
  }

  function show(on) {
    gl.domElement.hidden = cv.hidden = skip.hidden = !on;
    window.INTRO_ACTIVE = on; document.body.classList.toggle("intro", on);
  }
  function finish() {
    if (mode === "done") return;
    mode = "done"; show(false); open.hidden = true; window.portraitStart?.(points);
  }
  function play() { size(); show(true); open.hidden = true; points = []; rung = 0; mode = "play"; t0 = performance.now(); }

  function draw(time) {
    requestAnimationFrame(draw);
    if (mode === "done") return;
    const t = mode === "play" ? (time - t0) / 1000 : 0;
    while (mode === "play" && rung < cues.length && t >= cues[rung][0]) cues[rung++][1]();
    const wide = Math.max(1, 0.8 / cam.aspect);   // keep globes inside tall screens

    // 0-5 s: dust spirals in and becomes the moon.
    const form = ease(t / 3.8), pos = dust.geometry.attributes.position.array;
    if (t < 5.5) { homes.forEach((h, i) => { for (let k = 0; k < 3; k++) pos[i * 3 + k] = mix(far[i][k], h[k], form); }); dust.geometry.attributes.position.needsUpdate = true; }
    dust.material.opacity = 1 - ease((t - 3.8) / 1.2);
    moon.material.opacity = ease((t - 3) / 1.5); moon.rotation.y = t * 0.12;
    // 5-9 s: the camera swings past the moon and Earth arrives.
    const pass = ease((t - 5.5) / 3);
    moon.position.set(-pass * 4, pass * 1.2, pass * 2); moon.visible = pass < 1;
    earth.visible = clouds.visible = air.visible = t > 5.5;
    const z = mix(-14, 0, pass); earth.position.set(mix(3, 0, pass), 0, z); clouds.position.copy(earth.position); air.position.copy(earth.position);
    // 8-13 s: turn to India (22 N, 79 E) and dive.
    const turn = ease((t - 7.5) / 4), dive = ease((t - 10) / 3.5);
    earth.rotation.set(mix(0, 0.384, turn), mix(1.2, -2.95 + 6.283, turn), 0);
    clouds.rotation.set(earth.rotation.x, earth.rotation.y + (1 - turn) * 0.3, 0);
    clouds.material.opacity = 0.8 * (1 - dive); air.material.opacity = 0.25 * (1 - dive);
    cam.position.z = mix(3.8 * wide, 1.45, dive);
    gl.render(scene, cam);

    c.clearRect(0, 0, W, H);
    if (mode !== "play") return;
    shot(india, ease((t - 12.3) / 1.2) * (1 - ease((t - 16.6) / 1)), 1 + ease((t - 12.3) / 3) * 1.6);
    shot(north, fade(t, 14.4, 16.6), 1 + ease((t - 14.4) / 2.6) * 2);
    const veil = fade(t, 16, 17.2);   // pass through cloud
    if (veil > 0) { c.fillStyle = `rgba(235,240,248,${veil})`; c.fillRect(0, 0, W, H); }
    shot(garden, fade(t, 17.3, 21), 1.05 + (t - 17) * 0.09, 0.5, 0.6);
    shot(rose, fade(t, 21, 24.3), 1.02 + (t - 21) * 0.07);
    if (t > 24.5) {
      c.fillStyle = `rgba(5,6,10,${ease((t - 24.5) / 0.6)})`; c.fillRect(0, 0, W, H);
      // The name is written left to right, one chime per letter.
      script(); const wide2 = c.measureText(NAME).width, x0 = W / 2 - wide2 / 2, k = clamp((t - 25) / 2.75);
      c.save(); c.beginPath(); c.rect(0, 0, x0 + wide2 * k, H); c.clip();
      c.shadowColor = "#e8a84a"; c.shadowBlur = 24; c.fillStyle = "#f7dca6"; c.fillText(NAME, W / 2, H / 2); c.restore();
      if (k > 0 && k < 1) for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(255,230,170,${Math.random()})`; c.fillRect(x0 + wide2 * k + (Math.random() - 0.5) * 30, H / 2 + (Math.random() - 0.5) * 90, 2.5, 2.5); }
    }
    if (t > 29) { points = namePoints(); finish(); }
  }

  open.onclick = () => {
    if (mode !== "ready") return;
    const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A();
    document.fonts.load('100px "Great Vibes"').catch(() => {}).then(play);
  };
  skip.onclick = finish;
  window.replayIntro = play;
  addEventListener("resize", size);
  size(); show(true); skip.hidden = true;
  Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 12000))]).then(() => { mode = "ready"; open.textContent = "Tap to begin"; });
  requestAnimationFrame(draw);
})();
