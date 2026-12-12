// 16.3.4 Try it: covariate shift. Two rows of eight parcels (North or South).
// Tap a block to switch its planned route; the app measures the South share and the change.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = [0, 0, 0, 0, 1, 1, 1, 1], DAY = [0, 0, 1, 1, 1, 1, 1, 1];
  const NAMES = ['Nell', 'Oak', 'Pine', 'Reed', 'Sage', 'Teal', 'Vale', 'Wren'];
  let rows = [MON.slice(), DAY.slice()], newDays = 0, answer = '';

  const svg = s('svg', { viewBox: '0 0 480 250', role: 'img', 'aria-label': 'Two rows of parcels' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const said = h('div', { class: 'sim-note' });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: covariate shift'),
    h('p', { class: 'sub' }, 'Each block is one parcel: N goes North, S goes South. Tap a block to change its planned route and watch the South share.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New later day (random)', () => { rows[1] = rows[1].map(() => rnd(0, 1)); newDays++; draw(); }, 'go'),
          btn('New Monday (random)', () => { rows[0] = rows[0].map(() => rnd(0, 1)); draw(); }),
          btn('Start again', () => { rows = [MON.slice(), DAY.slice()]; newDays = 0; answer = ''; said.textContent = ''; draw(); })),
        h('div', { class: 'sim-row' },
          h('span', { class: 'sim-note', style: { margin: 0 } }, 'Does a big change prove the model makes more mistakes?'),
          btn('Yes', () => { answer = 'yes'; said.textContent = 'Not yet: the mix changed, but only real delivery results can show mistakes.'; draw(); }),
          btn('No', () => { answer = 'no'; said.textContent = 'Right: the input mix changed. Only actual delivery results can show mistakes.'; draw(); })),
        said),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const south = r => r.reduce((a, b) => a + b, 0);
  const pct = r => south(r) / 8 * 100;
  const chal = challenges(ch, [
    { text: 'Tap blocks so that every parcel on the later day goes South.', check: st => st.p1 === 100,
      why: '8 ÷ 8 × 100 = 100%. With Monday at 50%, the change is 100 − 50 = 50 percentage points.' },
    { text: 'Change the later day so there is no shift at all (0 percentage points).', check: st => st.change === 0,
      why: 'The same South share on both days means the input mix did not change.' },
    { text: 'Make the share of South parcels fall by 50 percentage points.', check: st => st.change === -50,
      why: 'For example 75% → 25%: the new share minus the old share is −50 points.' },
    { text: 'Answer the question under the picture: does a change in the mix prove more mistakes?', check: st => st.answer === 'no',
      why: 'Covariate shift is about the inputs only. You need delivery results to check the predictions.' },
  ]);

  const T = (x, y, t, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const X0 = 20, BW = 55;
  svg.addEventListener('click', e => {
    const t = e.target.closest('[data-k]'); if (!t) return;
    const [r, i] = t.dataset.k.split(',').map(Number);
    rows[r][i] = 1 - rows[r][i]; draw();
  });

  function draw() {
    const k = [];
    ['Monday', 'Later day'].forEach((lab, r) => {
      const y = 40 + r * 110, row = rows[r];
      k.push(T(X0, y - 12, lab, C.ink, 16, 'start', 700), T(460, y - 12, `South ${pct(row)}%`, C.amber, 16, 'end', 700));
      row.forEach((v, i) => {
        const x = X0 + i * BW;
        const g = s('g', { 'data-k': `${r},${i}`, style: 'cursor:pointer' },
          s('rect', { x: x + 2, y, width: BW - 4, height: 50, rx: 6, fill: v ? C.pink : C.cyan, 'fill-opacity': .85 }),
          T(x + BW / 2, y + 31, v ? 'S' : 'N', '#06202a', 18, 'middle', 700));
        k.push(g);
        if (r === 0 && NAMES[i]) k.push(T(x + BW / 2, y + 70, NAMES[i], C.muted, 14));
        if (i % 2 === 1 && i < 7) k.push(s('line', { x1: x + BW, x2: x + BW, y1: y - 4, y2: y + 54, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
      });
    });
    k.push(T(240, 244, 'Dashed lines split each row into quarters of 25%', C.muted, 14));
    svg.replaceChildren(...k);
    const p0 = pct(rows[0]), p1 = pct(rows[1]), change = p1 - p0;
    fbox(box, ['South % = South parcels ÷ total × 100',
      `Monday    = ${south(rows[0])} ÷ 8 × 100 = ${p0}%`,
      `Later day = ${south(rows[1])} ÷ 8 × 100 = ${p1}%`,
      [`Change = ${p1} − ${p0} = ${change > 0 ? '+' : ''}${change} percentage points`, C.amber]]);
    note.textContent = change === 0 ? 'Same mix on both days: no covariate shift.'
      : `The input mix changed by ${Math.abs(change)} percentage points. No delivery result was needed to see it, but it does not prove the model makes more mistakes.`;
    chal.update({ p1, change, answer, newDays });
  }
  draw();
}
