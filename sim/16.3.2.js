// 16.3.2 Try it: training–serving skew. Training sends minutes; the live clock gives seconds. Fix the serving path.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const score = m => Math.min(100, 30 + 5 * m);          // toy model: learned with waits in minutes
  let secs = 120, fix = false, test = null;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const fixB = btn('Serving path: no change', () => { fix = !fix; test = null; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: same wait, same number?'),
    h('p', { class: 'sub' }, 'The model learned waits in minutes. The live clock measures seconds. Change Nell’s wait and check what number each path sends.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Wait −60 s', () => bump(-60)), btn('Wait −10 s', () => bump(-10)), btn('Wait +10 s', () => bump(10)), btn('Wait +60 s', () => bump(60))),
        h('div', { class: 'sim-row' }, fixB),
        h('div', { class: 'sim-row' },
          btn('Test 20 examples on both paths', () => runTest(), 'go'),
          btn('New data', () => { secs = rnd(1, 40) * 15; test = null; draw(); }),
          btn('Lesson example', () => { secs = 120; fix = false; test = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { secs = Math.max(0, Math.min(600, secs + d)); test = null; draw(); }
  const serve = x => (fix ? x / 60 : x);
  function runTest() {
    let bad = 0;
    for (let i = 0; i < 20; i++) { const x = rnd(0, 40) * 15; if (Math.abs(serve(x) - x / 60) > 1e-9) bad++; }
    test = { bad, fix }; draw();
  }

  const chal = challenges(ch, [
    { text: 'Fix the serving path so both paths send the same number for Nell’s 120 seconds.',
      check: st => st.fix && st.secs === 120, why: '120 ÷ 60 = 2. Both paths now send 2 minutes.' },
    { text: 'Keep the fix and set the wait to 300 seconds. What number reaches the model?',
      check: st => st.fix && st.secs === 300, why: '300 ÷ 60 = 5 minutes, on both paths.' },
    { text: 'Turn the fix off. Find the only wait where both paths still agree.',
      check: st => !st.fix && st.secs === 0, why: '0 seconds is 0 minutes. A test with only that wait would miss the bug.' },
    { text: 'With the fix off, test 20 examples on both paths.',
      check: st => st.test && !st.test.fix && st.test.bad > 0, why: 'Sending the same examples through both paths finds the skew before it hurts real decisions.' },
  ]);

  function draw() {
    const k = [], m = secs / 60, sent = serve(secs), ok = Math.abs(sent - m) < 1e-9;
    // the clock as blocks: one bar of 60 per minute
    k.push(T(24, 26, `Nell waits ${secs} seconds (${fmt(Math.round(m * 100) / 100)} min)`, { a: 'start', c: C.ink, w: 700 }));
    const full = Math.floor(secs / 60), part = secs % 60;
    for (let i = 0; i < full; i++) k.push(s('rect', { x: 24 + i * 43, y: 38, width: 40, height: 18, rx: 3, fill: C.cyan }));
    if (part) k.push(s('rect', { x: 24 + full * 43, y: 38, width: 40 * part / 60, height: 18, rx: 3, fill: C.cyan, 'fill-opacity': .5 }));
    k.push(T(24, 76, 'one bar = 60 seconds = 1 minute', { a: 'start', c: C.muted, f: 14 }));
    // two paths
    const path = (y, title, val, col, good) => {
      k.push(T(24, y, title, { a: 'start', c: C.muted, f: 14 }),
        s('line', { x1: 24, x2: 330, y1: y + 26, y2: y + 26, stroke: col, 'stroke-width': 4 }),
        s('rect', { x: 120, y: y + 10, width: 120, height: 32, rx: 8, fill: C.bg, stroke: col, 'stroke-width': 2 }),
        T(180, y + 32, fmt(Math.round(val * 100) / 100), { c: col, w: 700, f: 17 }),
        T(24, y + 64, good ? 'model reads minutes: correct' : 'model reads it as minutes: wrong', { a: 'start', c: good ? C.green : C.pink, f: 14 }));
    };
    path(110, 'Training path (minutes)', m, C.cyan, true);
    path(206, fix ? 'Serving path: seconds ÷ 60' : 'Serving path: seconds, unchanged', sent, ok ? C.cyan : C.pink, ok);
    k.push(s('circle', { cx: 400, cy: 184, r: 46, fill: C.card, stroke: C.amber, 'stroke-width': 2 }), T(400, 180, 'model', { c: C.amber, w: 700 }),
      T(400, 200, `${score(sent)}%`, { c: ok ? C.ink : C.pink, w: 700 }),
      s('line', { x1: 330, x2: 356, y1: 136, y2: 160, stroke: C.muted, 'stroke-width': 2 }), s('line', { x1: 330, x2: 356, y1: 232, y2: 208, stroke: C.muted, 'stroke-width': 2 }));
    k.push(T(24, 330, test ? `Same-example test: ${test.bad} of 20 differ` : 'Run the same-example test to compare paths.', { a: 'start', c: test ? (test.bad ? C.pink : C.green) : C.muted, w: 700 }));
    k.push(T(24, 360, 'Toy model: score = 30% + 5 per minute', { a: 'start', c: C.muted, f: 14 }));
    svg.replaceChildren(...k);
    fixB.textContent = fix ? 'Serving path: seconds ÷ 60' : 'Serving path: no change';
    fixB.classList.toggle('go', fix);
    fbox(box, ['minutes = seconds ÷ 60', `${secs} ÷ 60 = ${fmt(Math.round(m * 100) / 100)}`,
      [`training sends ${fmt(Math.round(m * 100) / 100)}`, C.cyan], [`serving sends ${fmt(Math.round(sent * 100) / 100)}`, ok ? C.cyan : C.pink],
      [ok ? 'same number, same meaning' : 'training–serving skew!', ok ? C.green : C.pink]]);
    note.textContent = 'Both numbers can look valid. Always check what each number means and how each path prepares it.';
    chal.update({ fix, secs, test });
  }
  draw();
}
