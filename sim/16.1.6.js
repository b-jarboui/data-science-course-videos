// 16.1.6 Try it: subgroup evaluation. Missed-visit rate per district, and how much small groups jump around.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const START = { North: [{ n: 'A', miss: false }], South: [{ n: 'C', miss: false }, { n: 'D', miss: true }] };
  let g = clone(START), next = 0, size = 3, trials = [], trialSize = 3;
  function clone(o) { return { North: o.North.map(x => ({ ...x })), South: o.South.map(x => ({ ...x })) }; }

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sizeOut = h('output', {}, '3');
  const slider = h('input', { type: 'range', min: 2, max: 50, step: 1, value: 3, 'aria-label': 'Urgent requests per district',
    oninput: () => { size = +slider.value; sizeOut.textContent = size; } });
  const add = (d, miss) => () => { if (g[d].length < 6) { g[d].push({ n: String.fromCharCode(69 + next++ % 20), miss }); draw(); } };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: compare the two districts'),
    h('p', { class: 'sub' }, 'Each basket holds the confirmed urgent requests of one district. A red ring is an urgent visit the model missed. Tap a request to change it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('North + on list', add('North', false)), btn('North + missed', add('North', true)),
          btn('South + on list', add('South', false)), btn('South + missed', add('South', true))),
        h('div', { class: 'sim-row' }, btn('Lesson requests', () => { g = clone(START); draw(); })),
        h('div', { class: 'sim-row' }, h('label', {}, 'Urgent requests per district ', slider, ' ', sizeOut)),
        h('div', { class: 'sim-row' }, btn('Run 100 towns (same model)', () => run(100), 'go'), btn('Clear chart', () => { trials = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const rate = arr => (arr.length ? 100 * arr.filter(x => x.miss).length / arr.length : 0);
  // both districts share the same true miss chance of 30%; only luck differs
  function run(n) {
    if (trialSize !== size) trials = [];
    trialSize = size;
    for (let t = 0; t < n; t++) {
      const r = () => { let m = 0; for (let i = 0; i < size; i++) if (Math.random() < 0.3) m++; return 100 * m / size; };
      trials.push(Math.abs(r() - r()));
    }
    draw();
  }

  const chal = challenges(ch, [
    { text: 'Add one urgent request on today’s list to each district. What are the rates now?',
      check: st => st.key === '0/2|1/3', why: 'North 0 of 2 = 0%, South 1 of 3 ≈ 33%.' },
    { text: 'Start from the lesson requests, but now the model misses the new request in each district.',
      check: st => st.key === '1/2|2/3', why: 'North 1 of 2 = 50%, South 2 of 3 ≈ 67%. One request moves a rate a lot.' },
    { text: 'With 3 requests per district, run 100 towns where the model is equally good in both.',
      check: st => st.trialSize <= 3 && st.n >= 100, why: 'Big gaps of 33 points or more happen often, just by luck.' },
    { text: 'Now set 50 requests per district and run 100 towns again.',
      check: st => st.trialSize >= 50 && st.n >= 100, why: 'With bigger groups the gaps shrink: more requests give less uncertainty.' },
  ]);

  const hit = [];
  svg.addEventListener('click', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const o = hit.find(o => Math.hypot(o.x - q.x, o.y - q.y) < 24);
    if (o) { o.item.miss = !o.item.miss; draw(); }
  });

  function draw() {
    const k = []; hit.length = 0;
    ['North', 'South'].forEach((d, j) => {
      const x0 = 20 + j * 230, arr = g[d], r = rate(arr);
      k.push(s('rect', { x: x0, y: 14, width: 210, height: 140, rx: 12, fill: C.card, stroke: C.line }), T(x0 + 105, 38, d, { c: C.muted, w: 700 }));
      arr.forEach((it, i) => {
        const x = x0 + 30 + (i % 4) * 50, y = 72 + Math.floor(i / 4) * 52;
        hit.push({ x, y, item: it });
        k.push(s('circle', { cx: x, cy: y, r: 19, fill: '#18213a', stroke: it.miss ? '#ef4444' : C.green, 'stroke-width': it.miss ? 4 : 2, cursor: 'pointer' }), T(x, y + 5, it.n, { w: 700 }));
      });
      // bar
      const bx = 70 + j * 230, BY = 290, bh = 110 * r / 100;
      k.push(s('rect', { x: bx, y: BY - bh, width: 110, height: Math.max(1, bh), rx: 4, fill: r ? C.pink : C.muted }),
        T(bx + 55, BY - bh - 8, Math.round(r) + '%', { c: C.pink, w: 700 }), T(bx + 55, BY + 20, `${arr.filter(x => x.miss).length} of ${arr.length} missed`, { c: C.muted, f: 14 }));
    });
    k.push(s('line', { x1: 20, x2: 460, y1: 290, y2: 290, stroke: C.muted }));
    // histogram of gaps
    const bins = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90], cnt = bins.map(b => trials.filter(t => t >= b - 1e-9 && (b === 90 ? true : t < b + 10 - 1e-9)).length);
    const mx = Math.max(1, ...cnt), Y0 = 420;
    k.push(T(240, 332, trials.length ? `Gap between districts, ${trials.length} towns, ${trialSize} each` : 'Both districts miss 30% of the time. Run towns.', { c: C.muted, f: 14 }));
    bins.forEach((b, i) => {
      const x = 30 + i * 42, hh = 64 * cnt[i] / mx;
      if (cnt[i]) k.push(s('rect', { x: x + 3, y: Y0 - hh, width: 36, height: hh, rx: 3, fill: C.violet }));
      if (i % 2 === 0) k.push(T(x + 3, Y0 + 20, b, { c: C.muted, f: 14 }));
    });
    k.push(s('line', { x1: 30, x2: 450, y1: Y0, y2: Y0, stroke: C.muted }), T(450, Y0 + 20, 'points', { c: C.muted, f: 14, a: 'end' }));
    svg.replaceChildren(...k);
    const m = d => g[d].filter(x => x.miss).length, big = trials.filter(t => t >= 33 - 1e-9).length;
    fbox(box, ['missed-visit rate', '= missed urgent ÷ confirmed urgent × 100',
      [`North: ${m('North')} ÷ ${g.North.length} = ${rate(g.North).toFixed(0)}%`, C.pink],
      [`South: ${m('South')} ÷ ${g.South.length} = ${rate(g.South).toFixed(0)}%`, C.pink],
      trials.length ? [`towns with a gap of 33+ points: ${big} of ${trials.length}`, C.violet] : '']);
    note.textContent = 'A gap between two small groups does not prove unfair treatment. Collect more requests and check again.';
    chal.update({ key: `${m('North')}/${g.North.length}|${m('South')}/${g.South.length}`, trialSize, n: trials.length });
  }
  draw();
}
