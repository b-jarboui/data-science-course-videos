// 15.2.9 Try it: policy gradients. The cart in B spins a wheel; each step changes the preference for moving down.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const f3 = x => String(+x.toFixed(3)), pc = x => String(+(x * 100).toFixed(1)) + '%';
  const sig = t => 1 / (1 + Math.exp(-t));
  let pref = 0, start = 0, lr = 0.1, mode = 'lesson', steps = 0, hist = [], last = null, timer = null, script = [];

  const pic = s('svg', { viewBox: '0 0 380 250', role: 'img', 'aria-label': 'Choice wheel and preference curve' });
  const curve = s('svg', { viewBox: '0 0 380 190', role: 'img', 'aria-label': 'Gap to the best return after each step' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const slLr = h('input', { type: 'range', min: 0.05, max: 2, step: 0.05, value: 0.1, 'aria-label': 'Learning rate' }), lbLr = h('span');
  const speed = h('input', { type: 'range', min: 0.5, max: 4, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const sel = h('select', { 'aria-label': 'Advantage estimates' },
    h('option', { value: 'lesson' }, 'Lesson: video’s 3 spins (4 and −4), then updated'),
    h('option', { value: 'updated' }, 'Always updated from the current policy'),
    h('option', { value: 'wrong' }, 'Wrong signs: down −4, left +4'));
  const stepB = btn('Step', () => { pause(); step(); }, 'go'), playB = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: learn how often to move down'),
    h('p', { class: 'sub' }, 'The cart is in cell B. Moving down returns 10, moving left returns 2 at the start (more as the cart learns, because it comes back to B). Each step spins the wheel and changes the preference by learning rate × advantage × factor.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, pic,
        h('div', { class: 'sim-row' }, stepB, playB, btn('Reset', () => reset(0)), btn('New start', () => reset(Math.round((Math.random() * 4 - 2) * 10) / 10))),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', slLr, ' ', lbLr), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, 'Advantages ', sel)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press Reset, keep the learning rate at 0.1, and press Step three times. What chance does moving down reach?',
      check: st => st.mode === 'lesson' && st.steps === 3 && st.start === 0 && Math.abs(st.pref - 0.61764) < 0.001, why: 'About 65%. Even the left spin raised it, because left had a negative advantage.' },
    { text: 'Press Play and bring the gap to the best return below 0.5.',
      check: st => st.gap < 0.5 && st.mode !== 'wrong', why: 'The chance of moving down nears 100%, so the expected return nears 10.' },
    { text: 'Choose “Wrong signs”, press Reset, and run until the chance of moving down is below 20%.',
      check: st => st.mode === 'wrong' && st.p < 0.2, why: 'Wrong advantage estimates push the policy the wrong way, and the expected return gets worse.' },
    { text: 'Choose the Lesson advantages, press Reset, raise the learning rate, and get the gap below 0.5 in fewer than 10 steps.',
      check: st => st.mode !== 'wrong' && st.gap < 0.5 && st.steps > 0 && st.steps < 10, why: 'A bigger learning rate takes bigger steps, so the policy changes faster.' },
  ]);

  // Same model as the video: left leads to A, which leads back to B, so the
  // return of moving left grows as the policy improves (2 at the start).
  const value = p => (1.25 + 8.75 * p) / (0.875 + 0.125 * p);
  const leftRet = p => 0.125 * value(p) + 1.25;
  function adv(p) {
    if (mode === 'wrong') return { down: -4, left: 4 };
    if (mode === 'lesson' && steps < 3) return { down: 4, left: -4 };
    return { down: 10 - value(p), left: leftRet(p) - value(p) };
  }
  function step() {
    const p = sig(pref);
    if (p > 0.99999 || p < 0.00001 || steps >= 400) return pause();
    const move = script.length ? script.shift() : (Math.random() < p ? 'down' : 'left');
    const a = adv(p)[move], factor = move === 'down' ? 1 - p : -p, change = lr * a * factor, old = pref;
    pref += change; steps++;
    last = { move, a, factor, change, old, p, lr };
    hist.push(10 - value(sig(pref)));
    draw();
  }
  function reset(t) {
    pause(); pref = start = t; steps = 0; last = null; hist = [10 - value(sig(t))];
    script = mode === 'lesson' && t === 0 ? ['down', 'down', 'left'] : [];
    draw();
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause'; timer = setInterval(step, 700 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  slLr.addEventListener('input', () => { lr = Math.round(+slLr.value * 100) / 100; draw(); });
  sel.addEventListener('change', () => { mode = sel.value; reset(start); });

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);

  function drawPic() {
    const p = sig(pref), cx = 92, cy = 120, r = 74, k = [];
    const pt = a => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const arc = (a0, a1, fill) => {
      if (a1 - a0 >= 2 * Math.PI - 1e-6) return s('circle', { cx, cy, r, fill });
      const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
      return s('path', { d: `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1} Z`, fill });
    };
    const ad = p * 2 * Math.PI;
    if (p > 1e-4) k.push(arc(0, ad, C.cyan));
    if (p < 1 - 1e-4) k.push(arc(ad, 2 * Math.PI, C.pink));
    k.push(s('circle', { cx, cy, r, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 }));
    k.push(T(cx, 28, 'down ' + pc(p), C.cyan, 15, 'middle', 700), T(cx, 226, 'left ' + pc(1 - p), C.pink, 15, 'middle', 700));
    if (last) k.push(T(cx, cy + 5, 'spun: ' + last.move, C.bg, 14, 'middle', 700));
    // preference curve
    const L = 205, R = 370, TOP = 40, B = 200, x = t => L + (R - L) * (t + 4) / 8, y = q => B - (B - TOP) * q;
    k.push(T(L, 24, 'Chance of down', C.ink, 14, 'start'), s('line', { x1: L, x2: R, y1: B, y2: B, stroke: C.muted }), s('line', { x1: L, x2: L, y1: TOP, y2: B, stroke: C.muted }),
      T(L - 4, TOP + 4, '1', C.muted, 13, 'end'), T(L - 4, B + 4, '0', C.muted, 13, 'end'), T(x(-4), B + 18, '−4', C.muted, 13), T(x(0), B + 18, '0', C.muted, 13), T(x(4), B + 18, '4', C.muted, 13),
      T(R, B + 38, 'preference', C.muted, 13, 'end'));
    const pts = []; for (let t = -4; t <= 4.001; t += 0.25) pts.push(`${x(t)},${y(sig(t))}`);
    k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2 }));
    const tp = Math.max(-4, Math.min(4, pref));
    k.push(s('circle', { cx: x(tp), cy: y(sig(tp)), r: 6, fill: C.amber }));
    if (pref > 4) k.push(T(R, B - 10, 'beyond 4 ▶', C.amber, 13, 'end', 700));
    else if (pref < -4) k.push(T(L + 6, TOP + 20, '◀ below −4', C.amber, 13, 'start', 700));
    pic.replaceChildren(...k);
  }
  function drawCurve() {
    const L = 48, R = 365, TOP = 30, B = 150, n = Math.max(10, hist.length - 1), max = Math.max(8, Math.ceil(Math.max(...hist)));
    const x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / max;
    const k = [T(L, 14, 'Gap to best return (10)', C.ink, 14, 'start'), T(R, 184, 'Step ' + steps, C.muted, 13, 'end'),
      s('line', { x1: L, x2: R, y1: B, y2: B, stroke: C.muted }), T(L - 6, B + 4, '0', C.muted, 13, 'end'), T(L - 6, TOP + 4, String(max), C.muted, 13, 'end'),
      T(L - 6, y(4) + 4, '4', C.muted, 13, 'end'), s('line', { x1: L, x2: R, y1: y(4), y2: y(4), stroke: C.line }),
      s('polyline', { points: hist.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 })];
    if (hist.length < 60) hist.forEach((v, i) => k.push(s('circle', { cx: x(i), cy: y(v), r: 3.5, fill: C.cyan })));
    curve.replaceChildren(...k);
  }
  function draw() {
    const p = sig(pref), gap = 10 - value(p), a = adv(p);
    lbLr.textContent = String(lr); sel.value = mode;
    drawPic(); drawCurve();
    const lines = [`Step ${steps} · learning rate ${lr}`];
    if (last) lines.push(`Spun: ${last.move} · advantage ${f3(last.a)}`,
      `factor = ${last.move === 'down' ? '1 − chance of down' : '− chance of down'} = ${f3(last.factor)}`,
      `change = ${last.lr} × ${f3(last.a)} × ${f3(last.factor)} = ${f3(last.change)}`,
      [`preference ${f3(last.old)} → ${f3(pref)}`, C.amber]);
    else lines.push(`Advantages now: down ${f3(a.down)}, left ${f3(a.left)}`, [`preference = ${f3(pref)}`, C.amber]);
    lines.push([`chance of down = ${pc(p)}`, C.cyan], `expected return = ${f3(value(p))} · gap = ${f3(gap)}`);
    fbox(box, lines);
    note.textContent = mode === 'wrong' ? 'With wrong advantage estimates, the policy learns to choose the worse move more often.'
      : 'A positive advantage makes the chosen move more likely. A negative advantage makes it less likely.';
    chal.update({ mode, steps, lr, start, gap, p, pref });
  }
  reset(0);
  return pause;
}
