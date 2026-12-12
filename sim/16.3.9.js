// 16.3.9 Try it: data minimization. A parcel table feeds a model that reads only route and loading wait.
// Remove or keep columns; the model score must stay the same while personal columns go.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const COLS = [
    { key: 'route', head: 'Route', used: true, personal: false },
    { key: 'wait', head: 'Wait', used: true, personal: false },
    { key: 'phone', head: 'Phone', used: false, personal: true },
  ];
  const START = [
    { p: 'Nell', route: 'North', wait: 2, phone: '555-0142' },
    { p: 'Oak', route: 'South', wait: 4, phone: '555-0178' },
    { p: 'Pine', route: 'North', wait: 6, phone: '555-0115' },
  ];
  let rows = START.map(r => ({ ...r })), kept = [true, true, true], triedWait = false;
  // score = 30% for North (50% for South) + 5 points per minute of loading wait
  const score = r => (r.route === 'North' ? 30 : 50) + 5 * r.wait;

  const svg = s('svg', { viewBox: '0 0 480 330', role: 'img', 'aria-label': 'Parcel table and model' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const toggles = h('div', { class: 'sim-row' });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: data minimization'),
    h('p', { class: 'sub' }, 'The model reads only the planned route and the loading wait. Remove or keep each column and watch the model’s scores.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, toggles,
        h('div', { class: 'sim-row' },
          btn('New parcels (random)', () => {
            rows = rows.map(r => ({ ...r, route: rnd(0, 1) ? 'North' : 'South', wait: rnd(1, 8),
              phone: `555-01${rnd(10, 99)}` })); draw();
          }, 'go'),
          btn('Start again', () => { rows = START.map(r => ({ ...r })); kept = [true, true, true]; triedWait = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Remove the phone number column. Does Nell’s score change?', check: st => !st.kept[2],
      why: 'No: the model never reads the phone number, so Nell still gets 40%.' },
    { text: 'Remove the loading wait. What happens to the model?', check: st => st.triedWait,
      why: 'The model needs the loading wait, so it cannot score. Keep the columns the task uses.' },
    { text: 'Keep only the columns the model needs.', check: st => st.kept.join() === 'true,true,false',
      why: '3 − 1 = 2 columns remain, the scores are unchanged, and no personal information is left in this table.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);

  function draw() {
    if (!kept[1]) triedWait = true;
    const k = [], X = [85, 205, 335], canScore = kept[0] && kept[1];
    k.push(T(14, 30, 'Parcel', C.muted, 15, 'start', 700));
    COLS.forEach((c, j) => {
      const col = !kept[j] ? C.line : c.personal ? C.pink : C.cyan;
      k.push(T(X[j] + 45, 30, c.head, col, 15, 'middle', 700));
      if (!kept[j]) k.push(T(X[j] + 45, 100, 'removed', C.muted, 14));
    });
    rows.forEach((r, i) => {
      const y = 62 + i * 36;
      k.push(s('line', { x1: 10, x2: 470, y1: y - 22, y2: y - 22, stroke: C.line }), T(14, y, r.p, C.ink, 15, 'start'));
      COLS.forEach((c, j) => { if (kept[j]) k.push(T(X[j] + 45, y, c.key === 'wait' ? `${r.wait} min` : r[c.key], C.ink, 15)); });
    });
    // arrows from used columns to the model
    const my = 230;
    COLS.forEach((c, j) => {
      if (c.used) k.push(s('line', { x1: X[j] + 45, y1: 160, x2: 240, y2: my - 30, stroke: kept[j] ? C.cyan : C.pink,
        'stroke-width': 2.5, 'stroke-dasharray': kept[j] ? null : '6 5' }));
    });
    k.push(s('rect', { x: 140, y: my - 30, width: 200, height: 60, rx: 12, fill: C.bg, stroke: canScore ? C.cyan : C.pink, 'stroke-width': 2 }),
      T(240, my - 6, 'Model', C.ink, 16, 'middle', 700),
      T(240, my + 17, canScore ? 'reads route + wait' : 'missing input!', canScore ? C.muted : C.pink, 14));
    k.push(T(240, 300, canScore ? rows.map(r => `${r.p} ${score(r)}%`).join(' · ') : 'No scores: the model needs route and wait', canScore ? C.amber : C.pink, 15, 'middle', 700));
    k.push(T(240, 322, 'The phone number is personal information', C.muted, 14));
    svg.replaceChildren(...k);

    toggles.replaceChildren(...COLS.map((c, j) => btn(`${kept[j] ? 'Remove' : 'Keep'} ${c.head.toLowerCase()}`, () => { kept[j] = !kept[j]; draw(); }, kept[j] ? '' : 'ghost')));
    const removed = kept.filter(x => !x).length, n = rows[0];
    fbox(box, ['Remaining = original − removed', [`Columns: 3 − ${removed} = ${3 - removed}`, C.amber],
      `Score = ${n.route === 'North' ? '30 (North)' : '50 (South)'} + 5 × ${n.wait} min`,
      [canScore ? `${n.p}: ${score(n)}%` : `${n.p}: cannot score`, canScore ? C.cyan : C.pink]]);
    note.textContent = 'The delivery team still keeps phone numbers in a separate contact list that only people with permission can use.';
    chal.update({ kept: kept.slice(), triedWait });
  }
  draw();
}
