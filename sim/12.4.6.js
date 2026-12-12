// 12.4.6 Try it: the ROC curve.
// The learner slides the alert threshold (the sliding gate), taps pumps to change which ones failed,
// makes random pumps, and watches each threshold become one dot of the ROC curve. Challenges are self-checked.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const BLUE = '#58A6FF', RED = '#F87171';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), thr = 60, msg = '', random = false, movedAt = -1;

  const svg = s('svg', { viewBox: '0 0 700 520' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 5, max: 100, step: 5, value: thr, 'aria-label': 'Alert threshold', style: { flex: '1 1 12rem' } });
  const thrLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  slider.addEventListener('input', () => setThr(+slider.value));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: build the ROC curve'),
    h('p', { class: 'sub' }, 'Cards are sorted from the highest predicted chance to the lowest. Every pump at or above the threshold gets a bell. Each threshold gives one dot: false alarms across, caught failures up. Tap a card to switch it between failed (red diamond) and did not fail (green circle).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, slider, thrLabel),
        h('div', { class: 'sim-row' },
          btn('Lower the threshold', () => setThr(nextDown()), 'go'),
          btn('Raise the threshold', () => setThr(nextUp())),
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); thr = 60; msg = ''; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const ev = t => {
    let tp = 0, fp = 0; const F = fail.filter(Boolean).length, N = 12 - F;
    prob.forEach((p, i) => { if (p >= t) fail[i] ? tp++ : fp++; });
    return { tp, fp, F, N, tpr: 100 * tp / F, fpr: 100 * fp / N };
  };
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';
  const eq = (a, b) => (a * 1000) % b === 0 ? '=' : '≈';
  const gates = () => [100, ...[...new Set(prob)].sort((a, b) => b - a)].filter((t, k, a) => a.indexOf(t) === k);
  const dist = e => Math.hypot(e.fpr, 100 - e.tpr);

  const chal = challenges(ch, [
    { text: 'Move the threshold until no pump has a bell. Where is the dot?',
      check: st => st.tp + st.fp === 0,
      why: 'No alerts: zero failures caught and zero false alarms, so the dot sits in the bottom-left corner.' },
    { text: 'Find the highest threshold that catches every failure.',
      check: st => st.tpr === 100 && st.thr === st.minFail,
      why: 'Here the dot first reaches the top. Lowering the threshold further only moves it right, adding false alarms.' },
    { text: 'Tap cards so that the curve passes through the upper-left corner.',
      check: st => st.perfect,
      why: 'Every failing pump now has a higher chance than every safe pump, so one threshold catches all failures with no false alarms.' },
    { text: 'Press “New data”, then find the dot closest to the upper-left corner.',
      check: st => st.random && st.movedAt === 3 && Math.abs(st.d - st.best) < 1e-9,
      why: 'This threshold catches many failures for few false alarms. The closer the curve stays to that corner, the better the tool.' },
  ]);

  function setThr(t) { thr = Math.max(5, Math.min(100, t)); movedAt = chal.index; msg = ''; draw(); }
  const nextDown = () => { const below = prob.filter(p => p < thr); return below.length ? Math.max(...below) : thr; };
  const nextUp = () => {
    const on = prob.filter(p => p >= thr); if (!on.length) return thr;
    const m = Math.min(...on), up = prob.filter(p => p > m); return up.length ? Math.min(...up) : 100;
  };
  function toggle(i) {
    const nf = fail.filter(Boolean).length;
    if (fail[i] && nf === 1) { msg = 'Keep at least one failure, so the caught rate can be worked out.'; draw(); return; }
    if (!fail[i] && nf === 11) { msg = 'Keep at least one pump that did not fail, so the false alarm rate can be worked out.'; draw(); return; }
    fail[i] = !fail[i]; msg = ''; draw();
  }
  function newData() {
    prob = prob.map(() => rnd(1, 19) * 5);
    fail = prob.map(p => Math.random() * 100 < p);
    if (!fail.some(Boolean)) fail[prob.indexOf(Math.max(...prob))] = true;
    if (fail.every(Boolean)) fail[prob.indexOf(Math.min(...prob))] = false;
    thr = 50; msg = ''; random = true; movedAt = -1; draw();
  }

  // geometry: cards on top (one row on a laptop, two rows on a phone), the curve below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 640 : 520, PER = NARROW ? 6 : 12;
  const CELL = (VW - 20) / PER, CWD = CELL - 6, CHT = 84;
  const rowY = r => 14 + r * (CHT + 12);
  const PX0 = NARROW ? 62 : 200, PX1 = NARROW ? VW - 26 : 520, PY0 = NARROW ? 570 : 450, PY1 = NARROW ? 250 : 150;
  const px = v => PX0 + v / 100 * (PX1 - PX0), py = v => PY0 - v / 100 * (PY0 - PY1);
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const mark = (x, y, failed) => failed
    ? s('polygon', { points: `${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`, fill: RED })
    : s('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: C.green, 'stroke-width': 2.5 });
  const bell = (x, y) => s('g', {},
    s('path', { d: `M ${x - 6} ${y + 4} Q ${x - 6} ${y - 7} ${x} ${y - 7} Q ${x + 6} ${y - 7} ${x + 6} ${y + 4} Z`, fill: C.amber }),
    s('circle', { cx: x, cy: y + 6.5, r: 2, fill: C.amber }));

  function draw() {
    const e = ev(thr), out = [];
    const order = prob.map((_, i) => i).sort((a, b) => prob[b] - prob[a] || a - b);
    order.forEach((i, k) => {
      const r = Math.floor(k / PER), x = 10 + (k % PER) * CELL + 3, y = rowY(r), on = prob[i] >= thr;
      const g = s('g', { style: 'cursor:pointer' },
        s('rect', { x, y, width: CWD, height: CHT, rx: 7, fill: C.card, stroke: on ? C.amber : '#344264', 'stroke-width': on ? 3 : 1.5 }),
        s('text', { x: x + 5, y: y + 16, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('text', { x: x + CWD / 2, y: y + 46, fill: BLUE, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, prob[i] + '%'),
        mark(x + CWD / 2, y + CHT - 16, fail[i]), on ? bell(x + CWD - 10, y + 14) : null);
      g.addEventListener('click', () => toggle(i));
      out.push(g);
    });
    const gk = e.tp + e.fp, gr = gk === 0 ? 0 : Math.floor((gk - 1) / PER), gxp = gk === 0 ? 10 : 10 + ((gk - 1) % PER + 1) * CELL;
    out.push(s('line', { x1: gxp, x2: gxp, y1: rowY(gr) - 7, y2: rowY(gr) + CHT + 7, stroke: C.amber, 'stroke-width': 4, 'stroke-linecap': 'round' }));

    for (let v = 0; v <= 100; v += 25) {
      out.push(s('line', { x1: PX0, x2: PX1, y1: py(v), y2: py(v), stroke: C.line }),
        s('line', { x1: px(v), x2: px(v), y1: PY0, y2: PY1, stroke: C.line }),
        s('text', { x: PX0 - 8, y: py(v) + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, v + '%'),
        s('text', { x: px(v), y: PY0 + 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, v + '%'));
    }
    out.push(s('text', { x: PX0 - 6, y: PY1 - 14, fill: RED, 'font-size': 14 }, '↑ true positive rate: failures caught'),
      s('text', { x: (PX0 + PX1) / 2, y: PY0 + 46, fill: C.amber, 'font-size': 14, 'text-anchor': 'middle' }, 'false positive rate: false alarms →'),
      s('circle', { cx: px(0), cy: py(100), r: 10, fill: 'none', stroke: C.green, 'stroke-width': 2.5 }),
      s('text', { x: px(0) + 16, y: py(100) + 5, fill: C.green, 'font-size': 14 }, 'ideal corner'));
    const pts = gates().map(t => ev(t)).map(r => [px(r.fpr), py(r.tpr)]);
    out.push(s('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
    pts.forEach(([x, y]) => out.push(s('circle', { cx: x, cy: y, r: 5, fill: C.cyan })));
    const cx = px(e.fpr), cy = py(e.tpr);
    out.push(s('circle', { cx, cy, r: 12, fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    svg.replaceChildren(...out);

    fbox(box, [`threshold: bell if chance ≥ ${thr}%`,
      [`true positive rate = ${e.tp} ÷ ${e.F} ${eq(e.tp, e.F)} ${pc(e.tpr)}`, RED], ['(caught ÷ real failures)', C.muted],
      [`false positive rate = ${e.fp} ÷ ${e.N} ${eq(e.fp, e.N)} ${pc(e.fpr)}`, C.amber], ['(false alarms ÷ pumps that did not fail)', C.muted],
      [`dot at (${pc(e.fpr)} across, ${pc(e.tpr)} up)`, C.cyan]]);
    note.textContent = msg || 'The amber ring is the dot for this threshold. Lowering the threshold can only move the dot up or right.';
    slider.value = thr;
    thrLabel.textContent = `Threshold ${thr}%: ${gk} bell${gk === 1 ? '' : 's'}`;
    const minFail = Math.min(...prob.filter((_, i) => fail[i])), maxSafe = Math.max(...prob.filter((_, i) => !fail[i]));
    const best = Math.min(...[...new Set(prob), 100].map(t => dist(ev(t))));
    chal.update({ ...e, thr, minFail, perfect: minFail > maxSafe, random, movedAt, d: dist(e), best });
  }
  draw();
  return () => {};
}
