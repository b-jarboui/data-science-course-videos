// 12.2.4 Try it: target encoding.
// Eight training bikes (brand + price). The learner compares the plain brand mean (which uses the bike's
// own price) with out-of-fold encoding (fold A learns from fold B and back), edits prices and brands,
// and looks up the number for a new bike, with the fallback for a brand never seen.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const BR = ['Falcon', 'Ridge', 'Swift'], BC = { Falcon: C.cyan, Ridge: C.amber, Swift: C.pink, Comet: C.violet };
  const START = [['Falcon', 700], ['Ridge', 400], ['Swift', 300], ['Falcon', 500], ['Ridge', 200], ['Swift', 200], ['Falcon', 600], ['Ridge', 300]];
  const fresh = () => START.map(([brand, price]) => ({ brand, price }));
  let bikes = fresh(), sel = 0, mode = 'plain', newBrand = 'Falcon', random = false;

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const modeBtns = { plain: btn('Plain brand mean', () => { mode = 'plain'; draw(); }), oof: btn('Out-of-fold', () => { mode = 'oof'; draw(); }) };
  const newBtns = {};
  for (const b of [...BR, 'Comet']) newBtns[b] = btn(`New ${b}`, () => { newBrand = b; draw(); });
  const r2 = x => Math.round(x * 100) / 100;
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a price clue from other bikes'),
    h('p', { class: 'sub' }, 'Tap a bike card to select it. Change its price or brand, and compare the plain brand mean with out-of-fold encoding.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.values(modeBtns)),
        h('div', { class: 'sim-row' }, btn('−$50', () => bump(-50)), btn('+$50', () => bump(50)), btn('Change brand', () => {
          bikes[sel].brand = BR[(BR.indexOf(bikes[sel].brand) + 1) % 3]; draw(); }), selLab),
        h('div', { class: 'sim-row' }, ...Object.values(newBtns)),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => {
            bikes = bikes.map(() => { const b = BR[rnd(0, 2)], base = { Falcon: 12, Ridge: 6, Swift: 5 }[b]; return { brand: b, price: Math.max(1, base + rnd(-3, 3)) * 50 }; });
            random = true; draw();
          }),
          btn('Start again', () => { bikes = fresh(); random = false; sel = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { bikes[sel].price = Math.max(50, Math.min(1500, bikes[sel].price + d)); draw(); }
  // the number for bike i, and what it was learned from
  function enc(i) {
    const b = bikes[i];
    if (mode === 'plain') {
      const ids = bikes.map((x, j) => x.brand === b.brand ? j : -1).filter(j => j >= 0);
      return { val: mean(ids.map(j => bikes[j].price)), ids, own: true, fb: false };
    }
    const other = i < 4 ? [4, 5, 6, 7] : [0, 1, 2, 3];
    const ids = other.filter(j => bikes[j].brand === b.brand);
    if (!ids.length) return { val: mean(other.map(j => bikes[j].price)), ids: other, own: false, fb: true };
    return { val: mean(ids.map(j => bikes[j].price)), ids, own: false, fb: false };
  }
  function newVal() {
    const ids = bikes.map((x, j) => x.brand === newBrand ? j : -1).filter(j => j >= 0);
    return ids.length ? { val: mean(ids.map(j => bikes[j].price)), ids, fb: false } : { val: mean(bikes.map(x => x.price)), ids: bikes.map((_, j) => j), fb: true };
  }

  const chal = challenges(ch, [
    { text: 'With “Plain brand mean”, select bike 3. Does its own price help make its number?',
      check: q => q.mode === 'plain' && q.sel === 2, why: 'Yes: 250 = (300 + 200) ÷ 2, and 300 is bike 3’s own price. That is data leakage.' },
    { text: 'Switch to “Out-of-fold”. What number does bike 3 get now?',
      check: q => q.mode === 'oof' && q.sel === 2 && q.start, why: '200: bike 3 is in fold A, so it learns only from the Swift in fold B (bike 6, $200).' },
    { text: 'Change bike 6’s brand so fold B has no Swift, then select bike 3. What number does it get?',
      check: q => q.mode === 'oof' && q.noSwiftB && q.b3Swift, why: 'The fallback: the mean price of all bikes in fold B, the bikes it is allowed to learn from.' },
    { text: 'Ask for the number of a new Comet bike, a brand never seen.',
      check: q => q.newBrand === 'Comet', why: 'Comet gets the mean of all 8 training prices (3,200 ÷ 8 = 400 at the start) instead of an invented price.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 344 : 324, F = NARROW ? 1.15 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  // card i position: desktop = 2 rows of 4 (fold A top, fold B bottom); phone = 2 columns? keep 2 rows of 4 too
  const cw = (VW - 20) / 4, chh = NARROW ? 130 : 120, Y = [34, NARROW ? 34 + chh + 40 : 34 + chh + 40];
  const pos = i => [10 + (i % 4) * cw + 4, Y[i < 4 ? 0 : 1], cw - 8, chh];
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e);
    bikes.forEach((_, i) => { const [x, y, w, hh] = pos(i); if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + hh) { sel = i; draw(); } });
  });

  function draw() {
    const k = [], fs = 14 * F, E = enc(sel);
    k.push(s('text', { x: 12, y: Y[0] - 10, fill: C.muted, 'font-size': 14 * F, 'font-weight': 700 }, 'FOLD A (bikes 1-4)'),
      s('text', { x: 12, y: Y[1] - 10, fill: C.muted, 'font-size': 14 * F, 'font-weight': 700 }, 'FOLD B (bikes 5-8)'));
    bikes.forEach((b, i) => {
      const [x, y, w, hh] = pos(i), col = BC[b.brand], used = E.ids.includes(i), e = enc(i);
      if (i === sel) k.push(s('rect', { x: x - 4, y: y - 4, width: w + 8, height: hh + 8, rx: 11, fill: 'none', stroke: C.ink, 'stroke-width': 2 }));
      k.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: used ? '#18233f' : C.card, stroke: col, 'stroke-width': used ? 3 : 1.5 }),
        s('text', { x: x + 8, y: y + 20 * F, fill: C.muted, 'font-size': 13 * F }, `bike ${i + 1}`),
        s('text', { x: x + 8, y: y + 40 * F, fill: col, 'font-size': fs, 'font-weight': 700 }, b.brand),
        s('text', { x: x + 8, y: y + 60 * F, fill: C.ink, 'font-size': fs, 'font-family': 'Consolas' }, `$${b.price}`),
        s('text', { x: x + 8, y: y + hh - 12, fill: (mode === 'plain' ? C.pink : (e.fb ? C.violet : C.green)), 'font-size': fs, 'font-weight': 700, 'font-family': 'Consolas' }, `→ ${fmt(r2(e.val))}`));
    });
    svg.replaceChildren(...k);

    const b = bikes[sel], N = newVal();
    const list = E.ids.map(j => bikes[j].price);
    const lines = [`bike ${sel + 1}: ${b.brand}, $${b.price}`];
    if (mode === 'plain') lines.push(`${b.brand} prices: ${list.join(' + ')}`, [`number = ${list.reduce((p, q) => p + q, 0)} ÷ ${list.length} = ${fmt(r2(E.val))}`, C.pink], ['its own price is inside: leakage', C.pink]);
    else {
      lines.push(`learn from fold ${sel < 4 ? 'B' : 'A'} only`);
      if (E.fb) lines.push([`no ${b.brand} there → fold mean`, C.violet]);
      lines.push(`${list.join(' + ')} = ${list.reduce((p, q) => p + q, 0)}`, [`number = ${list.reduce((p, q) => p + q, 0)} ÷ ${list.length} = ${fmt(r2(E.val))}`, C.green]);
    }
    lines.push([`new ${newBrand}: ${N.fb ? 'all 8 bikes' : `${N.ids.length} ${newBrand} bike${N.ids.length > 1 ? 's' : ''}`} → ${fmt(r2(N.val))}`, BC[newBrand]]);
    fbox(box, lines);
    note.textContent = mode === 'plain'
      ? 'Plain mean: each bike’s own price helps make its own number. A new bike has no price yet, so this is a clue from the answer.'
      : 'Out-of-fold: each bike’s number is learned from the other fold. Bold cards are the bikes used for the selected bike.';
    for (const [m, bt] of Object.entries(modeBtns)) bt.className = 'sim-btn ' + (m === mode ? 'go' : '');
    for (const [m, bt] of Object.entries(newBtns)) bt.className = 'sim-btn ' + (m === newBrand ? 'go' : '');
    selLab.textContent = `Selected: bike ${sel + 1}`;
    const start = !random && bikes.every((x, i) => x.brand === START[i][0] && x.price === START[i][1]);
    chal.update({ mode, sel, start, newBrand, noSwiftB: bikes.slice(4).every(x => x.brand !== 'Swift'), b3Swift: bikes[2].brand === 'Swift' && sel === 2 });
  }
  draw();
  return () => {};
}
