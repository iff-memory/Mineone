/* A rose blooms for Sanvi: garden intro, then a living flower frame. */
(() => {
  "use strict";
  const NAME = "Sanvi", LINE = "Bloom like you always do";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, id, text) => { const e = document.createElement(tag); e.id = id; e.textContent = text || ""; document.body.appendChild(e); return e; };
  const cv = el("canvas", "garden"), c = cv.getContext("2d");
  const open = el("button", "bloom", "Tap to bloom"), skip = el("button", "skip", "Skip"), cap = el("div", "caption");
  cap.innerHTML = `<b>${NAME}</b><span>${LINE}</span>`;
  const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => 1 - (1 - clamp(v)) ** 3, rnd = Math.random;
  const small = innerWidth < 700;
  let W, H, mode = "bud", t0 = 0, points = [], blooms = [], timer;
  const flowers = Array.from({ length: small ? 26 : 44 }, (_, i) => ({ x: rnd(), y: 0.62 + rnd() * 0.36, r: 7 + rnd() * 13, d: 2 + rnd() * 1.8, col: ["#fff4f4", "#f4a6b7", "#b9a4e8"][i % 3] }));
  const flies = Array.from({ length: small ? 22 : 40 }, () => ({ x: rnd(), y: rnd(), s: rnd() * 6 }));
  const petals = Array.from({ length: small ? 12 : 22 }, () => ({ x: rnd(), y: rnd(), v: 0.03 + rnd() * 0.04, s: 6 + rnd() * 6, a: rnd() * 6, spin: 0 }));
  window.INTRO_ACTIVE = true;
  document.body.classList.add("intro");

  function size() {
    const s = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; cv.width = W * s; cv.height = H * s; c.setTransform(s, 0, 0, s, 0, 0);
  }

  function petal(x, y, len, wide, angle, color) {
    c.save(); c.translate(x, y); c.rotate(angle); c.fillStyle = color;
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(wide, -len * 0.25, wide, -len, 0, -len * 0.92);
    c.bezierCurveTo(-wide, -len, -wide, -len * 0.25, 0, 0);
    c.fill(); c.restore();
  }

  function flower(x, y, r, col, k, sway) {
    if (k <= 0) return;
    for (let i = 0; i < 6; i++) petal(x, y, r * ease(k), r * 0.6 * k, i * 1.047 + sway, col);
    c.fillStyle = "#e8c77a"; c.beginPath(); c.arc(x, y, r * 0.22 * k, 0, 7); c.fill();
  }

  // Layered rose: outer layers open first, the heart stays curled.
  function rose(x, y, r, k) {
    const shades = ["#6e0a22", "#8c0d2c", "#a80f36", "#c1123f", "#d42a52", "#b3113a"];
    for (let layer = 0; layer < 6; layer++) {
      const open = ease(k * 1.8 - layer * 0.16), n = 7 - (layer >> 1), rr = r * (1 - layer * 0.14);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + layer * 0.55 + (1 - open) * 1.6;
        c.shadowColor = "#0008"; c.shadowBlur = 8;
        petal(x, y, rr * (0.35 + 0.65 * open), rr * (0.35 + 0.45 * open), a, shades[layer]);
      }
    }
    c.shadowBlur = 0;
  }

  function vine(x, side, k, t) {
    c.strokeStyle = "#2f5d46"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, H);
    const leaves = [];
    for (let i = 1; i <= 24 * ease(k); i++) {
      const u = i / 24, px = x + side * Math.sin(u * 5) * 26 + side * u * 30 + Math.sin(t + u * 3) * 4 * u, py = H - u * H * 0.55;
      c.lineTo(px, py); if (i % 4 === 0) leaves.push([px, py, i % 8 ? 1 : -1]);
    }
    c.stroke();
    for (const [px, py, d] of leaves) petal(px, py, 22, 11, d * 1.1, "#3f7a5a");
  }

  function namePoints() {
    const off = document.createElement("canvas"); off.width = W; off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true });
    o.font = `${Math.min(W * 0.34, 210)}px "Great Vibes", cursive`; o.textAlign = "center"; o.textBaseline = "middle"; o.fillText(NAME, W / 2, H * 0.42);
    const d = o.getImageData(0, 0, W, H).data, out = [];
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 128) out.push({ x, y });
    return out;
  }

  function finish() {
    if (mode === "frame") return;
    mode = "frame"; skip.hidden = true; window.INTRO_ACTIVE = false;
    document.body.classList.remove("intro");
    window.portraitStart?.(calm ? null : points);
    timer = setTimeout(() => cap.classList.add("show"), 2500);
  }

  function replay() {
    clearTimeout(timer); cap.classList.remove("show");
    size(); points = namePoints(); blooms = [];
    mode = "play"; t0 = performance.now(); skip.hidden = false; open.hidden = true;
    window.INTRO_ACTIVE = true; document.body.classList.add("intro");
  }

  function draw(time) {
    requestAnimationFrame(draw);
    const t = mode === "bud" ? 0 : (time - t0) / 1000, s = time / 1000;
    c.clearRect(0, 0, W, H);
    if (mode !== "frame") {
      c.fillStyle = "#0b1410"; c.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.3;
      if (mode === "bud") {
        c.shadowColor = "#c1123f"; c.shadowBlur = 30 + Math.sin(s * 2) * 14;
        for (const a of [-0.3, 0.3, 0]) petal(cx, cy + 30, 70, 30, a, a ? "#8c0d2c" : "#c1123f");
        c.shadowBlur = 0;
        return;
      }
      for (const [x, side] of [[10, 1], [W * 0.2, -1], [W * 0.8, 1], [W - 10, -1]]) vine(x, side, t / 2.2, s);
      for (const f of flowers) flower(f.x * W, f.y * H, f.r, f.col, clamp(t - f.d), Math.sin(s + f.x * 9) * 0.15);
      for (const f of flies) {
        c.fillStyle = `rgba(232,199,122,${clamp(t - 2) * (0.4 + 0.5 * Math.sin(s * 3 + f.s))})`;
        c.beginPath(); c.arc(f.x * W + Math.sin(s + f.s) * 18, f.y * H + Math.cos(s * 0.7 + f.s) * 18, 2, 0, 7); c.fill();
      }
      if (t > 4 && t < 6) rose(cx, cy, R, (t - 4) / 1.8);
      if (t >= 6) {   // petals burst out, then gather into the name
        const k = ease((t - 6) / 1.3);
        points.forEach((p, i) => {
          const a = i * 2.4, d = R * (0.3 + (i % 17) / 17), lift = Math.sin(k * 3.14) * 90;
          const x = cx + Math.cos(a) * d * (1 - k) + (p.x - cx) * k + Math.cos(a) * lift;
          const y = cy + Math.sin(a) * d * (1 - k) + (p.y - cy) * k + Math.sin(a) * lift;
          c.fillStyle = i % 3 ? "#e8c77a" : "#e0335c"; c.fillRect(x, y, 2.6, 2.6);
        });
      }
      if (t > 8) finish();
      return;
    }
    // Portrait frame: corner flowers, drifting petals, long-press blooms.
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) for (let i = 0; i < 4; i++) {
      const dx = (x ? -1 : 1) * [14, 54, 16, 90][i], dy = (y ? -1 : 1) * [16, 18, 62, 10][i];
      flower(x + dx, y + dy, [30, 20, 18, 12][i], ["#c1123f", "#f4a6b7", "#fff4f4", "#b9a4e8"][i], 1, Math.sin(s + i + x) * 0.12);
    }
    for (const p of petals) {
      if (!calm) { p.y = (p.y + p.v / 60) % 1.05; p.a += 0.02 + p.spin; p.x += Math.sin(s + p.a) * 0.0006 + p.spin * 0.02; p.spin *= 0.96; }
      petal(p.x * W, p.y * H, p.s * 2, p.s, p.a, "#d42a52cc");
    }
    blooms = blooms.filter((b) => time - b.at < 2600);
    for (const b of blooms) { const age = (time - b.at) / 1000; c.globalAlpha = clamp(2.6 - age); flower(b.x, b.y, 34, "#f4a6b7", clamp(age * 2), age * 0.4); c.globalAlpha = 1; }
  }

  let press;
  const cancel = () => clearTimeout(press);
  addEventListener("pointerdown", (e) => {
    if (mode !== "frame" || e.target.id !== "portrait") return;
    for (const p of petals) if (Math.hypot(p.x * W - e.clientX, p.y * H - e.clientY) < 34) p.spin = e.clientX < p.x * W ? 0.45 : -0.45;
    const x = e.clientX, y = e.clientY;
    press = setTimeout(() => blooms.push({ x, y, at: performance.now() }), 500);
    addEventListener("pointerup", cancel, { once: true });
  });
  addEventListener("resize", size);
  open.onclick = () => { window.startMusic?.(); calm ? finish() : replay(); open.hidden = true; };
  skip.onclick = finish;
  window.replayIntro = () => (calm ? window.portraitStart?.() : replay());
  size(); skip.hidden = true;
  document.fonts?.load('100px "Great Vibes"').catch(() => {});
  requestAnimationFrame(draw);
})();
