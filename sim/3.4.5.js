// 3.4.5 Try it: a function is a named recipe. Hand it a day, it hands back lowest, highest and mean.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['monday', 'tuesday', 'wednesday', 'thursday'];
  const START = [[16, 20, 24, 20], [18, 22, 26, 22], [15, 19, 25, 21], [17, 23, 27, 21]];
  let days = START.map(d => d.slice()), pick = 1, out = null, bug = false, called = new Set(), sel = 0, bugSeen = false;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const code = h('div', { class: 'sim-fbox', style: { fontSize: '1rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const dayBtns = NAMES.map((n, i) => btn(n, () => { pick = i; out = null; draw(); }));
  const bBtn = btn('', () => { bug = !bug; if (bug) bugSeen = true; out = null; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: call the recipe'),
    h('p', { class: 'sub' }, 'Choose the day to hand in, then press “Call”. To change a reading, tap it, then press −1 or +1. The same card works for every day.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, code, svg,
        h('div', { class: 'sim-row' }, ...dayBtns),
        h('div', { class: 'sim-row' }, btn('Call daily_summary', () => call(), 'go'), btn('reading −1', () => bump(-1)), btn('reading +1', () => bump(1))),
        h('div', { class: 'sim-row' }, bBtn, btn('New readings (random)', () => { days = days.map(d => d.map(() => rnd(12, 30))); out = null; draw(); }),
          btn('Start again', () => { days = START.map(d => d.slice()); pick = 1; out = null; bug = false; called = new Set(); sel = 0; bugSeen = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const summary = v => [Math.min(...v), Math.max(...v), v.reduce((a, b) => a + b, 0) / (bug ? 3 : v.length)];
  const chal = challenges(ch, [
    { text: 'Call the function with Tuesday’s readings from the lesson (press Start again if you changed them).',
      check: st => st.out && st.pick === 1 && !st.bug && st.same, why: 'Tuesday slides in as values: lowest 18, highest 26, mean 88 ÷ 4 = 22.' },
    { text: 'Call it on all four days, without copying any code.',
      check: st => st.called >= 4, why: 'One card, four inputs, four outputs. Nothing was copied.' },
    { text: 'Put a mistake in the card (÷ 3), then fix it once. Call any day again.',
      check: st => st.bugSeen && !st.bug && st.out, why: 'Fixed in one place, so every call gets the fix at once.' },
  ]);
  ch.addEventListener('click', () => draw());
  function call() { out = summary(days[pick]); called.add(pick); draw(); }
  function bump(d) { days[pick][sel] = Math.max(0, Math.min(40, days[pick][sel] + d)); out = null; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  svg.addEventListener('click', e => { const g = e.target.closest('[data-i]'); if (g) { sel = +g.getAttribute('data-i'); draw(); } });

  function draw() {
    const v = days[pick], k = [];
    k.push(T(20, 26, `input: ${NAMES[pick]}`, C.cyan, 16, 'start', true));
    v.forEach((x, i) => { const bx = 20 + i * 70;
      k.push(s('rect', { x: bx, y: 38, width: 60, height: 46, rx: 8, fill: C.bg, stroke: i === sel ? C.amber : C.cyan, 'stroke-width': i === sel ? 4 : 2, 'data-i': i, cursor: 'pointer' }),
        T(bx + 30, 69, x, C.ink, 20, 'middle', true)); });
    k.push(s('path', { d: 'M150 92 L150 118', stroke: C.muted, 'stroke-width': 3 }), s('path', { d: 'M142 110 L150 120 L158 110', fill: 'none', stroke: C.muted, 'stroke-width': 3 }));
    // recipe card
    k.push(s('rect', { x: 20, y: 124, width: 440, height: 116, rx: 12, fill: '#18213a', stroke: bug ? C.pink : C.violet, 'stroke-width': 2 }),
      T(36, 150, 'daily_summary(values)', C.violet, 17, 'start', true),
      T(36, 176, '1. lowest  = min(values)', C.ink, 15, 'start'), T(36, 200, '2. highest = max(values)', C.ink, 15, 'start'),
      T(36, 224, bug ? '3. mean = sum(values) ÷ 3   ← mistake' : '3. mean = sum(values) ÷ len(values)', bug ? C.pink : C.ink, 15, 'start'));
    k.push(s('path', { d: 'M150 246 L150 270', stroke: C.muted, 'stroke-width': 3 }), s('path', { d: 'M142 262 L150 272 L158 262', fill: 'none', stroke: C.muted, 'stroke-width': 3 }));
    k.push(T(20, 300, 'output:', C.amber, 16, 'start', true));
    if (out) ['lowest', 'highest', 'mean'].forEach((n, i) => { const bx = 100 + i * 124;
      k.push(s('rect', { x: bx, y: 278, width: 112, height: 46, rx: 8, fill: C.amber }), T(bx + 56, 297, n, '#1a1300', 14), T(bx + 56, 318, fmt(Math.round(out[i] * 100) / 100), '#1a1300', 18, 'middle', true)); });
    else k.push(T(100, 300, '(press Call)', C.muted, 16, 'start'));
    svg.replaceChildren(...k);
    code.replaceChildren(h('div', { style: { color: C.violet } }, 'def daily_summary(values):'),
      h('div', {}, '    return min(values), max(values), ', bug ? h('span', { style: { color: C.pink } }, 'sum(values) / 3') : 'sum(values) / len(values)'),
      h('div', {}, h('span', { style: { color: C.amber } }, 'daily_summary'), `(${NAMES[pick]})`));
    const sum = v.reduce((a, b) => a + b, 0);
    fbox(box, [`${NAMES[pick]} = [${v.join(', ')}]`, `sum = ${v.join(' + ')} = ${sum}`,
      out ? [`→ ${fmt(out[0])}, ${fmt(out[1])}, ${fmt(Math.round(out[2] * 100) / 100)}`, C.amber] : ['→ not called yet', C.muted],
      `days called: ${called.size} of 4`]);
    note.textContent = bug ? 'The card divides by 3 instead of 4, so every day that uses it gets a wrong mean. Fix it once, on the card.'
      : 'Writing the card stores the recipe. Calling it hands in a day and gets the output back. Check what you hand in!';
    dayBtns.forEach((b, i) => { b.className = 'sim-btn' + (i === pick ? ' go' : ''); });
    bBtn.textContent = bug ? 'Fix the card' : 'Put a mistake in the card';
    const same = days[1].join() === START[1].join();
    chal.update({ out: !!out, pick, bug, same, called: called.size, bugSeen });
  }
  draw();
}
