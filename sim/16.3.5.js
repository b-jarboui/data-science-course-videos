// 16.3.5 Try it: concept drift. Four similar North parcels on two days; tap to mark late or on time.
// Then simulate many days of four parcels to see how often a big change happens by chance alone.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const MON = [1, 0, 0, 0], DAY = [1, 1, 1, 0];
  let rows = [MON.slice(), DAY.slice()], chance = 25, hist = [0, 0, 0, 0, 0], days = 0, simChance = -1;

  const svg = s('svg', { viewBox: '0 0 480 190', role: 'img', 'aria-label': 'Late and on-time parcels on two days' });
  const sim = s('svg', { viewBox: '0 0 480 210', role: 'img', 'aria-label': 'Simulated days' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const range = h('input', { type: 'range', min: 5, max: 95, step: 5, value: chance, 'aria-label': 'Chance of a parcel arriving late',
    oninput: () => { chance = +range.value; hist = [0, 0, 0, 0, 0]; days = 0; draw(); } });
  const rangeOut = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: concept drift'),
    h('p', { class: 'sub' }, 'Four North parcels on a dry day, with the same loading conditions and rules on both days, so they look the same to the model. Tap a block to mark it late (red) or on time (green).'),
    h('div', { class: 'sim-grid' },
      h('div', {},
        h('div', { class: 'sim-card' }, svg,
          h('div', { class: 'sim-row' },
            btn('Start again', () => { rows = [MON.slice(), DAY.slice()]; draw(); }))),
        h('div', { class: 'sim-card' },
          h('div', { class: 'sim-note', style: { marginTop: 0 } }, 'Small groups and chance: if nothing changed, how often do 3 or 4 of 4 parcels arrive late anyway?'),
          sim,
          h('div', { class: 'sim-row' }, h('label', {}, 'Chance of a parcel arriving late ', range), rangeOut),
          h('div', { class: 'sim-row' },
            btn('Run 100 days', () => runDays(100), 'go'), btn('Run 1 day', () => runDays(1)),
            btn('Clear days', () => { hist = [0, 0, 0, 0, 0]; days = 0; draw(); })))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const late = r => r.reduce((a, b) => a + b, 0);
  const chal = challenges(ch, [
    { text: 'Tap blocks so that all four parcels arrive late on the later day.', check: st => st.l1 === 4,
      why: '4 ÷ 4 × 100 = 100%. With Monday at 25%, that is 75 percentage points more.' },
    { text: 'Make the change exactly 0 percentage points.', check: st => st.change === 0,
      why: 'Same share of late parcels on both days: no sign of drift in these groups.' },
    { text: 'Keep the chance of arriving late at 25% and run at least 100 days. Do 3 or 4 late parcels ever happen?',
      check: st => st.simChance === 25 && st.days >= 100,
      why: 'It can happen even when nothing changed: expect about 5 days in 100, though your run may differ. Four parcels give very little information.' },
    { text: 'Now set the chance of arriving late to 75% and run 100 days. What is the most common result?',
      check: st => st.simChance === 75 && st.days >= 100,
      why: 'Three late of four is now the most likely result (your 100 days may differ a little): when the relationship really changes, the high results keep coming.' },
  ]);

  function runDays(n) {
    for (let d = 0; d < n; d++) {
      let c = 0; for (let i = 0; i < 4; i++) if (Math.random() * 100 < chance) c++;
      hist[c]++;
    }
    days += n; simChance = chance; draw();
  }

  const T = (x, y, t, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  svg.addEventListener('click', e => {
    const t = e.target.closest('[data-k]'); if (!t) return;
    const [r, i] = t.dataset.k.split(',').map(Number);
    rows[r][i] = 1 - rows[r][i]; draw();
  });
  const NAMES = ['Nell', 'Oak', 'Pine', 'Reed'];

  function draw() {
    const k = [];
    ['Monday', 'Later day'].forEach((lab, r) => {
      const y = 36 + r * 82, row = rows[r];
      k.push(T(20, y + 30, lab, C.ink, 16, 'start', 700));
      row.forEach((v, i) => {
        const x = 130 + i * 62;
        k.push(s('g', { 'data-k': `${r},${i}`, style: 'cursor:pointer' },
          s('rect', { x, y, width: 56, height: 46, rx: 6, fill: v ? '#ef4444' : '#22c55e', 'fill-opacity': .85 }),
          T(x + 28, y + 29, r === 0 ? NAMES[i] : `P${i + 1}`, '#0b1020', 15, 'middle', 700)));
      });
      k.push(T(460, y + 30, `${late(row) * 25}%`, C.amber, 17, 'end', 700));
    });
    k.push(T(240, 180, 'Each block = 25% of its group', C.muted, 14));
    svg.replaceChildren(...k);

    // histogram of late parcels per simulated day
    const m = Math.max(1, ...hist), q = [];
    hist.forEach((c, i) => {
      const x = 40 + i * 86, bh = 130 * c / m;
      q.push(s('rect', { x, y: 160 - bh, width: 66, height: bh, rx: 3, fill: i >= 3 ? C.pink : C.cyan, 'fill-opacity': .85 }),
        T(x + 33, 182, `${i} late`, C.muted, 14), T(x + 33, 152 - bh, c, C.ink, 14));
    });
    q.push(s('line', { x1: 30, x2: 460, y1: 160, y2: 160, stroke: C.line }), T(240, 204, `${days} simulated days of 4 parcels`, C.muted, 14));
    sim.replaceChildren(...q);
    rangeOut.textContent = `${chance}%`;

    const p0 = late(rows[0]) * 25, p1 = late(rows[1]) * 25, change = p1 - p0, big = hist[3] + hist[4];
    fbox(box, ['Late % = late parcels ÷ total × 100',
      `Monday    = ${late(rows[0])} ÷ 4 × 100 = ${p0}%`,
      `Later day = ${late(rows[1])} ÷ 4 × 100 = ${p1}%`,
      [`Change = ${p1} − ${p0} = ${change > 0 ? '+' : ''}${change} percentage points`, C.amber],
      days ? [`By chance: ${big} of ${days} days had 3 or 4 late`, C.pink] : 'Run some days to see what chance alone does.']);
    note.textContent = 'In the video, road repairs the model cannot see raise the chance of arriving late. A difference in two small groups alone does not prove concept drift: check whether it lasts over many similar parcels.';
    chal.update({ l1: late(rows[1]), change, days, simChance });
  }
  draw();
}
