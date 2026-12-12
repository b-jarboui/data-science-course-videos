// 17.4.7 Try it: a causal two-tap filter slides along time; dilation spreads its taps.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const EX = [1, 2, 1, 3, 4];
  let x = EX.slice(), w = [0.5, 0.5], d = 1, pos = 1, timer = null;
  const time = i => { const m = i * 10; return `${9 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

  const svg = s('svg', { viewBox: '0 0 480 320', role: 'img', 'aria-label': 'Readings, filter taps and results' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const dPill = pill('Dilation 1', C.violet), play = btn('Slide (play)', () => toggle(), 'go');
  const mk = (i, label) => { const inp = h('input', { type: 'range', min: 0, max: 1, step: 0.25, value: w[i], 'aria-label': label, oninput: () => { w[i] = Number(inp.value); draw(); } }); return inp; };
  const w1In = mk(0, 'Weight of the current reading'), w2In = mk(1, 'Weight of the earlier reading');
  const w1Lab = h('span'), w2Lab = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: reach further into the past'),
    h('p', { class: 'sub' }, 'The filter has two taps: one on the current reading and one on an earlier reading. Tap any time to move the filter there. It never looks at future readings.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, dPill, btn('Dilation −1', () => { d = Math.max(1, d - 1); draw(); }), btn('Dilation +1', () => { d = Math.min(x.length - 1, d + 1); draw(); })),
        h('div', { class: 'sim-row' }, btn('◀ Earlier', () => { pos = Math.max(0, pos - 1); draw(); }), btn('Later ▶', () => { pos = Math.min(x.length - 1, pos + 1); draw(); }), play),
        h('div', { class: 'sim-row' }, btn('Reading −1', () => { x[pos] = Math.max(0, x[pos] - 1); draw(); }), btn('Reading +1', () => { x[pos] = Math.min(9, x[pos] + 1); draw(); })),
        h('div', { class: 'sim-row' }, h('label', { class: 'sim-note', style: { margin: 0 } }, w1Lab, ' ', w1In), h('label', { class: 'sim-note', style: { margin: 0 } }, w2Lab, ' ', w2In)),
        h('div', { class: 'sim-row' },
          btn('New data', () => { stop(); x = Array.from({ length: rnd(5, 8) }, () => rnd(0, 6)); pos = x.length - 1; d = Math.min(d, x.length - 2); draw(); }),
          btn('Lesson example', () => { stop(); x = EX.slice(); w = [0.5, 0.5]; w1In.value = w2In.value = 0.5; d = 1; pos = 1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const res = p => (p - d >= 0 ? w[0] * x[p] + w[1] * x[p - d] : null);
  const isEx = () => x.join() === EX.join() && w[0] === 0.5 && w[1] === 0.5;
  const chal = challenges(ch, [
    { text: 'With dilation 1, move the filter to 9:40. What is the result?', check: st => st.ex && st.d === 1 && st.pos === 4,
      why: 'Half of 4 plus half of 3 gives 2 + 1.5 = 3.5.' },
    { text: 'Set the dilation to 2 and find the time whose result is 1.', check: st => st.ex && st.d === 2 && st.r === 1,
      why: 'At 9:20 the taps read 1 and 1 (from 9:00): 0.5 + 0.5 = 1.' },
    { text: 'Put the filter on the last reading and choose the dilation that lets it reach the first reading.', check: st => st.pos === st.n - 1 && st.pos - st.d === 0,
      why: 'The dilation equals the number of steps back, so two taps can reach far into the past without adding taps.' },
  ]);

  function stop() { clearInterval(timer); timer = null; play.textContent = 'Slide (play)'; }
  function toggle() {
    if (timer) return stop();
    play.textContent = 'Pause'; pos = d;
    draw();
    timer = setInterval(() => { if (pos < x.length - 1) { pos++; draw(); } else stop(); }, 900);
  }

  const T = (xx, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x: xx, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const n = x.length, step = Math.min(84, 400 / (n - 1)), X = i => 240 - step * (n - 1) / 2 + i * step, IY = 220, OY = 90, k = [];
    const e = pos - d, r = res(pos), R = 18;
    k.push(T(20, OY - 40, 'Results', C.muted, 14, 'start'), T(20, IY + 54, 'Readings', C.muted, 14, 'start'));
    if (e >= 0) for (const [i, wt] of [[pos, w[0]], [e, w[1]]]) k.push(s('line', { x1: X(i), y1: IY - R, x2: X(pos), y2: OY + R, stroke: C.cyan, 'stroke-width': 2 + 5 * wt, 'stroke-opacity': 0.9 }));
    for (let i = 0; i < n; i++) {
      const future = i > pos, tap = i === pos || i === e, ri = res(i);
      const hit = s('rect', { x: X(i) - step / 2 + 2, y: OY - 30, width: step - 4, height: IY - OY + 80, rx: 8, fill: i === pos ? '#ffffff' : 'transparent', 'fill-opacity': 0.05, cursor: 'pointer' });
      hit.addEventListener('click', () => { pos = i; stop(); draw(); });
      k.push(hit,
        s('circle', { cx: X(i), cy: IY, r: R, fill: C.card, stroke: tap ? C.amber : future ? C.line : C.cyan, 'stroke-width': tap ? 3.5 : 2, 'pointer-events': 'none' }),
        T(X(i), IY + 6, x[i], future ? C.muted : C.ink, 16, 'middle', 700), T(X(i), IY + 36, time(i), C.muted, 14),
        s('circle', { cx: X(i), cy: OY, r: R, fill: C.card, stroke: i === pos ? C.amber : C.violet, 'stroke-width': i === pos ? 3.5 : 1.5, 'stroke-opacity': ri == null ? 0.3 : 1, 'pointer-events': 'none' }),
        T(X(i), OY + 6, ri == null ? '–' : fmt(ri), C.ink, 15, 'middle', 700));
    }
    if (pos < n - 1) k.push(T((X(pos + 1) + X(n - 1)) / 2, IY - 34, 'future: not used', C.muted, 14));
    k.push(T(240, 306, e >= 0 ? `taps at ${time(pos)} and ${time(e)}, ${d} step${d > 1 ? 's' : ''} apart` : `the second tap would fall before 9:00`, e >= 0 ? C.amber : C.pink, 14));
    svg.replaceChildren(...k);
    dPill.textContent = `Dilation ${d}`;
    w1Lab.textContent = `Weight now ${fmt(w[0])}`; w2Lab.textContent = `Weight earlier ${fmt(w[1])}`;
    fbox(box, [`result = ${fmt(w[0])} × reading now + ${fmt(w[1])} × reading ${d} step${d > 1 ? 's' : ''} earlier`, '',
      e >= 0 ? `at ${time(pos)}: ${fmt(w[0])} × ${x[pos]} + ${fmt(w[1])} × ${x[e]}` : `at ${time(pos)}: no reading ${d} step${d > 1 ? 's' : ''} earlier`,
      e >= 0 ? [`        = ${fmt(w[0] * x[pos])} + ${fmt(w[1] * x[e])} = ${fmt(r)}`, C.amber] : ['        no result here', C.pink]]);
    note.textContent = d > 2 ? 'Large gaps reach far back, but the filter skips the readings in between and can miss changes there.' : 'The filter only uses the current reading and earlier ones: it is a causal filter.';
    chal.update({ ex: isEx(), d, pos, n, r });
  }
  draw();
  return stop;
}
