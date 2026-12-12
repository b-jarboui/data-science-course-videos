// 16.1.2 Try it: partial dependence. Give every home the same number of calls, take the mean risk, plot a dot.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const RISK = { older: [30, 60, 90], newer: [10, 30, 50] };
  const START = ['older', 'newer', 'newer', 'older'];
  let pipes = START.slice(), setTo = null, dots = {}, newCount = 0;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a partial dependence plot'),
    h('p', { class: 'sub' }, 'Give every home the same number of calls. Each home keeps its own pipe. The mean of the new risks becomes one dot. Tap a home to flip its pipe.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Every home: 0 calls', () => set(0), 'go'), btn('1 call', () => set(1), 'go'), btn('2 calls', () => set(2), 'go')),
        h('div', { class: 'sim-row' },
          btn('Add a home', () => { if (pipes.length < 8) { pipes.push(rnd(0, 1) ? 'older' : 'newer'); reset(); } }),
          btn('Remove a home', () => { if (pipes.length > 2) { pipes.pop(); reset(); } }),
          btn('New data', () => { pipes = Array.from({ length: rnd(3, 8) }, () => (rnd(0, 1) ? 'older' : 'newer')); newCount++; reset(); }),
          btn('Lesson homes', () => { pipes = START.slice(); reset(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const meanAt = c => pipes.reduce((a, p) => a + RISK[p][c], 0) / pipes.length;
  function set(c) { setTo = c; dots[c] = meanAt(c); draw(); }
  function reset() { setTo = null; dots = {}; draw(); }
  const isLesson = () => pipes.join() === START.join();

  const chal = challenges(ch, [
    { text: 'With the lesson homes, give every home 1 call. What is the mean risk?',
      check: st => st.lesson && st.dots[1] === 45, why: 'Yes: 60 + 30 + 30 + 60 = 180, and 180 ÷ 4 = 45%.' },
    { text: 'Place all three dots to draw the whole curve for the lesson homes.',
      check: st => st.lesson && Object.keys(st.dots).length === 3, why: 'The line goes 20% → 45% → 70%: more calls, higher mean risk.' },
    { text: 'Tap homes to change pipes so the mean risk at 0 calls is exactly 15% with four homes.',
      check: st => st.n === 4 && st.dots[0] === 15, why: 'One older pipe and three newer: (30 + 10 + 10 + 10) ÷ 4 = 15%.' },
    { text: 'Make the curve as high as it can go, then draw all three dots.',
      check: st => st.allOld && Object.keys(st.dots).length === 3, why: 'With only older pipes the dots are 30%, 60%, 90%: the curve depends on the other features we kept fixed.' },
  ]);

  // layout: homes row (tap to flip), then graph
  const HX = i => 240 + (i - (pipes.length - 1) / 2) * Math.min(58, 440 / pipes.length);
  svg.addEventListener('click', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    if (q.y > 120) return;
    let best = -1, bd = 30;
    pipes.forEach((_, i) => { const d = Math.abs(q.x - HX(i)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { pipes[best] = pipes[best] === 'older' ? 'newer' : 'older'; reset(); }
  });

  function draw() {
    const k = [];
    k.push(T(240, 20, setTo === null ? 'Homes (tap to flip the pipe)' : `Every home now has ${setTo} call${setTo === 1 ? '' : 's'}`, { c: C.muted, f: 14 }));
    pipes.forEach((p, i) => {
      const x = HX(i), old = p === 'older';
      k.push(s('rect', { x: x - 24, y: 32, width: 48, height: 48, rx: 8, fill: C.card, stroke: old ? C.amber : C.cyan, 'stroke-width': 2, cursor: 'pointer' }),
        T(x, 52, String.fromCharCode(65 + i), { w: 700 }),
        T(x, 72, old ? 'old' : 'new', { c: old ? C.amber : C.cyan, f: 14 }));
      if (setTo !== null) k.push(T(x, 102, RISK[p][setTo] + '%', { c: C.ink, f: 15, w: 700 }));
    });
    // graph
    const X0 = 80, X1 = 440, Y0 = 400, Y1 = 140, gx = c => X0 + (X1 - X0) * c / 2, gy = v => Y0 - (Y0 - Y1) * v / 100;
    for (let v = 0; v <= 100; v += 25) k.push(s('line', { x1: X0, x2: X1, y1: gy(v), y2: gy(v), stroke: C.line }), T(X0 - 8, gy(v) + 5, v + '%', { a: 'end', c: C.muted, f: 14 }));
    [0, 1, 2].forEach(c => k.push(T(gx(c), Y0 + 22, c, { c: C.muted, f: 14 })));
    k.push(T((X0 + X1) / 2, 436, 'calls given to every home', { c: C.muted, f: 14 }));
    k.push(T(18, 270, 'mean risk', { c: C.muted, f: 14, a: 'middle' }));
    k[k.length - 1].setAttribute('transform', 'rotate(-90 18 270)');
    const have = [0, 1, 2].filter(c => c in dots);
    if (have.length > 1) k.push(s('polyline', { points: have.map(c => `${gx(c)},${gy(dots[c])}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    have.forEach(c => k.push(s('circle', { cx: gx(c), cy: gy(dots[c]), r: 7, fill: C.amber }),
      T(gx(c) + (c === 2 ? -12 : 12), gy(dots[c]) - 12, fmt(Math.round(dots[c] * 100) / 100) + '%', { c: C.amber, w: 700, a: c === 2 ? 'end' : 'start' })));
    svg.replaceChildren(...k);
    if (setTo === null) fbox(box, ['Partial dependence at a value', '= sum of new predictions ÷ count', '', 'Press a button to give every home', 'the same number of calls.']);
    else {
      const rs = pipes.map(p => RISK[p][setTo]), tot = rs.reduce((a, b) => a + b, 0);
      fbox(box, [`calls = ${setTo} for every home`, `sum = ${rs.join(' + ')}`, `    = ${tot}`, `count = ${rs.length}`,
        [`mean risk = ${tot} ÷ ${rs.length} = ${fmt(Math.round(tot / rs.length * 100) / 100)}%`, C.amber]]);
    }
    note.textContent = 'Model: older pipe 30 / 60 / 90%, newer pipe 10 / 30 / 50% for 0 / 1 / 2 calls. A higher line does not prove that calls cause problems.';
    chal.update({ lesson: isLesson(), dots: { ...dots }, n: pipes.length, allOld: pipes.every(p => p === 'older') });
  }
  draw();
}
