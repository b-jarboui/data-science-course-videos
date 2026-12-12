// 12.4.4 Try it: precision and recall.
// The learner slides the alert threshold and taps pumps to change which ones failed. Two rows gather the
// alerts (for precision) and the real failures (for recall); challenges are checked by the sim itself.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const RED = '#F87171', BLUE = '#58A6FF';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), thr = 60, random = false, msg = '', moved = false;

  const svg = s('svg', { viewBox: '0 0 700 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 5, max: 100, step: 5, value: thr, 'aria-label': 'Alert threshold', style: { flex: '1 1 12rem' } });
  const thrLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  slider.addEventListener('input', () => { thr = +slider.value; moved = true; msg = ''; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: can we trust the alerts, and did we catch the failures?'),
    h('p', { class: 'sub' }, 'Each card is a pump with its predicted chance of failure. Pumps at or above the threshold get a bell. Red diamond = really failed, green circle = did not fail. Tap a card to switch it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, slider, thrLabel),
        h('div', { class: 'sim-row' },
          btn('Bell on every pump', () => { thr = 5; msg = ''; draw(); }),
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); thr = 60; random = false; msg = ''; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const ev = t => {
    let n = 0, tp = 0; const F = fail.filter(Boolean).length;
    prob.forEach((p, i) => { if (p >= t) { n++; if (fail[i]) tp++; } });
    return { n, tp, F, prec: n ? 100 * tp / n : null, rec: 100 * tp / F };
  };
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';
  const eq = (a, b) => (a * 1000) % b === 0 ? '=' : '≈';

  const chal = challenges(ch, [
    { text: 'Lower the threshold until recall is 100%. What happens to precision?',
      check: st => st.rec === 100,
      why: 'Every failure is caught. In the start example precision stays at about 33%: two of the six alerts are real.' },
    { text: 'Press “Bell on every pump”. What is the precision now?',
      check: st => st.n === 12,
      why: 'Perfect recall, but only the real failures out of twelve alerts are correct. In the start example that is 2 of 12, about 17%.' },
    { text: 'Make the precision 100%. You may tap cards to change which pumps failed.',
      check: st => st.prec === 100,
      why: 'Every alert now points to a real failure, so acting on an alert is always justified.' },
    { text: 'Press “New data”, then find the threshold that gives the highest precision.',
      check: st => st.random && st.moved && st.n > 0 && st.prec === st.best,
      why: 'Fewer, surer alerts often raise precision, but recall usually drops. Good alerts need both.' },
  ]);

  function toggle(i) {
    if (fail[i] && fail.filter(Boolean).length === 1) { msg = 'Keep at least one failure, so recall can be worked out.'; draw(); return; }
    fail[i] = !fail[i]; msg = ''; draw();
  }
  function newData() {
    prob = prob.map(() => rnd(1, 19) * 5);
    fail = prob.map(p => Math.random() * 100 < p);
    if (!fail.some(Boolean)) fail[prob.indexOf(Math.max(...prob))] = true;
    thr = 50; random = true; moved = false; msg = ''; draw();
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
    svg.setAttribute('viewBox', `0 0 ${VW} ${y}`);
    svg.replaceChildren(...out);

    fbox(box, [`threshold: bell if chance ≥ ${thr}%`,
      e.n ? [`precision = ${e.tp} ÷ ${e.n} ${eq(e.tp, e.n)} ${pc(e.prec)}`, C.amber] : ['precision = 0 ÷ 0 → cannot be worked out', C.amber],
      [`(caught ÷ alerts)`, C.muted],
      [`recall    = ${e.tp} ÷ ${e.F} ${eq(e.tp, e.F)} ${pc(e.rec)}`, RED], [`(caught ÷ real failures)`, C.muted]]);
    note.textContent = msg || 'A green border in the rows marks a caught failure: a bell and a red diamond. It is counted in both rows.';
    slider.value = thr;
    thrLabel.textContent = `Threshold ${thr}%: ${e.n} alert${e.n === 1 ? '' : 's'}`;
    const best = Math.max(...[...new Set(prob)].map(t => ev(t).prec));
    chal.update({ ...e, random, moved, best });
  }
  draw();
  return () => {};
}
