// 7.3.1 Try it: exact binomial test.
// The learner sets the number of tickets, the yes count and the null chance, picks the direction,
// sees every possible count as a bar (exact binomial chances), the tail that makes the p-value,
// and can run many pure-luck trials to watch the simulated share settle on the exact p-value.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const DIRS = { more: 'More than this chance', less: 'Less than this chance', two: 'Either way' };
  let n = 10, k = 9, p0 = 0.5, dir = 'more', pattern = [], sims = null, runs = 0, hits = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '6.5rem' } });
  const nIn = h('input', { type: 'range', min: 5, max: 30, step: 1, value: n, 'aria-label': 'Number of tickets', style: { flex: '1 1 10rem' }, oninput: () => { n = +nIn.value; kIn.max = n; k = Math.min(k, n); kIn.value = k; changed(true); } });
  const kIn = h('input', { type: 'range', min: 0, max: n, step: 1, value: k, 'aria-label': 'Resolved tickets', style: { flex: '1 1 10rem' }, oninput: () => { k = +kIn.value; changed(true); } });
  const pIn = h('input', { type: 'range', min: 0.1, max: 0.9, step: 0.05, value: p0, 'aria-label': 'No-change chance', style: { flex: '1 1 10rem' }, oninput: () => { p0 = +pIn.value; changed(false); } });
  const nLab = lab(), kLab = lab(), pLab = lab();
  const dirBtns = Object.entries(DIRS).map(([key, t]) => btn(t, () => { dir = key; changed(false); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the exact binomial test'),
    h('p', { class: 'sub' }, 'Each ticket is resolved (tick) or not (cross). If the no-change claim is true, each ticket is like a coin with the no-change chance. The bars show the exact chance of every possible count; the pink bars make the p-value.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', {}, 'Tickets'), nIn, nLab),
        h('div', { class: 'sim-row' }, h('span', {}, 'Resolved'), kIn, kLab),
        h('div', { class: 'sim-row' }, h('span', {}, 'No-change chance'), pIn, pLab),
        h('div', { class: 'sim-row' }, ...dirBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 pure-luck trials', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // exact binomial chances
  const LF = [0]; for (let i = 1; i <= 40; i++) LF[i] = LF[i - 1] + Math.log(i);
  const pmf = (m, j, p) => Math.exp(LF[m] - LF[j] - LF[m - j] + j * Math.log(p) + (m - j) * Math.log(1 - p));
  const probs = () => Array.from({ length: n + 1 }, (_, j) => pmf(n, j, p0));
  // which counts are "as extreme or more": one tail, or (either way) every count no more likely than ours
  function inTail(P) {
    const lim = P[k] * (1 + 1e-7);
    return P.map((q, j) => dir === 'more' ? j >= k : dir === 'less' ? j <= k : q <= lim);
  }
  const pvalue = () => { const P = probs(), T = inTail(P); return Math.min(1, P.reduce((a, q, j) => a + (T[j] ? q : 0), 0)); };
  const fp = p => p < 0.001 ? p.toExponential(1) : p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3);
  const ns = x => x.toLocaleString('en-US');

  const chal = challenges(ch, [
    { text: 'The lesson example is set: 9 of 10, no-change chance one half. Switch to “Either way”. What happens to the p-value?',
      check: st => st.n === 10 && st.k === 9 && st.p0 === 0.5 && st.dir === 'two',
      why: 'It doubles, from 11/1,024 ≈ 0.011 to 22/1,024 ≈ 0.021: now 0 and 1 ticks count too, as they are just as unlikely.' },
    { text: 'Set 20 tickets, no-change chance 0.5, “More than this chance”. Find the smallest resolved count with a p-value below 0.05.',
      check: st => st.n === 20 && st.k === 15 && st.p0 === 0.5 && st.dir === 'more',
      why: '15: P(15 or more) ≈ 0.021, while P(14 or more) ≈ 0.058 is just above 0.05.' },
    { text: 'Suppose the old script already resolved 80%. Set 9 of 10 with no-change chance 0.8, “More than this chance”. Is 9 still surprising?',
      check: st => st.n === 10 && st.k === 9 && Math.abs(st.p0 - 0.8) < 1e-9 && st.dir === 'more',
      why: 'No: with a chance of 0.8, 9 or more out of 10 happens about 38% of the time (p ≈ 0.376). The same data, a different no-change claim.' },
    { text: 'Press “Run 1,000 pure-luck trials”. Is the share of trials as extreme as yours close to the exact p-value?',
      check: st => st.runs >= 1000,
      why: 'Usually close: the simulated share wobbles around the exact sum of the bars (very rare results may need many more trials). The exact test simply adds those chances without simulating.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} 430`);
  const X0 = 20, X1 = VW - 20, BT = 150, BB = 370;
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  function makePattern() {
    if (n === 10 && k === 9) { pattern = Array.from({ length: 10 }, (_, j) => j !== 3); return; }   // the video: tick, tick, tick, cross, then six ticks
    const a = Array.from({ length: n }, (_, j) => j < k);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    pattern = a;
  }
  function clearSims() { cancelAnimationFrame(anim); sims = null; runs = 0; hits = 0; }
  function changed(newPattern) { if (newPattern || pattern.length !== n) makePattern(); clearSims(); draw(); }
  function oneTrial() { let c = 0; for (let j = 0; j < n; j++) if (Math.random() < p0) c++; return c; }
  function animate(total) {
    cancelAnimationFrame(anim);
    if (!sims) sims = new Array(n + 1).fill(0);
    const T = inTail(probs());
    let left = total;
    const step = () => {
      const m = Math.min(25, left);
      for (let i = 0; i < m; i++) { const c = oneTrial(); sims[c]++; runs++; if (T[c]) hits++; }
      left -= m; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function fresh() {
    n = 8 + Math.floor(Math.random() * 18);
    const truth = Math.min(0.95, Math.max(0.05, p0 + (Math.random() - 0.3) * 0.5));
    k = 0; for (let j = 0; j < n; j++) if (Math.random() < truth) k++;
    nIn.value = n; kIn.max = n; kIn.value = k; changed(true);
  }
  function reset() { n = 10; k = 9; p0 = 0.5; dir = 'more'; nIn.value = n; kIn.max = n; kIn.value = k; pIn.value = p0; changed(true); }

  function draw() {
    const P = probs(), T = inTail(P), pv = pvalue(), out = [];
    // the tickets
    const sp = (X1 - X0) / Math.max(n, 10), r = Math.min(13, sp * 0.4);
    out.push(s('text', { x: X0, y: 22, fill: C.muted, 'font-size': 13 * F, 'font-family': sans }, `${n} tickets with the new script`));
    pattern.forEach((ok, j) => {
      const cx = X0 + sp * (j + 0.5), cy = 52;
      out.push(s('circle', { cx, cy, r, fill: C.card, stroke: ok ? C.green : C.muted, 'stroke-width': 2 }));
      const d = r * 0.5;
      out.push(ok ? s('path', { d: `M${cx - d},${cy} L${cx - d * 0.2},${cy + d * 0.8} L${cx + d},${cy - d * 0.8}`, fill: 'none', stroke: C.green, 'stroke-width': 2.5, 'stroke-linecap': 'round' })
        : s('path', { d: `M${cx - d * 0.7},${cy - d * 0.7} L${cx + d * 0.7},${cy + d * 0.7} M${cx + d * 0.7},${cy - d * 0.7} L${cx - d * 0.7},${cy + d * 0.7}`, stroke: C.muted, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    });
    out.push(s('text', { x: X0, y: 96, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': sans }, `${k} of ${n} resolved`));
    out.push(s('text', { x: X1, y: 96, fill: C.pink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': 'end' }, `p = ${fp(pv)}`));

    // the bars
    const ymax = Math.max(...P, ...(sims && runs ? sims.map(c => c / runs) : [0])) * 1.08;
    const bw = (X1 - X0) / (n + 1), y = q => BB - q / ymax * (BB - BT);
    out.push(s('text', { x: X0, y: BT - 18, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'Chance of each count if the no-change claim is true'));
    P.forEach((q, j) => {
      const x = X0 + j * bw;
      out.push(s('rect', { x: x + bw * 0.12, y: y(q), width: bw * 0.76, height: BB - y(q), rx: 2, fill: T[j] ? C.pink : C.cyan, 'fill-opacity': T[j] ? 0.9 : 0.45 }));
      if (sims && runs) { const f = sims[j] / runs; out.push(s('rect', { x: x + bw * 0.12, y: y(f), width: bw * 0.76, height: BB - y(f), fill: 'none', stroke: C.amber, 'stroke-width': 2 })); }
      const every = n <= 12 ? 1 : n <= 20 && !NARROW ? 1 : 5;
      if (j === k || (j % every === 0 && (every === 1 || Math.abs(j - k) > 1))) out.push(s('text', { x: x + bw / 2, y: BB + 18 * F, fill: j === k ? C.ink : C.muted, 'font-size': 12 * F, 'font-weight': j === k ? 700 : 400, 'font-family': mono, 'text-anchor': 'middle' }, j));
    });
    out.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line }));
    const ex = X0 + (n * p0 + 0.5) * bw;
    out.push(s('line', { x1: ex, x2: ex, y1: BT - 6, y2: BB, stroke: C.muted, 'stroke-dasharray': '4 4' }));
    out.push(s('text', { x: X1, y: BB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'number resolved'));
    if (sims && runs) out.push(s('text', { x: X0, y: BB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber outline = luck trials'));
    svg.replaceChildren(...out);

    const tailTxt = dir === 'more' ? `${k} or more` : dir === 'less' ? `${k} or fewer` : `every count no more likely than ${k}`;
    const lines = [
      `no change: P(resolved) = ${p0.toFixed(2)}`,
      `patterns: 2^${n} = ${ns(2 ** n)}` + (p0 === 0.5 ? '' : ' (not equally likely now)'),
      `P(exactly ${k}) = ${fp(P[k])}`,
      [`p-value = P(${tailTxt}) = ${fp(pv)}`, C.pink],
    ];
    if (p0 === 0.5) {
      let ways = 0, c = 1; for (let j = 0; j <= n; j++) { if (T[j]) ways += c; c = c * (n - j) / (j + 1); }
      lines.splice(3, 0, [`patterns as extreme: ${ns(Math.round(ways))} of ${ns(2 ** n)}`, C.amber]);
    }
    lines.push(runs ? [`luck trials: ${hits} of ${ns(runs)} as extreme (${(hits / runs).toFixed(3)})`, C.amber] : ['luck trials: none yet', C.muted]);
    fbox(box, lines);
    note.textContent = (pv < 0.05 ? 'Below 0.05: luck alone rarely gives a count this far out, so we reject the no-change claim.' : 'Not below 0.05: luck alone gives a count like this quite often, so there is not enough evidence to reject the no-change claim.')
      + (dir === 'two' ? ' Either way: both tails count.' : ' The direction was chosen before looking, so only one tail counts.');
    nLab.textContent = `${n} tickets`; kLab.textContent = `${k} resolved`; pLab.textContent = `${p0.toFixed(2)}`;
    dirBtns.forEach((b, i) => b.className = 'sim-btn ' + (Object.keys(DIRS)[i] === dir ? 'go' : 'ghost'));
    chal.update({ n, k, p0: Math.round(p0 * 100) / 100, dir, runs });
  }
  changed(true);
  return () => cancelAnimationFrame(anim);
}
