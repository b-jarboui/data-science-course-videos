// 12.4.10 Try it: log loss.
// Each pump is a bar of 100 blocks split into "failure" and "no failure"; the part that really happened is
// highlighted. Its penalty is read from the −ln curve, and the mean penalty is the log loss.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const RED = '#F87171';
  const STEPS = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99];
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), sel = 0, random = false, editAt = -1, outEdit = false;

  const svg = s('svg', { viewBox: '0 0 700 700' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: penalties for the chance given to what happened'),
    h('p', { class: 'sub' }, 'Each row is one pump: red blocks = predicted chance of failure, green blocks = chance of no failure. The bright part is what really happened. Tap a row to pick it, then change its chance or its outcome.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('Less failure chance', () => bump(-1)), btn('More failure chance', () => bump(1)),
          btn('Switch outcome', () => { fail[sel] = !fail[sel]; editAt = chal.index; outEdit = true; draw(); })),
        h('div', { class: 'sim-row' }, selLabel),
        h('div', { class: 'sim-row' },
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); sel = 0; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const got = i => (fail[i] ? prob[i] : 100 - prob[i]) / 100;      // chance given to what happened
  const pen = i => -Math.log(got(i));
  const total = () => prob.reduce((a, _, i) => a + pen(i), 0);
  const d2 = x => x.toFixed(2), d3 = x => x.toFixed(3);

  const chal = challenges(ch, [
    { text: 'Pump 1 did not fail. Raise its failure chance to 0.99. How big is its penalty now?',
      check: st => st.p0 === 99 && !st.f0,
      why: 'Only 0.01 was given to what happened, so the penalty is about 4.61: being confidently wrong costs a lot.' },
    { text: 'Pump 2 failed. Change its chance until its penalty is below 0.1.',
      check: st => st.f1 && st.pen1 < 0.1,
      why: 'Giving 0.95 or more to what happened keeps the penalty small. Near certainty and right costs almost nothing.' },
    { text: 'Find a setting where one pump’s penalty is bigger than all the other eleven added together.',
      check: st => st.editAt === 2 && st.maxPen > st.total - st.maxPen,
      why: 'One confident mistake can dominate the log loss, because the curve climbs steeply near zero.' },
    { text: 'Press “New data”, then change chances until the log loss is below 0.3.',
      check: st => st.random && st.editAt === 3 && !st.outEdit && st.loss < 0.3,
      why: 'Giving more chance to what really happens lowers every penalty, and so the mean penalty.' },
  ]);

  function bump(k) {
    const j = STEPS.indexOf(prob[sel]), at = j < 0 ? STEPS.findIndex(v => v >= prob[sel]) : j;
    prob[sel] = STEPS[Math.max(0, Math.min(STEPS.length - 1, at + k))]; editAt = chal.index; draw();
  }
  function newData() {
    prob = prob.map(() => STEPS[rnd(1, 11)]);
    fail = prob.map(p => Math.random() * 100 < p);
    sel = 0; random = true; editAt = -1; outEdit = false; draw();
  }

  // geometry: block bars on top, the penalty curve below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, RH = 30, TOP = 10, BX0 = 48, BX1 = NARROW ? 300 : 520;
  const CY1 = TOP + 12 * RH + 46, CY0 = CY1 + (NARROW ? 210 : 220), CX0 = 60, CX1 = VW - 24, VH = CY0 + 56, YMAX = 5;
  const cx = p => CX0 + p * (CX1 - CX0), cy = v => CY0 - Math.min(v, YMAX) / YMAX * (CY0 - CY1);
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const i = Math.floor((toSvg(e).y - TOP) / RH);
    if (i >= 0 && i < 12) { sel = i; draw(); }
  });

  function draw() {
    const out = [];
    prob.forEach((p, i) => {
      const y = TOP + i * RH, bw = BX1 - BX0, split = BX0 + bw * p / 100, f = fail[i];
      if (i === sel) out.push(s('rect', { x: 2, y: y + 1, width: VW - 4, height: RH - 2, rx: 6, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.cyan, 'stroke-opacity': 0.5 }));
      out.push(s('text', { x: 8, y: y + 20, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('rect', { x: BX0, y: y + 6, width: split - BX0, height: RH - 12, fill: RED, 'fill-opacity': f ? 0.95 : 0.2 }),
        s('rect', { x: split, y: y + 6, width: BX1 - split, height: RH - 12, fill: C.green, 'fill-opacity': f ? 0.2 : 0.95 }));
      for (let k = 10; k < 100; k += 10) out.push(s('line', { x1: BX0 + bw * k / 100, x2: BX0 + bw * k / 100, y1: y + 6, y2: y + RH - 6, stroke: C.bg, 'stroke-width': 1 }));
      out.push(s('text', { x: BX1 + 10, y: y + 20, fill: f ? RED : C.green, 'font-size': 14, ...mono }, NARROW ? d2(got(i)) : `${d2(got(i))} → ${d3(pen(i))}`));
    });

    for (let v = 0; v <= YMAX; v++) out.push(s('line', { x1: CX0, x2: CX1, y1: cy(v), y2: cy(v), stroke: C.line }),
      s('text', { x: CX0 - 8, y: cy(v) + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, v));
    for (let p = 0; p <= 1.001; p += 0.25) out.push(s('text', { x: cx(p), y: CY0 + 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, p.toFixed(2).replace(/0$/, '')));
    out.push(s('text', { x: CX0 - 6, y: CY1 - 12, fill: C.amber, 'font-size': 14 }, '↑ penalty = −ln(chance)'),
      s('text', { x: (CX0 + CX1) / 2, y: CY0 + 44, fill: C.cyan, 'font-size': 14, 'text-anchor': 'middle' }, 'chance given to what happened →'));
    const pts = [];
    for (let k = 0; k <= 120; k++) { const p = Math.max(Math.exp(-YMAX), k / 120); pts.push(`${cx(p)},${cy(-Math.log(p))}`); }
    out.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    prob.forEach((_, i) => { if (i !== sel) out.push(s('circle', { cx: cx(got(i)), cy: cy(pen(i)), r: 5, fill: C.cyan, 'fill-opacity': 0.7 })); });
    const gx = cx(got(sel)), gy = cy(pen(sel));
    out.push(s('line', { x1: gx, x2: gx, y1: CY0, y2: gy, stroke: C.cyan, 'stroke-dasharray': '5 5' }),
      s('line', { x1: CX0, x2: gx, y1: gy, y2: gy, stroke: C.amber, 'stroke-dasharray': '5 5' }),
      s('circle', { cx: gx, cy: gy, r: 10, fill: 'none', stroke: C.ink, 'stroke-width': 3 }));
    svg.replaceChildren(...out);

    const t = total(), i = sel;
    fbox(box, [`pump ${i + 1}: chance given to what happened = ${d2(got(i))}`,
      [`penalty = −ln(${d2(got(i))}) ≈ ${d3(pen(i))}`, C.amber],
      [`total of 12 penalties ≈ ${d3(t)}`, C.ink],
      [`log loss = ${d3(t)} ÷ 12 ≈ ${d3(t / 12)}`, C.cyan], ['smaller = better', C.muted]]);
    note.textContent = 'Each time the chance given to what happened is halved, the penalty grows by the same amount, about 0.69.';
    selLabel.textContent = `Pump ${i + 1}: failure chance ${d2(prob[i] / 100)}, ${fail[i] ? 'failed' : 'did not fail'}`;
    const pens = prob.map((_, k) => pen(k));
    chal.update({ p0: prob[0], f0: fail[0], f1: fail[1], pen1: pens[1], maxPen: Math.max(...pens), total: t, loss: t / 12, random, editAt, outEdit });
  }
  draw();
  return () => {};
}
