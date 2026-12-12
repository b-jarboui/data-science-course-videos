// 12.4.9 Try it: the Brier score.
// Each pump is a line from 0 to 1 with its predicted chance and what happened (0 or 1). The learner changes
// chances and outcomes, sees every gap squared, and the mean of the squares (the Brier score) update live.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const BLUE = '#58A6FF', RED = '#F87171';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), sel = 0, random = false, editAt = -1, outEdit = false;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const allIn = h('input', { type: 'range', min: 0, max: 100, step: 5, value: 20, 'aria-label': 'Same chance for every pump', style: { flex: '1 1 10rem' } });
  const allLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  allIn.addEventListener('input', () => { prob = prob.map(() => +allIn.value); editAt = chal.index; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: square the gaps, find the mean'),
    h('p', { class: 'sub' }, 'Each row is one pump. The blue dot is the predicted chance, written from 0 to 1. The end marker shows what happened: 1 = failed (red diamond), 0 = did not fail (green circle). Tap a row to pick it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('−0.1', () => bump(-10)), btn('+0.1', () => bump(10)), btn('Switch outcome', () => { fail[sel] = !fail[sel]; editAt = chal.index; outEdit = true; draw(); }), selLabel),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, allLabel, allIn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); sel = 0; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const sq = i => { const d = prob[i] / 100 - (fail[i] ? 1 : 0); return d * d; };
  const total = () => prob.reduce((a, _, i) => a + sq(i), 0);
  const d2 = x => (Math.round(x * 100) / 100).toFixed(2), d3 = x => (Math.round(x * 1000) / 1000).toFixed(3);
  const brierAll = c => fail.reduce((a, f) => a + (c / 100 - (f ? 1 : 0)) ** 2, 0) / 12;

  const chal = challenges(ch, [
    { text: 'Pump 1 did not fail. Lower its chance from 0.9 to 0.1. What happens to the score?',
      check: st => st.p0 === 10 && !st.f0,
      why: 'Its squared gap falls from 0.81 to 0.01, so the total drops by 0.8 and the Brier score drops by 0.8 ÷ 12 ≈ 0.067.' },
    { text: 'Make the Brier score exactly 0.',
      check: st => st.total < 1e-12,
      why: 'Every chance is 0 or 1 and matches what happened: certain and right every time. Real tools rarely manage this.' },
    { text: 'Use the slider to give every pump the same chance. Find the chance with the smallest Brier score.',
      check: st => st.same && Math.abs(st.brier - st.bestSame) < 1e-12,
      why: 'The best single chance is close to the share of pumps that failed. A chance that matches reality scores best.' },
    { text: 'Press “New data”, then change chances until the Brier score is below 0.1.',
      check: st => st.random && st.editAt === 3 && !st.outEdit && st.brier < 0.1,
      why: 'Moving chances toward what happened shrinks the squared gaps. Smaller scores mean better chance predictions.' },
  ]);

  function bump(k) { prob[sel] = Math.max(0, Math.min(100, prob[sel] + k)); editAt = chal.index; draw(); }
  function newData() {
    prob = prob.map(() => rnd(0, 10) * 10);
    fail = prob.map(p => Math.random() * 100 < p);
    sel = 0; random = true; editAt = -1; outEdit = false; draw();
  }

  // geometry: one row per pump; the 0..1 line on the left, the square of the gap on the right
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, RH = 36, TOP = 34, VH = TOP + 12 * RH + 10;
  const LX0 = NARROW ? 48 : 70, LX1 = NARROW ? 270 : 480, SQX = NARROW ? 292 : 520, SQ = 30;
  const lx = p => LX0 + p * (LX1 - LX0);
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const i = Math.floor((toSvg(e).y - TOP) / RH);
    if (i >= 0 && i < 12) { sel = i; draw(); }
  });

  function draw() {
    const out = [];
    out.push(s('text', { x: lx(0), y: 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, '0'),
      s('text', { x: lx(0.5), y: 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, '0.5'),
      s('text', { x: lx(1), y: 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, '1'),
      s('text', { x: SQX, y: 20, fill: C.amber, 'font-size': 13, ...mono }, 'gap²'));
    prob.forEach((p, i) => {
      const y = TOP + i * RH + RH / 2, o = fail[i] ? 1 : 0, c = p / 100, side = Math.abs(c - o) * SQ;
      if (i === sel) out.push(s('rect', { x: 2, y: y - RH / 2 + 1, width: VW - 4, height: RH - 2, rx: 6, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.cyan, 'stroke-opacity': 0.5 }));
      out.push(s('text', { x: 8, y: y + 5, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('line', { x1: lx(0), x2: lx(1), y1: y, y2: y, stroke: C.line, 'stroke-width': 2 }),
        s('line', { x1: lx(c), x2: lx(o), y1: y, y2: y, stroke: C.amber, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-opacity': 0.8 }),
        o ? s('polygon', { points: `${lx(1)},${y - 9} ${lx(1) + 9},${y} ${lx(1)},${y + 9} ${lx(1) - 9},${y}`, fill: RED })
          : s('circle', { cx: lx(0), cy: y, r: 8, fill: C.bg, stroke: C.green, 'stroke-width': 2.5 }),
        s('circle', { cx: lx(c), cy: y, r: 6, fill: BLUE }),
        s('rect', { x: SQX, y: y - side / 2, width: side, height: side, fill: C.amber, 'fill-opacity': 0.75 }),
        s('text', { x: SQX + SQ + 10, y: y + 5, fill: C.ink, 'font-size': 14, ...mono }, NARROW ? d2(sq(i)) : `${d2(Math.abs(c - o))}² = ${d2(sq(i))}`));
    });
    svg.replaceChildren(...out);

    const t = total(), b = t / 12, i = sel, c = prob[i] / 100, o = fail[i] ? 1 : 0;
    fbox(box, [`pump ${i + 1}: (${d2(c)} − ${o})² = ${d2(sq(i))}`,
      [`total of 12 squares = ${d2(t)}`, C.amber],
      [`Brier score = ${d2(t)} ÷ 12 ≈ ${d3(b)}`, C.cyan],
      ['smaller = better chance predictions', C.muted]]);
    note.textContent = 'A confident chance that turns out wrong leaves a long gap, and squaring makes its penalty much bigger.';
    selLabel.textContent = `Pump ${i + 1}: chance ${d2(c)}, ${o ? 'failed' : 'did not fail'}`;
    allLabel.textContent = `Same chance for every pump: ${d2(+allIn.value / 100)}`;
    let bestSame = Infinity; for (let k = 0; k <= 100; k += 5) bestSame = Math.min(bestSame, brierAll(k));
    chal.update({ p0: prob[0], f0: fail[0], total: t, brier: b, random, same: prob.every(p => p === prob[0]), bestSame, editAt, outEdit });
  }
  draw();
  return () => {};
}
