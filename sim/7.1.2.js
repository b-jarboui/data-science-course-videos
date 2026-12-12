// 7.1.2 Try it: the test statistic z.
// The learner moves the batch mean and picks the number of bottles. The app shows the departure in grams,
// the standard-error ruler (4 / √n) and z = departure ÷ standard error, with its sign.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const SD = 4, NS = [4, 16, 25, 64, 100];
  const SE = n => SD / Math.sqrt(n);   // 2, 1, 0.8, 0.5, 0.4 grams: all exact
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const r1 = x => Math.round(x * 10) / 10;
  const fz = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const fs = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  let n = 16, mean = 500, res = [];

  const svg = s('svg', { viewBox: '0 0 700 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 495, max: 505, step: 0.1, value: 500, 'aria-label': 'Batch mean in grams',
    style: { flex: '1 1 12rem' }, oninput: () => { mean = r1(+slider.value); draw(); } });
  const sLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const nBtns = NS.map(v => { const b = btn(`${v} bottles`, () => { n = v; newRes(); draw(); }); b.dataset.n = v; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: measure the departure with a ruler'),
    h('p', { class: 'sub' }, 'Each dot is one bottle. Move the batch mean and change how many bottles you weigh. The ruler step is one standard error: 4 g ÷ √(number of bottles). z counts the steps from 500.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Batch mean'), slider, sLabel),
        h('div', { class: 'sim-row' }, ...nBtns),
        h('div', { class: 'sim-row' },
          btn('New batch (random)', () => { newRes(); mean = r1(Math.max(495, Math.min(505, 500 + randn() * SE(n)))); draw(); }, 'go'),
          btn('Start again', () => { n = 16; mean = 500; newRes(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const zOf = () => Math.round((mean - 500) / SE(n) * 1e6) / 1e6;
  const chal = challenges(ch, [
    { text: 'Rebuild the lesson: 16 bottles, then move the batch mean to 502 g. What is z?', check: x => x.n === 16 && x.mean === 502,
      why: 'Departure 2 g, ruler step 4 ÷ √16 = 1 g, so z = 2 ÷ 1 = +2.' },
    { text: 'With 16 bottles, make z equal −1.5.', check: x => x.n === 16 && x.z === -1.5,
      why: 'A batch mean of 498.5 g is 1.5 g below: 1.5 standard errors below the target, so the sign is minus.' },
    { text: 'Keep the departure at +2 g and pick the number of bottles that makes z = 4.', check: x => x.mean === 502 && x.n === 64,
      why: '√64 = 8, so the step is 4 ÷ 8 = 0.5 g. The same 2 g is now 4 steps: a finer ruler.' },
    { text: 'Find a batch less than 1 g from the target that still has z of at least 2 (either sign).', check: x => Math.abs(x.mean - 500) < 1 && Math.abs(x.z) >= 2,
      why: 'With 100 bottles the step is 0.4 g, so 0.8 g is already 2 steps. Never compare raw grams across sample sizes.' },
  ]);

  function newRes() {
    // bottle wobble around the batch mean, re-centred so the dots average exactly the batch mean
    res = Array.from({ length: n }, () => randn() * SD);
    const m = res.reduce((a, b) => a + b, 0) / n; res = res.map(v => v - m);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.3 : 1;
  const X0 = 22, X1 = VW - 22, G0 = 488, G1 = 512, DY = 120, RY = 250;
  svg.setAttribute('viewBox', `0 0 ${VW} 360`);
  const gx = g => X0 + (Math.max(G0, Math.min(G1, g)) - G0) / (G1 - G0) * (X1 - X0);

  function draw() {
    nBtns.forEach(b => { b.className = 'sim-btn ' + (+b.dataset.n === n ? 'go' : ''); });
    const se = SE(n), z = zOf(), dep = r1(mean - 500), k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    // bottles: dot strip (stacked in 0.5 g bins)
    const seen = {}, rr = n > 30 ? 3.5 : 5;
    res.forEach(v => {
      const g = Math.max(G0 + .2, Math.min(G1 - .2, mean + v)), b = Math.round(g * 2);
      seen[b] = (seen[b] || 0) + 1;
      k.push(s('circle', { cx: gx(g), cy: DY - (seen[b] - 1) * rr * 2.1, r: rr, fill: C.cyan, 'fill-opacity': .7 }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: DY + 10, y2: DY + 10, stroke: C.muted, 'stroke-width': 2 }));
    for (let g = 488; g <= 512; g += NARROW ? 6 : 4) k.push(s('text', { x: gx(g), y: DY + 30 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, String(g)));
    // ruler in standard-error steps
    k.push(s('line', { x1: X0, x2: X1, y1: RY, y2: RY, stroke: C.muted, 'stroke-width': 2 }));
    const maxK = Math.floor(12 / se + 1e-9), every = Math.max(1, Math.round((NARROW ? 4 : 2) / se));
    for (let j = -maxK; j <= maxK; j++) {
      const g = 500 + j * se;
      k.push(s('line', { x1: gx(g), x2: gx(g), y1: RY - 7, y2: RY + 7, stroke: C.violet, 'stroke-width': j % every ? 1 : 2 }));
      if (j % every === 0) k.push(s('text', { x: gx(g), y: RY + 26 * F, fill: C.violet, 'font-size': 13 * F, ...mono }, j > 0 ? `+${j}` : j < 0 ? `−${-j}` : '0'));
    }
    k.push(s('text', { x: (X0 + X1) / 2, y: RY + 50 * F, fill: C.violet, 'font-size': 13 * F, 'text-anchor': 'middle' }, `ruler: 1 step = 1 standard error = ${+se.toFixed(2)} g`));
    // target, batch mean, departure arrow
    k.push(s('line', { x1: gx(500), x2: gx(500), y1: 32, y2: RY, stroke: C.amber, 'stroke-width': 3 }),
      s('text', { x: gx(500), y: 24, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700, ...mono }, 'target 500 g'),
      s('line', { x1: gx(mean), x2: gx(mean), y1: DY + 12, y2: RY, stroke: C.green, 'stroke-width': 3 }));
    if (Math.abs(mean - 500) > 0.05) {
      const ay = RY - 22, dir = mean > 500 ? 1 : -1;
      k.push(s('line', { x1: gx(500), x2: gx(mean) - dir * 6, y1: ay, y2: ay, stroke: C.green, 'stroke-width': 2.5 }),
        s('path', { d: `M${gx(mean)},${ay} l${-dir * 10},-6 l0,12 Z`, fill: C.green }));
    }
    const lx = Math.max(X0 + 70 * F, Math.min(X1 - 70 * F, gx(mean)));
    k.push(s('text', { x: lx, y: RY - 36, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, ...mono }, `z = ${fz(z)}`));
    svg.replaceChildren(...k);

    fbox(box, [
      `${n} bottles, spread 4 g`,
      `batch mean = ${mean.toFixed(1)} g`,
      [`departure = ${mean.toFixed(1)} − 500 = ${fs(dep)} g`, C.green],
      [`standard error = 4 ÷ √${n} = 4 ÷ ${Math.sqrt(n)} = ${+se.toFixed(2)} g`, C.violet],
      [`z = ${fs(dep)} ÷ ${+se.toFixed(2)} = ${fz(z)}`, C.amber],
      z === 0 ? 'z = 0: right on the target' : `${Math.abs(z).toFixed(2)} standard errors ${z > 0 ? 'above' : 'below'} the target`,
    ]);
    note.textContent = Math.abs(z) < 1 ? 'A z near zero is ordinary: batch means wobble this much all the time.'
      : Math.abs(z) < 2 ? 'Somewhat far, but batch means from a fine machine often land this far out.'
      : 'Far from zero: a perfect machine rarely gives a batch mean this many standard errors away.';
    sLabel.textContent = `${mean.toFixed(1)} g`;
    slider.value = mean;
    chal.update({ n, mean, z });
  }
  newRes();
  draw();
}
