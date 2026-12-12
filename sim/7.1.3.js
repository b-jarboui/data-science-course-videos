// 7.1.3 Try it: the p-value.
// The learner sets z (slider or drag on the hill), sees both tails beyond ±z shaded and p = 2 × Φ(−|z|).
// A perfect machine (mean 500, spread 4 g, 16 bottles) is inspected again and again; the dots pile up and the
// share of inspections at least as far out as our z is counted next to the exact p.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NB = 40, MAXZ = 20000;
  let z = 1.5, alpha = 0.05, zs = [], anim = 0;
  const st = { runAt2: 0 };

  function Phi(x) {   // normal curve: chance that z lands below x (error under 1 in 10 million)
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const inspect = () => { let t = 0; for (let i = 0; i < 16; i++) t += 500 + 4 * randn(); return (t / 16 - 500) / 1; };
  const fz = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3);
  const r2 = x => Math.round(x * 100) / 100;
  const pOf = v => 2 * Phi(-Math.abs(v));

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: -4, max: 4, step: 0.01, value: 2, 'aria-label': 'Test statistic z',
    style: { flex: '1 1 12rem' }, oninput: () => setZ(+slider.value) });
  const sLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const aBtns = [0.10, 0.05, 0.01].map(a => { const b = btn(`cut-off ${a.toFixed(2)}`, () => { alpha = a; draw(); }); b.dataset.a = a; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how rare is our z?'),
    h('p', { class: 'sub' }, 'The hill shows where z lands when the machine is perfect. Set our z, see both tails beyond ±z, and inspect a perfect machine many times to count how often it goes at least this far out.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Our z'), slider, sLabel),
        h('div', { class: 'sim-row' }, ...aBtns),
        h('div', { class: 'sim-row' },
          btn('Inspect a perfect machine 1,000 times', run, 'go'),
          btn('New batch (random z)', () => setZ(randn() * 1.6)),
          btn('Start again', () => { cancelAnimationFrame(anim); zs = []; alpha = 0.05; st.runAt2 = 0; setZ(1.5); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set z to +2, as in the lesson. Read the p-value.', check: x => x.z === 2,
      why: 'Each tail beyond ±2 holds about 2.3%, so p = 2 × 0.023 ≈ 0.046, just under 0.05.' },
    { text: 'With z at +2 or −2, inspect a perfect machine at least 1,000 times. Is the share far out close to p?', check: x => x.runAt2 >= 1000,
      why: 'About 46 in 1,000 perfect-machine inspections land at least 2 from zero: that share is what p means.' },
    { text: 'Find a z whose p is just over 0.05 (between 0.05 and 0.06).', check: x => x.p > 0.05 && x.p < 0.06,
      why: 'About |z| = 1.9 to 1.96. It tells almost the same story as z = 2: a cut-off is a line, not a cliff.' },
    { text: 'Pick the cut-off 0.01. Make the batch count as evidence of drift.', check: x => x.alpha === 0.01 && x.p < 0.01,
      why: 'You need |z| above about 2.58. A smaller cut-off asks for stronger evidence.' },
  ]);

  function setZ(v) { z = r2(Math.max(-4, Math.min(4, v))); draw(); }
  function run() {
    cancelAnimationFrame(anim);
    let left = 1000;
    const step = () => {
      for (let i = 0; i < 40 && left > 0; i++, left--) { zs.push(inspect()); if (Math.abs(z) === 2) st.runAt2++; }
      if (zs.length > MAXZ) zs = zs.slice(zs.length - MAXZ);
      draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, CB = 190, CH = 140, HB = 420, HH = 130;
  svg.setAttribute('viewBox', `0 0 ${VW} 440`);
  const zx = v => X0 + (v + 4) / 8 * (X1 - X0);
  const cyz = v => CB - CH * Math.exp(-v * v / 2);
  function areaPath(lo, hi) {
    lo = Math.max(lo, -4); hi = Math.min(hi, 4);
    if (hi <= lo) return '';
    let d = `M${zx(lo)},${CB}`;
    for (let i = 0; i <= 60; i++) { const v = lo + (hi - lo) * i / 60; d += ` L${zx(v)},${cyz(v)}`; }
    return d + ` L${zx(hi)},${CB} Z`;
  }

  let dragging = false;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const move = e => { if (dragging) setZ((toSvg(e).x - X0) / (X1 - X0) * 8 - 4); };
  svg.addEventListener('pointerdown', e => { if (toSvg(e).y > CB + 25) return; dragging = true; svg.setPointerCapture(e.pointerId); move(e); });
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { dragging = false; });

  function draw() {
    aBtns.forEach(b => { b.className = 'sim-btn ' + (+b.dataset.a === alpha ? 'go' : ''); });
    const a = Math.abs(z), p = pOf(z), one = Phi(-a), k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    k.push(s('path', { d: areaPath(-4, 4), fill: C.cyan, 'fill-opacity': .12 }),
      s('path', { d: areaPath(-4, -a), fill: C.violet, 'fill-opacity': .8 }),
      s('path', { d: areaPath(a, 4), fill: C.violet, 'fill-opacity': .8 }));
    let d = '';
    for (let i = 0; i <= 160; i++) { const v = -4 + 8 * i / 160; d += (i ? ' L' : 'M') + `${zx(v)},${cyz(v)}`; }
    k.push(s('path', { d, fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = -4; v <= 4; v++) k.push(s('text', { x: zx(v), y: CB + 18, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
    [-a, a].forEach(v => k.push(s('line', { x1: zx(v), x2: zx(v), y1: CB, y2: CB - CH * 0.75, stroke: v === z ? C.green : C.violet, 'stroke-width': v === z ? 3 : 2, 'stroke-dasharray': v === z ? '' : '5 4' })));
    k.push(s('text', { x: Math.max(X0 + 50 * F, Math.min(X1 - 50 * F, zx(z))), y: CB - CH * 0.75 - 8, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, ...mono }, `z = ${fz(z)}`),
      s('text', { x: X0 + 4, y: 22, fill: C.violet, 'font-size': 16 * F, 'font-weight': 700, 'font-family': 'Consolas' }, `p ≈ ${fp(p)}`),
      s('text', { x: X1 - 4, y: 22, fill: C.muted, 'font-size': 13 * F, 'font-family': 'Consolas', 'text-anchor': 'end' }, `each tail ${(100 * one).toFixed(1)}%`),
      s('text', { x: (X0 + X1) / 2, y: CB + 40, fill: C.muted, 'font-size': 12 * F, 'text-anchor': 'middle' }, 'violet: tails at least as far out as z'));

    // pile of z values from a perfect machine
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted }));
    const far = zs.filter(v => Math.abs(v) >= a).length;
    if (!zs.length) {
      k.push(s('text', { x: (X0 + X1) / 2, y: HB - HH / 2, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Inspect a perfect machine to see'),
        s('text', { x: (X0 + X1) / 2, y: HB - HH / 2 + 20 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'where its z values pile up.'));
    } else {
      const bn = new Array(NB).fill(0), bf = new Array(NB).fill(0);
      zs.forEach(v => { const b = Math.max(0, Math.min(NB - 1, Math.floor((v + 4) / 8 * NB))); if (Math.abs(v) >= a) bf[b]++; else bn[b]++; });
      const bw = (X1 - X0) / NB, top = Math.max(20, ...bn.map((x, i) => x + bf[i])), u = HH / top;
      bn.forEach((x, i) => {
        const xx = X0 + i * bw;
        if (x) k.push(s('rect', { x: xx + 0.5, y: HB - x * u, width: bw - 1, height: x * u, fill: C.cyan, 'fill-opacity': .65 }));
        if (bf[i]) k.push(s('rect', { x: xx + 0.5, y: HB - (x + bf[i]) * u, width: bw - 1, height: bf[i] * u, fill: C.violet, 'fill-opacity': .95 }));
      });
      k.push(s('text', { x: X0 + 4, y: HB - HH - 10, fill: C.violet, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas' },
        `at least ${a.toFixed(2)} from 0: ${far} of ${zs.length}`));
    }
    svg.replaceChildren(...k);

    const sig = p < alpha;
    const L = [`z = ${fz(z)}`, [`p = chance of z beyond ±${a.toFixed(2)}`, C.violet],
      [`  = ${(100 * one).toFixed(1)}% + ${(100 * one).toFixed(1)}% ≈ ${fp(p)}`, C.violet],
      [`${fp(p)} ${sig ? '<' : '≥'} ${alpha.toFixed(2)} → ${sig ? 'reject H0: evidence of drift' : 'keep H0 for now'}`, sig ? C.green : C.muted]];
    if (zs.length) L.push([`perfect machine: ${far} of ${zs.length} = ${(100 * far / zs.length).toFixed(1)}% this far out`, C.amber]);
    fbox(box, L);
    note.textContent = 'Careful: p is worked out assuming the machine is fine. It is NOT the chance that the machine is fine; it says how surprising our batch would be if it were.';
    sLabel.textContent = `z = ${fz(z)}`;
    slider.value = z;
    chal.update({ z, p, alpha, runAt2: st.runAt2 });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
