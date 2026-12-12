// 7.1.9 Try it: equivalence tests (TOST).
// Safe zone fixed in advance: 497 to 503 g. The learner sets the batch mean after the repair and the number of
// bottles (spread 4 g). Two one-sided tests check each edge; the 90% interval gives the same answer.
// 1,000 batches from a machine truly at 500.5 g show how often equivalence can be shown with this many bottles.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const SIG = 4, LO = 497, HI = 503, Z90 = 1.644854, NS = [4, 9, 16, 25, 36, 64, 100], TRUE = 500.5;
  let dep = 0, ni = 1, hist = null, anim = 0;
  const runs = {};

  const svg = s('svg', { viewBox: '0 0 700 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mIn = h('input', { type: 'range', min: 495, max: 505, step: 0.05, value: 500, 'aria-label': 'Batch mean in grams', style: { flex: '1 1 10rem' }, oninput: () => setM(+mIn.value - 500) });
  const nIn = h('input', { type: 'range', min: 0, max: NS.length - 1, step: 1, value: ni, 'aria-label': 'Number of bottles', style: { flex: '1 1 10rem' }, oninput: () => setN(+nIn.value) });
  const mLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '5rem' } }), nLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '6rem' } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: is the machine back on target?'),
    h('p', { class: 'sub' }, 'The safe zone, 497 to 503 grams, was agreed before weighing. To show the machine is fine, reject both edges: “too low” and “too high”.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Batch mean'), mIn, mLab),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Bottles'), nIn, nLab),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 batches (machine truly at 500.5 g)', run, 'go'),
          btn('New batch (random)', () => setM(TRUE - 500 + randn() * SIG / Math.sqrt(NS[ni]))),
          btn('Start again', () => { setN(1, true); setM(0); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const tost = (m, n) => {
    const se = SIG / Math.sqrt(n), z1 = (m - LO) / se, z2 = (m - HI) / se, z0 = (m - 500) / se;
    const p1 = Phi(-z1), p2 = Phi(z2);
    return { se, z1, z2, z0, p1, p2, p0: 2 * Phi(-Math.abs(z0)), lo: m - Z90 * se, hi: m + Z90 * se, ok: p1 < 0.05 && p2 < 0.05 };
  };
  const chanceOK = n => { const se = SIG / Math.sqrt(n); return Math.max(0, Phi((HI - Z90 * se - TRUE) / se) - Phi((LO + Z90 * se - TRUE) / se)); };
  const fp = p => p < 0.0001 ? '< 0.0001' : '= ' + p.toFixed(4);
  const fz = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

  const chal = challenges(ch, [
    { text: 'Set the lesson’s batch: 16 bottles, mean 500.5 g. Are both edges rejected?',
      check: st => st.n === 16 && st.dep === 0.5,
      why: 'Yes: test one gives p ≈ 0.0002 and test two p ≈ 0.006, both below 0.05. The 90% interval, 498.86 to 502.14, sits inside the zone.' },
    { text: 'Keep the mean at 500.5 g but weigh only 4 bottles. Is equivalence shown?',
      check: st => st.n === 4 && st.dep === 0.5,
      why: 'No: the 90% interval runs from 497.21 to 503.79 and pokes past 503. The ordinary test gives p ≈ 0.80, but no evidence of drift is not evidence of no drift.' },
    { text: 'With 16 bottles, find the highest batch mean that still shows equivalence.',
      check: st => st.n === 16 && st.ok && !tost(500 + st.dep + 0.05, 16).ok,
      why: '501.35 g: the interval’s top must stay below 503, so the mean must be below 503 − 1.64 × 1 ≈ 501.36.' },
    { text: 'Run 1,000 batches with only 4 bottles. How many show equivalence?',
      check: st => (st.runs[4] || 0) >= 1000,
      why: 'None: with 4 bottles the 90% interval is 6.58 g wide, wider than the 6 g zone, so it can never fit inside.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, GL = 493, GR = 507, AY = 205, HB = 430, HH = 115, NB = 140;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);
  const gx = g => X0 + (Math.max(GL, Math.min(GR, g)) - GL) / (GR - GL) * (X1 - X0);
  const MID = (X0 + X1) / 2;

  function setM(v) { dep = Math.round(Math.max(-5, Math.min(5, v)) * 20) / 20; mIn.value = 500 + dep; draw(); }
  function setN(i, quiet) { ni = Math.max(0, Math.min(NS.length - 1, i)); nIn.value = ni; hist = null; cancelAnimationFrame(anim); if (!quiet) draw(); }

  function run() {
    cancelAnimationFrame(anim);
    const n = NS[ni], se = SIG / Math.sqrt(n);
    hist = { n: 0, ok: 0, bOK: new Array(NB).fill(0), bNo: new Array(NB).fill(0) };
    const step = () => {
      for (let i = 0; i < 25 && hist.n < 1000; i++) {
        const m = TRUE + randn() * se, b = Math.max(0, Math.min(NB - 1, Math.floor((m - GL) * 10)));
        hist.n++;
        if (tost(m, n).ok) { hist.ok++; hist.bOK[b]++; } else hist.bNo[b]++;
      }
      if (hist.n >= 1000) runs[n] = (runs[n] || 0) + 1000;
      draw();
      if (hist.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    const n = NS[ni], m = 500 + dep, t = tost(m, n), k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    k.push(s('rect', { x: gx(LO), y: 62, width: gx(HI) - gx(LO), height: AY - 62, fill: C.green, 'fill-opacity': .1 }));
    [LO, HI].forEach(g => k.push(s('line', { x1: gx(g), x2: gx(g), y1: 62, y2: AY, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' })));
    k.push(s('text', { x: X0, y: 22 * F, fill: t.ok ? C.green : C.pink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' }, t.ok ? 'equivalence shown' : 'equivalence NOT shown'),
      s('text', { x: MID, y: 50 * F - 4, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'safe zone 497 to 503 g'));
    // the two one-sided tests as arrows from each edge to the batch mean
    [[LO, t.z1, t.p1, 98, NARROW ? 'test 1' : 'test 1 (not too low)'], [HI, t.z2, t.p2, 140, NARROW ? 'test 2' : 'test 2 (not too high)']].forEach(([g, z, p, y, lab]) => {
      const col = p < 0.05 ? C.green : C.pink;
      k.push(s('line', { x1: gx(g), x2: gx(m), y1: y, y2: y, stroke: col, 'stroke-width': 3 }),
        s('circle', { cx: gx(g), cy: y, r: 4, fill: col }),
        s('text', { x: MID, y: y - 8, fill: col, 'font-size': 13 * F, 'font-weight': 700, ...mono }, `${lab}: z ${fz(z)}, p ${fp(p)}`));
    });
    // 90% interval and the batch mean
    const cy = 180;
    k.push(s('line', { x1: gx(t.lo), x2: gx(t.hi), y1: cy, y2: cy, stroke: C.amber, 'stroke-width': 6, 'stroke-linecap': 'round' }),
      s('circle', { cx: gx(m), cy, r: 7, fill: C.cyan, stroke: C.bg, 'stroke-width': 2 }),
      s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let g = 494; g <= 506; g += NARROW ? 3 : 1) k.push(s('text', { x: gx(g), y: AY + 18 * F, fill: g === LO || g === HI ? C.amber : C.muted, 'font-size': 13 * F, ...mono }, String(g)));
    k.push(s('text', { x: MID, y: AY + 40 * F, fill: C.amber, 'font-size': 13 * F, ...mono }, `90% interval: ${t.lo.toFixed(2)} to ${t.hi.toFixed(2)} g`));

    // 1,000 batches from a machine truly at 500.5
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted }),
      s('rect', { x: gx(LO), y: HB - HH + 20, width: gx(HI) - gx(LO), height: HH - 20, fill: C.green, 'fill-opacity': .06 }));
    if (!hist) {
      k.push(s('text', { x: MID, y: HB - 40, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Run 1,000 batches to see how often'),
        s('text', { x: MID, y: HB - 40 + 18 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, `${n} bottles can show equivalence.`));
    } else {
      const bw = (X1 - X0) / NB, top = Math.max(30, ...hist.bOK.map((v, i) => v + hist.bNo[i])), u = (HH - 30) / top;
      for (let i = 0; i < NB; i++) {
        const x = X0 + i * bw, a = hist.bOK[i], b = hist.bNo[i];
        if (b) k.push(s('rect', { x, y: HB - b * u, width: bw, height: b * u, fill: C.pink, 'fill-opacity': .8 }));
        if (a) k.push(s('rect', { x, y: HB - (a + b) * u, width: bw, height: a * u, fill: C.green, 'fill-opacity': .9 }));
      }
      k.push(s('text', { x: X0, y: HB - HH + 4, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas' }, `shown: ${hist.ok} of ${hist.n}`));
    }
    svg.replaceChildren(...k);

    const lines = [`mean ${m.toFixed(2)} g, ${n} bottles, SE = 4 ÷ √${n} = ${t.se.toFixed(2)} g`,
      [`test 1: z = (${m.toFixed(2)} − 497) ÷ ${t.se.toFixed(2)} = ${fz(t.z1)}, p ${fp(t.p1)}`, t.p1 < 0.05 ? C.green : C.pink],
      [`test 2: z = (${m.toFixed(2)} − 503) ÷ ${t.se.toFixed(2)} = ${fz(t.z2)}, p ${fp(t.p2)}`, t.p2 < 0.05 ? C.green : C.pink],
      [`90%: ${m.toFixed(2)} ± 1.64 × ${t.se.toFixed(2)} = ${t.lo.toFixed(2)} to ${t.hi.toFixed(2)}`, C.amber],
      [t.ok ? 'both p < 0.05 → within 3 g of target' : 'not both p < 0.05 → cannot claim equivalence', t.ok ? C.green : C.pink],
      [`ordinary test: z = ${fz(t.z0)}, p ${fp(t.p0)}`, C.muted]];
    if (hist) lines.push([`shown ${hist.ok} of ${hist.n}; exact chance ${(100 * chanceOK(n)).toFixed(1)}%`, C.cyan]);
    fbox(box, lines);
    note.textContent = t.ok ? 'Both edges rejected, and the whole 90% interval sits inside the safe zone. Same answer, two pictures.'
      : t.p0 >= 0.05 ? 'The ordinary test finds no drift, but that is not proof: the 90% interval is not inside the zone. The data are too few, or the mean too close to an edge.'
      : 'Not shown: at least one edge is not rejected, so the mean may lie outside the safe zone.';
    mLab.textContent = `${m.toFixed(2)} g`; nLab.textContent = `${n} bottles`;
    chal.update({ n, dep, ok: t.ok, runs });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
