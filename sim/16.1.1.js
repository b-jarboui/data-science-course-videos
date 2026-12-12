// 16.1.1 Try it: permutation importance. Shuffle one feature, measure the increase in loss.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const RISK = { older: [30, 60, 90], newer: [10, 30, 50] };       // the lesson's model
  const START = [
    { name: 'A', calls: 2, pipe: 'older', urgent: true },
    { name: 'B', calls: 0, pipe: 'newer', urgent: false },
    { name: 'C', calls: 2, pipe: 'newer', urgent: true },
    { name: 'D', calls: 0, pipe: 'older', urgent: true }];
  let homes = START.map(o => ({ ...o })), orig = true;
  let shuf = null, feat = 'calls', trials = [], trialFeat = 'calls';

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shuffle one feature'),
    h('p', { class: 'sub' }, 'Mix the cards of one feature between the homes. The model and the crew results stay the same. How much does the loss go up?'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Shuffle calls', () => shuffle('calls'), 'go'),
          btn('Shuffle pipes', () => shuffle('pipe')),
          btn('Restore original data', () => { shuf = null; draw(); })),
        h('div', { class: 'sim-row' },
          btn('100 shuffles of calls', () => runMany(100, 'calls')),
          btn('100 shuffles of pipes', () => runMany(100, 'pipe')),
          btn('New data', () => {
            homes = 'ABCD'.split('').map(n => ({ name: n, calls: rnd(0, 2), pipe: rnd(0, 1) ? 'older' : 'newer', urgent: !!rnd(0, 1) }));
            orig = false; shuf = null; trials = []; draw();
          }),
          btn('Lesson homes', () => { homes = START.map(o => ({ ...o })); orig = true; shuf = null; trials = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const perm = () => { const p = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = rnd(0, i); [p[i], p[j]] = [p[j], p[i]]; } return p; };
  const view = (f, p) => homes.map((o, i) => (p ? { ...o, [f]: homes[p[i]][f] } : o));
  const risk = o => RISK[o.pipe][o.calls];
  const loss = rows => rows.filter(o => (risk(o) >= 50) !== o.urgent).length * 25;
  function shuffle(f) { feat = f; shuf = perm(); draw(); }
  function runMany(n, f) {
    if (trialFeat !== f) trials = [];
    trialFeat = f;
    const base = loss(homes);
    for (let k = 0; k < n; k++) trials.push(loss(view(f, perm())) - base);
    draw();
  }

  const chal = challenges(ch, [
    { text: 'With the lesson homes, find a shuffle of the calls that raises the loss to 75%.',
      check: st => st.orig && st.feat === 'calls' && st.shuffled && st.loss === 75,
      why: 'Right: 75 − 25 = 50 percentage points. The model leans on the calls.' },
    { text: 'Now shuffle the pipe types a few times. What happens to the loss?',
      check: st => st.orig && st.feat === 'pipe' && st.shuffled,
      why: 'It stays at 25%. Here the pipe type never moves a home across the 50% line, so its importance is 0.' },
    { text: 'One shuffle can mislead. Run 100 shuffles of the calls on the lesson homes.',
      check: st => st.orig && st.trialFeat === 'calls' && st.n >= 100,
      why: 'The mean increase settles near 25 points: some shuffles give +50, others give 0.' },
  ]);

  function draw() {
    const rows = view(feat, shuf), L0 = loss(homes), L1 = loss(rows), k = [];
    const cols = [52, 120, 200, 280, 355, 430];
    ['Home', 'Calls', 'Pipe', 'Risk', 'List?', 'Urgent'].forEach((t, i) => k.push(T(cols[i], 26, t, { c: C.muted, f: 14 })));
    rows.forEach((o, i) => {
      const y = 66 + i * 46, r = risk(o), on = r >= 50, ok = on === o.urgent;
      k.push(s('rect', { x: 14, y: y - 26, width: 452, height: 38, rx: 8, fill: ok ? '#12203a' : '#3a1530', stroke: ok ? C.line : C.pink }));
      const moved = shuf && shuf[i] !== i;
      k.push(T(cols[0], y, o.name, { w: 700 }),
        T(cols[1], y, o.calls, { c: shuf && feat === 'calls' && moved ? C.amber : C.cyan, w: 700 }),
        T(cols[2], y, o.pipe, { c: shuf && feat === 'pipe' && moved ? C.amber : C.cyan }),
        T(cols[3], y, r + '%', { c: on ? C.amber : C.ink, w: 700 }),
        T(cols[4], y, on ? 'today' : 'wait'),
        T(cols[5], y, (o.urgent ? 'yes' : 'no') + (ok ? '' : ' ✗'), { c: ok ? C.green : C.pink, w: 700 }));
    });
    // histogram of increases from many shuffles
    const bins = [-100, -75, -50, -25, 0, 25, 50, 75, 100], cnt = bins.map(b => trials.filter(t => t === b).length);
    const mx = Math.max(1, ...cnt), Y0 = 390, H = 104, bw = 48;
    k.push(T(240, 248, trials.length ? `Increase in loss over ${trials.length} shuffles of ${trialFeat === 'calls' ? 'calls' : 'pipes'}` : 'Run many shuffles to fill this chart', { c: C.muted, f: 14 }));
    bins.forEach((b, i) => {
      const x = 24 + i * 48, hh = H * cnt[i] / mx;
      if (cnt[i]) k.push(s('rect', { x: x + 4, y: Y0 - hh, width: bw - 8, height: hh, rx: 3, fill: C.violet, 'fill-opacity': .85 }),
        T(x + bw / 2, Y0 - hh - 6, cnt[i], { c: C.violet, f: 14 }));
      k.push(T(x + bw / 2, Y0 + 20, (b > 0 ? '+' : '') + String(b).replace('-', '−'), { c: C.muted, f: 14 }));
    });
    k.push(s('line', { x1: 24, x2: 456, y1: Y0, y2: Y0, stroke: C.muted }));
    svg.replaceChildren(...k);
    const mean = trials.length ? trials.reduce((a, b) => a + b, 0) / trials.length : null;
    fbox(box, [
      'loss = wrong decisions ÷ all decisions',
      `original loss = ${L0 / 25} ÷ 4 = ${L0}%`,
      shuf ? `after shuffling ${feat === 'calls' ? 'calls' : 'pipes'} = ${L1 / 25} ÷ 4 = ${L1}%` : 'after shuffling = (shuffle a feature)',
      [shuf ? `importance = ${L1} − ${L0} = ${L1 - L0} points` : 'importance = loss after − original loss', C.amber],
      mean !== null ? [`mean over ${trials.length} shuffles = ${mean.toFixed(1)} points`, C.violet] : '']);
    note.textContent = 'Rule: risk 50% or more goes on today’s list. A pink row is a wrong decision. Amber numbers came from another home.';
    chal.update({ orig, feat, shuffled: !!shuf, loss: L1, trialFeat, n: trials.length });
  }
  draw();
}
