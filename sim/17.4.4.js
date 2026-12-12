// 17.4.4 Try it: a GRU update gate mixes the old state and the candidate state, one reading at a time.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const EX_C = [1, 2, 1], EX_Z = [1, 1, 0.5];
  let cand = EX_C.slice(), gate = EX_Z.slice(), t = 0, sel = 2, timer = null;

  const svg = s('svg', { viewBox: '0 0 480 400', role: 'img', 'aria-label': 'GRU cell and state over time' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Reading 0 of 3', C.green);
  const play = btn('Play', () => toggle());
  const zIn = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: 0.5, 'aria-label': 'Update gate', oninput: () => { gate[sel] = Number(zIn.value); draw(); } });
  const zLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const speed = h('input', { type: 'range', min: 1, max: 4, step: 1, value: 2, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: choose what the GRU keeps'),
    h('p', { class: 'sub' }, 'Each reading brings a candidate state. The update gate chooses the candidate’s share; the old state keeps the rest. Tap a reading in the chart to change its gate.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀', () => { sel = (sel + cand.length - 1) % cand.length; draw(); }), btn('▶', () => { sel = (sel + 1) % cand.length; draw(); }), zLab, zIn),
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance(), 'go'), play, btn('Reset', () => { stop(); t = 0; draw(); }), h('label', { class: 'sim-note', style: { margin: 0 } }, 'Speed ', speed)),
        h('div', { class: 'sim-row' },
          btn('New data', () => { stop(); const n = rnd(4, 6); cand = Array.from({ length: n }, () => rnd(0, 5)); gate = cand.map(() => [0.25, 0.5, 0.75, 1][rnd(0, 3)]); t = 0; sel = 0; draw(); }),
          btn('Lesson example', () => { stop(); cand = EX_C.slice(); gate = EX_Z.slice(); t = 0; sel = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const isEx = () => cand.join() === EX_C.join();
  const states = () => { const st = [0]; cand.forEach((c, i) => st.push((1 - gate[i]) * st[i] + gate[i] * c)); return st; };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const chal = challenges(ch, [
    { text: 'Set the gate for reading 3 to 0, then step to the end. What is the final state?', check: st => st.ex && st.end && st.z[2] === 0,
      why: 'A gate of 0 keeps all of the old state, 2, and takes none of the new candidate.' },
    { text: 'Set every gate to 0. Predict the final state, then press Play.', check: st => st.end && st.z.every(z => z === 0),
      why: 'With every gate at 0 nothing new ever enters, so the state stays at its start, 0.' },
    { text: 'With the lesson readings, make the final state exactly 1.75.', check: st => st.ex && st.end && near(st.last, 1.75),
      why: 'With gates 1, 1 and 0.25: 2 × 0.75 + 1 × 0.25 = 1.5 + 0.25 = 1.75.' },
  ]);

  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); if (t >= cand.length) t = 0; play.textContent = 'Pause'; timer = setInterval(advance, 1200 / Number(speed.value)); draw(); }
  function advance() { if (t < cand.length) t++; if (t >= cand.length) stop(); draw(); }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function node(x, y, r, val, col, label, k) {
    k.push(s('circle', { cx: x, cy: y, r, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 6, val, C.ink, 17, 'middle', 700), T(x, y + r + 20, label, C.muted, 14));
  }
  function draw() {
    const n = cand.length, st = states(), k = [];
    const f = Math.max(1, t);             // the step shown in the cell
    const z = gate[f - 1], old = st[f - 1], c = cand[f - 1], nw = t ? fmt(Math.round(st[f] * 1000) / 1000) : '?';
    // GRU cell (network picture)
    k.push(s('line', { x1: 112, y1: 50, x2: 350, y2: 95, stroke: C.cyan, 'stroke-width': 1.5 + 8 * (1 - z), 'stroke-opacity': 0.85 }),
      s('line', { x1: 112, y1: 140, x2: 350, y2: 95, stroke: C.pink, 'stroke-width': 1.5 + 8 * z, 'stroke-opacity': 0.85 }),
      T(230, 52, `share ${fmt(Math.round((1 - z) * 100) / 100)}`, C.cyan, 15, 'middle', 700), T(230, 150, `share ${fmt(z)}`, C.pink, 15, 'middle', 700));
    node(90, 50, 24, fmt(Math.round(old * 1000) / 1000), C.cyan, '', k);
    node(90, 140, 24, c, C.pink, '', k);
    k.push(T(90, 18, 'old state', C.muted, 14), T(90, 186, 'candidate', C.muted, 14));
    k.push(s('rect', { x: 196, y: 82, width: 68, height: 28, rx: 14, fill: C.bg, stroke: C.amber, 'stroke-width': 2 }), T(230, 101, `z = ${fmt(z)}`, C.amber, 14, 'middle', 700));
    node(380, 95, 30, nw, C.green, 'new state', k);
    k.push(T(380, 40, `reading ${f}`, C.muted, 14));
    // state over time chart
    const L = 50, R = 450, TOP = 220, BOT = 340, mx = Math.max(3, ...cand);
    const X = i => L + (R - L) * i / n, Y = v => BOT - (BOT - TOP) * v / mx;
    for (let g = 0; g <= mx; g++) k.push(s('line', { x1: L, x2: R, y1: Y(g), y2: Y(g), stroke: C.line }), T(L - 10, Y(g) + 5, g, C.muted, 14, 'end'));
    for (let i = 1; i <= n; i++) {
      const hit = s('rect', { x: X(i) - 26, y: TOP - 14, width: 52, height: 186, rx: 8, fill: i - 1 === sel ? '#ffffff' : 'transparent', 'fill-opacity': 0.06, cursor: 'pointer' });
      hit.addEventListener('click', () => { sel = i - 1; draw(); });
      k.push(hit, s('circle', { cx: X(i), cy: Y(cand[i - 1]), r: 6, fill: C.pink, 'fill-opacity': i <= t ? 1 : 0.35, 'pointer-events': 'none' }),
        T(X(i), 362, `r${i}`, i - 1 === sel ? C.amber : C.muted, 14), T(X(i), 386, `z=${fmt(gate[i - 1])}`, i - 1 === sel ? C.amber : C.muted, 14));
    }
    k.push(T(X(0), 362, 'start', C.muted, 14));
    const pts = st.slice(0, t + 1).map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    if (t) k.push(s('polyline', { points: pts, fill: 'none', stroke: C.cyan, 'stroke-width': 3, 'pointer-events': 'none' }));
    st.slice(0, t + 1).forEach((v, i) => k.push(s('circle', { cx: X(i), cy: Y(v), r: 5, fill: C.cyan, 'pointer-events': 'none' })));
    k.push(T(L, 206, 'State (cyan) and candidate (pink) by reading', C.muted, 14, 'start'));
    svg.replaceChildren(...k);
    counter.textContent = `Reading ${t} of ${n}`;
    zIn.value = gate[sel]; zLab.textContent = `Gate for reading ${sel + 1}: ${fmt(gate[sel])}`;
    const r3 = v => fmt(Math.round(v * 1000) / 1000);
    fbox(box, ['new = old × (1 − z)', '      + candidate × z', '',
      t ? `reading ${t}: ${r3(old)} × ${fmt(Math.round((1 - z) * 100) / 100)} + ${c} × ${fmt(z)}` : 'press Step to read the first number',
      t ? [`         = ${r3(old * (1 - z))} + ${r3(c * z)} = ${r3(st[t])}`, C.green] : '', '',
      [`states: ${st.slice(0, t + 1).map(r3).join(' → ')}`, C.cyan]]);
    note.textContent = z === 1 ? 'Gate 1: the old state is replaced completely.' : z === 0 ? 'Gate 0: the new reading is ignored; the old state is kept.' : 'The new state mixes old and new information.';
    chal.update({ ex: isEx(), end: t === n, z: gate.slice(), last: st[n] });
  }
  draw();
  return stop;
}
