/* Grid Morphosis — morphing tessellations: a radial star or linear lattice whose tile edges bend into
   31 interlocking profiles. On snicker-kit, the shared snicker02 desktop / phone controls.
   Inspired by the work of Miki Imura.
   MIT License — Copyright (c) 2026 Brad Stefanov (snicker02) */
(function () {
  'use strict';
  const VERSION = '4.3.0';
  const APP = 'Grid Morphosis';

  if (!window.SnickerKit) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:30px;font:15px system-ui;color:#ddd;background:#111;margin:0">The shared controls (snicker-kit.js) did not load from snicker02.github.io.</p>');
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  const ctx = canvas.getContext('2d');

  const TOPO = [
    'original', 'interlock', 'wave', 'stepped', 'arc', 'sawtooth',
    'spiked', 'dovetail', 'bubble', 'fractal', 'zigzag', 'chevron',
    'pulse', 'key', 'diamond', 'cog', 'wedge', 'greek', 'circuit',
    'petal', 'sine', 'square', 'scallop', 'castle', 'trapezoid',
    'clover', 'spike-wave', 'cross', 'swirl', 'jagged', 'beak'
  ];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------------- settings ---------------- */
  const sections = [
    { id: 'edges', title: 'Edges', icon: 'shape', params: [
      { id: 'style', label: 'Topology', value: 'original', wide: true, keys: 'edge shape profile style',
        options: TOPO.map((t) => ({ value: t, label: cap(t) })) },
      { id: 'morph', label: 'Morphing', value: 0.6, min: 0, max: 2, step: 0.01, keys: 'amount bend' },
      { id: 'phase', label: 'Phase', value: 0, min: 0, max: 1, step: 0.001, keys: 'slide shift' }
    ] },
    { id: 'structure', title: 'Structure', icon: 'tidy', params: [
      { id: 'layout', label: 'Layout', value: 'radial', wide: true, keys: 'radial star linear grid lattice',
        options: [{ value: 'radial', label: 'Radial star' }, { value: 'linear', label: 'Linear grid' }] },
      { id: 'N', label: 'Symmetry', value: 5, min: 3, max: 16, int: true, keys: 'folds sectors angle' },
      { id: 'scale', label: 'Scale', value: 80, min: 20, max: 150, step: 1, log: true, keys: 'size zoom tile' },
      { id: 'depth', label: 'Depth', value: 0, min: -1, max: 1, step: 0.01, keys: 'perspective fisheye bulge' },
      { type: 'group', label: 'Center' },
      { id: 'offX', label: 'Offset X', value: 0, min: -0.5, max: 0.5, step: 0.001, norand: true },
      { id: 'offY', label: 'Offset Y', value: 0, min: -0.5, max: 0.5, step: 0.001, norand: true },
      { id: 'center', label: 'Center the pattern', icon: 'reset', wide: true, run: (k) => k.setAll({ offX: 0, offY: 0 }) }
    ] },
    { id: 'look', title: 'Look', icon: 'color', params: [
      { id: 'render', label: 'Fill', value: 'solid', wide: true, keys: 'render gradient iterative mono',
        options: [{ value: 'solid', label: 'Solid fill' }, { value: 'linear', label: 'Linear gradient' }, { value: 'radial', label: 'Radial gradient' },
          { value: 'iter-color', label: 'Iterative (color)' }, { value: 'iter-mono', label: 'Iterative (mono)' }, { value: 'none', label: 'None (lines only)' }] },
      { id: 'bg', label: 'Background', value: '#ffffff' },
      { id: 'ink', label: 'Ink', value: '#000000', keys: 'line outline stroke' },
      { id: 'cA', label: 'Color A', value: '#16a34a' },
      { id: 'cB', label: 'Color B', value: '#1d4ed8' },
      { id: 'cC', label: 'Color C', value: '#eab308' },
      { type: 'group', label: 'Line + relief' },
      { id: 'weight', label: 'Line weight', value: 1.2, min: 0.5, max: 8, step: 0.1, keys: 'stroke width ink' },
      { id: 'taper', label: 'Variable ink', value: 0, min: -1, max: 1, step: 0.05, keys: 'taper stroke width' },
      { id: 'bevel', label: '3D bevel', value: 15, min: 0, max: 60, int: true, keys: 'relief emboss shadow' }
    ] },
    { id: 'motion', title: 'Motion', icon: 'anim', params: [
      { id: 'flow', label: 'Flow', value: false, norand: true, keys: 'animate play' },
      { id: 'pingpong', label: 'Ping pong', value: false, norand: true, keys: 'bounce back and forth' },
      { id: 'speed', label: 'Speed', value: 0.12, min: 0.01, max: 1, step: 0.01, log: true, unit: '/s', norand: true, keys: 'flow rate' },
      { type: 'group', label: 'Video loop' },
      { id: 'loopLen', label: 'Loop length', value: 8, min: 2, max: 30, step: 0.5, unit: ' s', norand: true, keys: 'video record duration' },
      { id: 'fps', label: 'Frame rate', value: 30, wide: true, norand: true, keys: 'video fps', options: [{ value: 24, label: '24 fps' }, { value: 30, label: '30 fps' }, { value: 60, label: '60 fps' }] }
    ] }
  ];

  const presets = [
    { name: 'Baseline', values: { style: 'original', morph: 0.6, layout: 'radial', N: 5, scale: 80, depth: 0, render: 'solid', bevel: 15 } },
    { name: 'Interlock star', values: { style: 'interlock', morph: 0.8, layout: 'radial', N: 6, scale: 70, render: 'solid', cA: '#f97316', cB: '#0f172a', cC: '#facc15', bevel: 20 } },
    { name: 'Petal vortex', values: { style: 'petal', morph: 1.1, layout: 'radial', N: 9, scale: 46, depth: 0.35, render: 'radial', bg: '#0b0b12', ink: '#f8fafc', cA: '#db2777', cB: '#7c3aed', cC: '#06b6d4', bevel: 0 } },
    { name: 'Greek lattice', values: { style: 'greek', morph: 0.7, layout: 'linear', N: 4, scale: 60, render: 'iter-mono', bg: '#f5f0e6', ink: '#1c1917', cA: '#9a3412', cB: '#9a3412', cC: '#9a3412' } },
    { name: 'Circuit board', values: { style: 'circuit', morph: 0.9, layout: 'linear', N: 6, scale: 54, render: 'none', bg: '#04130d', ink: '#34d399', weight: 1.6, bevel: 0 } },
    { name: 'Sine rosette', values: { style: 'sine', morph: 1.4, layout: 'radial', N: 12, scale: 38, depth: -0.25, render: 'iter-color', bg: '#ffffff', ink: '#111111', cA: '#fde68a', cB: '#fca5a5', cC: '#93c5fd' } }
  ];

  let dirty = true;
  const kit = SnickerKit.create({
    app: APP, version: VERSION, viewer: canvas, sections, presets,
    actions: {
      random: (k) => k.randomize(['edges', 'structure', 'look']),
      shelf: window.SnickerShelf ? () => shelfBtn.click() : null
    },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: 8192,
      render: (w, h, mime, q) => renderImage(w, h, mime, q),
      extra: [{ label: 'Record loop · MP4', icon: 'anim', run: (o) => recordLoop('mp4', o) },
        { label: 'Record loop · WebM', icon: 'anim', run: (o) => recordLoop('webm', o) }]
    },
    keys: [['Drag the view', 'Move the center'], ['Wheel / pinch', 'Scale the tiles'], ['Two fingers', 'Move the center'],
      ['Double-click / double-tap', 'Center the pattern'], ['Space', 'Flow on / off']],
    about: 'Grid Morphosis bends the edges of a radial star or a linear lattice into 31 interlocking profiles. Every edge is shared by two tiles, so the tiles always fit together. Edges sets the profile, Morphing how far it bends and Phase where along the edge it sits; Flow animates the phase, and Export records a seamless loop as MP4 or WebM. Inspired by the work of Miki Imura. Created with help from Claude AI.',
    onChange: (id, v) => {
      dirty = true;
      if (id === 'flow' || id === 'pingpong') syncFlow(id);
      if (id === 'phase' && !animating) vPhase = V.pingpong ? 1 - v : v;
    }
  });
  const V = kit.values;

  /* ---------------- geometry ---------------- */
  // Depth warps the radius r (px) from the center: > 0 grows tiles outward (2^(depth·r/100)),
  // < 0 shrinks them, monotonically (far tiles no longer fold back over the center).
  function warpFactor(r, depth, k) {
    if (!depth) return 1;
    const d = r / (100 * k);
    return depth > 0 ? Math.pow(2, d * depth) : 1 / (1 - depth * d * Math.LN2);
  }
  // raw radius whose warped radius reaches R. With depth < 0 the tiles shrink toward a rim they never reach,
  // so it also stops where tiles get smaller than about 1.5 px (S = tile size near the center).
  function rawRadius(R, depth, k, S) {
    if (depth >= 0) return R;   // depth >= 0 only grows radii
    const c = -depth * Math.LN2 / (100 * k);
    const reach = c * R < 1 ? R / (1 - c * R) : Infinity;
    const tiny = (Math.sqrt(Math.max(1, S / (1.5 * k))) - 1) / c;   // local tile size ≈ S / (1 + c·r)²
    return Math.min(reach, tiny);
  }

  function draw(g, W, H, k, phase) {
    const S = V.scale * k;
    const cx = W * (0.5 + V.offX), cy = H * (0.5 + V.offY);
    const P = { g, W, H, k, S, cx, cy, phase, margin: 100 * k,
      // the bevel and (untapered) ink are drawn once over every tile, after the fills: one blur pass instead of one per tile
      bevel: V.bevel > 0 && /^(solid|linear|radial)$/.test(V.render) ? new Path2D() : null,
      inkAll: V.taper === 0 ? new Path2D() : null, inks: [] };
    g.fillStyle = V.bg;
    g.fillRect(0, 0, W, H);
    const R = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) + P.margin;
    const rawR = rawRadius(R, V.depth, k, S);
    const N = V.N;
    if (V.layout === 'radial') {
      const alpha = Math.PI * 2 / N;
      // |i·v1 + j·v2| >= lb·sqrt(i²+j²): bounds how far out (i, j) can reach before the tile leaves the picture
      const lb = alpha > Math.PI / 2 ? Math.SQRT1_2 : 1;
      const CAP = Math.max(24, Math.floor(Math.sqrt(300000 / N)));
      const lim = Math.min(CAP, Math.ceil(rawR / S / lb) + 1);
      for (let s = 0; s < N; s++) {
        const a1 = s * alpha, a2 = (s + 1) * alpha;
        const v1 = { x: Math.cos(a1), y: Math.sin(a1) }, v2 = { x: Math.cos(a2), y: Math.sin(a2) };
        for (let i = 0; i < lim; i++) {
          for (let j = 0; j < lim; j++) {
            if (Math.hypot(i, j) * lb * S > rawR) break;
            quad(P, i, j, v1, v2);
          }
        }
      }
    } else {
      const a = Math.PI / 4, b = a + Math.PI * 2 / N;
      const v1 = { x: Math.cos(a), y: Math.sin(a) }, v2 = { x: Math.cos(b), y: Math.sin(b) };
      // which (i, j) cover the picture: map its corners back through the lattice
      const det = (v1.x * v2.y - v2.x * v1.y) * S;
      const span = Math.min(rawR, 4 * R);
      let i0 = Infinity, i1 = -Infinity, j0 = Infinity, j1 = -Infinity;
      for (let c = 0; c < 8; c++) {
        const ang = c * Math.PI / 4, px = Math.cos(ang) * span * 1.0824, py = Math.sin(ang) * span * 1.0824;   // octagon around the disc
        const ii = (px * v2.y - py * v2.x) / det, jj = (v1.x * py - v1.y * px) / det;
        i0 = Math.min(i0, ii); i1 = Math.max(i1, ii); j0 = Math.min(j0, jj); j1 = Math.max(j1, jj);
      }
      const CAPL = 260;
      i0 = Math.max(-CAPL, Math.floor(i0) - 1); i1 = Math.min(CAPL, Math.ceil(i1) + 1);
      j0 = Math.max(-CAPL, Math.floor(j0) - 1); j1 = Math.min(CAPL, Math.ceil(j1) + 1);
      for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) quad(P, i, j, v1, v2);
    }
    finishLayers(P);
  }

  // Bevel over the whole lattice: every edge is shared by two tiles, so stroking all outlines once (unclipped)
  // gives the same inner light / shadow the old per-tile clipped pass did, at a fraction of the cost.
  function finishLayers(P) {
    const g = P.g, k = P.k;
    if (P.bevel) {
      const b = V.bevel * k;
      g.save(); g.lineWidth = 2 * k; g.lineJoin = 'round';
      g.save(); g.translate(-b * 0.2, -b * 0.2); g.shadowColor = 'rgba(255,255,255,0.8)'; g.shadowBlur = b * 0.8; g.strokeStyle = 'rgba(255,255,255,0.3)'; g.stroke(P.bevel); g.restore();
      g.save(); g.translate(b * 0.2, b * 0.2); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = b; g.strokeStyle = 'rgba(0,0,0,0.2)'; g.stroke(P.bevel); g.restore();
      g.restore();
    }
    g.strokeStyle = V.ink; g.lineCap = 'round'; g.lineJoin = 'round';
    if (P.inkAll) { g.lineWidth = Math.max(0.1 * k, V.weight * k); g.stroke(P.inkAll); }
    for (const [path, w] of P.inks) { g.lineWidth = w; g.stroke(path); }
  }

  function vert(P, i, j, v1, v2) {
    let x = (i * v1.x + j * v2.x) * P.S, y = (i * v1.y + j * v2.y) * P.S;
    if (V.depth) { const f = warpFactor(Math.hypot(x, y), V.depth, P.k); x *= f; y *= f; }
    return { x: P.cx + x, y: P.cy + y };
  }

  function quad(P, i, j, v1, v2) {
    const p0 = vert(P, i, j, v1, v2), p1 = vert(P, i + 1, j, v1, v2);
    const p2 = vert(P, i + 1, j + 1, v1, v2), p3 = vert(P, i, j + 1, v1, v2);
    const m = P.margin;
    if (Math.min(p0.x, p1.x, p2.x, p3.x) > P.W + m || Math.max(p0.x, p1.x, p2.x, p3.x) < -m ||
        Math.min(p0.y, p1.y, p2.y, p3.y) > P.H + m || Math.max(p0.y, p1.y, p2.y, p3.y) < -m) return;
    // sub-pixel tiles (deep negative depth) add nothing but time
    if (Math.abs(p2.x - p0.x) + Math.abs(p2.y - p0.y) + Math.abs(p3.x - p1.x) + Math.abs(p3.y - p1.y) < 0.6 * P.k) return;
    renderTile(P, p0, p1, p2, p3, i, j);
  }

  function tilePath(P, p0, p1, p2, p3, i, j) {
    const path = new Path2D();
    path.moveTo(p0.x, p0.y);
    traceSegment(P, path, p0, p1, i, i + 1, j, j, 'h');
    traceSegment(P, path, p1, p2, i + 1, i + 1, j, j + 1, 'v');
    traceSegment(P, path, p2, p3, i + 1, i, j + 1, j + 1, 'h');
    traceSegment(P, path, p3, p0, i, i, j + 1, j, 'v');
    path.closePath();
    return path;
  }

  function innerV(p0, p2, f) {
    const mx = (p0.x + p2.x) / 2, my = (p0.y + p2.y) / 2;
    return { x: mx + (p0.x - mx) * f, y: my + (p0.y - my) * f };
  }

  function renderTile(P, p0, p1, p2, p3, i, j) {
    const g = P.g, k = P.k;
    const colorIdx = ((Math.abs(i) + 2 * Math.abs(j)) % 3);
    const cols = [V.cA, V.cB, V.cC], fill = cols[colorIdx];

    if (V.render === 'iter-color' || V.render === 'iter-mono') {
      const iterations = 8;
      g.strokeStyle = V.ink; g.lineWidth = 0.5 * k;
      for (let n = 0; n < iterations; n++) {
        const f = (iterations - n) / iterations;
        const path = tilePath(P, innerV(p0, p2, f), innerV(p1, p3, f), innerV(p2, p0, f), innerV(p3, p1, f), i, j);
        g.fillStyle = V.render === 'iter-color' ? cols[(colorIdx + n) % 3] : (n % 2 === 0 ? fill : V.bg);
        g.fill(path);
        g.stroke(path);
      }
      return;
    }

    const path = tilePath(P, p0, p1, p2, p3, i, j);
    if (V.render !== 'none') {
      if (V.render === 'solid') g.fillStyle = fill;
      else {
        const mx = (p0.x + p2.x) / 2, my = (p0.y + p2.y) / 2;
        const gr = V.render === 'linear' ? g.createLinearGradient(p0.x, p0.y, p2.x, p2.y) : g.createRadialGradient(mx, my, 0, mx, my, P.S);
        gr.addColorStop(0, fill); gr.addColorStop(1, V.bg); g.fillStyle = gr;
      }
      g.fill(path);
      g.strokeStyle = g.fillStyle; g.lineWidth = 1.8 * k; g.stroke(path);   // grout pass: closes hairline seams between tiles
      if (P.bevel) P.bevel.addPath(path);
    }
    if (P.inkAll) P.inkAll.addPath(path);
    else {
      const w = V.weight * k * (1 + Math.hypot(p0.x - P.cx, p0.y - P.cy) / (P.W * 0.5) * V.taper * 2);
      P.inks.push([path, Math.max(0.1 * k, w)]);
    }
  }

  // Every edge is traced in one canonical direction with a side picked from its lattice position,
  // so the two tiles that share it bend it the same way and always interlock.
  function traceSegment(P, path, pA, pB, i1, i2, j1, j2, type) {
    const style = V.style;
    if (V.morph === 0 || style === 'original') { path.lineTo(pB.x, pB.y); return; }
    const forward = type === 'h' ? i2 > i1 : j2 > j1;
    const start = forward ? pA : pB, end = forward ? pB : pA;
    const baseI = forward ? i1 : i2, baseJ = forward ? j1 : j2;
    const dx = end.x - start.x, dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) { path.lineTo(pB.x, pB.y); return; }
    const nx = -dy / len, ny = dx / len;
    const side = ((baseI + baseJ) % 2 === 0) ? 1 : -1;
    const d = V.morph * len;
    const ph = P.phase;
    const getF = (c, width) => c + (ph - 0.5) * (1.0 - width);
    const at = (t, h) => ({ x: start.x + dx * t + nx * h * side, y: start.y + dy * t + ny * h * side });
    const pts = [];
    const curve = (fn) => { for (let n = 1; n < 20; n++) { const t = n / 20; pts.push(at(t, fn(t))); } };

    switch (style) {
      case 'sine': { const h = d * 0.5; curve((t) => h * Math.sin((t + ph) * Math.PI * 2) * Math.sin(t * Math.PI)); break; }
      case 'petal': { const h = d * 0.8; curve((t) => h * Math.sin((t + ph) * Math.PI) * Math.sin(t * Math.PI)); break; }
      case 'interlock': {
        const h = d * 0.45, f1 = getF(0.35, 0.3), f2 = getF(0.65, 0.3);
        pts.push(at(f1, h), at(f1, -h), at(f2, -h), at(f2, h)); break;
      }
      case 'stepped': case 'square': {
        const h = d * 0.4, f1 = getF(0.25, 0.5), f2 = getF(0.75, 0.5);
        pts.push(at(f1, 0), at(f1, h), at(f2, h), at(f2, 0)); break;
      }
      case 'arc': { const h = d * 0.8, c = getF(0.5, 0.6); curve((t) => Math.max(0, 1 - Math.abs(t - c) * 4) * h); break; }
      case 'sawtooth': { const h = d * 0.6, f = getF(0.5, 0.4); pts.push(at(f + 0.1, h)); break; }
      case 'spiked': {
        const h = d * 0.8, f = getF(0.5, 0.4);
        pts.push(at(f - 0.2, h * 0.5), at(f, h), at(f + 0.2, h * 0.5)); break;
      }
      case 'dovetail': {
        const h = d * 0.4;
        pts.push(at(getF(0.2, 0.6), 0), at(getF(0.4, 0.6), h), at(getF(0.6, 0.6), h), at(getF(0.8, 0.6), 0)); break;
      }
      case 'bubble': { const h = d * 0.9, c = getF(0.5, 0.6); curve((t) => Math.sqrt(Math.max(0, 1 - Math.abs(t - c) * 4)) * h); break; }
      case 'fractal': {
        const h = d * 0.4, f1 = getF(0.25, 0.5), f2 = getF(0.5, 0.5), f3 = getF(0.75, 0.5);
        pts.push(at(f1, 0), at(f1, h), at(f2, h), at(f2, -h), at(f3, -h), at(f3, 0)); break;
      }
      case 'zigzag': { const h = d * 0.3; pts.push(at(getF(0.3, 0.4), h), at(getF(0.7, 0.4), -h)); break; }
      case 'chevron': { pts.push(at(getF(0.5, 0.8), d * 0.5)); break; }
      case 'diamond': {   // a rhombus that crosses the edge: up on one half, down on the other
        const h = d * 0.5, f = getF(0.5, 0.6);
        pts.push(at(f - 0.2, 0), at(f - 0.1, h), at(f, 0), at(f + 0.1, -h), at(f + 0.2, 0)); break;
      }
      case 'pulse': {
        const h = d * 1.2, f = getF(0.5, 0.8);
        pts.push(at(f - 0.05, 0), at(f, h), at(f + 0.05, 0)); break;
      }
      case 'key': {
        const h = d * 0.5, c = getF(0.5, 0.4);
        pts.push(at(c - 0.2, 0), at(c - 0.2, h), at(c + 0.2, h), at(c + 0.2, 0)); break;
      }
      case 'cog': {
        const h = d * 0.3, off = ph * 0.5 - 0.25;
        for (let n = 1; n <= 4; n++) {   // integer steps: the float loop it replaced dropped the 4th tooth
          const ff = n * 0.2 + off; if (ff < 0.05 || ff > 0.95) continue;
          pts.push(at(ff, 0), at(ff, h), at(ff + 0.1, h), at(ff + 0.1, 0));
        }
        break;
      }
      case 'wedge': {
        const h = d * 0.5, f = getF(0.5, 0.8);
        pts.push(at(f - 0.3, 0), at(f, h), at(f + 0.3, 0)); break;
      }
      case 'greek': {
        const h = d * 0.4, c = getF(0.5, 0.6);
        pts.push(at(c - 0.3, 0), at(c - 0.3, h), at(c, h), at(c, 0), at(c, -h), at(c + 0.3, -h), at(c + 0.3, 0)); break;
      }
      case 'circuit': {
        const h = d * 0.5, f1 = getF(0.3, 0.4), f2 = getF(0.7, 0.4);
        pts.push(at(f1, 0), at(f1, h), at(f2, h), at(f2, 0)); break;
      }
      case 'scallop': { const h = d * 0.6; curve((t) => -Math.abs(Math.sin((t + ph) * Math.PI)) * Math.sin(t * Math.PI) * h); break; }
      case 'castle': {
        // battlements: odd steps up, even steps down (the float test it replaced never matched, so it drew a flat line)
        for (let n = 1; n <= 4; n++) {
          const st = n * 0.2, y = n % 2 === 1 ? d * 0.3 : 0;
          pts.push(at(getF(st - 0.1, 0.1), y), at(getF(st, 0.1), y));
        }
        break;
      }
      case 'trapezoid': {
        const h = d * 0.4, f1 = getF(0.3, 0.4), f2 = getF(0.7, 0.4);
        pts.push(at(f1, 0), at(f1 + 0.1, h), at(f2 - 0.1, h), at(f2, 0)); break;
      }
      case 'clover': { const h = d * 0.6; curve((t) => Math.sin((t + ph) * Math.PI * 3) * Math.sin(t * Math.PI) * h); break; }
      case 'spike-wave': { const h = d * 0.7; curve((t) => Math.pow(Math.abs(Math.sin((t + ph) * Math.PI)), 4) * Math.sin(t * Math.PI) * h); break; }
      case 'cross': {
        const c = getF(0.5, 0.4), h = d * 0.4;
        pts.push(at(c - 0.1, 0), at(c - 0.1, h), at(c - 0.2, h), at(c + 0.2, h), at(c + 0.1, h), at(c + 0.1, 0)); break;
      }
      case 'swirl': {
        const c = getF(0.5, 0.4), h = d * 0.6;
        for (let n = 0; n <= 10; n++) { const t = n / 10; pts.push(at(c - 0.2 + 0.4 * t, Math.sin(t * Math.PI) * h)); }
        break;
      }
      case 'jagged': {
        const h = d * 0.3;
        for (let n = 0; n < 5; n++) { const f = 0.1 + n * 0.2; pts.push(at(getF(f, 0.1), h), at(getF(f + 0.1, 0.1), -h)); }
        break;
      }
      case 'beak': {
        const f = getF(0.5, 0.4), h = d * 0.8;
        pts.push(at(f - 0.1, 0), at(f, h), at(f + 0.1, 0)); break;
      }
      default: pts.push(at(0.5, d * 0.5));   // 'wave'
    }
    if (forward) for (let n = 0; n < pts.length; n++) path.lineTo(pts[n].x, pts[n].y);
    else for (let n = pts.length - 1; n >= 0; n--) path.lineTo(pts[n].x, pts[n].y);
    path.lineTo(pB.x, pB.y);
  }

  /* ---------------- sizing + loop ---------------- */
  let cssW = 1, cssH = 1, dpr = 1;
  function resize() {
    const r = kit.view.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
  }
  new ResizeObserver(resize).observe(kit.view);

  // Flow: the phase runs 0→1 and wraps, or with Ping pong runs 0→1→0. vPhase is the running position;
  // it is re-synced from the slider whenever flow or ping pong switch, so the picture never jumps.
  let vPhase = 0, animating = false, last = performance.now(), recording = null;
  function syncFlow() {
    animating = !!V.flow;
    vPhase = V.pingpong ? 1 - V.phase : V.phase;
    flowBtn.classList.toggle('on', animating);
    flowBtn.textContent = animating ? 'Flow: on' : 'Flow: off';
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (animating && !recording) {
      vPhase += dt * V.speed;
      const ph = V.pingpong ? Math.abs((vPhase % 2) - 1) : vPhase % 1;
      kit.set('phase', ph, { silent: true });
      dirty = true;
    }
    if (dirty) { dirty = false; draw(ctx, canvas.width, canvas.height, dpr, V.phase); }
    requestAnimationFrame(frame);
  }

  /* ---------------- export ---------------- */
  // The view is fitted inside the picked size around the same center; a different shape shows more of the pattern.
  function renderTo(w, h, phase) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const k = Math.min(w / cssW, h / cssH);
    draw(c.getContext('2d'), w, h, k, phase);
    return c;
  }
  function renderImage(w, h, mime, q) {
    const c = renderTo(w, h, V.phase);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), mime, q));
  }

  /* ---------------- video: one seamless loop ---------------- */
  function pickMime(fmt) {
    if (!window.MediaRecorder) return null;
    const list = fmt === 'mp4'
      ? ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return list.find((m) => MediaRecorder.isTypeSupported(m)) || null;
  }
  const recBadge = document.createElement('button');
  recBadge.type = 'button';
  recBadge.style.cssText = 'position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:5;padding:6px 14px;border-radius:999px;border:2px solid #fff;background:#dc2626;color:#fff;font:700 12px system-ui;cursor:pointer;--theme-keep:1';
  recBadge.hidden = true;
  recBadge.onclick = () => { if (recording) recording.cancel = true; };
  kit.view.appendChild(recBadge);

  async function recordLoop(fmt, o) {
    if (recording) { recording.cancel = true; return; }
    const mime = pickMime(fmt);
    if (!mime) { kit.toast('This browser can\'t record ' + fmt.toUpperCase() + '. Try ' + (fmt === 'mp4' ? 'WebM' : 'MP4') + '.'); return; }
    // video encoders want even sizes, and large frames can't keep up in real time
    let w = (o && o.w) || canvas.width, h = (o && o.h) || canvas.height;
    const f = Math.min(1, 1920 / Math.max(w, h));
    w = Math.max(2, Math.round(w * f / 2) * 2); h = Math.max(2, Math.round(h * f / 2) * 2);
    const fps = +V.fps || 30, L = V.loopLen, n = Math.round(L * fps);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), k = Math.min(w / cssW, h / cssH);
    const stream = c.captureStream(0), track = stream.getVideoTracks()[0];
    const chunks = [];
    let rec;
    try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.round(Math.min(40e6, w * h * fps * 0.15)) }); }
    catch (e) { kit.toast('Recording failed: ' + e.message); return; }
    recording = { cancel: false };
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise((r) => { rec.onstop = r; });
    rec.start(250);
    recBadge.hidden = false;
    try {
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        if (recording.cancel) break;
        // eased 0→1→0: the last frame leads straight back into the first
        const ph = (1 - Math.cos(2 * Math.PI * i / n)) / 2;
        draw(g, w, h, k, ph);
        if (track.requestFrame) track.requestFrame();
        recBadge.textContent = '● REC ' + Math.round(100 * (i + 1) / n) + '% · stop';
        const wait = t0 + (i + 1) * 1000 / fps - performance.now();   // MediaRecorder stamps frames in real time
        await new Promise((r) => setTimeout(r, Math.max(0, wait)));
      }
      const cancelled = recording.cancel;
      rec.stop(); await stopped;
      track.stop();
      if (cancelled) { kit.toast('Recording stopped.'); return; }
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'grid-morphosis.' + fmt;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
      kit.toast('Saved a ' + L + ' s loop, ' + w + ' × ' + h + ' at ' + fps + ' fps (' + fmt.toUpperCase() + ').');
    } catch (e) {
      try { if (rec.state !== 'inactive') rec.stop(); } catch (_) { /* already stopped */ }
      kit.toast('Recording failed: ' + e.message);
    } finally {
      recording = null; recBadge.hidden = true; dirty = true;
    }
  }

  /* ---------------- top bar: Flow ---------------- */
  const flowBtn = document.createElement('button');
  flowBtn.type = 'button'; flowBtn.title = 'Animate the phase (Space)';
  flowBtn.onclick = () => { kit.set('flow', !V.flow); kit.commit(); };
  kit.addTop(flowBtn);

  /* ---------------- shared shelf ---------------- */
  const shelfBtn = document.createElement('button');
  shelfBtn.hidden = true; document.body.appendChild(shelfBtn);
  if (window.SnickerShelf) {
    window.SnickerShelf.mount({
      app: APP, button: shelfBtn,
      getImage: () => renderImage(canvas.width, canvas.height, 'image/png'),
      getMeta: () => ({ name: 'grid-morphosis.png' })
    });
  }

  /* ---------------- view interaction ---------------- */
  // one finger / mouse drags the center; wheel or pinch scales; two fingers move the center
  const pts = new Map();
  let lastTap = 0, tapDone = false;
  const centerIt = () => kit.setAll({ offX: 0, offY: 0 });
  function moveBy(dx, dy) { kit.set('offX', V.offX + dx / cssW); kit.set('offY', V.offY + dy / cssH); }
  function scaleBy(f) { kit.set('scale', V.scale * f); }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = 'grabbing';
    if (e.pointerType === 'touch') {
      const now = performance.now();
      if (now - lastTap < 300 && pts.size === 1 && !tapDone) { tapDone = true; centerIt(); } else tapDone = false;
      lastTap = now;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { moveBy(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; return; }
    const [a, b] = [...pts.values()];
    const d0 = Math.hypot(a.x - b.x, a.y - b.y), m0x = (a.x + b.x) / 2, m0y = (a.y + b.y) / 2;
    p.x = e.clientX; p.y = e.clientY;
    const d1 = Math.hypot(a.x - b.x, a.y - b.y), m1x = (a.x + b.x) / 2, m1y = (a.y + b.y) / 2;
    moveBy(m1x - m0x, m1y - m0y);
    if (d0 > 0) scaleBy(d1 / d0);
  });
  function endPtr(e) {
    if (pts.delete(e.pointerId) && pts.size === 0) { canvas.style.cursor = 'grab'; kit.commit(); }
  }
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('dblclick', centerIt);
  let wT = 0;
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    scaleBy(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
    clearTimeout(wT); wT = setTimeout(() => kit.commit(), 350);
  }, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName) || t.isContentEditable)) return;
    e.preventDefault(); flowBtn.click();
  });

  resize();
  syncFlow();
  requestAnimationFrame(frame);
  window.gridMorphosis = { kit, draw, version: VERSION };
})();
