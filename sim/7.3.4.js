// 7.3.4 Try it: chi-square independence test.
// The learner sets a 3 × 2 table of counts (queue × resolved or not), sees the expected table built from
// the margins (row total × column total ÷ grand total), every piece, the chi-square total and p-value
// (2 degrees of freedom), and can shuffle the ticks many times with the margins fixed.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const Q = ['Billing', 'Technical', 'Account'], QC = [C.amber, C.cyan, C.violet];
  let T = [[33, 12], [18, 22], [21, 14]], bins = null, runs = 0, hits = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const ins = [], labs = [];
  const rows = Q.flatMap((q, i) => [0, 1].map(j => {
    const el = h('input', { type: 'range', min: 0, max: 80, step: 1, value: T[i][j], 'aria-label': `${q} ${j ? 'not resolved' : 'resolved'}`, style: { flex: '1 1 8rem' }, oninput: () => { T[i][j] = +el.value; changed(); } });
    const l = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '2.2rem' } });
    ins.push(el); labs.push(l);
    return h('div', { class: 'sim-row' }, h('span', { style: { color: QC[i], minWidth: '8.5rem' } }, `${q}: ${j ? 'not' : 'resolved'}`), el, l);
  }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does resolving depend on the queue?'),
    h('p', { class: 'sub' }, 'Each ticket answers two questions: which queue, and resolved or not. Change the counts. Each cell shows the observed count and, small, the count expected if the queue made no difference.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, ...rows,
        h('div', { class: 'sim-row' },
          btn('Run 1,000 shuffles', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // chi-square with 2 degrees of freedom: chance of a total this big or more is exactly e^(−x/2)
  function chi(t) {
    const rt = t.map(r => r[0] + r[1]), ct = [0, 1].map(j => t.reduce((a, r) => a + r[j], 0)), N = rt[0] + rt[1] + rt[2];
    const e = t.map((r, i) => r.map((_, j) => N ? rt[i] * ct[j] / N : 0));
    const parts = t.map((r, i) => r.map((v, j) => e[i][j] > 0 ? (v - e[i][j]) ** 2 / e[i][j] : 0));
    const x = parts.flat().reduce((a, b) => a + b, 0);
    const valid = rt.every(v => v > 0) && ct.every(v => v > 0);   // an empty row or column: no test with 2 degrees of freedom
    return { rt, ct, N, e, parts, x, valid, p: valid ? Math.exp(-x / 2) : null };
  }
  const f1 = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
  const f2 = v => v.toFixed(2);
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3);
  const key = t => t.flat().join();

  const chal = challenges(ch, [
    { text: 'Make every queue resolve the same share of its tickets. What is chi-square?',
      check: st => st.valid && st.x < 1e-6,
      why: 'Zero: when every row has the same share, observed equals expected in every cell.' },
    { text: 'Keep Billing at 33 and 12 and Account at 21 and 14. Change only Technical until p is above 0.05.',
      check: st => key(st.T).startsWith('33,12,') && key(st.T).endsWith(',21,14') && st.p != null && st.p > 0.05,
      why: 'Right: when Technical resolves closer to the others, the gaps shrink and chi-square falls below 5.99.' },
    { text: 'Start again, then double every cell (66, 24, 36, 44, 42, 28). What happens to chi-square?',
      check: st => key(st.T) === '66,24,36,44,42,28',
      why: 'It doubles to about 14.17 (p ≈ 0.0008). Same shares, twice the tickets: much stronger evidence.' },
    { text: 'Press “Run 1,000 shuffles”: the ticks are dealt out at random, margins fixed. How often is luck as big as your table?',
      check: st => st.runs >= 1000,
      why: 'For the lesson table, about 3 shuffles in 100, close to p ≈ 0.029. Shuffling is what “independent” means.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} ${NARROW ? 485 : 470}`);
  const X0 = 20, X1 = VW - 20, LW = NARROW ? 96 : 130, TT = 46, RH = NARROW ? 54 : 46, CT = NARROW ? 318 : 300, CB = NARROW ? 425 : 410, XM = 16;
  const colX = j => X0 + LW + (X1 - X0 - LW) / 4 * (j + 0.5);
  const cx = x => X0 + Math.min(x, XM) / XM * (X1 - X0);
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  function clearSims() { cancelAnimationFrame(anim); bins = null; runs = 0; hits = 0; }
  function changed() { clearSims(); draw(); }
  function animate(total) {
    cancelAnimationFrame(anim);
    const st = chi(T); if (!st.valid) return;
    const cards = Array.from({ length: st.N }, (_, i) => i < st.ct[0] ? 1 : 0);
    if (!bins) bins = new Array(32).fill(0);
    let left = total;
    const step = () => {
      const m = Math.min(25, left);
      for (let k = 0; k < m; k++) {
        for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
        let at = 0; const t = st.rt.map(n => { let r = 0; for (let q = 0; q < n; q++) r += cards[at++]; return [r, n - r]; });
        const x = chi(t).x; runs++; if (x >= st.x - 1e-9) hits++;
        const b = Math.floor(x / 0.5); if (b < 32) bins[b]++;
      }
      left -= m; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setT(t) { T = t.map(r => r.slice()); T.flat().forEach((v, k) => ins[k].value = v); changed(); }
  function fresh() {
    const base = 0.4 + Math.random() * 0.3;
    setT(Q.map(() => { const n = 20 + Math.floor(Math.random() * 40), p = Math.min(0.95, Math.max(0.05, base + (Math.random() - 0.5) * 0.4)); let r = 0; for (let i = 0; i < n; i++) if (Math.random() < p) r++; return [r, n - r]; }));
  }
  function reset() { setT([[33, 12], [18, 22], [21, 14]]); }

  function draw() {
    const st = chi(T), out = [];
    // the table: observed (big) and expected (small)
    ['Resolved', 'Not', 'Total', 'Rate'].forEach((t, j) => out.push(s('text', { x: colX(j), y: TT - 14, fill: C.muted, 'font-size': 13 * F, 'font-family': sans, 'text-anchor': 'middle' }, t)));
    Q.forEach((q, i) => {
      const y = TT + i * RH;
      out.push(s('text', { x: X0, y: y + RH / 2 + 5, fill: QC[i], 'font-size': 14 * F, 'font-weight': 700, 'font-family': sans }, q));
      [0, 1].forEach(j => {
        const g = T[i][j] - st.e[i][j], tint = Math.abs(g) < 1e-9 ? C.line : g > 0 ? C.green : C.pink;
        out.push(s('rect', { x: colX(j) - (X1 - X0 - LW) / 8 + 3, y: y + 3, width: (X1 - X0 - LW) / 4 - 6, height: RH - 6, rx: 6, fill: tint, 'fill-opacity': 0.15, stroke: tint }));
        out.push(s('text', { x: colX(j), y: y + 23, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': 'middle' }, T[i][j]));
        out.push(s('text', { x: colX(j), y: y + 23 + 15 * F, fill: C.muted, 'font-size': 11 * F, 'font-family': mono, 'text-anchor': 'middle' }, `exp ${f1(Math.round(st.e[i][j] * 10) / 10)}`));
      });
      out.push(s('text', { x: colX(2), y: y + RH / 2 + 5, fill: C.ink, 'font-size': 14 * F, 'font-family': mono, 'text-anchor': 'middle' }, st.rt[i]));
      out.push(s('text', { x: colX(3), y: y + RH / 2 + 5, fill: QC[i], 'font-size': 14 * F, 'font-family': mono, 'text-anchor': 'middle' }, st.rt[i] ? Math.round(T[i][0] / st.rt[i] * 100) + '%' : '–'));
    });
    const yT = TT + 3 * RH;
    out.push(s('line', { x1: X0, x2: X1, y1: yT + 2, y2: yT + 2, stroke: C.line }));
    out.push(s('text', { x: X0, y: yT + 26, fill: C.muted, 'font-size': 14 * F, 'font-family': sans }, 'Total'));
    [st.ct[0], st.ct[1], st.N].forEach((v, j) => out.push(s('text', { x: colX(j), y: yT + 26, fill: C.ink, 'font-size': 14 * F, 'font-family': mono, 'text-anchor': 'middle' }, v)));
    out.push(s('text', { x: colX(3), y: yT + 26, fill: C.ink, 'font-size': 14 * F, 'font-family': mono, 'text-anchor': 'middle' }, st.N ? Math.round(st.ct[0] / st.N * 100) + '%' : '–'));
    out.push(s('text', { x: X0, y: yT + 52, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'green = more than expected · pink = fewer'));

    // the chi-square curve, 2 degrees of freedom
    const dmax = 0.5, cy = d => CB - Math.min(d, dmax) / dmax * (CB - CT);
    out.push(s('text', { x: X0, y: CT - 22, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'How big chi-square gets by luck (2 degrees of freedom)'));
    const pts = [], tail = [];
    for (let i = 0; i <= 160; i++) { const x = i * 0.1, P = `${cx(x)},${cy(0.5 * Math.exp(-x / 2))}`; pts.push(P); if (x >= st.x - 1e-9) tail.push(P); }
    if (st.valid && st.x < XM && tail.length > 1) out.push(s('polygon', { points: `${cx(st.x)},${CB} ${cx(st.x)},${cy(0.5 * Math.exp(-st.x / 2))} ${tail.join(' ')} ${cx(XM)},${CB}`, fill: C.pink, 'fill-opacity': 0.55 }));
    if (bins && runs) bins.forEach((c, i) => {
      if (!c) return; const d = c / runs / 0.5;
      out.push(s('rect', { x: cx(i * 0.5), y: cy(d), width: cx(0.5) - cx(0), height: CB - cy(d), fill: 'none', stroke: C.amber, 'stroke-width': 1.5 }));
    });
    out.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    out.push(s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.line }));
    [0, 4, 8, 12, 16].forEach(v => out.push(s('text', { x: cx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': v === 0 ? 'start' : v === 16 ? 'end' : 'middle' }, v)));
    out.push(s('line', { x1: cx(5.99), x2: cx(5.99), y1: CT, y2: CB, stroke: C.muted, 'stroke-dasharray': '3 4' }));
    const mx = cx(st.x);
    if (st.valid) out.push(s('line', { x1: mx, x2: mx, y1: CT, y2: CB, stroke: C.pink, 'stroke-width': 3 }));
    if (st.valid) out.push(s('text', { x: mx, y: CT - 6, fill: C.pink, 'font-size': 13 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': mx < X0 + 80 ? 'start' : mx > X1 - 80 ? 'end' : 'middle' }, `χ² = ${f2(st.x)}` + (st.x > XM ? ' →' : '')));
    out.push(s('text', { x: X1, y: CB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'dashed line: 5.99'));
    if (bins && runs) out.push(s('text', { x: X0, y: CB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber: shuffles'));
    svg.replaceChildren(...out);

    if (!st.valid) { fbox(box, [st.N ? 'Every row and column needs at least one ticket.' : 'No tickets yet: add some.']); note.textContent = ''; }
    else fbox(box, [
      `expected = row × column ÷ ${st.N}`,
      `Billing resolved: ${st.rt[0]}×${st.ct[0]}÷${st.N} = ${f2(st.e[0][0])}`,
      ...Q.map((q, i) => [`${q.padEnd(9)} ${f2(st.parts[i][0])} + ${f2(st.parts[i][1])}`, QC[i]]),
      [`χ² = sum of 6 pieces = ${f2(st.x)}`, C.ink],
      'df = (3 − 1) × (2 − 1) = 2',
      [`p = ${fp(st.p)}`, C.pink],
      runs ? [`shuffles: ${hits} of ${runs.toLocaleString('en-US')} this big (${(hits / runs).toFixed(3)})`, C.amber] : ['shuffles: none yet', C.muted]]);
    if (st.valid) note.textContent = (st.p < 0.05 ? 'p is below 0.05: we reject independence. The chance of being resolved seems to depend on the queue (a link, not a proven cause).' : 'p is not below 0.05: gaps like these happen often by luck, so there is not enough evidence that resolving depends on the queue.')
      + (Math.min(...st.e.flat()) < 5 ? ' Careful: an expected count is below 5, so the chi-square curve is a poor guide.' : '');
    labs.forEach((l, k) => l.textContent = T.flat()[k]);
    chal.update({ T: T.map(r => r.slice()), N: st.N, valid: st.valid, x: st.x, p: st.p, runs });
  }
  reset();
  return () => cancelAnimationFrame(anim);
}
