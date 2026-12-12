// 4.3.3 Try it: the cumulative distribution function. F(t) = P(X ≤ t): the walker collects every bar up to t.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  let pay = [0, 2, 2, 4], t = 1, mode = 'le', drag = false;

  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const tLab = h('span', { class: 'sim-note', style: { margin: 0, fontFamily: 'Consolas, monospace', fontSize: '1.1rem' } });
  const mBtns = [['le', 'at most t'], ['lt', 'less than t'], ['gt', 'more than t']].map(([m, l]) => btn(l, () => { mode = m; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: walk and collect the chances'),
    h('p', { class: 'sub' }, 'Top: the chance of each payout. Bottom: the running total F(t). Move the walker t (drag either picture, or use the buttons) and watch the staircase.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('t − 1', () => setT(t - 1)), btn('t − ½', () => setT(t - 0.5)), btn('t + ½', () => setT(t + 0.5)), btn('t + 1', () => setT(t + 1)), tLab),
        h('div', { class: 'sim-row' }, ...mBtns),
        h('div', { class: 'sim-row' }, btn('New booth (random payouts)', () => { pay = pay.map(() => rnd(0, 7)); draw(); }), btn('Start again', () => { pay = [0, 2, 2, 4]; t = 1; mode = 'le'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const isStd = () => pay.join() === '0,2,2,4';
  const chal = challenges(ch, [
    { text: 'What is the chance of winning at most 2 tokens? Put the walker at t = 2.',
      check: st => st.std && st.t === 2 && st.mode === 'le', why: 'F(2) = 1/4 + 1/2 = 3/4: the bars at 0 and at 2.' },
    { text: 'Now try t = 3. Did F change?',
      check: st => st.std && st.t === 3 && st.mode === 'le', why: 'No: there is no bar between 2 and 4, so F(3) is still 3/4.' },
    { text: 'Switch to “less than t” at t = 2.',
      check: st => st.std && st.t === 2 && st.mode === 'lt', why: 'Only 1/4: “less than 2” leaves out the big bar at 2.' },
    { text: 'Find the chance of more than 2 tokens.',
      check: st => st.std && st.t === 2 && st.mode === 'gt', why: 'The complement: 1 − F(2) = 1 − 3/4 = 1/4.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setT(v) { t = Math.max(-1, Math.min(9, v)); draw(); }

  const X0 = 50, X1 = 450, px = v => X0 + (v + 1) / 10 * (X1 - X0);
  const T = (x, y, txt, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y: y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, txt);
  const q = c => ({ 0: '0', 1: '1/4', 2: '1/2', 3: '3/4', 4: '1' })[c];
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const fromX = e => setT(Math.round(((pt(e).x - X0) / (X1 - X0) * 10 - 1) * 2) / 2);
  svg.style.touchAction = 'pan-y';
  svg.addEventListener('pointercancel', () => { drag = false; });
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); fromX(e); });
  svg.addEventListener('pointermove', e => { if (drag) fromX(e); });
  svg.addEventListener('pointerup', () => { drag = false; });

  function draw() {
    const vals = [...new Set(pay)].sort((a, b) => a - b), cnt = v => pay.filter(p => p === v).length;
    const F = x => pay.filter(p => p <= x).length, L = x => pay.filter(p => p < x).length;
    const k = [], A0 = 140, AU = 100, B0 = 370, BU = 200;
    // top: PMF bars, collected ones lit
    k.push(s('line', { x1: X0 - 8, x2: X1 + 8, y1: A0, y2: A0, stroke: C.muted, 'stroke-width': 2 }), T(X0 - 8, 16, 'chances P(X = x)', C.muted, 14, 'start'));
    vals.forEach(v => { const inside = mode === 'le' ? v <= t : mode === 'lt' ? v < t : v > t;
      k.push(s('rect', { x: px(v) - 15, y: A0 - cnt(v) / 4 * AU, width: 30, height: cnt(v) / 4 * AU, rx: 3, fill: inside ? C.amber : C.cyan, 'fill-opacity': inside ? 1 : 0.35 }),
        T(px(v), A0 - cnt(v) / 4 * AU - 8, q(cnt(v)), inside ? C.amber : C.muted, 14, 'middle', true)); });
    // bottom: staircase
    [0, 0.25, 0.5, 0.75, 1].forEach((p, i) => k.push(s('line', { x1: X0, x2: X1, y1: B0 - p * BU, y2: B0 - p * BU, stroke: C.line }), T(X0 - 8, B0 - p * BU + 5, q(i), C.muted, 14, 'end')));
    for (let v = -1; v <= 9; v++) k.push(T(px(v), B0 + 22, v, C.muted, 14));
    k.push(T(X1, B0 - BU - 8, 'F(t) = P(X ≤ t)', C.violet, 15, 'end', true), T(240, 414, 'tokens t', C.ink, 15));
    const xs = [-1, ...vals, 9];
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], y = B0 - F(a) / 4 * BU;
      k.push(s('line', { x1: px(Math.max(a, -1)), x2: px(b), y1: i === 0 ? B0 : y, y2: i === 0 ? B0 : y, stroke: C.violet, 'stroke-width': 4 })); }
    vals.forEach(v => k.push(s('circle', { cx: px(v), cy: B0 - F(v) / 4 * BU, r: 6, fill: C.violet }), s('circle', { cx: px(v), cy: B0 - L(v) / 4 * BU, r: 6, fill: C.bg, stroke: C.violet, 'stroke-width': 2 })));
    // walker
    k.push(s('line', { x1: px(t), x2: px(t), y1: 36, y2: B0, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('circle', { cx: px(t), cy: B0 - F(t) / 4 * BU, r: 9, fill: C.amber }));
    svg.replaceChildren(...k);
    const fv = F(t), lv = L(t);
    const ans = mode === 'le' ? [`P(X ≤ ${t}) = F(${t}) = ${q(fv)}`, C.amber] : mode === 'lt' ? [`P(X < ${t}) = ${q(lv)}`, C.amber] : [`P(X > ${t}) = 1 − F(${t}) = 1 − ${q(fv)} = ${q(4 - fv)}`, C.amber];
    fbox(box, [`payouts: ${pay.join(', ')} (each slice 1/4)`, `walker at t = ${t}`, `collected: ${pay.filter(p => mode === 'le' ? p <= t : mode === 'lt' ? p < t : p > t).sort((a, b) => a - b).join(', ') || 'nothing'}`, ans]);
    note.textContent = 'The staircase starts at 0, jumps at each payout, and ends at 1. A filled dot shows the value of F at a jump (it includes the bar).';
    tLab.textContent = `t = ${t}`;
    mBtns.forEach((b, i) => { b.className = 'sim-btn' + (['le', 'lt', 'gt'][i] === mode ? ' go' : ''); });
    chal.update({ std: isStd(), t, mode });
  }
  draw();
}
