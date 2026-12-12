// 18.1.2 Try it: a denoising autoencoder learns to rebuild the clean picture from a damaged one.
// Shared design with 18.1.2 (denoising) and 18.1.3 (self-supervised); only MODE differs.
const MODE = 'dae';
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const EX_A = [4, 0, 4, 0];
  const CFG = {
    ae: { title: 'Try it: squeeze four numbers into one, then rebuild',
      sub: 'The encoder turns the four brightness numbers of a picture into one middle number. The decoder rebuilds four numbers from it. Press Step to change the weight and watch the loss fall.',
      rates: [1 / 64, 1 / 16, 1 / 8, 1 / 4, 3 / 8], rateNames: ['1/64', '1/16', '1/8', '1/4', '3/8'], rate: 1, wMin: -1, wMax: 3,
      covers: ['none'] },
    dae: { title: 'Try it: repair a damaged picture',
      sub: 'The network gets the damaged picture (grey patch) but its rebuilt picture is compared with the clean original. Press Step and watch it learn to repair the patch.',
      rates: [1 / 16, 1 / 4, 1 / 2, 1, 5 / 4], rateNames: ['1/16', '1/4', '1/2', '1', '5/4'], rate: 1, wMin: -1, wMax: 4,
      covers: ['top', 'bottom', 'left', 'all'] },
    ssl: { title: 'Try it: hide part of the picture, then predict it',
      sub: 'The computer hides some squares and keeps the real numbers as the answer. Only the hidden squares count in the loss. Press Step and watch the guesses improve.',
      rates: [1 / 16, 1 / 4, 1 / 2, 1, 5 / 4], rateNames: ['1/16', '1/4', '1/2', '1', '5/4'], rate: 1, wMin: -1, wMax: 4,
      covers: ['top', 'bottom', 'one', 'all'] },
  }[MODE];
  const COVER_SQ = { none: [], top: [0, 1], bottom: [2, 3], left: [0, 2], one: [0], all: [0, 1, 2, 3] };
  const COVER_NAME = { none: 'none', top: 'top row', bottom: 'bottom row', left: 'left column', one: 'top-left square', all: 'all four squares' };
  const SQ_NAME = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

  let A = EX_A.slice(), w0 = 0, hist, ri = CFG.rate, cover = CFG.covers[0], show = 0, timer = null, speed = 2, newData = false, last = null;
  const B = () => A.map(v => 4 - v);
  const reset = () => { hist = [w0]; last = null; };
  reset();

  const n = x => { const r = Math.round(x * 10000) / 10000; return (Object.is(r, -0) ? 0 : r) < 0 ? '−' + String(-r) : String(r); };
  const n3 = x => n(Math.round(x * 1000) / 1000);
  const hidden = () => COVER_SQ[cover];
  const inputOf = x => x.map((v, i) => hidden().includes(i) ? 2 : v);
  const counted = () => MODE === 'ssl' ? hidden() : [0, 1, 2, 3];
  const sign = i => (i % 2 === 0 ? 1 : -1);
  function run(x, w) {
    const inp = inputOf(x), Lt = inp[0] + inp[2], Rt = inp[1] + inp[3], d = (Lt - Rt) / 4, z = w * d;
    const out = [0, 1, 2, 3].map(i => 2 + sign(i) * z), cnt = counted();
    const loss = cnt.length ? cnt.reduce((p, i) => p + (out[i] - x[i]) ** 2, 0) / cnt.length : 0;
    const slope = cnt.length ? cnt.reduce((p, i) => p + 2 * (out[i] - x[i]) * sign(i) * d, 0) / cnt.length : 0;
    return { inp, Lt, Rt, d, z, out, loss, slope };
  }
  const total = w => { const a = run(A, w), b = run(B(), w); return { loss: (a.loss + b.loss) / 2, slope: (a.slope + b.slope) / 2 }; };
  const rate = () => CFG.rates[ri];
  const wNow = () => hist[hist.length - 1];

  const svg = s('svg', { viewBox: '0 0 520 470', role: 'img', 'aria-label': 'Network with four inputs, one middle neuron and four outputs, and a loss curve' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Step 0', C.green), play = btn('Play', () => toggle());
  const range = (min, max, step, val, label, fn) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: fn });
  const rateLab = h('span'), wLab = h('span'), spLab = h('span');
  const rateIn = range(0, CFG.rates.length - 1, 1, ri, 'Learning rate', () => { ri = Number(rateIn.value); stop(); reset(); draw(); });
  const wIn = range(CFG.wMin, CFG.wMax, 0.25, w0, 'Starting weight', () => { w0 = Number(wIn.value); stop(); reset(); draw(); });
  const spIn = range(1, 4, 1, speed, 'Speed', () => { speed = Number(spIn.value); if (timer) { stop(); toggle(); } draw(); });
  const showBtn = btn('Show vessel B', () => { show = 1 - show; draw(); });
  const coverBtn = CFG.covers.length > 1 ? btn('', () => { cover = CFG.covers[(CFG.covers.indexOf(cover) + 1) % CFG.covers.length]; stop(); reset(); draw(); }) : null;
  const lab = (...k) => h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' } }, ...k);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, CFG.title),
    h('p', { class: 'sub' }, CFG.sub),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance(), 'go'), play, btn('Reset', () => { stop(); reset(); draw(); })),
        h('div', { class: 'sim-row' }, lab(rateLab, rateIn), lab(spLab, spIn)),
        h('div', { class: 'sim-row' }, lab(wLab, wIn)),
        h('div', { class: 'sim-row' }, showBtn, coverBtn,
          btn('New data', () => { stop(); newPics(); newData = true; reset(); draw(); }),
          btn('Lesson example', () => { stop(); A = EX_A.slice(); newData = false; w0 = 0; wIn.value = 0; ri = CFG.rate; rateIn.value = ri; cover = CFG.covers[0]; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newPics() {
    for (let k = 0; k < 50; k++) { A = [0, 0, 0, 0].map(() => rnd(0, 4)); if (Math.abs(run(A, 1).d) >= 0.5 && A.join() !== EX_A.join()) break; }
  }
  const isEx = () => A.join() === EX_A.join() && w0 === 0 && ri === CFG.rate;
  const CH = {
    ae: [
      { text: 'With the lesson example, press Step once. What is the new weight?', check: st => st.ex && st.std && st.it >= 1,
        why: 'The slope is −8; −8 × 1/16 = −0.5, and subtracting −0.5 raises the weight from 0 to 0.5. The loss falls from 4 to 1.' },
      { text: 'Train until the loss is below 0.01.', check: st => st.std && st.loss < 0.01,
        why: 'The weight is now close to 1, where the rebuilt picture matches the original almost exactly.' },
      { text: 'Find a learning rate that makes learning fail, then press Play.', check: st => st.std && st.ri >= 3 && st.it >= 4 && st.loss >= 1,
        why: 'With a rate this big, each step jumps past weight 1 by as much as before, or more, so the loss never falls.' },
      { text: 'Press New data and train. Can one middle number always rebuild the picture perfectly?', check: st => st.nd && st.it >= 8,
        why: 'Not always: one number can only make the left squares brighter and the right squares darker by the same amount.' }],
    dae: [
      { text: 'With the lesson example, press Step once. What is the new weight?', check: st => st.ex && st.std && st.it >= 1,
        why: 'The slope is −4; −4 × 1/4 = −1, and subtracting −1 raises the weight from 0 to 1. The loss falls from 4 to 1.' },
      { text: 'Train until the repaired picture matches the clean picture (loss below 0.01).', check: st => st.std && st.loss < 0.01,
        why: 'Near weight 2 the network rebuilds the hidden top row from the visible bottom row.' },
      { text: 'Cover the bottom row instead and train. Can it still repair the picture?', check: st => st.cover === 'bottom' && st.loss < 0.01,
        why: 'Yes: the visible top row still tells which side is bright, so the network can rebuild both rows.' },
      { text: 'Cover all four squares and press Play. What happens?', check: st => st.cover === 'all' && st.it >= 5,
        why: 'Both vessels become the same grey picture, so the middle number is always 0 and the loss stays at 4.' }],
    ssl: [
      { text: 'With the lesson example, press Step once. What does it predict for the hidden top row of A?', check: st => st.ex && st.std && st.it >= 1,
        why: 'The weight rises to 1, the middle number is 1, so the top row becomes 3, 1. Each guess is off by 1, so the loss is 1.' },
      { text: 'Train until the hidden squares are predicted correctly (loss below 0.01).', check: st => st.std && st.loss < 0.01,
        why: 'Near weight 2 the guesses for the hidden top row are 4, 0 for A and 0, 4 for B.' },
      { text: 'Hide only the top-left square and train. Which weight does it settle on?', check: st => st.cover === 'one' && st.loss < 0.001,
        why: 'The encoder now gives 1.5, and the middle number must be 2 to make the top-left square 4, so the weight settles at 2 ÷ 1.5 ≈ 1.33.' },
      { text: 'Hide all four squares and press Play. Can it learn?', check: st => st.cover === 'all' && st.it >= 5,
        why: 'Nothing is visible, so nothing tells A from B: the middle number stays 0 and the computer can only guess.' }],
  }[MODE];
  const chal = challenges(ch, CH);

  function advance() {
    const w = wNow(), t = total(w);
    if (hist.length > 60 || Math.abs(w) > 1000) return stop();
    const nw = w - rate() * t.slope;
    last = { w, slope: t.slope, change: -rate() * t.slope, nw, before: t.loss, after: total(nw).loss };
    hist.push(nw); draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(advance, [0, 900, 550, 300, 140][speed]); }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'pointer-events': 'none' }, txt);
  const grey = v => { const g = Math.round(Math.max(0, Math.min(4, v)) / 4 * 225 + 20); return `rgb(${g},${g},${g})`; };
  function picture(k, x0, y0, vals, opts = {}) {
    const S = 40;
    vals.forEach((v, i) => {
      const x = x0 + (i % 2) * S, y = y0 + Math.floor(i / 2) * S, hi = (opts.mark || []).includes(i);
      k.push(s('rect', { x, y, width: S, height: S, fill: grey(v), stroke: hi ? C.amber : '#536485', 'stroke-width': hi ? 3 : 1, 'stroke-dasharray': opts.dash && hi ? '5 3' : null }));
      k.push(T(x + S / 2, y + S / 2 + 5, n3(v), v > 2.2 && v <= 4.5 ? '#0b1020' : C.ink, 15, 'middle', 700));
    });
  }
  function draw() {
    const w = wNow(), it = hist.length - 1, pic = show ? B() : A, r = run(pic, w), tl = total(w), k = [];
    const name = show ? 'B' : 'A', IY = [60, 120, 180, 240], XI = 135, XM = 260, XO = 385, YM = 150;
    // encoder and decoder lines (cyan = positive, pink = negative, thicker = bigger)
    const ew = Math.min(6, 1.2 + Math.abs(w) * 1.6);
    IY.forEach((y, i) => {
      const pos = sign(i) * w >= 0;
      k.push(s('line', { x1: XI, y1: y, x2: XM, y2: YM, stroke: w === 0 ? '#536485' : pos ? C.cyan : C.pink, 'stroke-width': w === 0 ? 1.5 : ew, opacity: 0.85 }));
      k.push(s('line', { x1: XM, y1: YM, x2: XO, y2: y, stroke: sign(i) > 0 ? C.cyan : C.pink, 'stroke-width': 2.5, opacity: 0.85 }));
    });
    picture(k, 10, 110, r.inp, { mark: MODE === 'ae' ? [] : hidden(), dash: true });
    picture(k, 430, 110, r.out, { mark: MODE === 'ssl' ? hidden() : [] });
    IY.forEach((y, i) => {
      k.push(s('circle', { cx: XI, cy: y, r: 19, fill: C.card, stroke: C.cyan, 'stroke-width': 2 }), T(XI, y + 5, n3(r.inp[i]), C.ink, 15, 'middle', 700));
      k.push(s('circle', { cx: XO, cy: y, r: 19, fill: C.card, stroke: C.green, 'stroke-width': 2 }), T(XO, y + 5, n3(r.out[i]), C.ink, 15, 'middle', 700));
    });
    k.push(s('circle', { cx: XM, cy: YM, r: 27, fill: C.card, stroke: C.amber, 'stroke-width': 3 }), T(XM, YM + 5, n3(r.z), C.amber, 16, 'middle', 700));
    k.push(T(50, 92, MODE === 'ae' ? `input ${name}` : MODE === 'dae' ? `damaged ${name}` : `covered ${name}`, C.cyan, 15, 'middle', 700),
      T(470, 92, MODE === 'ssl' ? `guess ${name}` : `rebuilt ${name}`, C.green, 15, 'middle', 700),
      T(XM, 26, `weight w = ${n(w)}`, C.amber, 16, 'middle', 700),
      T(197, 290, 'encoder', C.muted, 15), T(XM, 290, 'middle', C.amber, 15), T(323, 290, 'decoder', C.muted, 15));
    // original picture (the answer)
    k.push(T(50, 326, MODE === 'ssl' ? 'answer' : 'original', C.ink, 15, 'middle', 700));
    picture(k, 10, 340, pic, { mark: MODE === 'ssl' ? hidden() : [] });
    k.push(T(50, 446, MODE === 'ssl' ? 'hidden part' : 'the target', MODE === 'ssl' ? C.amber : C.muted, 15));
    // loss curve
    const L = 175, R = 505, TOP = 330, BOT = 425, ls = hist.map(q => total(q).loss), hiL = Math.max(1e-9, ...ls.filter(Number.isFinite).map(v => Math.min(v, 1e6)));
    const lastI = Math.max(10, it), X = i => L + (R - L) * i / lastI, Y = v => BOT - (BOT - TOP) * Math.min(v, hiL) / hiL;
    k.push(s('line', { x1: L, x2: R, y1: BOT, y2: BOT, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: L, x2: L, y1: TOP, y2: BOT, stroke: C.line, 'stroke-width': 2 }),
      T(L - 8, TOP + 5, n3(hiL), C.muted, 15, 'end'), T(L - 8, BOT + 5, '0', C.muted, 15, 'end'),
      T(L, 448, '0', C.muted, 15), T(R, 448, String(lastI), C.muted, 15, 'end'), T((L + R) / 2, 448, 'step', C.muted, 15),
      T(L + 6, TOP - 10, `loss = ${n(tl.loss)}`, C.pink, 15, 'start', 700));
    k.push(s('polyline', { points: ls.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: C.pink, 'stroke-width': 3 }));
    ls.forEach((v, i) => { if (i === it || lastI <= 20) k.push(s('circle', { cx: X(i), cy: Y(v), r: i === it ? 5 : 3, fill: C.pink })); });
    svg.replaceChildren(...k);

    counter.textContent = `Step ${it}`;
    rateLab.textContent = `Learning rate ${CFG.rateNames[ri]}`;
    wLab.textContent = `Starting weight ${n(w0)}`;
    spLab.textContent = `Speed ${speed}`;
    showBtn.textContent = show ? 'Show vessel A' : 'Show vessel B';
    if (coverBtn) coverBtn.textContent = (MODE === 'dae' ? 'Grey patch: ' : 'Hide: ') + COVER_NAME[cover];
    const cnt = counted(), lines = [];
    lines.push(`vessel ${name}: input ${r.inp.map(n).join(', ')}`,
      `encoder: (${n(r.inp[0])} + ${n(r.inp[2])} − (${n(r.inp[1])} + ${n(r.inp[3])})) ÷ 4 = ${n(r.d)}`,
      [`middle = ${n(r.d)} × ${n(w)} = ${n(r.z)}`, C.amber],
      `decoder: left 2 + ${n(r.z)}, right 2 − ${n(r.z)}`,
      (MODE === 'ssl' ? 'guess ' : 'rebuilt ') + r.out.map(n).join(', '));
    if (cnt.length) lines.push(`loss = sum of (${MODE === 'ssl' ? 'guess' : 'rebuilt'} − ${MODE === 'ae' ? 'original' : 'target'})² ÷ ${cnt.length} = ${n(r.loss)}`);
    else lines.push('no squares are counted in the loss');
    lines.push([`loss across A and B = ${n(tl.loss)}`, C.pink]);
    if (last && it > 0) lines.push('', [`step ${it}: slope ${n(last.slope)}`, C.cyan],
      [`change = −${CFG.rateNames[ri]} × ${n(last.slope)} = ${n(last.change)}`, C.cyan],
      [`w: ${n(last.w)} → ${n(last.nw)}   loss: ${n(last.before)} → ${n(last.after)}`, C.green]);
    else lines.push('', 'press Step for one learning step');
    fbox(box, lines);
    const best = MODE === 'ae' && newData ? bestLoss() : 0;
    note.textContent = Math.abs(w) > 50 ? 'The weight is running away: the learning rate is too big, so every step overshoots.'
      : MODE === 'ae' && best > 0.001 ? `With this picture the lowest possible loss is about ${n3(best)}: one middle number cannot hold every detail.`
      : MODE === 'dae' ? 'The loss compares the rebuilt picture with the clean original, not with the damaged input.'
      : MODE === 'ssl' ? 'Only the hidden squares count in the loss. Nobody labelled the vessels: the picture supplies the answer.'
      : 'Cyan lines add, pink lines subtract. Thicker encoder lines mean a bigger weight.';
    chal.update({ ex: isEx(), std: A.join() === EX_A.join() && cover === CFG.covers[0], it, loss: tl.loss, ri, nd: newData, cover });
  }
  function bestLoss() { let lo = Infinity; for (let w = -6; w <= 6; w += 0.01) lo = Math.min(lo, total(w).loss); return lo; }
  draw();
  return stop;
}
