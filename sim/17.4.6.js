// 17.4.6 Try it: decoder with its own predictions vs teacher forcing (real previous reading).
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const EX_P = [1, 2, 1], EX_F = [3, 4];
  let past = EX_P.slice(), fut = EX_F.slice(), add = 1, mode = 'own', t = 0, timer = null, ran = {}, newDay = false;

  const svg = s('svg', { viewBox: '0 0 480 340', role: 'img', 'aria-label': 'Decoder steps with real answers' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Step 0 of 2', C.green), play = btn('Play', () => toggle());
  const modeBtn = btn('', () => { mode = mode === 'own' ? 'teacher' : 'own'; stop(); t = 0; draw(); }, 'go');
  const addIn = h('input', { type: 'range', min: -1, max: 2, step: 0.25, value: 1, 'aria-label': 'Decoder adds', oninput: () => { add = Number(addIn.value); ran = {}; draw(); } });
  const addLab = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: teacher forcing'),
    h('p', { class: 'sub' }, 'The encoder reads three past readings and passes on a summary (2.25 in the lesson). The decoder adds a number at each step. Switch between using its own prediction and the real previous reading.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, modeBtn),
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance()), play, btn('Reset', () => { stop(); t = 0; draw(); })),
        h('div', { class: 'sim-row' }, h('label', { class: 'sim-note', style: { margin: 0 } }, addLab, ' ', addIn)),
        h('div', { class: 'sim-row' },
          btn('New day', () => { stop(); past = past.map(() => rnd(0, 5)); fut = fut.map(() => rnd(0, 6)); t = 0; ran = {}; newDay = true; draw(); }),
          btn('Lesson example', () => { stop(); past = EX_P.slice(); fut = EX_F.slice(); add = 1; addIn.value = 1; t = 0; ran = {}; newDay = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const summary = () => past.reduce((st, v) => 0.5 * st + v, 0);
  const preds = m => { const s0 = summary(), p1 = s0 + add; return [p1, (m === 'own' ? p1 : fut[0]) + add]; };
  const isEx = () => past.join() === EX_P.join() && fut.join() === EX_F.join();
  const r3 = v => fmt(Math.round(v * 1000) / 1000);
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + r3(Math.abs(v));
  const chal = challenges(ch, [
    { text: 'Switch to teacher forcing and step through both predictions.', check: st => st.ex && st.add === 1 && st.mode === 'teacher' && st.t === 2,
      why: 'The second step starts from the real reading 3, and 3 + 1 = 4: no error is carried forward.' },
    { text: 'Using its own predictions, change the add number so the first prediction is exactly right.', check: st => st.ex && st.mode === 'own' && st.t >= 1 && Math.abs(st.p[0] - 3) < 1e-9,
      why: 'Adding 0.75 gives 3, but then 3.75 for the second step: one fixed rule cannot fit every step.' },
    { text: 'Press New day, then run both methods to the end and compare their errors.', check: st => st.newDay && st.ran.own && st.ran.teacher,
      why: 'Teacher forcing never carries the first error into the second step. But tomorrow there is no real answer, so we must also test with own predictions.' },
  ]);

  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); if (t >= 2) t = 0; play.textContent = 'Pause'; timer = setInterval(advance, 1100); }
  function advance() { if (t < 2) t++; if (t >= 2) { ran[mode] = true; stop(); } draw(); }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const s0 = summary(), p = preds(mode), k = [], Y = 150, XS = [70, 230, 390], tf = mode === 'teacher';
    // real answers on top
    fut.forEach((v, j) => k.push(s('rect', { x: XS[j + 1] - 44, y: 34, width: 88, height: 32, rx: 8, fill: C.bg, stroke: C.amber, 'stroke-width': 2 }), T(XS[j + 1], 56, `real ${v}`, C.amber, 15, 'middle', 700)));
    k.push(T(70, 56, 'answers:', C.muted, 14));
    // arrows into each decoder step
    k.push(s('line', { x1: 96, y1: Y, x2: 202, y2: Y, stroke: t >= 1 ? C.green : C.line, 'stroke-width': 3 }));
    const ownOn = !tf && t >= 2;
    k.push(s('line', { x1: 256, y1: Y, x2: 362, y2: Y, stroke: ownOn ? C.violet : C.line, 'stroke-width': 3, 'stroke-dasharray': tf ? '6 6' : null }));
    if (tf) k.push(s('path', { d: `M ${XS[1] + 44} 60 C 330 80, 350 110, ${XS[2] - 18} ${Y - 20}`, fill: 'none', stroke: t >= 2 ? C.amber : C.line, 'stroke-width': 3 }));
    k.push(T(310, Y + 26, tf ? 'not used' : 'own prediction', tf ? C.muted : C.violet, 14), tf ? T(372, 100, `real ${fut[0]}`, C.amber, 14, 'end') : '');
    // circles
    k.push(s('circle', { cx: 70, cy: Y, r: 26, fill: C.card, stroke: C.green, 'stroke-width': 2.5 }), T(70, Y + 6, r3(s0), C.ink, 16, 'middle', 700), T(70, Y + 48, 'summary', C.muted, 14));
    p.forEach((v, j) => {
      const on = t > j, x = XS[j + 1], err = v - fut[j];
      k.push(s('circle', { cx: x, cy: Y, r: 26, fill: C.card, stroke: C.violet, 'stroke-width': 2.5, 'stroke-opacity': on ? 1 : 0.4 }), T(x, Y + 6, on ? r3(v) : '?', C.ink, 16, 'middle', 700),
        T(x, Y + 48, `step ${j + 1}`, C.muted, 14));
      if (on) k.push(T(x, Y + 74, `error ${sg(err)}`, Math.abs(err) < 1e-9 ? C.green : C.pink, 15, 'middle', 700));
    });
    // comparison of the two methods (shown after each has been run)
    const row = (m, y, name) => {
      if (!ran[m]) return T(30, y, `${name}: run it to see`, C.muted, 14, 'start');
      const q = preds(m), e = q.map((v, j) => Math.abs(v - fut[j]));
      return T(30, y, `${name}: ${r3(q[0])}, ${r3(q[1])}   errors ${r3(e[0])}, ${r3(e[1])}`, m === 'own' ? C.violet : C.amber, 14, 'start');
    };
    k.push(row('own', 296, 'Own predictions'), row('teacher', 322, 'Teacher forcing'));
    svg.replaceChildren(...k);
    modeBtn.textContent = tf ? 'Method: teacher forcing (tap to switch)' : 'Method: own predictions (tap to switch)';
    counter.textContent = `Step ${t} of 2`; addLab.textContent = `Decoder adds ${fmt(add)}`;
    const lines = [`summary = ${r3(s0)}`, `step 1: ${r3(s0)} + ${fmt(add)} = ${t >= 1 ? r3(p[0]) : '?'}`];
    lines.push(tf ? `step 2: real ${fut[0]} + ${fmt(add)} = ${t >= 2 ? r3(p[1]) : '?'}` : `step 2: ${t >= 1 ? r3(p[0]) : 'step 1'} + ${fmt(add)} = ${t >= 2 ? r3(p[1]) : '?'}`);
    if (t >= 1) lines.push('', [`errors: ${p.slice(0, t).map((v, j) => sg(v - fut[j])).join(', ')}`, C.pink]);
    fbox(box, lines);
    note.textContent = tf ? 'Training with teacher forcing: the real previous answer goes into the next step. The first error is still kept to learn from.' : 'Own predictions: a wrong first prediction is passed into the second step.';
    chal.update({ ex: isEx(), add, mode, t, p, newDay, ran: { ...ran } });
  }
  draw();
  return stop;
}
