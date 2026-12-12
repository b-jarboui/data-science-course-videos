// 2.3.4 Try it: overplotting. 500 bus waits in whole minutes; transparency and jitter show the pile.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const W = [3, 10, 18, 20, 17, 13, 8, 4, 2.5, 1.5, 1, 0.8, 0.5, 0.3, 0.2, 0.2]; // weights for 0..15 minutes
  let n = 500, waits = [], jit = [], alpha = false, jitter = false, sel = -1;

  const svg = s('svg', { viewBox: '0 0 480 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const aBtn = btn('', () => { alpha = !alpha; draw(); }), jBtn = btn('', () => { jitter = !jitter; draw(); });
  const nIn = h('input', { type: 'range', min: 50, max: 1000, step: 50, value: n, 'aria-label': 'Number of trips', style: { flex: '1 1 10rem', accentColor: C.cyan, minHeight: '36px' } });
  const nLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  nIn.addEventListener('input', () => { n = +nIn.value; make(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: when dots cover each other'),
    h('p', { class: 'sub' }, 'Every bus trip gets one dot at its recorded wait, in whole minutes. Turn on transparency or a small sideways shift (jitter). Tap the ruler to count the trips at a minute.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, aBtn, jBtn),
        h('div', { class: 'sim-row' }, btn('▼ minute', () => { sel = sel < 0 ? 0 : Math.max(0, sel - 1); draw(); }),
          btn('▲ minute', () => { sel = Math.min(15, sel + 1); draw(); })),
        h('div', { class: 'sim-row' }, h('span', {}, 'Trips'), nIn, nLab),
        h('div', { class: 'sim-row' }, btn('New data (new trips)', () => make(), 'go'),
          btn('Start again', () => { alpha = jitter = false; n = 500; nIn.value = 500; sel = -1; make(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const counts = () => { const c = Array(16).fill(0); waits.forEach(w => c[w]++); return c; };
  const chal = challenges(ch, [
    { text: 'Turn on jitter. Does the height of any dot change?',
      check: st => st.jitter, why: 'No: only the sideways place changes. Height still shows the recorded wait.' },
    { text: 'Use transparency or jitter, then tap the minute with the most trips.',
      check: st => st.sel >= 0 && st.c[st.sel] === Math.max(...st.c) && (st.alpha || st.jitter), why: 'The darkest, most crowded pile is where most waits fall.' },
    { text: 'With transparency only (no jitter), set 1000 trips. Can you still tell the busy minutes apart?',
      check: st => st.n >= 1000 && st.alpha && !st.jitter, why: 'Hardly: when too many dots meet, every busy minute looks fully dark. Jitter helps again.' },
  ]);
  ch.addEventListener('click', () => draw());

  function make() {
    const tot = W.reduce((a, b) => a + b);
    waits = Array.from({ length: n }, () => { let u = Math.random() * tot, m = 0; while (u > W[m] && m < 15) { u -= W[m]; m++; } return m; });
    jit = waits.map(() => (Math.random() * 2 - 1));
    draw();
  }

  const CX = 270, HALF = 120, Y0 = 350, STEP = 21;
  const py = m => Y0 - m * STEP;
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  svg.addEventListener('pointerdown', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const m = Math.round((Y0 - q.y) / STEP); if (m >= 0 && m <= 15) { sel = m; draw(); }
  });

  function draw() {
    const k = [], c = counts();
    for (let m = 0; m <= 15; m++) {
      if (m === sel) k.push(s('rect', { x: 70, y: py(m) - STEP / 2, width: 400, height: STEP, fill: C.amber, 'fill-opacity': 0.12 }));
      k.push(s('line', { x1: 96, x2: 470, y1: py(m), y2: py(m), stroke: C.line, 'stroke-opacity': 0.6 }));
      k.push(T(84, py(m) + 5, m, m === sel ? C.amber : C.muted, 15, 'end'));
    }
    k.push(s('line', { x1: 96, x2: 96, y1: py(15) - 8, y2: Y0 + 8, stroke: C.muted, 'stroke-width': 2 }),
      T(14, 22, 'wait (minutes) ↑', C.ink, 15, 'start'));
    const op = alpha ? 0.025 : 1;   // pale enough that piles of 15, 50 and 100 dots look different
    waits.forEach((w, i) => k.push(s('circle', { cx: CX + (jitter ? jit[i] * HALF : 0), cy: py(w), r: 5, fill: C.cyan, 'fill-opacity': op })));
    svg.replaceChildren(...k);
    const top = c.indexOf(Math.max(...c)), mid = c.slice(2, 7).reduce((a, b) => a + b);
    fbox(box, [`trips: ${n}   (one dot each)`, 'dot height = recorded wait', 'sideways shift = only to see the dots',
      sel >= 0 ? [`${sel} min: ${c[sel]} trips (${Math.round(c[sel] / n * 100)}%)`, C.amber] : ['tap the ruler to count a minute', C.muted],
      [`2 to 6 min: ${mid} of ${n} trips`, C.cyan]]);
    note.textContent = !alpha && !jitter ? `${n} dots, but you see at most 16 marks: each minute's pile looks like one dot.`
      : jitter ? 'Jitter spreads each pile sideways, so you can see single dots. The most crowded rows show where waits gather.'
      : 'Darker marks show where more dots meet.';
    aBtn.textContent = alpha ? 'Transparency: on' : 'Transparency: off';
    jBtn.textContent = jitter ? 'Jitter: on' : 'Jitter: off';
    nLab.textContent = String(n);
    chal.update({ alpha, jitter, sel, top, n, c });
  }
  make();
}
