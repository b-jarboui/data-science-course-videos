// 12.4.2 Try it: the confusion matrix.
// The learner slides the alert threshold, taps pumps to change which ones failed, makes random pumps,
// and watches the twelve cards sort themselves into the four boxes, with challenges the sim checks itself.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const RED = '#F87171', BLUE = '#58A6FF';
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  let prob = START_P.slice(), fail = START_F.slice(), thr = 60, random = false, moved = false;

  const svg = s('svg', { viewBox: '0 0 700 520' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 5, max: 100, step: 5, value: thr, 'aria-label': 'Alert threshold', style: { flex: '1 1 12rem' } });
  const thrLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  slider.addEventListener('input', () => { thr = +slider.value; moved = true; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: sort the pumps into four boxes'),
    h('p', { class: 'sub' }, 'Each card is a pump with its predicted chance of failure. Every pump at or above the threshold gets a bell (an alert). Tap a card to switch it between failed (red diamond) and did not fail (green circle).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, slider, thrLabel),
        h('div', { class: 'sim-row' },
          btn('No alerts at all', () => { thr = 100; draw(); }),
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); thr = 60; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const counts = () => {
    const c = { tp: [], fp: [], fn: [], tn: [] };
    prob.forEach((p, i) => { const a = p >= thr; c[a ? (fail[i] ? 'tp' : 'fp') : (fail[i] ? 'fn' : 'tn')].push(i); });
    return c;
  };

  const chal = challenges(ch, [
    { text: 'Move the threshold until the missed-failures box is empty.',
      check: st => st.fn === 0 && st.F > 0,
      why: 'Every failure now has a bell, but look how the false-alarm box has grown.' },
    { text: 'Press “No alerts at all”. How many decisions are correct now?',
      check: st => st.alerts === 0 && st.F > 0,
      why: 'Many decisions are correct, yet every failure lands in the missed box. Counting correct answers alone hides this.' },
    { text: 'Press “Start again”. Tap cards so that pump 1 (90%) failed and pump 4 did not. Keep the threshold at 60%.',
      check: st => !st.random && st.fail[0] && !st.fail[3] && st.thr === 60,
      why: 'The same alerts now land in different boxes, because the boxes compare alerts with what really happened.' },
    { text: 'Press “New data (random)”, then move the slider to find a threshold with no false alarms that still catches at least one failure.',
      check: st => st.random && st.moved && st.fp === 0 && st.tp > 0,
      why: 'A high threshold can avoid false alarms, but check the missed box: it usually still holds some failures.' },
  ]);

  function toggle(i) { fail[i] = !fail[i]; draw(); }
  function newData() {
    prob = prob.map(() => rnd(1, 19) * 5);
    fail = prob.map(p => Math.random() * 100 < p);
    const top = Math.max(...prob); fail = fail.map((f, i) => f || prob[i] === top);   // the top pump fails, so challenge 4 can always be done
    thr = 50; random = true; moved = false; draw();
  }

  // geometry: cards on top (one row on a laptop, two rows on a phone), the 2 x 2 table below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 640 : 520, PER = NARROW ? 6 : 12, F = NARROW ? 1 : 1.1;
  const CELL = (VW - 20) / PER, CWD = CELL - 6, CHT = 84;
  const rowY = r => 14 + r * (CHT + 12);
  const TY = NARROW ? 250 : 160, LX = NARROW ? 88 : 150, TW = (VW - LX - 10) / 2, TH = NARROW ? 180 : 168;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const mark = (x, y, failed, r = 8) => failed
    ? s('polygon', { points: `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`, fill: RED })
    : s('circle', { cx: x, cy: y, r: r - 1, fill: 'none', stroke: C.green, 'stroke-width': 2.5 });
  const bell = (x, y) => s('g', {},
    s('path', { d: `M ${x - 6} ${y + 4} Q ${x - 6} ${y - 7} ${x} ${y - 7} Q ${x + 6} ${y - 7} ${x + 6} ${y + 4} Z`, fill: C.amber }),
    s('circle', { cx: x, cy: y + 6.5, r: 2, fill: C.amber }));

  function draw() {
    const c = counts(), out = [];
    const order = prob.map((_, i) => i).sort((a, b) => prob[b] - prob[a] || a - b);
    order.forEach((i, k) => {
      const r = Math.floor(k / PER), x = 10 + (k % PER) * CELL + 3, y = rowY(r), on = prob[i] >= thr;
      const g = s('g', { style: 'cursor:pointer' },
        s('rect', { x, y, width: CWD, height: CHT, rx: 7, fill: C.card, stroke: on ? C.amber : '#344264', 'stroke-width': on ? 3 : 1.5 }),
        s('text', { x: x + 5, y: y + 16, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('text', { x: x + CWD / 2, y: y + 46, fill: BLUE, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, prob[i] + '%'),
        mark(x + CWD / 2, y + CHT - 16, fail[i]),
        on ? bell(x + CWD - 10, y + 14) : null);
      g.addEventListener('click', () => toggle(i));
      out.push(g);
    });

    // the table: rows = what happened, columns = what the tool predicted
    const fs = 14;
    out.push(s('text', { x: LX + TW / 2, y: TY - 12, fill: C.amber, 'font-size': fs, 'text-anchor': 'middle', 'font-weight': 700 }, 'alert'),
      s('text', { x: LX + TW * 1.5, y: TY - 12, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-weight': 700 }, 'no alert'),
      s('text', { x: LX - 8, y: TY + TH / 2 - 4, fill: RED, 'font-size': fs, 'text-anchor': 'end', 'font-weight': 700 }, 'really'),
      s('text', { x: LX - 8, y: TY + TH / 2 + 14, fill: RED, 'font-size': fs, 'text-anchor': 'end', 'font-weight': 700 }, 'failed'),
      s('text', { x: LX - 8, y: TY + TH * 1.5 - 4, fill: C.green, 'font-size': fs, 'text-anchor': 'end', 'font-weight': 700 }, 'did not'),
      s('text', { x: LX - 8, y: TY + TH * 1.5 + 14, fill: C.green, 'font-size': fs, 'text-anchor': 'end', 'font-weight': 700 }, 'fail'));
    const cells = [['tp', 0, 0, 'correct alerts', 'true positive', C.green], ['fn', 1, 0, 'missed failures', 'false negative', RED],
      ['fp', 0, 1, 'false alarms', 'false positive', C.amber], ['tn', 1, 1, 'left alone', 'true negative', C.cyan]];
    for (const [key, col, row, name, tech, ink] of cells) {
      const x = LX + col * TW + 3, y = TY + row * TH + 3, w = TW - 6, hh = TH - 6, list = c[key];
      out.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: C.bg, stroke: ink, 'stroke-width': 2 }),
        s('text', { x: x + 10, y: y + 22, fill: ink, 'font-size': 15, 'font-weight': 700 }, name),
        s('text', { x: x + w - 10, y: y + hh - 10, fill: ink, 'font-size': 24, 'font-weight': 700, 'text-anchor': 'end', ...mono }, list.length),
        s('text', { x: x + 10, y: y + 42, fill: C.muted, 'font-size': 13 }, tech));
      const per = Math.max(1, Math.floor((w - 50) / 26));
      list.forEach((i, k) => {
        const cx = x + 18 + (k % per) * 26, cy = y + 66 + Math.floor(k / per) * 26;
        out.push(s('text', { x: cx, y: cy + 5, fill: C.ink, 'font-size': 13, 'text-anchor': 'middle', ...mono }, i + 1));
      });
    }
    svg.replaceChildren(...out);

    const n = 12, right = c.tp.length + c.tn.length, nF = c.tp.length + c.fn.length, alerts = c.tp.length + c.fp.length;
    fbox(box, [`threshold: bell if chance is ${thr}% or more`,
      [`true positives  = ${c.tp.length}`, C.green],
      [`false positives = ${c.fp.length}`, C.amber],
      [`false negatives = ${c.fn.length}`, RED],
      [`true negatives  = ${c.tn.length}`, C.cyan],
      `total = ${c.tp.length} + ${c.fp.length} + ${c.fn.length} + ${c.tn.length} = 12`,
      [`correct = ${c.tp.length} + ${c.tn.length} = ${right} of ${n}`, C.ink]]);
    note.textContent = alerts === 0 && nF > 0 ? `No alerts: ${right} of 12 correct, yet all ${nF} failure${nF === 1 ? ' is' : 's are'} missed.`
      : 'Each card appears in exactly one box. The numbers in the boxes are the pump numbers.';
    slider.value = thr;
    thrLabel.textContent = `Threshold ${thr}%: ${alerts} alert${alerts === 1 ? '' : 's'}`;
    chal.update({ tp: c.tp.length, fp: c.fp.length, fn: c.fn.length, alerts, F: nF, fail, thr, random, moved });
  }
  draw();
  return () => {};
}
