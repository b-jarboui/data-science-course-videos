// 11.3.5 Try it: recursive multi-step forecasts.
// One-step rule: next = added amount + share × count. Each hollow forecast dot becomes the next starting count.
// Step / Play / Reset, knobs for the start, the share and the added amount.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MAXN = 8;
  let x0 = 58, a10 = 5, c = 25, n = 0, timer = 0;

  const pts = () => { const p = [x0]; for (let i = 0; i < n; i++) p.push(c + a10 / 10 * p[i]); return p; };
  const level = () => (a10 < 10 ? c / (1 - a10 / 10) : null);
  const r2 = x => Math.round(x * 100) / 100;

  const svg = s('svg', { viewBox: '0 0 700 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '11rem' } });
  const xL = lab(), aL = lab(), cL = lab();
  const slider = (min, max, val, on) => h('input', { type: 'range', min, max, value: val, oninput: e => { on(+e.target.value); draw(); } });
  const xIn = slider(20, 90, x0, v => { x0 = v; }), aIn = slider(0, 12, a10, v => { a10 = v; }), cIn = slider(0, 50, c, v => { c = v; });
  const playBtn = btn('Play', () => toggle());
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let each guess feed the next'),
    h('p', { class: 'sub' }, 'The filled dot is the last real count. Each step uses the rule on the dot before it and adds a hollow forecast dot.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => step(), 'go'), playBtn, btn('Reset', () => { stop(); n = 0; draw(); })),
        h('div', { class: 'sim-row' }, xL, xIn), h('div', { class: 'sim-row' }, aL, aIn), h('div', { class: 'sim-row' }, cL, cIn),
        h('div', { class: 'sim-row' },
          btn('New start (random)', () => { stop(); x0 = rnd(25, 85); xIn.value = x0; n = 0; draw(); }),
          btn('Start again', () => { stop(); x0 = 58; a10 = 5; c = 25; n = 0; xIn.value = 58; aIn.value = 5; cIn.value = 25; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const lessonRule = q => q.a10 === 5 && q.c === 25;
  const chal = challenges(ch, [
    { text: 'With the lesson rule (half, plus 25) and start 58, press Step four times. What is the week 4 forecast?',
      check: q => lessonRule(q) && q.x0 === 58 && q.n >= 4,
      why: '54, then 52, then 51, then 50.5: each guess is 25 plus half of the guess before it.' },
    { text: 'Set the starting count to 50 and step a few times. Do the dots move?',
      check: q => lessonRule(q) && q.x0 === 50 && q.n >= 2,
      why: 'No: half of 50 is 25, and 25 + 25 = 50 again. 50 is the long-run level of this rule.' },
    { text: 'Keep the share at half and change the added amount so the long-run level is 60.',
      check: q => q.a10 === 5 && q.c === 30,
      why: 'Starting at 60: half is 30, plus 30 is 60 again. So the guesses now move toward 60.' },
    { text: 'Set the share to 1.1 and play 8 steps. Do the dots still settle?',
      check: q => q.a10 > 10 && q.n >= 8,
      why: 'No: each step keeps more than all of the last count, so the guesses run away instead of settling.' },
  ]);

  function step() { if (n < MAXN) { n++; draw(); } else stop(); }
  function stop() { clearInterval(timer); timer = 0; playBtn.textContent = 'Play'; }
  function toggle() {
    if (timer) return stop();
    if (n >= MAXN) n = 0;
    playBtn.textContent = 'Pause'; timer = setInterval(() => { if (n >= MAXN) stop(); else step(); }, 650);
  }

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 50 : 64, X1 = VW - 16, TOP = 40, BASE = 340;
  svg.setAttribute('viewBox', `0 0 ${VW} 400`);
  const xw = i => X0 + (X1 - X0) * (i + 0.4) / (MAXN + 0.8);

  function draw() {
    const p = pts(), L = level(), k = [], T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const vs = p.concat(L != null && L < 1000 ? [L] : []), mn = Math.min(...vs), mx = Math.max(...vs);
    const span = Math.max(20, mx - mn), stepG = span > 200 ? 100 : span > 80 ? 20 : span > 40 ? 10 : 5;
    const lo = Math.floor((mn - 3) / stepG) * stepG, hi = Math.ceil((mx + 3) / stepG) * stepG;
    const yv = v => BASE - (v - lo) / (hi - lo) * (BASE - TOP);
    for (let g = lo; g <= hi + 1e-9; g += stepG) { k.push(s('line', { x1: X0, x2: X1, y1: yv(g), y2: yv(g), stroke: C.line })); T(X0 - 8, yv(g) + 5, g, C.muted, 13, 'end'); }
    if (L != null && L >= lo && L <= hi) {
      k.push(s('line', { x1: X0, x2: X1, y1: yv(L), y2: yv(L), stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '8 6' }));
      T(X1, TOP - 12, `- - long-run level ${r2(L)}`, C.green, 14, 'end', 700);
    } else T(X1, TOP - 12, 'no level: the guesses run away', C.pink, 14, 'end', 700);
    for (let i = 0; i <= MAXN; i++) T(xw(i), BASE + 26, i === 0 ? (NARROW ? 'now' : 'holiday') : `+${i}`, i === 0 ? C.cyan : C.muted, 13);
    for (let i = 1; i < p.length; i++) k.push(s('line', { x1: xw(i - 1), x2: xw(i), y1: yv(p[i - 1]), y2: yv(p[i]), stroke: C.amber, 'stroke-width': 2, 'stroke-opacity': .6 }));
    p.forEach((v, i) => k.push(i === 0 ? s('circle', { cx: xw(0), cy: yv(v), r: 8, fill: C.cyan })
      : s('circle', { cx: xw(i), cy: yv(v), r: 7.5, fill: C.bg, stroke: C.amber, 'stroke-width': 3 })));
    if (n > 0) T(xw(n), yv(p[n]) + (yv(p[n]) < TOP + 30 ? 30 : -16), r2(p[n]), C.amber, 14, n === MAXN ? 'end' : 'middle', 700);
    svg.replaceChildren(...k);

    const lines = [`rule: next = ${c} + ${a10 / 10} × count`, `start: ${x0} (real count)`];
    if (n > 0) {
      const prev = p[n - 1];
      lines.push([`step ${n}: ${a10 / 10} × ${r2(prev)} = ${r2(a10 / 10 * prev)}`, C.amber], [`        ${r2(a10 / 10 * prev)} + ${c} = ${r2(p[n])}`, C.amber]);
    }
    lines.push(`forecasts: ${n ? p.slice(1).map(r2).join(', ') : 'none yet'}`);
    if (L != null) lines.push([`level: ${c} + ${a10 / 10} × ${r2(L)} = ${r2(L)}`, C.green]);
    fbox(box, lines);
    note.textContent = L == null ? 'With a share of 1 or more, each step keeps all of the last count and adds more: there is nothing to settle on.'
      : 'Each hollow dot is a guess, used as the next starting count. A miss early on travels forward, shrinking each step.';
    xL.textContent = `Starting count: ${x0}`; aL.textContent = `Share kept: ${a10 / 10}`; cL.textContent = `Added amount: ${c}`;
    chal.update({ a10, c, x0, n });
  }
  draw();
  return () => clearInterval(timer);
}
