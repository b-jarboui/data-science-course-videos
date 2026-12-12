// 12.2.5 Try it: missingness indicators.
// Ten bikes, two with a blank mileage. The learner fills blanks with 0 or with the training mean,
// adds a 0/1 indicator column, taps cards to make more blanks, and compares mean prices of the two groups.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const BN = { F: 'Falcon', R: 'Ridge', S: 'Swift' };
  const START = [['F', 1000, 700], ['R', 2000, 400], ['S', 3000, 300], ['F', 3000, 500], ['R', 3000, 200],
    ['S', 4000, 200], ['F', 4000, 600], ['R', 4000, 300], ['R', null, 150], ['S', null, 150]];
  const fresh = () => START.map(([b, km, price]) => ({ brand: BN[b], km: km ?? 5000, price, blank: km == null }));
  let bikes = fresh(), fill = 'none', ind = false, random = false;

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const fillBtns = {
    none: btn('Leave blank', () => { fill = 'none'; draw(); }),
    zero: btn('Fill with 0', () => { fill = 'zero'; draw(); }),
    mean: btn('Fill with the mean', () => { fill = 'mean'; draw(); }),
  };
  const indBtn = btn('Add the indicator column', () => { ind = !ind; draw(); });
  const r2 = x => Math.round(x * 100) / 100;
  const comma = x => Math.round(x).toLocaleString('en-US');
  const nice = x => r2(x).toLocaleString('en-US', { maximumFractionDigits: 2 });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: keep a record of the blank'),
    h('p', { class: 'sub' }, 'Each card is a sold bike with its mileage and price. Choose how to fill the blanks. Tap a card to make its mileage blank (or known again).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.values(fillBtns)),
        h('div', { class: 'sim-row' }, indBtn,
          btn('New data (random)', () => {
            bikes = Array.from({ length: 10 }, () => ({ brand: BN['FRS'[rnd(0, 2)]], km: rnd(1, 12) * 500, price: rnd(4, 14) * 50, blank: false }));
            const nb = rnd(1, 3);
            for (let j = 0; j < nb; j++) { const b = bikes[9 - j]; b.blank = true; b.price = rnd(2, 6) * 50; }
            random = true; draw();
          }),
          btn('Start again', () => { bikes = fresh(); random = false; fill = 'none'; ind = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press “Fill with 0”. What does that tell the model about bikes 9 and 10?',
      check: q => q.fill === 'zero', why: 'That they never travelled at all. We do not know that, so missing must not mean zero.' },
    { text: 'Press “Fill with the mean” with the indicator off. How many cards now show 3,000 km?',
      check: q => q.fill === 'mean' && !q.ind && q.start, why: 'Five: bikes 3, 4, 5, 9 and 10. We can no longer see which sellers left the mileage blank.' },
    { text: 'Turn on the indicator column while the blanks are filled with the mean.',
      check: q => q.fill === 'mean' && q.ind, why: 'Bikes 9 and 10 get 1, the others 0. The fill is the same, but the record of the blank is kept.' },
    { text: 'Tap bike 1 to make its mileage blank too. Does the fill value change?',
      check: q => q.fill === 'mean' && !q.random && q.blanks === '0,8,9', why: 'Yes: the mean is now learned from the 7 known mileages, 23,000 ÷ 7 ≈ 3,285.71 km.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, COLS = NARROW ? 2 : 5, RH = NARROW ? 66 : 96, F = NARROW ? 1 : 1;
  const GY = 10 + RH * (10 / COLS), VH = GY + 120;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const cw = (VW - 8) / COLS;
  const pos = i => [4 + (i % COLS) * cw + 3, 6 + Math.floor(i / COLS) * RH + 3, cw - 6, RH - 6];
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e);
    bikes.forEach((b, i) => { const [x, y, w, hh] = pos(i); if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + hh) { if (!b.blank && bikes.filter(x => !x.blank).length <= 1) return; b.blank = !b.blank; draw(); } });
  });

  function draw() {
    const known = bikes.filter(b => !b.blank), miss = bikes.filter(b => b.blank);
    const mkm = known.length ? known.reduce((p, b) => p + b.km, 0) / known.length : 0;
    const k = [], fs = 14;
    bikes.forEach((b, i) => {
      const [x, y, w, hh] = pos(i);
      let txt = `${comma(b.km)} km`, col = C.ink;
      if (b.blank) { if (fill === 'none') { txt = 'blank'; col = C.violet; } else if (fill === 'zero') { txt = '0 km'; col = C.pink; } else { txt = `${nice(mkm)} km`; col = C.amber; } }
      k.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: C.card, stroke: b.blank ? C.violet : '#3a4a72', 'stroke-width': 2, 'stroke-dasharray': b.blank ? '6 4' : null }));
      if (NARROW) {
        k.push(s('text', { x: x + 8, y: y + 20, fill: C.muted, 'font-size': 13 }, `${i + 1} · ${b.brand}`),
          s('text', { x: x + w - 8, y: y + 20, fill: C.green, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, `$${b.price}`),
          s('text', { x: x + 8, y: y + 44, fill: col, 'font-size': fs, 'font-family': 'Consolas' }, txt));
        if (ind) k.push(s('text', { x: x + w - 8, y: y + 44, fill: b.blank ? C.violet : C.muted, 'font-size': fs, 'font-weight': 700, 'text-anchor': 'end', 'font-family': 'Consolas' }, `ind ${b.blank ? 1 : 0}`));
      } else {
        k.push(s('text', { x: x + 8, y: y + 20, fill: C.muted, 'font-size': 13 }, `bike ${i + 1} · ${b.brand}`),
          s('text', { x: x + 8, y: y + 42, fill: C.green, 'font-size': fs, 'font-family': 'Consolas' }, `$${b.price}`),
          s('text', { x: x + 8, y: y + 64, fill: col, 'font-size': fs, 'font-family': 'Consolas' }, txt));
        if (ind) k.push(s('text', { x: x + 8, y: y + 84, fill: b.blank ? C.violet : C.muted, 'font-size': fs, 'font-weight': 700, 'font-family': 'Consolas' }, `missing = ${b.blank ? 1 : 0}`));
      }
    });
    // mean price of the two groups
    const mp = a => a.length ? a.reduce((p, b) => p + b.price, 0) / a.length : 0;
    const groups = [['mileage known', mp(known), C.cyan, known.length], ['mileage missing', mp(miss), C.violet, miss.length]];
    const mx = Math.max(1, ...groups.map(g => g[1])), BX = NARROW ? 150 : 200, BW = VW - BX - 70;
    k.push(s('text', { x: 8, y: GY + 18, fill: C.muted, 'font-size': 14 }, 'Mean sale price:'));
    groups.forEach(([lab, v, col, n], j) => {
      const y = GY + 34 + j * 40;
      k.push(s('text', { x: 8, y: y + 18, fill: col, 'font-size': 14 }, `${lab} (${n})`),
        s('rect', { x: BX, y, width: Math.max(2, BW * v / mx), height: 26, rx: 4, fill: col, 'fill-opacity': .75 }),
        s('text', { x: BX + Math.max(2, BW * v / mx) + 8, y: y + 19, fill: C.ink, 'font-size': 14, 'font-family': 'Consolas' }, n ? `$${fmt(r2(v))}` : '—'));
    });
    svg.replaceChildren(...k);

    const sumKm = known.reduce((p, b) => p + b.km, 0);
    const lines = [`known mileages: ${known.length}, total ${comma(sumKm)} km`,
      [`mean = ${comma(sumKm)} ÷ ${known.length} = ${nice(mkm)} km`, C.amber],
      fill === 'none' ? ['blanks: not filled yet', C.violet] : fill === 'zero' ? ['blanks filled with 0 km', C.pink] : [`blanks filled with ${nice(mkm)} km`, C.amber],
      [ind ? 'indicator = 1 if missing, else 0' : 'indicator: off', ind ? C.violet : C.muted],
      [`mean price: known $${fmt(r2(mp(known)))}, missing ${miss.length ? '$' + fmt(r2(mp(miss))) : '—'}`, C.green]];
    fbox(box, lines);
    note.textContent = fill === 'mean' && !ind ? 'Filled cards look just like real ones now. Which sellers left the mileage blank?'
      : ind ? 'The indicator keeps the record. A lower price for blanks does not prove the blank causes it: age may explain it.'
        : 'Missing does not mean zero. Fill the blank, but keep a record that it was missing.';
    for (const [m, b] of Object.entries(fillBtns)) b.className = 'sim-btn ' + (m === fill ? 'go' : '');
    indBtn.className = 'sim-btn ' + (ind ? 'go' : '');
    indBtn.textContent = ind ? 'Indicator column: on' : 'Add the indicator column';
    const start = !random && bikes.every((b, i) => b.blank === (START[i][1] == null));
    chal.update({ fill, ind, start, random, blanks: bikes.map((b, i) => b.blank ? i : -1).filter(i => i >= 0).join() });
  }
  draw();
  return () => {};
}
