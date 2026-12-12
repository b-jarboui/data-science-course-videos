// 11.3.10 Try it: hierarchical reconciliation.
// The learner sets three store forecasts and the chain forecast, then makes them agree:
// bottom-up (chain = sum of stores) or sharing the gap in proportion (each store x chain/sum).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['North', 'South', 'East'], COLS = [C.cyan, C.pink, C.amber];
  const START = { st: [50, 30, 320], chain: 440 };
  let st = START.st.slice(), chain = START.chain, mode = 'none', random = false, newCount = 0;

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const r2 = x => Math.round(x * 100) / 100, eqs = x => (Math.abs(x - r2(x)) < 1e-9 ? '= ' : '≈ ') + fmt(r2(x));
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '11rem' } });
  const labs = [lab(), lab(), lab()], chainLab = lab();
  const sliders = st.map((v, i) => h('input', { type: 'range', min: 5, max: 400, step: 5, value: v,
    oninput: e => { st[i] = +e.target.value; draw(); } }));
  const chainIn = h('input', { type: 'range', min: 50, max: 900, step: 5, value: chain,
    oninput: e => { chain = +e.target.value; draw(); } });
  const modeBtns = {
    none: btn('Not agreed yet', () => { mode = 'none'; draw(); }),
    bottom: btn('Bottom-up', () => { mode = 'bottom'; draw(); }),
    share: btn('Share the gap in proportion', () => { mode = 'share'; draw(); }),
  };
  const sync = () => { sliders.forEach((sl, i) => { sl.value = st[i]; }); chainIn.value = chain; };

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: make the store orders add up'),
    h('p', { class: 'sub' }, 'Move the sliders to set each store’s forecast and the chain forecast. Then choose how to make them agree.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...sliders.map((sl, i) => h('div', { class: 'sim-row' }, labs[i], sl)),
        h('div', { class: 'sim-row' }, chainLab, chainIn),
        h('div', { class: 'sim-row' }, ...Object.values(modeBtns)),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => {
            st = [rnd(2, 20) * 5, rnd(2, 20) * 5, rnd(10, 70) * 5];
            const sum = st[0] + st[1] + st[2];
            chain = Math.max(50, Math.min(900, Math.round(sum * (0.8 + Math.random() * 0.4) / 5) * 5));
            random = true; newCount++; mode = 'none'; sync(); draw();
          }),
          btn('Start again', () => { st = START.st.slice(); chain = START.chain; random = false; mode = 'none'; sync(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press “Bottom-up”. Which number moves: the stores or the chain?',
      check: q => q.mode === 'bottom', why: 'The stores stay as they are and the chain comes down (or up) to their stack. The store numbers build the total.' },
    { text: 'Press “Start again”, then “Share the gap in proportion”. Read North’s new forecast.',
      check: q => q.mode === 'share' && q.start, why: 'North gets 50 × 1.1 = 55. The gap of 40 is 10% of 400, so every store grows by 10%.' },
    { text: 'Set the chain BELOW the store stack, then share in proportion. Do the stores go up or down?',
      check: q => q.mode === 'share' && q.chain < q.sum, why: 'Down. The number chain ÷ sum is now less than 1, so each store gives back a share of the gap.' },
    { text: 'Press “New data”, then make the two heights match in a way that keeps the chain forecast.',
      check: q => q.random && q.mode === 'share', why: 'Sharing in proportion keeps the chain number. A larger store takes a larger piece of the gap, and the stack always matches.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, VH = 420, F = NARROW ? 1.2 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const BASE = VH - 46, TOP = 66;

  function stack(k, x, w, vals, title, titleCol) {
    const mx = Math.max(chain, ...[st, vals].map(a => a.reduce((p, q) => p + q, 0)), 100);
    const u = (BASE - TOP) / mx;
    let y = BASE;
    vals.forEach((v, i) => {
      const hh = v * u;
      k.push(s('rect', { x, y: y - hh, width: w, height: Math.max(0, hh - 1), fill: COLS[i], 'fill-opacity': .82, rx: 3 }));
      if (hh >= 20 * F) k.push(s('text', { x: x + w / 2, y: y - hh / 2 + 5 * F, fill: '#06202a', 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, fmt(r2(v))));
      y -= hh;
    });
    const tot = vals.reduce((p, q) => p + q, 0);
    k.push(s('text', { x: x + w / 2, y: y - 8, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, fmt(r2(tot))),
      s('text', { x: x + w / 2, y: BASE + 24 * F, fill: titleCol, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, title));
    return u;
  }

  function draw() {
    const sum = st[0] + st[1] + st[2], f = chain / sum;
    const agreed = mode === 'share' ? st.map(v => v * f) : st.slice();
    const chainShown = mode === 'bottom' ? sum : chain;
    const k = [], w = NARROW ? 92 : 130, gap = (VW - 3 * w) / 4;
    const x1 = gap, x2 = gap * 2 + w, x3 = gap * 3 + w * 2;
    const u = stack(k, x1, w, st, 'Stores (start)', C.muted);
    stack(k, x3, w, agreed, mode === 'none' ? 'Stores (same)' : 'Stores (agreed)', mode === 'none' ? C.muted : C.green);
    const hh = chainShown * u;
    k.push(s('rect', { x: x2, y: BASE - hh, width: w, height: hh, fill: C.violet, 'fill-opacity': .75, rx: 3 }),
      s('text', { x: x2 + w / 2, y: BASE - hh - 8, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, fmt(r2(chainShown))),
      s('text', { x: x2 + w / 2, y: BASE + 24 * F, fill: C.violet, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'Chain'));
    // dashed line at the agreed stack height, to compare with the chain bar
    const aSum = agreed.reduce((p, q) => p + q, 0), ya = BASE - aSum * u, match = Math.abs(aSum - chainShown) < 1e-6;
    k.push(s('line', { x1: x1 - 6, x2: x3 + w + 6, y1: ya, y2: ya, stroke: match ? C.green : C.pink, 'stroke-width': 2, 'stroke-dasharray': '7 6' }),
      s('line', { x1: 8, x2: VW - 8, y1: BASE, y2: BASE, stroke: C.line }));
    // legend
    NAMES.forEach((n, i) => {
      const lx = 10 + i * (VW - 20) / 3;
      k.push(s('rect', { x: lx, y: 8, width: 16, height: 16, rx: 3, fill: COLS[i] }),
        s('text', { x: lx + 22, y: 21, fill: C.ink, 'font-size': 14 * F }, n));
    });
    svg.replaceChildren(...k);

    const lines = [`stores: ${st.join(' + ')} = ${sum}`, `chain:  ${chain}`,
      [`gap:    ${chain} − ${sum} = ${chain - sum}`, chain === sum ? C.green : C.pink]];
    if (mode === 'bottom') lines.push([`bottom-up: chain = ${sum}`, C.amber]);
    if (mode === 'share') {
      lines.push([`share = ${chain} ÷ ${sum} ${eqs(f)}`, C.amber]);
      st.forEach((v, i) => lines.push([`${NAMES[i].padEnd(5)} ${v} × ${Math.abs(f - r2(f)) < 1e-9 ? fmt(r2(f)) : `(${chain} ÷ ${sum})`} ${eqs(v * f)}`, COLS[i]]));
      lines.push([`check: sum = ${fmt(r2(aSum))}${agreed.some(a => Math.abs(a - r2(a)) > 1e-9) ? ' (before rounding)' : ''}`, C.green]);
    }
    fbox(box, lines);
    note.textContent = mode === 'none'
      ? (chain === sum ? 'The stack and the chain already agree.' : `The stack and the chain differ by ${Math.abs(chain - sum)} cases. Choose how to make them agree.`)
      : mode === 'bottom' ? 'Bottom-up: the chain order is just the sum of the store orders.'
        : 'In proportion: each store gets the same share of its own forecast, so the stack matches the chain.';
    st.forEach((v, i) => { labs[i].textContent = `${NAMES[i]} forecast: ${v}`; });
    chainLab.textContent = `Starting chain forecast: ${chain}`;
    for (const [m, b] of Object.entries(modeBtns)) b.className = 'sim-btn ' + (m === mode ? 'go' : '');
    chal.update({ mode, chain, sum, random, start: st.join() === START.st.join() && chain === START.chain });
  }
  draw();
  return () => {};
}
