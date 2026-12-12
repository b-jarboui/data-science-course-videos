// 12.2.7 Try it: feature interactions. Mileage per year = mileage ÷ age (age 0 counts as 1).
// Two bikes; the learner sets age and mileage, the 100-km blocks are shared equally into one box per year.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const PRESETS = { '45': [[1, 3000], [6, 3000]], '67': [[4, 4000], [1, 4000]], new: [[0, 600], [3, 6000]] };
  let bikes = PRESETS['45'].map(([age, km]) => ({ age, km })), names = ['Bike 4', 'Bike 5'];

  const svg = s('svg', { viewBox: '0 0 700 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const labels = [], sliders = [];
  const ctl = i => {
    const la = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '9rem' } }), lk = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '9rem' } });
    const sa = h('input', { type: 'range', min: 0, max: 10, value: bikes[i].age, oninput: e => { bikes[i].age = +e.target.value; draw(); } });
    const sk = h('input', { type: 'range', min: 0, max: 6000, step: 100, value: bikes[i].km, oninput: e => { bikes[i].km = +e.target.value; draw(); } });
    labels[i] = [la, lk]; sliders[i] = [sa, sk];
    return [h('div', { class: 'sim-row', style: { alignItems: 'center' } }, la, sa), h('div', { class: 'sim-row', style: { alignItems: 'center' } }, lk, sk)];
  };
  const setBikes = (pairs, nm) => { bikes = pairs.map(([age, km]) => ({ age, km })); names = nm; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: mileage per year'),
    h('p', { class: 'sub' }, 'Each block is 100 km. The blocks of each bike are shared equally into one box per year of age, which gives an average per year, not the exact distance of each year. Change the age and the mileage and watch the boxes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, ...ctl(0), ...ctl(1),
        h('div', { class: 'sim-row' },
          btn('Bikes 4 and 5', () => setBikes(PRESETS['45'], ['Bike 4', 'Bike 5'])),
          btn('Bikes 6 and 7', () => setBikes(PRESETS['67'], ['Bike 6', 'Bike 7'])),
          btn('Two new bikes', () => setBikes(PRESETS.new, ['Falcon', 'New bike'])),
          btn('New data (random)', () => setBikes([0, 1].map(() => [rnd(0, 10), rnd(1, 60) * 100]), ['Bike A', 'Bike B'])))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const years = b => Math.max(b.age, 1);
  const per = b => b.km / years(b);
  const res = b => { const v = per(b), r = Math.round(v * 100) / 100; return `${Math.abs(v - r) < 1e-9 ? '=' : '≈'} ${r.toLocaleString('en-US')}`; };
  const chal = challenges(ch, [
    { text: 'Give the top bike an age of 6 and a mileage of 3,000 km.',
      check: st => st.b[0].age === 6 && st.b[0].km === 3000, why: '30 blocks shared into 6 boxes: 5 blocks each, so 500 km per year.' },
    { text: 'Give both bikes the same mileage, but make the top bike’s mileage per year 4 times the bottom bike’s.',
      check: st => st.b[0].km === st.b[1].km && st.b[0].km > 0 && years(st.b[1]) === 4 * years(st.b[0]),
      why: 'Same mileage, but the bottom bike shares it over 4 times as many years. Mileage alone could not show this.' },
    { text: 'Set the age of a bike to 0, with some mileage. What does the rule do?',
      check: st => st.b.some(b => b.age === 0 && b.km > 0),
      why: 'We cannot share into zero boxes, so an age of 0 is treated as 1 year: the whole mileage goes in one box.' },
    { text: 'Make the bottom bike travel exactly 2,000 km per year, with a mileage that is not 2,000 km.',
      check: st => per(st.b[1]) === 2000 && st.b[1].km !== 2000,
      why: 'For example 6,000 km ÷ 3 years = 2,000 km per year. Different pairs can give the same new feature.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1, PH = 175, VH = 2 * PH + 10;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const COLS = [C.cyan, C.violet];
  const n1000 = x => x.toLocaleString('en-US');

  function panel(b, i, k) {
    const y0 = 5 + i * PH, n = years(b), gap = 6, X0 = 10, W = VW - 20, col = COLS[i];
    const bw = Math.min(130, (W - (n - 1) * gap) / n), BH = 100;
    const bmin = (W - 9 * gap) / 10, bl = Math.min(9, (bmin - 6) / 5, (BH - 6) / 12);
    k.push(s('text', { x: X0, y: y0 + 18, fill: col, 'font-size': 16 * F, 'font-weight': 700, 'font-family': 'Segoe UI, Arial' },
      `${names[i]}: ${b.age} yr, ${n1000(b.km)} km`));
    const blocks = b.km / 100 / n, by = y0 + 30;
    for (let j = 0; j < n; j++) {
      const x = X0 + j * (bw + gap);
      k.push(s('rect', { x, y: by, width: bw, height: BH, rx: 6, fill: C.bg, stroke: b.age === 0 ? C.amber : C.line, 'stroke-width': 2 }));
      const ix = x + (bw - 5 * bl) / 2;
      for (let q = 0; q < Math.ceil(blocks - 1e-9); q++) {
        const part = Math.min(1, blocks - q), r = Math.floor(q / 5), c = q % 5;
        k.push(s('rect', { x: ix + c * bl + 0.5, y: by + BH - 3 - (r + 1) * bl + 0.5, width: Math.max(0.6, part * (bl - 1)), height: bl - 1, fill: col, 'fill-opacity': .85 }));
      }
    }
    k.push(s('text', { x: X0, y: by + BH + 26, fill: C.amber, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' },
      `${n1000(b.km)} ÷ ${n} ${res(b)} km per year`));
  }

  function draw() {
    const k = [];
    bikes.forEach((b, i) => panel(b, i, k));
    svg.replaceChildren(...k);
    bikes.forEach((b, i) => {
      labels[i][0].textContent = `${names[i]} age: ${b.age} yr`;
      labels[i][1].textContent = `${names[i]} mileage: ${n1000(b.km)} km`;
      sliders[i][0].value = b.age; sliders[i][1].value = b.km;
    });
    fbox(box, ['mileage per year = mileage ÷ age', ...bikes.map((b, i) =>
      [`${names[i]}: ${b.km} ÷ ${years(b)} ${res(b)}`, COLS[i]]),
      [`rule: age 0 counts as 1 year`, bikes.some(b => b.age === 0) ? C.amber : C.muted]]);
    const same = bikes[0].km === bikes[1].km;
    note.textContent = bikes.some(b => b.age === 0) ? 'Age 0: there are no boxes to share into, so we use one box. It is a useful estimate, not the exact yearly mileage.'
      : same && per(bikes[0]) !== per(bikes[1]) ? 'Same mileage, different mileage per year: the new feature shows how heavily each bike was used.'
      : 'The model gets age, mileage and mileage per year as three separate features.';
    chal.update({ b: bikes.map(b => ({ ...b })) });
  }
  draw();
  return () => {};
}
