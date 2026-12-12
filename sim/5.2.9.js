// 5.2.9 Try it: quantile–quantile plots.
// Sorted bag weights are paired with the bell's slice points (mean 500, SD 2): the (i − 0.5)/n quantiles.
// Dots on the line up = across mean the bell fits; a bend at one end shows a tail the bell misses.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 420 : 440, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  // inverse standard normal (Acklam)
  const qnorm = p => {
    const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
    const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
    const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
    const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
    if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) return -qnorm(1 - p);
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const GOOD = [497, 499, 500, 501, 503], BAD = [498, 499, 499, 500, 506];
  let v = GOOD.slice(), sel = 4, kind = 'good', fromGood = true;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const bump = d => {
    v[sel] = Math.max(488, Math.min(512, v[sel] + d));
    // the same bag stays selected after re-sorting
    sel = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).findIndex(o => o[1] === sel);
    kind = 'edited'; draw();
  };
  const load = (arr, kd) => { v = arr.slice(); kind = kd; fromGood = kd === 'good'; sel = Math.min(sel, v.length - 1); draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the bell fit?'),
    h('p', { class: 'sub' }, 'Each dot pairs one sorted bag (up) with the bell’s mark for that place (across). Tap a dot and use −1 / +1 to change that bag.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1 g', () => bump(-1)), btn('+1 g', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('Good batch', () => load(GOOD, 'good')), btn('Faulty batch', () => load(BAD, 'bad')),
          btn('New data: 20 bags from the bell', () => load(Array.from({ length: 20 }, () => Math.round((500 + 2 * gauss()) * 10) / 10), 'bell'), 'go'),
          btn('New data: 20 bags, long right tail', () => load(Array.from({ length: 20 }, () => Math.round((497 + 3 * -Math.log(1 - Math.random())) * 10) / 10), 'tail'), 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Load the faulty batch. Which dot leaves the line?',
      check: st => st.kind === 'bad', why: 'The heaviest bag, 506 g, sits far above its mark (502.6): a long right tail the bell misses.' },
    { text: 'Back on the good batch, make the heaviest bag so heavy that its dot is at least 3 g above the line.',
      check: st => st.fromGood && st.kind === 'edited' && st.n === 5 && st.lastGap >= 3, why: 'One heavy bag bends the right end upward, the same signal as the faulty batch.' },
    { text: 'Draw 20 bags from the bell. Do the dots hug the line?',
      check: st => st.kind === 'bell', why: 'Mostly yes, with small wiggles by chance. Do not reject the bell for a small wiggle.' },
    { text: 'Draw 20 bags with a long right tail. Where is the bend?',
      check: st => st.kind === 'tail', why: 'Usually the right end climbs steeply above the line (random batches vary): the heaviest bags are heavier than a bell expects.' },
  ]);

  const PL = NARROW ? 52 : 64, PR = VW - 16, PT = 24, PB = VH - 56;
  let LO = 492, HI = 510;   // widened in draw() so no bag is clamped
  const sx = x => PL + (x - LO) / (HI - LO) * (PR - PL), sy = y => PB - (y - LO) / (HI - LO) * (PB - PT);
  let pts = [];
  svg.addEventListener('pointerdown', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    let best = -1, bd = 1e9; pts.forEach((o, i) => { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < 40) { sel = best; draw(); }
  });

  function draw() {
    const n = v.length, order = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]);
    const sorted = order.map(o => o[0]);
    const marks = sorted.map((_, i) => 500 + 2 * qnorm((i + 0.5) / n));
    // keep the selection on the same sorted place
    v = sorted.slice(); sel = Math.min(sel, n - 1);
    LO = Math.min(492, Math.floor(Math.min(sorted[0], marks[0])) - 1);
    HI = Math.max(510, Math.ceil(Math.max(sorted[n - 1], marks[n - 1])) + 1);
    const gs = HI - LO > 24 ? (NARROW ? 8 : 4) : (NARROW ? 4 : 2);
    const k = [];
    for (let g = 500 - Math.floor((500 - LO - 1) / gs) * gs; g < HI; g += gs) {
      k.push(s('line', { x1: sx(g), x2: sx(g), y1: PT, y2: PB, stroke: C.line }), T(sx(g), PB + 22, g, C.muted, 13));
      k.push(s('line', { x1: PL, x2: PR, y1: sy(g), y2: sy(g), stroke: C.line }), T(PL - 6, sy(g) + 5, g, C.muted, 13, 'end'));
    }
    k.push(s('line', { x1: sx(LO), y1: sy(LO), x2: sx(HI), y2: sy(HI), stroke: C.amber, 'stroke-width': 2.5, 'stroke-dasharray': '8 6' }));
    k.push(T((PL + PR) / 2, PB + 44, 'across: the bell’s mark (g)', C.muted, 13));
    k.push(T(PL + 6, PT + 16, 'up: real bag (g)', C.muted, 13, 'start'));
    pts = [];
    sorted.forEach((y, i) => {
      const x = marks[i], cx = sx(x), cy = sy(y), off = Math.abs(y - x) >= 2;
      pts.push({ x: cx, y: cy });
      if (i === sel) k.push(s('circle', { cx, cy, r: 13, fill: 'none', stroke: C.ink, 'stroke-width': 2 }));
      k.push(s('circle', { cx, cy, r: n > 10 ? 6 : 8, fill: off ? C.pink : C.cyan }));
    });
    svg.replaceChildren(...k);
    const gaps = sorted.map((y, i) => y - marks[i]), maxGap = Math.max(0, ...gaps);
    const r1 = x => fmt(Math.round(x * 10) / 10);
    selLabel.textContent = `Selected: bag ${sel + 1} of ${n} (${r1(sorted[sel])} g)`;
    const lines = n <= 5 ? [
      `bags:  ${sorted.map(r1).join(', ')}`,
      `marks: ${marks.map(r1).join(', ')}`]
      : [`${n} bags, lightest ${r1(sorted[0])}, heaviest ${r1(sorted[n - 1])}`, `marks from ${r1(marks[0])} to ${r1(marks[n - 1])}`];
    fbox(box, [...lines,
      `mark of place i = 500 + 2 × z((i − 0.5) ÷ ${n}), i = 1 to ${n}`,
      [`biggest gap above: ${r1(maxGap)} g`, maxGap >= 2 ? C.pink : C.green]]);
    note.textContent = Math.max(...gaps.map(Math.abs)) >= 2 ? 'A pink dot is 2 g or more off the line. A steady bend at one end means a tail the bell misses.'
      : 'All dots sit near the line where up = across: the bags look like the bell says (not a proof).';
    chal.update({ kind, n, maxGap, fromGood, lastGap: gaps[n - 1] });
  }
  draw();
}
