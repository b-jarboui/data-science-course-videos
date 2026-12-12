// 6.1.7 Try it: maximum likelihood, found by climbing.
// Fills 499, 500, 502, 503 (SD 2). The likelihood hill peaks at the sample mean, 501.
// Climb it step by step: uphill pull = Σ(fill − x) ÷ 4 (the slope of the log-score), change = rate × pull.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 440, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const MON = [499, 500, 502, 503];
  let data = MON.slice(), leaky = false, fresh = false, start = 496, x = start, lr = 0.3, it = 0, hist = [], lastStep = null, timer = 0, speed = 3;
  const like = c => data.reduce((p, v) => p * Math.exp(-((v - c) ** 2) / 8), 1);
  const mean = () => data.reduce((a, b) => a + b, 0) / data.length;
  const reset = () => { x = start; it = 0; hist = [like(x)]; lastStep = null; };
  reset();
  const step = () => {
    if (Math.abs(x) > 1e4) return stop();
    const pull = data.reduce((a, v) => a + (v - x), 0) / 4, ch = lr * pull, old = x;
    x = old + ch; it++; hist.push(like(x)); lastStep = { old, pull, ch };
    if (hist.length > 60) hist.shift();
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const play = () => { if (timer) return stop(); timer = setInterval(() => { step(); if (it >= 200) stop(); draw(); }, 700 / speed); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (label, min, max, st, val, on) => { const out = h('b', { style: { color: C.amber, minWidth: '3em' } }); const inp = h('input', { type: 'range', min, max, step: st, value: val, style: { flex: '1 1 8rem' } }); inp.addEventListener('input', () => on(+inp.value)); return { el: h('label', { class: 'sim-row' }, h('span', {}, label), inp, out), out }; };
  const sLr = mk('Learning rate', 0.1, 2.5, 0.1, lr, v => { lr = v; stop(); reset(); draw(); });
  const sSp = mk('Speed', 1, 10, 1, speed, v => { speed = v; if (timer) { stop(); play(); } draw(); });
  const playBtn = btn('Play', () => { play(); draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: climb the likelihood hill'),
    h('p', { class: 'sub' }, 'Start the bell at a poor candidate. Each step moves it uphill on the likelihood curve. Watch the score rise step by step.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Step', () => { stop(); step(); draw(); }, 'go'), playBtn, btn('Reset', () => { stop(); reset(); draw(); }),
          btn('New start', () => { stop(); start = 488 + Math.floor(Math.random() * 21); reset(); draw(); })),
        sLr.el, sSp.el,
        h('div', { class: 'sim-row' },
          btn('Leaky bottle: 503 → 487', () => { stop(); data = [499, 500, 502, 487]; leaky = true; fresh = false; reset(); draw(); }),
          btn('New data (4 fills)', () => { stop(); const m = 497 + Math.floor(Math.random() * 7); data = Array.from({ length: 4 }, () => Math.round(m + 2 * gauss())); leaky = false; fresh = true; reset(); draw(); }),
          btn('Monday’s data', () => { stop(); data = MON.slice(); leaky = false; fresh = false; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const at = () => Math.abs(x - mean()) < 0.01;
  const chal = challenges(ch, [
    { text: 'On Monday’s data, press Step (or Play) until the bell stops moving. Where is the top?',
      check: st => st.mon && st.at && st.it >= 1, why: 'At 501, the sample mean: (499 + 500 + 502 + 503) ÷ 4. The best centre for a bell is the plain average.' },
    { text: 'Set the learning rate to 1.0, reset, and take one step.',
      check: st => st.mon && st.lr === 1 && st.it === 1 && st.at, why: 'One step lands exactly on the top: with 4 fills and SD 2, the pull is exactly the gap to the mean.' },
    { text: 'Break it: find a learning rate that jumps past the top and never settles. Take 6 steps.',
      check: st => st.lr > 2 && st.it >= 6, why: 'Above 2, every step overshoots by more than the last gap: the guesses swing further and further out.' },
    { text: 'Press “Leaky bottle” and climb to the top. Where does it settle now?',
      check: st => st.leaky && st.at && st.it >= 1, why: 'At 497: one strange bottle pulled the answer 4 ml down. The bell model trusts every dot.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 484, HI = 510;
  const px = v => X0 + (Math.max(LO - 4, Math.min(HI + 4, v)) - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    sLr.out.textContent = lr.toFixed(1); sSp.out.textContent = speed; playBtn.textContent = timer ? 'Pause' : 'Play';
    const k = [];
    // dots + bell (top band)
    const BB = 120, BT = 40, py1 = y => BB - y * (BB - BT);
    const cp = []; for (let i = 0; i <= 200; i++) { const v = LO + (HI - LO) * i / 200; cp.push(`${px(v)},${py1(Math.exp(-((v - x) ** 2) / 8))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2.5 }));
    data.forEach(v => k.push(s('circle', { cx: px(v), cy: BB, r: 7, fill: C.cyan })));
    k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line, 'stroke-width': 2 }));
    k.push(T(X0, 22, `bell at ${fmt(Math.round(x * 100) / 100)} · step ${it}`, C.violet, 14, 'start', 700));
    // likelihood hill (middle band)
    const HB = 270, HT = 160, top = like(mean()), py2 = y => HB - y / top * (HB - HT);
    const hp = []; for (let i = 0; i <= 260; i++) { const v = LO + (HI - LO) * i / 260; hp.push(`${px(v)},${py2(like(v))}`); }
    k.push(s('polyline', { points: hp.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    k.push(s('line', { x1: px(mean()), x2: px(mean()), y1: HB, y2: HT - 6, stroke: C.amber, 'stroke-dasharray': '4 4' }));
    k.push(s('circle', { cx: px(x), cy: py2(like(x)), r: 7, fill: C.violet, stroke: C.ink, 'stroke-width': 2 }));
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 486; g <= 508; g += NARROW ? 6 : 4) k.push(T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X1, HT - 12, 'likelihood curve', C.amber, 13, 'end', 700));
    // score vs iteration (bottom band)
    const SB = 410, ST = 330, sx = i => X0 + i / 59 * (X1 - X0), sy = v => SB - v / top * (SB - ST);
    k.push(T(X0, ST - 12, 'score at each step', C.muted, 13, 'start', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: SB, y2: SB, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: X0, x2: X1, y1: sy(top), y2: sy(top), stroke: C.amber, 'stroke-dasharray': '5 4' }));
    if (hist.length > 1) k.push(s('polyline', { points: hist.map((v, i) => `${sx(i)},${sy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
    hist.forEach((v, i) => k.push(s('circle', { cx: sx(i), cy: sy(v), r: 3, fill: C.green })));
    svg.replaceChildren(...k);
    const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
    fbox(box, [
      `fills: ${data.join(', ')}  → mean ${fmt(mean())}`,
      lastStep ? `old ${f2(lastStep.old)}, pull Σ(fill − x)÷4 = ${f2(lastStep.pull)}` : 'press Step',
      lastStep ? `change = ${lr.toFixed(1)} × ${f2(lastStep.pull)} = ${f2(lastStep.ch)}` : `rate = ${lr.toFixed(1)}`,
      [`new ${f2(x)}, score ${like(x).toExponential(2)}`, C.violet],
      [`top of the hill: ${fmt(mean())} (score ${top.toFixed(3)})`, C.amber]]);
    note.textContent = Math.abs(x - mean()) > 30 ? 'The steps are too big: each one overshoots the top by more than the last.' : 'The top of the hill is the maximum likelihood estimate. For a bell model it is the sample mean.';
    chal.update({ mon: data.join() === MON.join(), at: at(), lr: Math.round(lr * 10) / 10, it, leaky });
  }
  draw();
  return () => clearInterval(timer);
}
