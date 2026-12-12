// 7.1.8 Try it: effect size.
// The learner sets the batch mean and the number of bottles (machine spread 4 g). Two meters stand side by
// side: "how big?" (the effect size: grams, percent of the label, Cohen's d = departure ÷ 4) and
// "how surprising?" (z and the two-sided p-value). Only the second one moves when the bottle count changes.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const SIG = 4, NS = [4, 9, 16, 25, 36, 64, 100, 144, 225, 400, 625, 900, 1600, 2500];
  let dep = 1, ni = 2;
  const seen502 = new Set();

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mIn = h('input', { type: 'range', min: 497, max: 504, step: 0.05, value: 501, 'aria-label': 'Batch mean in grams', style: { flex: '1 1 10rem' }, oninput: () => setM(+mIn.value - 500) });
  const nIn = h('input', { type: 'range', min: 0, max: NS.length - 1, step: 1, value: ni, 'aria-label': 'Number of bottles', style: { flex: '1 1 10rem' }, oninput: () => setN(+nIn.value) });
  const mLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '5rem' } }), nLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '6rem' } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how big is the drift?'),
    h('p', { class: 'sub' }, 'Bottles spread with 4 grams around their mean. Move the batch mean and the number of bottles. Watch which meter moves: how big, or how surprising.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Batch mean'), mIn, mLab),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Bottles'), nIn, nLab),
        h('div', { class: 'sim-row' },
          btn('Morning batch: 16 bottles, 502 g', () => { setN(2, true); setM(2); }),
          btn('Big audit: 400 bottles, 500.5 g', () => { setN(9, true); setM(0.5); }),
          btn('New batch (random)', fresh, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const stats = (dp, n) => { const se = SIG / Math.sqrt(n), z = dp / se; return { se, z, p: 2 * Phi(-Math.abs(z)), d: dp / SIG }; };
  const fp = p => p < 0.0001 ? '< 0.0001' : '= ' + p.toFixed(4);
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  const f2 = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

  const chal = challenges(ch, [
    { text: 'Load the morning batch: 16 bottles, mean 502 g. How many spreads is the drift?',
      check: st => st.n === 16 && st.dep === 2,
      why: '2 ÷ 4 = 0.5: half of the machine’s normal spread. That is the effect size, Cohen’s d = 0.5.' },
    { text: 'Find a batch that is significant (p below 0.05) but whose effect is smaller than a tenth of a spread.',
      check: st => st.p < 0.05 && Math.abs(st.d) < 0.1,
      why: 'Only a huge sample does this: the ruler is so fine that a tiny drift becomes many steps. Significant is not important.' },
    { text: 'Find a batch with a big effect (at least half a spread) that is NOT significant.',
      check: st => Math.abs(st.d) >= 0.5 && st.p >= 0.05,
      why: 'With only a few bottles the ruler is coarse, so a big drift can still look unsurprising. Small samples can miss big effects.' },
    { text: 'Keep the mean at 502 g and try three different numbers of bottles. Does the effect size change?',
      check: st => st.seen >= 3,
      why: 'No: d stays 0.5 because it uses the spread of bottles, not the sample size. Only z and the p-value change.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, GL = 484, GR = 516, CB = 200, CH = 120;
  const M1 = NARROW ? 318 : 300, M2 = M1 + 100, MX0 = X0 + 10, MX1 = X1 - 10;
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const gx = g => X0 + (g - GL) / (GR - GL) * (X1 - X0);
  const curve = c => { let d = ''; for (let i = 0; i <= 160; i++) { const g = GL + (GR - GL) * i / 160; d += (i ? ' L' : 'M') + `${gx(g)},${CB - CH * Math.exp(-(((g - c) / SIG) ** 2) / 2)}`; } return d; };

  function setM(v) { dep = Math.round(Math.max(-3, Math.min(4, v)) * 20) / 20; mIn.value = 500 + dep; draw(); }
  function setN(i, quiet) { ni = Math.max(0, Math.min(NS.length - 1, i)); nIn.value = ni; if (!quiet) draw(); }
  function fresh() {
    const trueD = [0, 0.25, 0.5, 1, 2, 3][Math.floor(Math.random() * 6)];
    setN(Math.floor(Math.random() * NS.length), true);
    setM(trueD + randn() * SIG / Math.sqrt(NS[ni]));
  }

  function meter(k, y, title, lo, hi, val, cut, ticks, col, label) {
    const mx = v => MX0 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (MX1 - MX0);
    k.push(s('text', { x: MX0, y: y - 30 * F, fill: C.ink, 'font-size': 14 * F, 'font-weight': 700 }, title),
      s('rect', { x: MX0, y: y - 9, width: MX1 - MX0, height: 18, rx: 9, fill: '#18213a', stroke: '#344264' }),
      s('rect', { x: MX0, y: y - 9, width: Math.max(0, mx(val) - MX0), height: 18, rx: 9, fill: col, 'fill-opacity': .8 }));
    if (cut != null) k.push(s('line', { x1: mx(cut), x2: mx(cut), y1: y - 15, y2: y + 15, stroke: C.amber, 'stroke-width': 3 }));
    ticks.forEach(t => k.push(s('text', { x: mx(t), y: y + 28 * F, fill: t === cut ? C.amber : C.muted, 'font-size': 13 * F, 'text-anchor': t === lo ? 'start' : t === hi ? 'end' : 'middle', 'font-family': 'Consolas' }, String(t))));
    k.push(s('text', { x: MX1, y: y - 30 * F, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'end', 'font-family': 'Consolas' }, label));
  }

  function draw() {
    const n = NS[ni], st = stats(dep, n), sig = st.p < 0.05, m = 500 + dep, k = [];
    if (dep === 2) seen502.add(n);
    // the two clouds of bottle weights
    k.push(s('path', { d: curve(500), fill: 'none', stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '5 5' }),
      s('path', { d: curve(m) + ` L${gx(GR)},${CB} L${gx(GL)},${CB} Z`, fill: C.cyan, 'fill-opacity': .15, stroke: C.cyan, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: gx(500), x2: gx(500), y1: CB, y2: CB - CH - 8, stroke: C.amber, 'stroke-width': 2 }),
      s('line', { x1: gx(m), x2: gx(m), y1: CB, y2: CB - CH - 8, stroke: C.cyan, 'stroke-width': 2 }));
    for (let g = 488; g <= 512; g += NARROW ? 8 : 4) k.push(s('text', { x: gx(g), y: CB + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': 'Consolas' }, String(g)));
    const ay = CB - CH - 18;
    if (Math.abs(dep) >= 0.5) k.push(s('line', { x1: gx(500), x2: gx(m), y1: ay, y2: ay, stroke: C.green, 'stroke-width': 3 }));
    k.push(s('text', { x: (X0 + X1) / 2, y: 26 * F, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, `slid ${sg(dep)} g = ${f2(st.d)} spreads`),
      s('text', { x: (X0 + X1) / 2, y: CB + 40 * F, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'dashed: on-target bottles · blue: this batch’s bottles (grams)'));
    meter(k, M1, 'How big? effect size d', 0, 1, Math.abs(st.d), null, [0, 0.25, 0.5, 0.75, 1], C.green, `d = ${Math.abs(st.d).toFixed(3)}`);
    meter(k, M2, 'How surprising? |z|', 0, 8, Math.abs(st.z), 1.96, [0, 1.96, 4, 6, 8], sig ? C.violet : C.muted, `p ${fp(st.p)}`);
    svg.replaceChildren(...k);

    fbox(box, [
      `batch mean ${m.toFixed(2)} g, ${n} bottles`,
      [`departure = ${sg(dep)} g = ${f2(dep / 5)}% of 500 g`, C.green],
      [`d = ${sg(dep)} ÷ 4 = ${f2(st.d)} spreads`, C.green],
      `SE = 4 ÷ √${n} = ${st.se.toFixed(3)} g`,
      [`z = ${sg(dep)} ÷ ${st.se.toFixed(3)} = ${f2(st.z)}`, C.violet],
      [`two-sided p ${fp(st.p)} → ${sig ? 'significant' : 'not significant'}`, sig ? C.violet : C.muted],
      [`per million bottles: ${Math.abs(dep * 1000).toLocaleString('en')} kg ${dep < 0 ? 'short' : 'extra'}`, C.amber]]);
    note.textContent = sig && Math.abs(st.d) < 0.2 ? 'Significant, yet tiny: a huge sample makes even a small drift surprising. Always report the effect size too.'
      : !sig && Math.abs(st.d) >= 0.5 ? 'A big drift, yet not significant: too few bottles to tell. A large p is not proof of no effect.'
      : 'The p-value says how surprising; the effect size says how big. Report both.';
    mLab.textContent = `${m.toFixed(2)} g`; nLab.textContent = `${n} bottles`;
    chal.update({ n, dep, p: st.p, d: st.d, seen: seen502.size });
  }
  draw();
}
