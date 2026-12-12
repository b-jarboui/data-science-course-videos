// 16.1.3 Try it: individual response curves. Turn one home's dial, compare with the group's mean line.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = { older: [30, 60, 90], newer: [10, 30, 50] };
  const HOMES = [{ n: 'A', calls: 2, pipe: 'older' }, { n: 'B', calls: 0, pipe: 'newer' }, { n: 'C', calls: 2, pipe: 'newer' }, { n: 'D', calls: 0, pipe: 'older' }];
  let model = { older: LESSON.older.slice(), newer: LESSON.newer.slice() }, lesson = true;
  let sel = 0, dial = 2, showAll = false, seen = new Set();

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const homeBtns = HOMES.map((o, i) => btn('Home ' + o.n, () => { sel = i; dial = HOMES[i].calls; draw(); }));
  const allBtn = btn('Show all four curves', () => { showAll = !showAll; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one home’s response curve'),
    h('p', { class: 'sub' }, 'Pick a home and turn its dial: 0, 1 or 2 calls. The pipe stays the same. The dashed line is the group’s mean (partial dependence).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...homeBtns),
        h('div', { class: 'sim-row' },
          btn('Dial −1', () => { dial = Math.max(0, dial - 1); draw(); }, 'go'),
          btn('Dial +1', () => { dial = Math.min(2, dial + 1); draw(); }, 'go'), allBtn),
        h('div', { class: 'sim-row' },
          btn('New model', () => {
            const mk = () => { const a = rnd(0, 6) * 5, b = a + rnd(0, 8) * 5, c = b + rnd(0, 8) * 5; return [a, b, Math.min(100, c)]; };
            model = { older: mk(), newer: mk() }; lesson = false; draw();
          }),
          btn('Lesson model', () => { model = { older: LESSON.older.slice(), newer: LESSON.newer.slice() }; lesson = true; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const curve = i => model[HOMES[i].pipe];
  const pd = c => HOMES.reduce((a, _, i) => a + curve(i)[c], 0) / 4;

  const chal = challenges(ch, [
    { text: 'Pick Home A and turn the dial to 0 calls. What does the model predict?',
      check: st => st.lesson && st.sel === 0 && st.dial === 0, why: '30%: same pipe, no calls. Each call then adds 30 points: 30 → 60 → 90.' },
    { text: 'Find a home whose risk rises by only 20 points per call.',
      check: st => st.lesson && st.seenNewer, why: 'Homes B and C have newer pipes: 10 → 30 → 50, a rise of 20 per call.' },
    { text: 'Show all four curves. Does any home rise by 25 points per call, like the mean line?',
      check: st => st.lesson && st.showAll, why: 'No: two homes rise 30, two rise 20. The mean (25) describes no single home.' },
    { text: 'Press “New model” and compare one home with the dashed line again.',
      check: st => !st.lesson, why: 'With any model, one home’s curve can differ from the mean curve.' },
  ]);

  function draw() {
    const k = [], X0 = 76, X1 = 440, Y0 = 340, Y1 = 30, gx = c => X0 + (X1 - X0) * c / 2, gy = v => Y0 - (Y0 - Y1) * v / 100;
    for (let v = 0; v <= 100; v += 25) k.push(s('line', { x1: X0, x2: X1, y1: gy(v), y2: gy(v), stroke: C.line }), T(X0 - 8, gy(v) + 5, v + '%', { a: 'end', c: C.muted, f: 14 }));
    [0, 1, 2].forEach(c => k.push(T(gx(c), Y0 + 22, c, { c: C.muted, f: 14 })));
    k.push(T((X0 + X1) / 2, 388, 'number of calls (the dial)', { c: C.muted, f: 14 }));
    const path = arr => arr.map((v, c) => `${gx(c)},${gy(v)}`).join(' ');
    if (showAll) HOMES.forEach((o, i) => { if (i !== sel) k.push(s('polyline', { points: path(curve(i)), fill: 'none', stroke: C.violet, 'stroke-width': 2, 'stroke-opacity': .7 })); });
    const pdv = [0, 1, 2].map(pd);
    k.push(s('polyline', { points: path(pdv), fill: 'none', stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '9 7' }));
    const cv = curve(sel);
    k.push(s('polyline', { points: path(cv.slice(0, dial + 1)), fill: 'none', stroke: C.cyan, 'stroke-width': 4 }));
    cv.slice(0, dial + 1).forEach((v, c) => k.push(s('circle', { cx: gx(c), cy: gy(v), r: 7, fill: C.cyan })));
    const ly = gy(cv[dial]), py = gy(pdv[2]);
    k.push(T(gx(dial) + (dial === 2 ? -12 : 12), ly - 12, cv[dial] + '%', { c: C.cyan, w: 700, a: dial === 2 ? 'end' : 'start' }));
    k.push(T(X1, Math.abs(py - ly) < 26 && dial === 2 ? py + 24 : py + (pdv[2] > 92 ? 24 : -10), 'mean ' + fmt(pdv[2]) + '%', { c: C.amber, a: 'end', f: 14 }));
    svg.replaceChildren(...k);
    homeBtns.forEach((b, i) => b.classList.toggle('go', i === sel));
    allBtn.textContent = showAll ? 'Hide other curves' : 'Show all four curves';
    const o = HOMES[sel], prev = dial > 0 ? cv[dial - 1] : null;
    fbox(box, [`Home ${o.n}: ${o.pipe} pipe, dial at ${dial} call${dial === 1 ? '' : 's'}`,
      [`predicted risk = ${cv[dial]}%`, C.cyan],
      prev === null ? 'change = (turn the dial up)' : `change = ${cv[dial]} − ${prev} = ${cv[dial] - prev} points`,
      dial > 0 ? [`group mean change = ${fmt(pdv[dial])} − ${fmt(pdv[dial - 1])} = ${fmt(pdv[dial] - pdv[dial - 1])} points`, C.amber] : ['group mean at 0 calls = ' + fmt(pdv[0]) + '%', C.amber]]);
    note.textContent = 'We change the calls only on a copy of the request. The real pipe does not change.';
    if (lesson && HOMES[sel].pipe === 'newer' && dial > 0) seen.add('newer');
    chal.update({ lesson, sel, dial, showAll, seenNewer: seen.has('newer') });
  }
  draw();
}
