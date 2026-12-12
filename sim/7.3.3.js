// 7.3.3 Try it: chi-square goodness of fit.
// The learner sets the observed ticket counts for three queues and the stated mix, sees expected vs
// observed bars, each squared gap divided by expected, the chi-square total and its p-value on the
// chi-square curve with 2 degrees of freedom, and can run many luck months under the stated mix.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const Q = ['Billing', 'Technical', 'Account'], QC = [C.amber, C.cyan, C.violet];
  const MIXES = { last: { label: 'Last year: ½ ¼ ¼', p: [0.5, 0.25, 0.25] }, thirds: { label: 'Equal thirds', p: [1 / 3, 1 / 3, 1 / 3] } };
  let obs = [45, 40, 35], mix = 'last', bins = null, runs = 0, hits = 0, past599 = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 490' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const labs = Q.map(() => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '3rem' } }));
  const ins = Q.map((q, i) => h('input', { type: 'range', min: 0, max: 100, step: 1, value: obs[i], 'aria-label': q + ' tickets', style: { flex: '1 1 9rem' }, oninput: () => { obs[i] = +ins[i].value; changed(); } }));
  const mixBtns = Object.entries(MIXES).map(([k, m]) => btn(m.label, () => { mix = k; changed(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the mix still fit?'),
    h('p', { class: 'sub' }, 'Set how many tickets each queue got. Hollow bars are the expected counts from the stated mix; filled bars are what you observed. Chi-square adds up the squared gaps, each divided by its expected count.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...Q.map((q, i) => h('div', { class: 'sim-row' }, h('span', { style: { color: QC[i], minWidth: '5.5rem' } }, q), ins[i], labs[i])),
        h('div', { class: 'sim-row' }, h('span', {}, 'Stated mix'), ...mixBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 luck months', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // chi-square with 2 degrees of freedom: chance of a total this big or more is exactly e^(−x/2)
  const pval = x => Math.exp(-x / 2);
  function chi(o) {
    const N = o.reduce((a, b) => a + b, 0), e = MIXES[mix].p.map(p => N * p);
    const parts = o.map((v, i) => e[i] > 0 ? (v - e[i]) ** 2 / e[i] : 0);
    const x = parts.reduce((a, b) => a + b, 0);
    return { N, e, parts, x, p: pval(x) };
  }
  const f1 = v => String(Number(v.toFixed(2)));   // expected counts like 30.25 shown in full
  const f2 = v => v.toFixed(2);
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3);
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + f1(Math.abs(v));

  const chal = challenges(ch, [
    { text: 'With last year’s mix, set 120 tickets that fit the plan perfectly. What is chi-square?',
      check: st => st.mix === 'last' && st.obs.join() === '60,30,30',
      why: '60, 30, 30: every gap is zero, so every piece is zero and chi-square is 0 (p = 1).' },
    { text: 'Keep 120 tickets and Billing below 60, but move tickets between queues until p is above 0.05.',
      check: st => st.mix === 'last' && st.N === 120 && st.obs[0] < 60 && st.p > 0.05,
      why: 'Right: small gaps give a chi-square below 5.99, which luck alone reaches more than 5 times in 100.' },
    { text: 'Set 90, 80 and 70: the same shares as the lesson, but twice the tickets. What happens to chi-square?',
      check: st => st.mix === 'last' && st.obs.join() === '90,80,70',
      why: 'It doubles to about 15.83 and p falls to about 0.0004. The same shares are much stronger evidence with more tickets.' },
    { text: 'Press “Run 1,000 luck months”. How often does luck alone pass 5.99?',
      check: st => st.runs >= 1000,
      why: 'About 5 months in 100: that is what the 5.99 line means for 2 degrees of freedom.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} 490`);
  const X0 = 20, X1 = VW - 20, BT = 40, BB = 190, CT = 312, CB = 425, XM = 16;
  const cx = x => X0 + Math.min(x, XM) / XM * (X1 - X0);
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  function clearSims() { cancelAnimationFrame(anim); bins = null; runs = 0; hits = 0; past599 = 0; }
  function changed() { clearSims(); draw(); }
  function sample(N) {
    const p = MIXES[mix].p, o = [0, 0, 0];
    for (let i = 0; i < N; i++) { const u = Math.random(); o[u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2]++; }
    return o;
  }
  function animate(total) {
    cancelAnimationFrame(anim);
    const st = chi(obs); if (!st.N) return;
    if (!bins) bins = new Array(32).fill(0);
    let left = total;
    const step = () => {
      const m = Math.min(25, left);
      for (let i = 0; i < m; i++) {
        const x = chi(sample(st.N)).x; runs++; if (x >= st.x - 1e-9) hits++; if (x > 5.99) past599++;
        const b = Math.floor(x / 0.5); if (b < 32) bins[b]++;
      }
      left -= m; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setObs(o) { obs = o.slice(); ins.forEach((el, i) => el.value = obs[i]); changed(); }
  function fresh() {
    const N = 60 + Math.floor(Math.random() * 80), p = MIXES[mix].p.map(v => v * (0.75 + Math.random() * 0.5));
    const t = p.reduce((a, b) => a + b, 0), o = [0, 0, 0];
    for (let i = 0; i < N; i++) { const u = Math.random() * t; o[u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2]++; }
    setObs(o.map(v => Math.min(100, v)));
  }
  function reset() { mix = 'last'; setObs([45, 40, 35]); }

  function draw() {
    const st = chi(obs), out = [];
    // expected (hollow) vs observed (filled) bars
    const ymax = Math.max(10, ...obs, ...st.e) * 1.1, by = v => BB - v / ymax * (BB - BT);
    const gw = (X1 - X0) / 3, bw = Math.min(70, gw * 0.3);
    Q.forEach((q, i) => {
      const gx = X0 + gw * (i + 0.5);
      out.push(s('rect', { x: gx - bw - 3, y: by(st.e[i]), width: bw, height: BB - by(st.e[i]), fill: 'none', stroke: QC[i], 'stroke-width': 2, 'stroke-dasharray': '5 3' }));
      out.push(s('rect', { x: gx + 3, y: by(obs[i]), width: bw, height: BB - by(obs[i]), fill: QC[i], 'fill-opacity': 0.85 }));
      out.push(s('text', { x: gx - bw / 2 - 3, y: by(st.e[i]) - 6, fill: C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': 'middle' }, f1(st.e[i])));
      out.push(s('text', { x: gx + bw / 2 + 3, y: by(obs[i]) - 6, fill: C.ink, 'font-size': 13 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': 'middle' }, obs[i]));
      out.push(s('text', { x: gx, y: BB + 20 * F, fill: QC[i], 'font-size': 13 * F, 'font-family': sans, 'text-anchor': 'middle' }, q));
      out.push(s('text', { x: gx, y: BB + 40 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': 'middle' }, `gap ${sg(obs[i] - st.e[i])}`));
      out.push(s('text', { x: gx, y: BB + 60 * F, fill: C.pink, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': 'middle' }, `piece ${f2(st.parts[i])}`));
    });
    out.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line }));
    out.push(s('text', { x: X0, y: 18, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'dashed = expected   filled = observed'));

    // the chi-square curve, 2 degrees of freedom
    const dmax = 0.5, cy = d => CB - Math.min(d, dmax) / dmax * (CB - CT);
    out.push(s('text', { x: X0, y: CT - 22, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'How big chi-square gets by luck (2 degrees of freedom)'));
    const pts = [], tail = [];
    for (let i = 0; i <= 160; i++) { const x = i * 0.1, P = `${cx(x)},${cy(0.5 * Math.exp(-x / 2))}`; pts.push(P); if (x >= st.x - 1e-9) tail.push(P); }
    if (st.N && st.x < XM && tail.length > 1) out.push(s('polygon', { points: `${cx(st.x)},${CB} ${cx(st.x)},${cy(0.5 * Math.exp(-st.x / 2))} ${tail.join(' ')} ${cx(XM)},${CB}`, fill: C.pink, 'fill-opacity': 0.55 }));
    if (bins && runs) bins.forEach((c, i) => {
      if (!c) return; const d = c / runs / 0.5;
      out.push(s('rect', { x: cx(i * 0.5), y: cy(d), width: cx(0.5) - cx(0), height: CB - cy(d), fill: 'none', stroke: C.amber, 'stroke-width': 1.5 }));
    });
    out.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    out.push(s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.line }));
    [0, 4, 8, 12, 16].forEach(v => out.push(s('text', { x: cx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': v === 0 ? 'start' : v === 16 ? 'end' : 'middle' }, v)));
    out.push(s('line', { x1: cx(5.99), x2: cx(5.99), y1: CT, y2: CB, stroke: C.muted, 'stroke-dasharray': '3 4' }));
    const mx = cx(st.x);
    if (st.N) out.push(s('line', { x1: mx, x2: mx, y1: CT, y2: CB, stroke: C.pink, 'stroke-width': 3 }));
    if (st.N) out.push(s('text', { x: mx, y: CT - 6, fill: C.pink, 'font-size': 13 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': mx < X0 + 80 ? 'start' : mx > X1 - 80 ? 'end' : 'middle' }, `χ² = ${f2(st.x)}` + (st.x > XM ? ' →' : '')));
    out.push(s('text', { x: X1, y: CB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'dashed line: 5.99'));
    if (bins && runs) out.push(s('text', { x: X0, y: CB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber: luck months'));
    svg.replaceChildren(...out);

    if (!st.N) { fbox(box, ['No tickets yet: add some.']); note.textContent = ''; }
    else fbox(box, [
      `${st.N} tickets · expected = total × share`,
      ...Q.map((q, i) => [`${q.padEnd(9)} (${obs[i]}−${f1(st.e[i])})²/${f1(st.e[i])} ≈ ${f2(st.parts[i])}`, QC[i]]),
      [`χ² ≈ ${st.parts.map(f2).join(' + ')} ≈ ${f2(st.x)}`, C.ink],
      'degrees of freedom = 3 − 1 = 2',
      [`p = ${fp(st.p)}`, C.pink],
      ...(runs ? [[`luck months: ${hits} of ${runs.toLocaleString('en-US')} as big as yours (${(hits / runs).toFixed(3)})`, C.amber],
        [`              ${past599} past 5.99 (${(past599 / runs).toFixed(3)})`, C.amber]] : [['luck months: none yet', C.muted]])]);
    if (st.N) note.textContent = (st.p < 0.05 ? 'p is below 0.05: the counts are too far from the stated mix to blame on luck, so we reject the claim that the mix still fits.' : 'p is not below 0.05: gaps this size happen often by luck, so there is not enough evidence that the mix has changed.')
      + (Math.min(...st.e) < 5 ? ' Careful: an expected count is below 5, so the chi-square curve is a poor guide.' : '');
    labs.forEach((l, i) => l.textContent = obs[i]);
    mixBtns.forEach((b, i) => b.className = 'sim-btn ' + (Object.keys(MIXES)[i] === mix ? 'go' : 'ghost'));
    chal.update({ obs: obs.slice(), mix, N: st.N, p: st.p, runs });
  }
  reset();
  return () => cancelAnimationFrame(anim);
}
