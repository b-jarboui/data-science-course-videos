// 6.1.1 Try it: parameters and statistics.
// The population mean (parameter, gold line) is fixed: 501 ml. Each sample of bottles gives a sample mean
// (statistic, cyan dot) that changes from sample to sample. "New machine" hides a new parameter to guess.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 330, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  let MU = 501, hidden = false, n = 4, samples = [], last = null, bigMiss = false;
  const take = () => {
    const b = Array.from({ length: n }, () => Math.round(MU + 2 * gauss()));
    const m = b.reduce((a, c) => a + c, 0) / n; last = b; samples.push({ m, n });
    if (chal.index === 2 && Math.abs(m - MU) > 1) bigMiss = true;
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nOut = h('b', { style: { color: C.amber, minWidth: '2em' } });
  const nIn = h('input', { type: 'range', min: 1, max: 16, step: 1, value: n, style: { flex: '1 1 8rem' } });
  nIn.addEventListener('input', () => { n = +nIn.value; samples = []; last = null; draw(); });
  const revBtn = btn('Reveal the parameter', () => { hidden = false; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one fixed parameter, many statistics'),
    h('p', { class: 'sub' }, 'The gold line is the true average of all bottles (normally hidden). Each sample of bottles gives a sample mean: a cyan dot.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Take a sample', () => { take(); draw(); }, 'go'), btn('Take 100 samples', () => { for (let i = 0; i < 100; i++) take(); draw(); }, 'go'),
          btn('Clear dots', () => { samples = []; last = null; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'Bottles per sample'), nIn, nOut),
        h('div', { class: 'sim-row' },
          btn('New data: new machine (hidden)', () => { MU = Math.round((498 + Math.random() * 6) * 2) / 2; hidden = true; samples = []; last = null; draw(); }),
          revBtn,
          btn('Back to 501', () => { MU = 501; hidden = false; samples = []; last = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Take one sample of 4 bottles and read its sample mean.',
      check: st => st.count >= 1 && st.n === 4, why: 'Sum of the 4 fills, divided by 4: a statistic you can always compute.' },
    { text: 'Take at least 4 samples. Do the dots move? Does the gold line move?',
      check: st => st.count >= 4, why: 'The dots jump around; the gold line never moves. Statistics change, the parameter is fixed.' },
    { text: 'Find a sample whose mean misses the gold line by more than 1 ml.',
      check: st => st.bigMiss, why: 'It happens: one sample mean is only one guess, and the next will differ.' },
    { text: 'Set 16 bottles per sample and take 100 samples. Where do the dots crowd?',
      check: st => st.n === 16 && st.count >= 100, why: 'Close to the gold line: bigger samples give statistics that miss by less.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 496, HI = 506, AY = 260;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    nOut.textContent = n; revBtn.style.display = hidden ? '' : 'none';
    const k = [];
    // bottles of the last sample
    k.push(T(X0, 24, last ? `last sample: ${last.length <= (NARROW ? 6 : 10) ? last.join(', ') : last.length + ' bottles'}` : 'press “Take a sample”', C.muted, 13, 'start'));
    if (last) {
      const bw = Math.min(26, (X1 - X0) / last.length - 6);
      last.forEach((v, i) => {
        const x = X0 + i * (bw + 6), ht = Math.max(8, Math.min(70, 20 + (v - 494) * 4));
        k.push(s('rect', { x, y: 110 - ht, width: bw, height: ht, rx: 5, fill: C.cyan, 'fill-opacity': .25, stroke: C.cyan }));
      });
    }
    // dots on the line
    const stacks = new Map();
    samples.slice(-300).forEach((o, i, arr) => {
      const b = Math.round((o.m - LO) / 0.25), c = stacks.get(b) || 0; stacks.set(b, c + 1);
      const cy = AY - 8 - c * 8; if (cy > 130) k.push(s('circle', { cx: px(LO + b * 0.25), cy, r: 4, fill: i === arr.length - 1 ? C.ink : C.cyan, 'fill-opacity': .85 }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 497; g <= 505; g += NARROW ? 2 : 1) k.push(s('line', { x1: px(g), x2: px(g), y1: AY, y2: AY + 5, stroke: C.muted }), T(px(g), AY + 22, g, C.muted, 13));
    k.push(T(X1, AY + 44, 'millilitres', C.muted, 13, 'end'));
    if (!hidden) k.push(s('line', { x1: px(MU), x2: px(MU), y1: 130, y2: AY, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }), T(px(MU), 124, `parameter ${MU}`, C.amber, 13, 'middle', 700));
    else k.push(T((X0 + X1) / 2, 124, 'parameter: hidden', C.amber, 13, 'middle', 700));
    svg.replaceChildren(...k);
    const lm = samples.length ? samples[samples.length - 1].m : null;
    fbox(box, [
      `sample mean = sum ÷ ${n}`,
      last ? `  = ${last.reduce((a, b) => a + b, 0)} ÷ ${n} = ${fmt(lm)}` : '  = …',
      [hidden ? 'population mean = hidden' : `population mean = ${MU}`, C.amber],
      last && !hidden ? [`miss = ${fmt(lm)} − ${MU} = ${fmt(Math.round((lm - MU) * 100) / 100)}`, C.pink] : ['miss = …', C.muted],
      [`samples taken: ${samples.length}`, C.cyan]]);
    note.textContent = 'The label says 500. That is a promise; the parameter is what really happens.';
    chal.update({ count: samples.length, n, bigMiss });
  }
  draw();
}
