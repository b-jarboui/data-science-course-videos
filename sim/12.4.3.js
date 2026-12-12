// 12.4.3 Try it: sensitivity and specificity.
// The learner slides the alert threshold and taps pumps to change which ones failed. The pumps are split
// into two groups (failed, did not fail) and each group gets its own rate, with challenges the sim checks itself.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const RED = '#F87171', BLUE = '#58A6FF';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), thr = 60, random = false, msg = '', moved = false;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 5, max: 100, step: 5, value: thr, 'aria-label': 'Alert threshold', style: { flex: '1 1 12rem' } });
  const thrLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  slider.addEventListener('input', () => { thr = +slider.value; moved = true; msg = ''; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: catch failures, leave safe pumps alone'),
    h('p', { class: 'sub' }, 'Each card is a pump with its predicted chance of failure. Pumps at or above the threshold get a bell. The pumps that really failed (red diamond) are on the left, the others (green circle) on the right. Tap a card to switch it to the other group.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, slider, thrLabel),
        h('div', { class: 'sim-row' },
          btn('Bell on every pump', () => { thr = 5; msg = ''; draw(); }),
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); thr = 60; random = false; msg = ''; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const stats = () => {
    let tp = 0, fn = 0, fp = 0, tn = 0;
    prob.forEach((p, i) => { const a = p >= thr; if (fail[i]) a ? tp++ : fn++; else a ? fp++ : tn++; });
    return { tp, fn, fp, tn, sens: 100 * tp / (tp + fn), spec: 100 * tn / (tn + fp) };
  };
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';

  const chal = challenges(ch, [
    { text: 'Lower the threshold until the sensitivity is 100%.',
      check: st => st.sens === 100,
      why: 'Every real failure now has a bell. Look at the right group: some safe pumps got bells too, so specificity fell.' },
    { text: 'Press “Bell on every pump”. What happens to the specificity?',
      check: st => st.fp > 0 && st.tn === 0,
      why: 'Warning about every pump catches every failure, but it leaves no safe pump alone: specificity is 0%.' },
    { text: 'Tap P1 to move it to “really failed”. Then find a threshold with 100% specificity that still catches at least one failure.',
      check: st => st.spec === 100 && st.tp > 0,
      why: 'No false alarms at all, but check the left group: some failures may still be missed.' },
    { text: 'Press “New data”, then find the highest threshold that still gives 100% sensitivity.',
      check: st => st.random && st.moved && st.sens === 100 && st.thr > st.minFail - 5,
      why: 'Any higher and a failure loses its bell. Any lower only adds false alarms, so specificity can only fall.' },
  ]);

  function toggle(i) {
    const nf = fail.filter(Boolean).length;
    if (fail[i] && nf === 1) { msg = 'Keep at least one failure, so sensitivity can be worked out.'; draw(); return; }
    if (!fail[i] && nf === 11) { msg = 'Keep at least one pump that did not fail, so specificity can be worked out.'; draw(); return; }
    fail[i] = !fail[i]; msg = ''; draw();
  }
  function newData() {
    prob = prob.map(() => rnd(1, 19) * 5);
    fail = prob.map(p => Math.random() * 100 < p);
    if (!fail.some(Boolean)) fail[prob.indexOf(Math.max(...prob))] = true;
    if (fail.every(Boolean)) fail[prob.indexOf(Math.min(...prob))] = false;
    thr = 50; random = true; moved = false; msg = ''; draw();
  }

  // geometry: two group panels side by side, cards inside each, a rate bar under each
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 470;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const mark = (x, y, failed) => failed
    ? s('polygon', { points: `${x},${y - 7} ${x + 7},${y} ${x},${y + 7} ${x - 7},${y}`, fill: RED })
    : s('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: C.green, 'stroke-width': 2.5 });
  const bell = (x, y) => s('g', {},
    s('path', { d: `M ${x - 6} ${y + 4} Q ${x - 6} ${y - 7} ${x} ${y - 7} Q ${x + 6} ${y - 7} ${x + 6} ${y + 4} Z`, fill: C.amber }),
    s('circle', { cx: x, cy: y + 6.5, r: 2, fill: C.amber }));

  function panel(out, x0, w, ids, title, ink, good, rate, label) {
    out.push(s('rect', { x: x0, y: 8, width: w, height: VH - 16, rx: 10, fill: 'none', stroke: ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }),
      s('text', { x: x0 + w / 2, y: 32, fill: ink, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle' }, title));
    const per = Math.max(2, Math.floor((w - 12) / 62)), cw = (w - 12) / per, chh = 66;
    ids.forEach((i, k) => {
      const x = x0 + 6 + (k % per) * cw + 2, y = 46 + Math.floor(k / per) * (chh + 6), on = prob[i] >= thr, ok = on === fail[i];
      const g = s('g', { style: 'cursor:pointer' },
        s('rect', { x, y, width: cw - 4, height: chh, rx: 6, fill: C.card, stroke: on ? C.amber : '#344264', 'stroke-width': on ? 3 : 1.5, 'fill-opacity': ok ? 1 : 0.6 }),
        s('text', { x: x + 5, y: y + 16, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('text', { x: x + (cw - 4) / 2, y: y + 38, fill: BLUE, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, prob[i] + '%'),
        mark(x + (cw - 4) / 2, y + chh - 13, fail[i]), on ? bell(x + cw - 15, y + 13) : null);
      g.addEventListener('click', () => toggle(i));
      out.push(g);
    });
    const by = VH - 74, bw = w - 24;
    out.push(s('text', { x: x0 + 12, y: by - 10, fill: C.ink, 'font-size': 14 }, label),
      s('rect', { x: x0 + 12, y: by, width: bw, height: 22, rx: 5, fill: C.bg, stroke: '#344264' }),
      s('rect', { x: x0 + 12, y: by, width: bw * rate / 100, height: 22, rx: 5, fill: good }),
      s('text', { x: x0 + w / 2, y: by + 50, fill: good, 'font-size': 22, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, pc(rate)));
  }

  function draw() {
    const st = stats(), out = [];
    const order = prob.map((_, i) => i).sort((a, b) => prob[b] - prob[a] || a - b);
    const L = order.filter(i => fail[i]), R = order.filter(i => !fail[i]);
    const share = Math.min(0.62, Math.max(0.36, (L.length + 0.5) / 13)), lw = Math.round((VW - 18) * share);
    panel(out, 4, lw, L, 'really failed', RED, RED, st.sens, NARROW ? 'caught' : 'sensitivity: caught');
    panel(out, lw + 14, VW - lw - 18, R, 'did not fail', C.green, C.green, st.spec, NARROW ? 'left alone' : 'specificity: left alone');
    svg.replaceChildren(...out);

    const F = st.tp + st.fn, N = st.tn + st.fp;
    fbox(box, [`threshold: bell if chance ≥ ${thr}%`,
      [`sensitivity = ${st.tp} ÷ ${F} = ${pc(st.sens)}`, RED], [`(caught ÷ real failures)`, C.muted],
      [`specificity = ${st.tn} ÷ ${N} = ${pc(st.spec)}`, C.green], [`(left alone ÷ did not fail)`, C.muted]]);
    note.textContent = msg || (st.sens === 100 && st.spec === 0 ? 'Bells everywhere: perfect sensitivity, zero specificity. Always look at both numbers.'
      : 'Sensitivity starts with the pumps that failed. Specificity starts with the pumps that did not fail.');
    slider.value = thr;
    const alerts = st.tp + st.fp;
    thrLabel.textContent = `Threshold ${thr}%: ${alerts} alert${alerts === 1 ? '' : 's'}`;
    chal.update({ ...st, thr, random, moved, minFail: Math.min(...prob.filter((_, i) => fail[i])) });
  }
  draw();
  return () => {};
}
