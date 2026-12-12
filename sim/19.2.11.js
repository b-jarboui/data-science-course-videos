// 19.2.11 Try it: architecture families as patterns of allowed attention connections.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const WORDS = ['the', 'red', 'cup', 'fell', 'down', 'now'], DEC = ['it', 'fell', 'down'];
  const ARCH = { enc: 'Encoder-only', dec: 'Decoder-only', ed: 'Encoder-decoder' };
  let arch = 'enc', n = 4, m = 1, tap = null;

  const svg = s('svg', { viewBox: '0 0 480 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const archBtns = Object.keys(ARCH).map(a => btn(ARCH[a], () => { arch = a; tap = null; draw(); }));
  const nIn = h('input', { type: 'range', min: 2, max: 6, step: 1, value: n, oninput: e => { n = +e.target.value; tap = null; draw(); } });
  const mIn = h('input', { type: 'range', min: 1, max: 3, step: 1, value: m, oninput: e => { m = +e.target.value; tap = null; draw(); } });
  const nLab = h('span'), mLab = h('span'), mRow = h('label', { class: 'sim-row' }, mLab, mIn);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: three architecture families'),
    h('p', { class: 'sub' }, 'Each square is one attention connection: the row token receives information from the column token. Bright squares are allowed. Tap a square to ask why.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...archBtns),
        h('label', { class: 'sim-row' }, nLab, nIn), mRow,
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            tap = null;
            for (let t = 0; t < 60; t++) {   // fresh sizes must not already solve the current challenge
              n = rnd(2, 6); m = rnd(1, 3);
              if (!CH[chal.index].check({ arch, n, m, tap })) break;
            }
            draw(); }),
          btn('Reset', () => { arch = 'enc'; n = 4; m = 1; tap = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const tri = k => k * (k + 1) / 2;
  const CH = [
    { text: 'Choose a design where red can receive information from cup, then tap that square.', check: st => st.tap && st.tap.g !== 'dec' && st.tap.g !== 'cross' && st.tap.r === 1 && st.tap.c === 2 && st.tap.ok,
      why: 'In an encoder every token can look at every token, including later ones, so red can use cup.' },
    { text: 'Build a decoder-only model with 5 tokens. How many connections are allowed?', check: st => st.arch === 'dec' && st.n === 5,
      why: '1 + 2 + 3 + 4 + 5 = 15 allowed; 25 − 15 = 10 are blocked by the causal mask.' },
    { text: 'In encoder-decoder with 4 original tokens, let the decoder write 2 tokens. How many cross-attention connections?', check: st => st.arch === 'ed' && st.n === 4 && st.m === 2,
      why: '2 decoder queries × 4 encoder keys = 8 cross-attention connections.' },
    { text: 'Find the length where decoder-only blocks exactly 15 connections.', check: st => st.arch === 'dec' && st.n === 6,
      why: 'With 6 tokens: 36 squares, 1 + 2 + … + 6 = 21 allowed, so 15 blocked.' },
  ];
  const chal = challenges(ch, CH);

  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  let hits = [];
  function grid(k, g, x0, y0, rows, cols, cs, ok, title, col) {
    k.push(T(x0, y0 - 40, title, { anchor: 'start', fill: col, size: 14, bold: true }));
    cols.forEach((w, c) => k.push(T(x0 + c * cs + cs / 2, y0 - 10, w, { size: 14, fill: C.muted })));
    rows.forEach((w, r) => {
      k.push(T(x0 - 8, y0 + r * cs + cs / 2 + 5, w, { anchor: 'end', size: 14, fill: C.muted }));
      cols.forEach((_, c) => {
        const a = ok(r, c), t = tap && tap.g === g && tap.r === r && tap.c === c;
        k.push(s('rect', { x: x0 + c * cs + 2, y: y0 + r * cs + 2, width: cs - 4, height: cs - 4, rx: 5,
          fill: a ? col : '#151a2c', 'fill-opacity': a ? 0.75 : 1, stroke: t ? C.ink : a ? col : C.line, 'stroke-width': t ? 3 : 1, 'stroke-dasharray': a ? null : '4 3' }));
        hits.push({ g, r, c, x: x0 + c * cs, y: y0 + r * cs, cs, ok: a, rw: w, cw: cols[c] });
      });
    });
  }

  function draw() {
    const k = [], enc = WORDS.slice(0, n), dec = DEC.slice(0, m);
    hits = [];
    let lines;
    if (arch !== 'ed') {
      const cs = Math.min(62, Math.floor(330 / n)), x0 = 90 + (330 - cs * n) / 2;
      grid(k, arch, x0, 70, enc, enc, cs, arch === 'enc' ? () => true : (r, c) => c <= r, arch === 'enc' ? 'ENCODER: all tokens see all tokens' : 'DECODER: causal mask (no future tokens)', arch === 'enc' ? C.violet : C.amber);
      const allow = arch === 'enc' ? n * n : tri(n);
      k.push(T(240, 455, `${allow} allowed, ${n * n - allow} blocked`, { size: 17, bold: true, fill: C.green }));
      lines = arch === 'enc' ? [`allowed = ${n} × ${n} = ${n * n}`, 'blocked = 0']
        : [`allowed = ${[...Array(n)].map((_, i) => i + 1).join(' + ')} = ${tri(n)}`, `blocked = ${n * n} − ${tri(n)} = ${n * n - tri(n)}`];
    } else {
      const cs = n > 4 ? 34 : 40, x0 = 70;
      grid(k, 'enc', x0, 56, enc, enc, cs, () => true, 'ENCODER self-attention', C.violet);
      const y1 = 56 + n * cs + 52;
      grid(k, 'cross', x0, y1, dec, enc, cs, () => true, 'CROSS-ATTENTION', C.cyan);
      const x2 = x0 + n * cs + 50;
      grid(k, 'dec', x2, y1, dec, dec, cs, (r, c) => c <= r, 'DECODER', C.amber);
      lines = [`encoder: ${n} × ${n} = ${n * n}`, `decoder (causal): ${tri(m)}`, [`cross: ${m} × ${n} = ${m * n}`, C.cyan]];
    }
    svg.replaceChildren(...k);
    fbox(box, [[ARCH[arch], C.amber], ...lines]);
    if (tap) {
      const why = tap.g === 'cross' ? 'cross-attention: a decoder query may look at every encoder token'
        : tap.ok ? (tap.g === 'enc' ? 'an encoder lets every token see every token' : (tap.r === tap.c ? 'a token can always see itself' : 'this token comes earlier, so it is allowed'))
        : 'blocked: this token comes later, so the causal mask hides it';
      note.textContent = `${tap.rw} ← ${tap.cw}: ${why}.`;
    } else note.textContent = 'Encoder-only reads, decoder-only generates, and encoder-decoder creates one sequence using another.';
    archBtns.forEach((b, i) => { b.className = 'sim-btn ' + (Object.keys(ARCH)[i] === arch ? 'go' : ''); });
    nIn.value = n; mIn.value = m;
    nLab.textContent = `Original tokens: ${n} `; mLab.textContent = `Decoder tokens: ${m} `;
    mRow.style.display = arch === 'ed' ? '' : 'none';
    chal.update({ arch, n, m, tap });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), t = hits.find(o => p.x >= o.x && p.x < o.x + o.cs && p.y >= o.y && p.y < o.y + o.cs);
    if (t) { tap = t; draw(); }
  });
  draw();
}
