// 2.3.6 Try it: uncertainty on a chart. Each survey gives a dot (estimate) and a 95% confidence interval.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const TRUE = 0.72;                       // the fixed share among ALL route A riders (unknown in real life)
  let n = 500, list = [], total = 0, hits = 0, showTrue = true;

  const svg = s('svg', { viewBox: '0 0 480 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nIn = h('input', { type: 'range', min: 100, max: 2000, step: 100, value: n, 'aria-label': 'Riders asked', style: { flex: '1 1 10rem', accentColor: C.cyan, minHeight: '36px' } });
  const nLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const tBtn = btn('', () => { showTrue = !showTrue; draw(); });
  nIn.addEventListener('input', () => { n = +nIn.value; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the dot and its interval'),
    h('p', { class: 'sub' }, 'Each line is one survey of route A riders: the dot is the share who said “satisfied”, the line is its 95% confidence interval. Take new samples and see how many lines catch the true share. For practice we pretend the true share is 72%; in real life nobody knows it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', {}, 'Riders asked'), nIn, nLab),
        h('div', { class: 'sim-row' }, btn('Take a new sample', () => { sample(1); }, 'go'), btn('Take 100 samples', () => sample(100)), tBtn),
        h('div', { class: 'sim-row' }, btn('Start again', () => { list = []; total = hits = 0; n = 500; nIn.value = 500; first(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Take 20 samples. Do the dots all land in the same place?',
      check: st => st.total >= 20, why: 'No: each new group of riders gives its own dot and its own line.' },
    { text: 'Keep sampling until you see a pink line: one that misses the true share.',
      check: st => st.visibleMiss, why: 'It happens: about 5 in 100 intervals made this way miss the true share.' },
    { text: 'Make the lines shorter, then take a sample.',
      check: st => st.lastN > 500, why: 'More riders asked gives a more precise estimate, so the interval is shorter.' },
    { text: 'Take at least 300 samples. What share of the lines catch the true share?',
      check: st => st.total >= 300, why: 'Close to 95%. That is what “95% confidence” means: the method catches the true share about 95 times in 100.' },
  ]);
  ch.addEventListener('click', () => draw());

  const ci = (k, m) => { const p = k / m, e = 1.96 * Math.sqrt(p * (1 - p) / m); return { p, lo: p - e, hi: p + e, m }; };
  function sample(times) {
    for (let t = 0; t < times; t++) {
      let k = 0; for (let i = 0; i < n; i++) if (Math.random() < TRUE) k++;
      const c = ci(k, n); c.hit = c.lo <= TRUE && TRUE <= c.hi; total++; if (c.hit) hits++;
      list.unshift(c);
    }
    list = list.slice(0, 14); draw();
  }
  function first() { const c = ci(360, 500); c.hit = true; c.demo = true; total = hits = 0; list = [c]; draw(); }   // the lesson's survey, not counted as a random sample

  const X0 = 40, X1 = 450, LO = 0.52, HI = 0.92, px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = v => fmt(Math.round(v * 1000) / 10) + '%';
  let lastN = 0;

  function draw() {
    const k = [], cl = v => Math.max(LO, Math.min(HI, v));
    for (let v = LO; v <= HI + 0.001; v += 0.04) k.push(s('line', { x1: px(v), x2: px(v), y1: 40, y2: 330, stroke: C.line }), T(px(v), 352, Math.round(v * 100) + '%', C.muted, 15));
    if (showTrue) k.push(s('line', { x1: px(TRUE), x2: px(TRUE), y1: 28, y2: 334, stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '6 5' }), T(px(TRUE), 22, 'true share', C.green, 15));
    list.forEach((c, i) => {
      const y = 50 + i * 20, col = c.hit ? C.cyan : C.pink, o = i === 0 ? 1 : 0.55;
      k.push(s('line', { x1: px(cl(c.lo)), x2: px(cl(c.hi)), y1: y, y2: y, stroke: col, 'stroke-width': i === 0 ? 5 : 3, 'stroke-opacity': o, 'stroke-linecap': 'round' }),
        s('circle', { cx: px(cl(c.p)), cy: y, r: i === 0 ? 7 : 5, fill: i === 0 ? C.amber : col, 'fill-opacity': o }));
    });
    k.push(T(240, 374, 'share of riders satisfied', C.ink, 15));
    svg.replaceChildren(...k);
    const c = list[0];
    if (c) lastN = c.m;
    fbox(box, c ? [`newest survey: ${c.m} riders`, [`dot (estimate): ${pc(c.p)}`, C.amber],
      `interval: ${pc(c.lo)} to ${pc(c.hi)}${c.demo ? ' (about 68% to 76%)' : ''}`, `95% confidence interval`,
      total ? [`caught the true share: ${hits} of ${total} = ${pc(hits / total)}`, C.green] : ['Take a new sample to start counting.', C.muted]] : ['no survey yet']);
    note.textContent = 'Each rider answers yes or no. The interval is about the share of ALL route A riders, not about any single rider.';
    nLab.textContent = String(n);
    tBtn.textContent = showTrue ? 'Hide true share' : 'Show true share';
    chal.update({ total, misses: total - hits, lastN, visibleMiss: list.some(c => !c.hit) });
  }
  first();
}
