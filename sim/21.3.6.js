// 21.3.6 Try it: multimodal grounding. Label each claim of the guide's answer against the map and the notice.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const S = 'Supported', X = 'Contradicted', U = 'Unsupported';
  const BANK = [
    [['From the main gate, walk north.', S], ['From the main gate, walk south.', X], ['From the main gate, walk east.', X]],
    [['Walk straight for about 150 metres.', S], ['Walk straight for about 300 metres.', X], ['Walk straight for about 50 metres.', X]],
    [['The cafeteria is on your right.', X], ['The cafeteria is on your left.', S]],
    [['The library is straight ahead.', S], ['The library is on your left.', X]],
    [['Enter by the front door.', X], ['Enter by the east side door.', S]],
  ];
  const EXTRA = [['The library opens at eight.', U], ['The walk takes about two minutes.', U], ['The library has a quiet room.', U]];
  let pick = [0, 0, 0, 0, 0], extra = -1, labels = [], random = false;

  const map = s('svg', { viewBox: '0 0 380 330', role: 'img', 'aria-label': 'Campus map and the photo of the notice' });
  const list = h('div'), box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: check each claim against the map and the notice'),
    h('p', { class: 'sub' }, 'Give each claim one label. Supported: a source shows it. Contradicted: a source shows the opposite. Unsupported: no source says anything about it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, map, list,
        h('div', { class: 'sim-row' }, btn('Add a claim the sources do not cover', addExtra), btn('Remove that claim', () => { extra = -1; reset(); })),
        h('div', { class: 'sim-row' }, btn('New answer', newAnswer), btn('The guide’s answer', () => { pick = [0, 0, 0, 0, 0]; extra = -1; random = false; reset(); }), btn('Clear my labels', reset)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box), h('div', { class: 'sim-card' }, ch)))));

  const claims = () => [...pick.map((p, i) => BANK[i][p]), ...(extra >= 0 ? [EXTRA[extra]] : [])];
  const allRight = () => claims().every((c, i) => labels[i] === c[1]);
  const chal = challenges(ch, [
    { text: 'Label all five claims of the guide’s answer correctly.',
      check: st => st.lessonAnswer && st.right, why: 'Three are supported and two are contradicted (cafeteria side and the closed front door): 3 ÷ 5 = 60%.' },
    { text: 'Add the claim “The library opens at eight” and label every claim correctly.',
      check: st => st.extra === 0 && st.right, why: 'Neither the map nor the notice gives opening hours, so it is unsupported, not false. The share drops to 3 ÷ 6 = 50%.' },
    { text: 'Change the wording of claims until the grounded share is 100%, with every claim labelled.',
      check: st => st.right && st.share === 1, why: 'Walk north, about 150 metres, cafeteria on your left, library ahead, east side door: every claim is tied to a source.' },
    { text: 'Press “New answer” and label every claim correctly.',
      check: st => st.random && st.right, why: 'Each claim is checked on its own, so one wrong line can be found and fixed.' },
  ]);

  function reset() { labels = []; draw(); }
  function addExtra() { extra = (extra + 1) % EXTRA.length; reset(); }
  function newAnswer() {
    pick = BANK.map(o => Math.floor(Math.random() * o.length));
    extra = Math.random() < 0.5 ? Math.floor(Math.random() * EXTRA.length) : -1;
    random = true; reset();
  }

  const T = (x, y, t, fill = C.ink, size = 13, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  function drawMap() {
    const k = [], X0 = 10, Y0 = 50, Q = 60;
    k.push(s('rect', { x: X0, y: Y0, width: 4 * Q, height: 4 * Q, fill: '#121c38', stroke: C.line }));
    for (let i = 1; i < 4; i++) k.push(s('line', { x1: X0 + i * Q, x2: X0 + i * Q, y1: Y0, y2: Y0 + 4 * Q, stroke: C.line }), s('line', { x1: X0, x2: X0 + 4 * Q, y1: Y0 + i * Q, y2: Y0 + i * Q, stroke: C.line }));
    k.push(s('rect', { x: X0 + Q + 3, y: Y0 + 3 * Q + 3, width: Q - 6, height: Q - 6, rx: 6, fill: '#3b2a12', stroke: C.amber }), T(X0 + 1.5 * Q, Y0 + 3.5 * Q - 4, 'Cafe-', C.amber), T(X0 + 1.5 * Q, Y0 + 3.5 * Q + 12, 'teria', C.amber));
    const gx = X0 + 2.5 * Q, gy = Y0 + 4 * Q, door = gy - 1.5 * Q;
    k.push(s('rect', { x: gx - 36, y: door - 66, width: 72, height: 66, rx: 4, fill: '#1d2b55', stroke: C.cyan, 'stroke-width': 2 }), T(gx, door - 36, 'Library', C.cyan, 13, 'middle', 700),
      s('rect', { x: gx - 9, y: door - 4, width: 18, height: 6, fill: C.pink }), T(gx + 22, door + 16, 'front door', C.pink, 13, 'start'),
      s('rect', { x: gx + 33, y: door - 42, width: 6, height: 16, fill: C.green }), T(gx + 44, door - 50, 'east', C.green, 13, 'start'), T(gx + 44, door - 35, 'side', C.green, 13, 'start'), T(gx + 44, door - 20, 'door', C.green, 13, 'start'));
    k.push(s('line', { x1: gx, y1: gy, x2: gx, y2: door + 3, stroke: '#facc15', 'stroke-width': 6, 'stroke-linecap': 'round' }),
      s('rect', { x: gx - 26, y: gy - 6, width: 52, height: 12, rx: 3, fill: C.ink }), T(gx, gy + 22, 'Main gate', C.ink, 13, 'middle', 700));
    k.push(s('path', { d: `M28,40 L36,18 L44,40 L36,34 Z`, fill: C.ink }), T(36, 14, 'N', C.ink, 13, 'middle', 700), T(56, 34, '1 square = 100 m', C.muted, 13, 'start'));
    // the photo of the notice
    k.push(s('rect', { x: 262, y: 70, width: 112, height: 150, rx: 6, fill: '#f8f1d8', stroke: C.amber, 'stroke-width': 2, transform: 'rotate(2 318 145)' }));
    ['NOTICE', 'Front door', 'closed for', 'repairs.', 'Please use', 'the east', 'side door.'].forEach((t, i) =>
      k.push(T(318, 96 + i * 18, t, '#1b1b1b', 13, 'middle', i === 0 ? 700 : 400)));
    k.push(T(318, 240, 'photo on the', C.muted, 13), T(318, 256, 'library door', C.muted, 13));
    map.replaceChildren(...k);
  }
  function drawList() {
    list.replaceChildren(...claims().map((c, i) => {
      const lab = labels[i], mark = labels.length === claims().length && claims().every((_, j) => labels[j]) ? (lab === c[1] ? ' ✓' : ' ✗') : '';
      const L = v => { const b = btn(v, () => { labels[i] = v; draw(); }); if (lab === v) b.className = 'sim-btn go'; return b; };
      return h('div', { class: 'sim-card', style: { marginTop: '.7rem', padding: '.6rem' } },
        h('div', { style: { fontWeight: 650, color: mark === ' ✗' ? C.pink : mark ? C.green : C.ink } }, `${i + 1}. ${c[0]}${mark}`),
        h('div', { class: 'sim-row', style: { marginTop: '.4rem' } }, L(S), L(X), L(U),
          i < 5 ? btn('Change wording', () => { pick[i] = (pick[i] + 1) % BANK[i].length; random = false; reset(); }, 'ghost') : null));
    }));
  }
  function draw() {
    drawMap(); drawList();
    const cl = claims(), n = cl.length, done = cl.every((_, i) => labels[i]);
    const count = v => cl.filter((_, i) => labels[i] === v).length, sup = count(S);
    const lines = [`Claims: ${n} · labelled: ${cl.filter((_, i) => labels[i]).length}`,
      [`Supported: ${sup}`, C.green], [`Contradicted: ${count(X)}`, C.pink], [`Unsupported: ${count(U)}`, C.amber],
      [`Grounded share = ${sup} ÷ ${n} = ${String(+(sup / n).toFixed(3))} = ${String(+(100 * sup / n).toFixed(1))}%`, C.cyan]];
    if (done) lines.push(allRight() ? ['All labels match the sources.', C.green] : ['Some labels are not right yet (✗). Look at the map and the notice again.', C.pink]);
    fbox(box, lines);
    note.textContent = 'Facing north from the gate, your right hand points to the right side of the map. Unsupported does not mean false: check it somewhere else.';
    chal.update({ lessonAnswer: pick.every(p => p === 0) && extra < 0, right: done && allRight(), extra, random, share: done && allRight() ? sup / n : 0 });
  }
  draw();
}
