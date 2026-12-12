// 12.4.5 Try it: the F1 score.
// The learner slides the alert threshold and taps pumps to change which ones failed. The alerts row and the
// failures row are joined into one pile; F1 = successful cards ÷ all cards. Challenges are checked by the sim.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const RED = '#F87171', BLUE = '#58A6FF';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), thr = 60, random = false, msg = '', movedAt = -1;

  const svg = s('svg', { viewBox: '0 0 700 560' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 5, max: 100, step: 5, value: thr, 'aria-label': 'Alert threshold', style: { flex: '1 1 12rem' } });
  const thrLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  slider.addEventListener('input', () => { thr = +slider.value; movedAt = chal.index; msg = ''; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one score for precision and recall'),
    h('p', { class: 'sub' }, 'Each card is a pump with its predicted chance of failure. Pumps at or above the threshold get a bell. Red diamond = really failed, green circle = did not fail. Tap a card to switch it. Find the threshold with the best F1 score.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, slider, thrLabel),
        h('div', { class: 'sim-row' },
          btn('Bell on every pump', () => { thr = 5; movedAt = chal.index; msg = ''; draw(); }),
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); thr = 60; random = false; msg = ''; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const ev = t => {
    let n = 0, tp = 0; const F = fail.filter(Boolean).length;
    prob.forEach((p, i) => { if (p >= t) { n++; if (fail[i]) tp++; } });
    return { n, tp, F, prec: n ? 100 * tp / n : null, rec: 100 * tp / F, f1: 100 * 2 * tp / (n + F) };
  };
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';
  const eq = (a, b) => (a * 1000) % b === 0 ? '=' : '≈';

  const chal = challenges(ch, [
    { text: 'Move the threshold from 60% down to 30%. Does the F1 score go up?',
      check: st => st.thr === 30 && st.start,
      why: 'Yes: recall rises to 100% while precision stays at about 33%, so F1 rises from 40% to 4 ÷ 8 = 50%.' },
    { text: 'Find a threshold where F1 is more than 10 points below the ordinary mean of precision and recall.',
      check: st => st.movedAt === 1 && st.n > 0 && (st.prec + st.rec) / 2 - st.f1 > 10,
      why: 'When one result is weak, F1 stays close to that weaker result. The ordinary mean hides it.' },
    { text: 'Press “Bell on every pump”. Is perfect recall enough for a good F1?',
      check: st => st.n === 12,
      why: 'No: recall is 100%, but so many alerts are false alarms that precision, and with it F1, stays low.' },
    { text: 'Press “New data”, then find the threshold with the highest F1 score.',
      check: st => st.random && st.movedAt === 3 && st.f1 === st.best,
      why: 'This threshold gives the best balance of trustworthy alerts and caught failures for these pumps.' },
  ]);

  function toggle(i) {
    if (fail[i] && fail.filter(Boolean).length === 1) { msg = 'Keep at least one failure, so recall can be worked out.'; draw(); return; }
    fail[i] = !fail[i]; msg = ''; draw();
  }
  function newData() {
    prob = prob.map(() => rnd(1, 19) * 5);
    fail = prob.map(p => Math.random() * 100 < p);
    if (!fail.some(Boolean)) fail[prob.indexOf(Math.max(...prob))] = true;
    thr = 50; random = true; movedAt = -1; msg = ''; draw();
  }

  // geometry: all cards on top, then the alerts row and the failures row
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, PER = NARROW ? 6 : 12, CELL = (VW - 20) / PER, CWD = CELL - 6, CHT = 84;
  const TOPH = NARROW ? 2 * (CHT + 12) + 14 : CHT + 28, CPR = NARROW ? 6 : 12, CHIP = Math.min(54, (VW - 20) / CPR - 4);
  const mono = { 'font-family': 'Consolas, monospace' };
  const mark = (x, y, failed, r = 8) => failed
    ? s('polygon', { points: `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`, fill: RED })
    : s('circle', { cx: x, cy: y, r: r - 1, fill: 'none', stroke: C.green, 'stroke-width': 2.5 });
  const bell = (x, y) => s('g', {},
    s('path', { d: `M ${x - 6} ${y + 4} Q ${x - 6} ${y - 7} ${x} ${y - 7} Q ${x + 6} ${y - 7} ${x + 6} ${y + 4} Z`, fill: C.amber }),
    s('circle', { cx: x, cy: y + 6.5, r: 2, fill: C.amber }));
  const card = (i, x, y, w, hh, big) => {
    const on = prob[i] >= thr, hit = on && fail[i];
    const g = s('g', { style: 'cursor:pointer' },
      s('rect', { x, y, width: w, height: hh, rx: 7, fill: C.card, stroke: hit && !big ? C.green : on ? C.amber : '#344264', 'stroke-width': on ? 3 : 1.5 }),
      s('text', { x: x + 5, y: y + 16, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
      big ? s('text', { x: x + w / 2, y: y + 46, fill: BLUE, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, prob[i] + '%') : null,
      mark(x + w / 2, y + hh - (big ? 16 : 13), fail[i], big ? 8 : 7), on ? bell(x + w - 10, y + 14) : null);
    g.addEventListener('click', () => toggle(i));
    return g;
  };

  function row(out, y, ids, title, ink, value) {
    out.push(s('text', { x: 12, y: y + 16, fill: ink, 'font-size': 15, 'font-weight': 700 }, title),
      s('text', { x: VW - 12, y: y + 16, fill: ink, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'end', ...mono }, value));
    if (!ids.length) out.push(s('text', { x: 12, y: y + 52, fill: C.muted, 'font-size': 14 }, 'no cards in this row'));
    ids.forEach((i, k) => out.push(card(i, 10 + (k % CPR) * (CHIP + 4), y + 26 + Math.floor(k / CPR) * 62, CHIP, 56, false)));
    return y + 26 + Math.max(1, Math.ceil(ids.length / CPR)) * 62 + 14;
  }

  function draw() {
    const e = ev(thr), out = [];
    const order = prob.map((_, i) => i).sort((a, b) => prob[b] - prob[a] || a - b);
    order.forEach((i, k) => out.push(card(i, 10 + (k % PER) * CELL + 3, 14 + Math.floor(k / PER) * (CHT + 12), CWD, CHT, true)));
    const A = order.filter(i => prob[i] >= thr), Fs = order.filter(i => fail[i]);
    let y = row(out, TOPH, A, `alerts (bells): ${e.n}`, C.amber, e.n ? `precision ${pc(e.prec)}` : 'precision: ?');
    y = row(out, y, Fs, `real failures: ${e.F}`, RED, `recall ${pc(e.rec)}`);
    y = row(out, y, [...A, ...Fs], `together: ${e.n + e.F} cards, ${2 * e.tp} green`, C.green, `F1 ${pc(e.f1)}`);
    svg.setAttribute('viewBox', `0 0 ${VW} ${y}`);
    svg.replaceChildren(...out);

    const mean = e.n ? (e.prec + e.rec) / 2 : null;
    fbox(box, [`threshold: bell if chance ≥ ${thr}%`,
      e.n ? [`precision = ${e.tp} ÷ ${e.n} ${eq(e.tp, e.n)} ${pc(e.prec)}`, C.amber] : ['precision = 0 ÷ 0 → cannot be worked out', C.amber],
      [`recall    = ${e.tp} ÷ ${e.F} ${eq(e.tp, e.F)} ${pc(e.rec)}`, RED],
      [`F1 = 2 × caught ÷ all cards`, C.green],
      [`   = ${2 * e.tp} ÷ (${e.n} + ${e.F}) ${eq(2 * e.tp, e.n + e.F)} ${pc(e.f1)}`, C.green],
      [mean === null ? 'ordinary mean: cannot be worked out' : `ordinary mean = ${pc(mean)}`, C.muted]]);
    note.textContent = msg || 'Caught failures (green border) appear in both rows, so they count twice in the pile. F1 = green cards ÷ all cards in the pile.';
    slider.value = thr;
    thrLabel.textContent = `Threshold ${thr}%: ${e.n} alert${e.n === 1 ? '' : 's'}`;
    const best = Math.max(...[...new Set(prob), 100].map(t => ev(t).f1));
    const start = !random && fail.join() === START_F.join();
    chal.update({ ...e, random, best, thr, start, movedAt });
  }
  draw();
  return () => {};
}
