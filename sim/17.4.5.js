// 17.4.5 Try it: an encoder reads the past readings, a decoder predicts the future, step by step.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const EX = [1, 2, 1], REAL = [3, 4], TIMES = ['9:00', '9:10', '9:20', '9:30', '9:40', '9:50'];
  let x = EX.slice(), keep = 0.5, add = 1, H = 2, t = 0, timer = null;

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Encoder and decoder' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Step 0', C.green), play = btn('Play', () => toggle());
  const range = (min, max, step, val, label, on) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: on });
  const keepIn = range(0, 1, 0.25, keep, 'Keep share', () => { keep = Number(keepIn.value); draw(); });
  const addIn = range(-1, 2, 0.25, add, 'Decoder adds', () => { add = Number(addIn.value); draw(); });
  const keepLab = h('span'), addLab = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: read the past, predict the future'),
    h('p', { class: 'sub' }, 'The encoder (cyan) reads the readings one by one. The decoder (violet) starts from the encoder’s summary and predicts. Tap a reading to change it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance(), 'go'), play, btn('Reset', () => { stop(); t = 0; draw(); })),
        h('div', { class: 'sim-row' }, h('label', { class: 'sim-note', style: { margin: 0 } }, keepLab, ' ', keepIn), h('label', { class: 'sim-note', style: { margin: 0 } }, addLab, ' ', addIn)),
        h('div', { class: 'sim-row' },
          btn('Predict 1 more', () => { H = Math.min(3, H + 1); draw(); }), btn('Predict 1 fewer', () => { H = Math.max(1, H - 1); t = Math.min(t, 3 + H); draw(); }),
          btn('New data', () => { stop(); x = x.map(() => rnd(0, 5)); t = 0; draw(); }),
          btn('Lesson example', () => { stop(); x = EX.slice(); keep = 0.5; add = 1; H = 2; t = 0; keepIn.value = keep; addIn.value = add; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const isEx = () => x.join() === EX.join();
  const enc = () => { const st = [0]; x.forEach((v, i) => st.push(keep * st[i] + v)); return st; };
  const dec = summary => { const p = []; let v = summary; for (let i = 0; i < H; i++) { v += add; p.push(v); } return p; };
  const r3 = v => fmt(Math.round(v * 1000) / 1000);
  const chal = challenges(ch, [
    { text: 'Step until both predictions appear. How close are they to the real temperatures?', check: st => st.ex && st.keep === 0.5 && st.add === 1 && st.t >= 5,
      why: '23.25 and 24.25 degrees: each is 0.25 above the real 23 and 24.' },
    { text: 'Change the decoder’s add number so the first prediction is exactly 23 degrees.', check: st => st.ex && st.keep === 0.5 && st.t >= 4 && Math.abs(st.p0 - 3) < 1e-9,
      why: 'Adding 0.75 to 2.25 gives 3, and 3 + 20 = 23 degrees.' },
    { text: 'Set the keep share to 0 and step through the encoder. What summary does it pass on?', check: st => st.keep === 0 && st.t >= 3,
      why: 'With a keep share of 0, the encoder forgets the past and its summary is only the last reading.' },
  ]);

  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); if (t >= 3 + H) t = 0; play.textContent = 'Pause'; timer = setInterval(advance, 900); }
  function advance() { if (t < 3 + H) t++; if (t >= 3 + H) stop(); draw(); }

  const T = (xx, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x: xx, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const st = enc(), p = dec(st[3]), k = [], N = 3 + H, gap = Math.min(80, 400 / (N - 1)), X = i => 240 - gap * (N - 1) / 2 + i * gap, HY = 130;
    for (let i = 0; i < N - 1; i++) {
      const on = t >= i + 2, col = i < 3 ? (i < 2 ? C.cyan : C.green) : C.violet;
      k.push(s('line', { x1: X(i) + 22, y1: HY, x2: X(i + 1) - 22, y2: HY, stroke: on ? col : C.line, 'stroke-width': on ? 3 : 1.5 }));
    }
    x.forEach((v, i) => {
      const on = t >= i + 1;
      k.push(s('line', { x1: X(i), y1: 196, x2: X(i), y2: HY + 24, stroke: on ? C.cyan : C.line, 'stroke-width': 2 }));
      const c = s('circle', { cx: X(i), cy: 214, r: 18, fill: C.card, stroke: C.amber, 'stroke-width': 2, cursor: 'pointer' });
      c.addEventListener('click', () => { x[i] = (x[i] + 1) % 6; t = 0; stop(); draw(); });
      k.push(c, T(X(i), 220, v, C.ink, 16, 'middle', 700), T(X(i), 256, TIMES[i], C.muted, 14));
      k.push(s('circle', { cx: X(i), cy: HY, r: 22, fill: C.card, stroke: C.cyan, 'stroke-width': 2.5, 'stroke-opacity': on ? 1 : 0.4 }), T(X(i), HY + 6, on ? r3(st[i + 1]) : '', C.ink, 15, 'middle', 700));
    });
    p.forEach((v, j) => {
      const i = 3 + j, on = t >= i + 1, real = isEx() && j < 2 ? REAL[j] : null;
      k.push(s('circle', { cx: X(i), cy: HY, r: 22, fill: C.card, stroke: C.violet, 'stroke-width': 2.5, 'stroke-opacity': on ? 1 : 0.4 }), T(X(i), HY + 6, on ? r3(v) : '', C.ink, 15, 'middle', 700),
        T(X(i), 214, TIMES[i], C.muted, 14));
      if (on) k.push(T(X(i), 62, `${r3(v + 20)}°`, C.violet, 15, 'middle', 700));
      if (on && real != null) k.push(T(X(i), 86, `real ${real + 20}°`, C.green, 14));
    });
    k.push(T((X(0) + X(2)) / 2, 288, 'ENCODER', C.cyan, 14, 'middle', 700), T((X(3) + X(N - 1)) / 2, 288, 'DECODER', C.violet, 14, 'middle', 700),
      T((X(0) + X(2)) / 2, 30, 'readings − 20 enter below', C.muted, 14));
    svg.replaceChildren(...k);
    counter.textContent = `Step ${t} of ${N}`;
    keepLab.textContent = `Keep share ${fmt(keep)}`; addLab.textContent = `Decoder adds ${fmt(add)}`;
    const lines = ['encoder: state = ' + fmt(keep) + ' × old + reading', 'decoder: next = previous + ' + fmt(add), ''];
    if (t === 0) lines.push('press Step to read 9:00');
    else if (t <= 3) lines.push(`read ${x[t - 1]}: ${fmt(keep)} × ${r3(st[t - 1])} + ${x[t - 1]} = ${r3(st[t])}`, [`state now ${r3(st[t])}`, C.cyan]);
    else { const j = t - 4, prev = j ? p[j - 1] : st[3]; lines.push(`predict: ${r3(prev)} + ${fmt(add)} = ${r3(p[j])}`, [`${TIMES[t - 1]}: ${r3(p[j])} + 20 = ${r3(p[j] + 20)}°`, C.violet]); }
    if (t >= 3) lines.push('', [`summary passed on: ${r3(st[3])}`, C.green]);
    fbox(box, lines);
    note.textContent = t > 4 ? 'The decoder starts each step from its own last prediction, so an early error is carried forward.' : 'The encoder’s last state is a one-number summary of all the readings.';
    chal.update({ ex: isEx(), keep, add, t, p0: p[0] });
  }
  draw();
  return stop;
}
