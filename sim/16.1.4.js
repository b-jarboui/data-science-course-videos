// 16.1.4 Try it: Shapley attributions. Two orders, average each feature's contribution.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  // the model's four predictions: [calls 0 or 2][pipe newer or older]
  const START = { ref: 10, calls: 50, pipe: 30, both: 90 };
  let v = { ...START }, shown = new Set(), newCount = 0, edit = 'calls', edited = false;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const pick = h('select', { 'aria-label': 'Prediction to change', style: { minHeight: '44px', font: 'inherit' }, onchange: () => { edit = pick.value; draw(); } },
    h('option', { value: 'ref' }, '0 calls, newer pipe (reference)'),
    h('option', { value: 'calls', selected: true }, '2 calls, newer pipe'),
    h('option', { value: 'pipe' }, '0 calls, older pipe'),
    h('option', { value: 'both' }, '2 calls, older pipe (Home A)'));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: sharing the credit'),
    h('p', { class: 'sub' }, 'Go from the reference to Home A in both orders. Each feature gets the mean of what it adds. Change the model’s predictions and watch the credit move.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Order 1: calls first', () => { shown.add(1); draw(); }, 'go'),
          btn('Order 2: pipe first', () => { shown.add(2); draw(); }, 'go')),
        h('div', { class: 'sim-row' }, pick,
          btn('−5', () => bump(-5)), btn('+5', () => bump(5))),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            const ref = rnd(0, 6) * 5; v = { ref, calls: ref + rnd(0, 10) * 5, pipe: ref + rnd(0, 10) * 5, both: 0 };
            v.both = Math.min(100, Math.max(v.calls, v.pipe) + rnd(0, 8) * 5); newCount++; edited = false; draw();
          }),
          btn('Lesson model', () => { v = { ...START }; edited = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { v[edit] = Math.max(0, Math.min(100, v[edit] + d)); edited = true; draw(); }
  const parts = () => {
    const c1 = v.calls - v.ref, p1 = v.both - v.calls, p2 = v.pipe - v.ref, c2 = v.both - v.pipe;
    return { c1, p1, p2, c2, c: (c1 + c2) / 2, p: (p1 + p2) / 2 };
  };

  const chal = challenges(ch, [
    { text: 'Show both orders. How many points do the calls add in each?',
      check: st => st.shown === 2, why: 'Calls add 40 in order 1 and 60 in order 2, so their Shapley credit is (40 + 60) ÷ 2 = 50.' },
    { text: 'Change one prediction so the calls add the same amount in both orders.',
      check: st => st.edited && st.c1 === st.c2, why: 'Now the order does not matter: the features do not depend on each other.' },
    { text: 'Make the older pipe’s credit exactly 0 points.',
      check: st => st.edited && st.p === 0, why: 'Its two contributions cancel out or are both 0, so on average the pipe adds nothing.' },
    { text: 'Press “New data” twice. Do the two credits always add up to Home A minus the reference?',
      check: st => st.newCount >= 2, why: 'Always: both orders go from the reference to Home A, so the credits share exactly that gap.' },
  ]);

  const sg = x => (x < 0 ? '−' : '+') + fmt(Math.abs(x));
  function draw() {
    const k = [], P = parts(), X0 = 40, X1 = 460, gx = r => X0 + (X1 - X0) * r / 100;
    // two paths
    const path = (y, label, first, a, b, mid, show) => {
      k.push(T(16, y - 28, label, { a: 'start', c: C.muted, f: 14 }));
      const pts = [[v.ref, 'ref'], [mid, first], [v.both, 'A']];
      if (show) {
        k.push(s('line', { x1: gx(v.ref), x2: gx(mid), y1: y, y2: y, stroke: first === 'calls' ? C.cyan : C.pink, 'stroke-width': 8 }),
          s('line', { x1: gx(mid), x2: gx(v.both), y1: y + 10, y2: y + 10, stroke: first === 'calls' ? C.pink : C.cyan, 'stroke-width': 8 }));
        k.push(T(Math.max(70, Math.min(410, (gx(v.ref) + gx(mid)) / 2)), y - 8, (first === 'calls' ? 'calls ' : 'pipe ') + sg(a), { c: first === 'calls' ? C.cyan : C.pink, f: 14, w: 700 }),
          T(Math.max(70, Math.min(410, (gx(mid) + gx(v.both)) / 2)), y + 36, (first === 'calls' ? 'pipe ' : 'calls ') + sg(b), { c: first === 'calls' ? C.pink : C.cyan, f: 14, w: 700 }));
      } else k.push(T(240, y + 8, 'press the button to walk this order', { c: C.muted, f: 14 }));
      return pts;
    };
    path(64, 'Order 1: calls first', 'calls', P.c1, P.p1, v.calls, shown.has(1));
    path(164, 'Order 2: pipe first', 'pipe', P.p2, P.c2, v.pipe, shown.has(2));
    // stacked bar
    const Y = 300;
    k.push(T(16, Y - 34, 'Shapley credits (means of both orders)', { a: 'start', c: C.muted, f: 14 }));
    const segs = [[0, v.ref, C.muted, 'ref ' + v.ref], [v.ref, v.ref + P.c, C.cyan, 'calls ' + sg(P.c)], [v.ref + P.c, v.both, C.pink, 'pipe ' + sg(P.p)]];
    segs.forEach(([a, b, col], i) => { const x = gx(Math.min(a, b)), w = Math.abs(gx(b) - gx(a)); if (w > 0) k.push(s('rect', { x, y: Y - 14 + i * 4, width: w, height: 26 - i * 8, rx: 3, fill: col, 'fill-opacity': i ? .9 : .5 })); });
    segs.forEach(([, , col, t], i) => k.push(T(16 + i * 150, Y + 42, t, { a: 'start', c: col === C.muted ? C.ink : col, f: 15, w: 700 })));
    for (let r = 0; r <= 100; r += 25) k.push(T(gx(r), Y + 82, r + '%', { c: C.muted, f: 14 }), s('line', { x1: gx(r), x2: gx(r), y1: Y + 58, y2: Y + 66, stroke: C.muted }));
    k.push(s('line', { x1: X0, x2: X1, y1: Y + 62, y2: Y + 62, stroke: C.muted }), T(240, Y + 112, `reference ${v.ref}%  →  Home A ${v.both}%`, { c: C.amber, f: 15, w: 700 }));
    svg.replaceChildren(...k);
    fbox(box, [
      `predictions: ref ${v.ref}, calls ${v.calls}, pipe ${v.pipe}, A ${v.both}`,
      `calls: (${P.c1} + ${P.c2}) ÷ 2 = ${fmt(P.c)}`,
      `pipe:  (${P.p1} + ${P.p2}) ÷ 2 = ${fmt(P.p)}`,
      [`${v.ref} + ${fmt(P.c)} + ${fmt(P.p)} = ${v.both}%`, C.amber]]);
    note.textContent = 'Shapley attribution = sum of a feature’s contributions ÷ number of orders. A different reference gives different credits.';
    chal.update({ shown: shown.size, c1: P.c1, c2: P.c2, p: P.p, newCount, edited });
  }
  draw();
}
