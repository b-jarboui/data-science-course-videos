// 12.1.8 Try it: group splits.
// Twenty renewal cards from six customers. A chance split puts the same name on both sides (pink links);
// a group split moves all of one customer's cards together. The learner builds a group split and scores
// the hours rule on customers it never saw.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const START = [['Ali', 0, 20], ['Ali', 1, 18], ['Ali', 2, 22], ['Ali', 3, 19], ['Ali', 4, 21], ['Ali', 5, 20],
    ['Bea', 0, 12], ['Bea', 1, 6], ['Bea', 2, 2, 1], ['Chen', 0, 15], ['Chen', 1, 10], ['Chen', 2, 7],
    ['Chen', 3, 3, 1], ['Farah', 1, 1, 1], ['Dina', 2, 3], ['Dina', 3, 9], ['Dina', 4, 14], ['Dina', 5, 16],
    ['Eli', 4, 11], ['Eli', 5, 6, 1]];
  const NAMES = ['Ali', 'Bea', 'Chen', 'Dina', 'Eli', 'Farah'];
  const TEST0 = [4, 7, 12, 17, 19];
  const fresh = () => START.map(([name, m, hours, left = 0]) => ({ name, m, hours, left: !!left }));
  let data = fresh(), test = new Set(TEST0), mode = 'chance', groups = new Set(), lesson = true, msg = '';

  const svg = s('svg', { viewBox: '0 0 700 460' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nameBtns = {};
  for (const n of NAMES) nameBtns[n] = btn(n, () => toggle(n));
  function toggle(n) {
    if (mode !== 'group') { mode = 'group'; groups = new Set(); }
    const g = new Set(groups); g.has(n) ? g.delete(n) : g.add(n);
    const t = new Set(data.map((r, i) => g.has(r.name) ? i : -1).filter(i => i >= 0));
    if (t.size > 10) msg = `Moving ${n} would put more than 10 cards in the test box. Keep most cards for learning.`;
    else { groups = g; test = t; msg = ''; }
    draw();
  }
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: keep each customer on one side'),
    h('p', { class: 'sub' }, 'Pink = cancelled, cyan = stayed. A pink line links a test card to a training card with the same name. Tap a name to move all of that customer’s cards into the test box.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.values(nameBtns)),
        h('div', { class: 'sim-row' },
          btn('Pick 5 cards by chance', () => {
            const idx = data.map((_, i) => i);
            for (let i = idx.length - 1; i > 0; i--) { const j = rnd(0, i); [idx[i], idx[j]] = [idx[j], idx[i]]; }
            test = new Set(idx.slice(0, 5)); mode = 'chance'; lesson = false; groups = new Set(); msg = ''; draw();
          }),
          btn('New data (random)', () => { data = makeRandom(); test = new Set(); mode = 'group'; groups = new Set(); lesson = false; msg = ''; draw(); }),
          btn('Start again', () => { data = fresh(); test = new Set(TEST0); mode = 'chance'; groups = new Set(); lesson = true; msg = ''; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'The first test links all 5 cards to training. Make the lesson’s group split: move Chen and Farah into the test box.',
      check: q => q.mode === 'group' && q.g === 'Chen,Farah', why: '5 cards from 2 customers, no links. The hours rule gets all 5 right on customers new to it.' },
    { text: 'Make a different group split with at least 3 customers in the test box.',
      check: q => q.mode === 'group' && q.nGroups >= 3 && q.g !== 'Chen,Farah', why: 'Still no links: each name sits on one side. Notice how the score changes with other customers.' },
    { text: 'Press “Pick 5 cards by chance” a few times. Does the same name end up on both sides?',
      check: q => q.mode === 'chance' && !q.lesson && q.linked > 0, why: 'Almost always. Choosing cards by chance splits people; only moving whole groups keeps customers unseen.' },
  ]);

  function makeRandom() {
    const d = [];
    for (const n of NAMES) {
      const base = rnd(1, 22), k = n === 'Farah' ? rnd(1, 2) : rnd(2, 5);
      for (let j = 0; j < k && d.length < 20; j++) {
        const hours = Math.max(0, base + rnd(-5, 5)), p = hours < 5 ? 0.6 : hours < 10 ? 0.25 : 0.05;
        d.push({ name: n, m: j, hours, left: Math.random() < p });
      }
    }
    return d;
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 640 : 460;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const TR = NARROW ? [4, 26, 392, 330, 4] : [4, 26, 420, 430, 4];
  const TE = NARROW ? [4, 400, 392, 236, 4] : [470, 26, 226, 430, 2];

  function layout([x, y, w, hh, cols], ids) {
    const rows = Math.max(1, Math.ceil(ids.length / cols)), cw = w / cols, chh = Math.min(hh / rows, 84), pos = {};
    ids.forEach((d, j) => { pos[d] = [x + (j % cols) * cw + 3, y + Math.floor(j / cols) * chh + 3, cw - 6, chh - 6]; });
    return pos;
  }
  function draw() {
    const k = [], tr = data.map((_, i) => i).filter(i => !test.has(i)), te = [...test].sort((a, b) => a - b);
    const P = { ...layout(TR, tr), ...layout(TE, te) };
    const trNames = new Set(tr.map(i => data[i].name));
    k.push(s('text', { x: TR[0] + 2, y: TR[1] - 9, fill: C.cyan, 'font-size': 14, 'font-weight': 700 }, `TRAINING (${tr.length} cards)`),
      s('text', { x: TE[0] + 2, y: TE[1] - 9, fill: C.amber, 'font-size': 14, 'font-weight': 700 }, `TEST BOX (${te.length} cards)`));
    let linked = 0;
    te.forEach(i => {
      const same = tr.filter(j => data[j].name === data[i].name);
      if (same.length) linked++;
      const [x, y, w, hh] = P[i];
      same.forEach(j => {
        const [a, b, c, d] = P[j];
        k.push(NARROW ? s('line', { x1: x + w / 2, y1: y, x2: a + c / 2, y2: b + d, stroke: C.pink, 'stroke-opacity': .55, 'stroke-width': 2 })
          : s('line', { x1: x, y1: y + hh / 2, x2: a + c, y2: b + d / 2, stroke: C.pink, 'stroke-opacity': .55, 'stroke-width': 2 }));
      });
    });
    data.forEach((r, i) => {
      const [x, y, w, hh] = P[i], inTest = test.has(i), ink = r.left ? C.pink : C.cyan, g = r.hours < 5, ok = g === r.left;
      k.push(s('rect', { x, y, width: w, height: hh, rx: 7, fill: C.card, stroke: ink, 'stroke-width': 2 }),
        s('text', { x: x + 7, y: y + 18, fill: ink, 'font-size': 13, 'font-weight': 700 }, r.name),
        s('text', { x: x + 7, y: y + 36, fill: C.ink, 'font-size': 13, 'font-family': 'Consolas' }, `${MON[r.m]} · ${r.hours} h`));
      if (inTest && hh >= 54) k.push(s('text', { x: x + 7, y: y + 54, fill: ok ? C.green : C.amber, 'font-size': 13, 'font-family': 'Consolas' }, `${g ? 'cancel' : 'stay'} ${ok ? '✓' : '✗'}`));
    });
    svg.replaceChildren(...k);

    const right = te.filter(i => (data[i].hours < 5) === data[i].left).length;
    const teNames = [...new Set(te.map(i => data[i].name))];
    const both = teNames.filter(n => trNames.has(n));
    const lines = [`rule: fewer than 5 hours → cancel`,
      [`test: ${te.length ? `${right} of ${te.length} right` : 'empty'}`, C.amber],
      `customers in test: ${teNames.length ? teNames.join(', ') : 'none'}`,
      [`names on both sides: ${both.length ? both.join(', ') : 'none'}`, both.length ? C.pink : C.green],
      [`test cards linked to training: ${linked}`, linked ? C.pink : C.green]];
    fbox(box, lines);
    note.textContent = msg || (both.length ? 'Some customers are on both sides, so the rule may already know them. This does not test new customers.'
      : te.length ? 'Group split: every name is on one side only. The test checks customers the rule never saw.'
        : 'Tap a name to move that customer’s cards into the test box.');
    for (const n of NAMES) nameBtns[n].className = 'sim-btn ' + (mode === 'group' && groups.has(n) ? 'go' : '');
    chal.update({ mode, lesson, linked, g: [...groups].sort().join(), nGroups: groups.size });
  }
  draw();
  return () => {};
}
