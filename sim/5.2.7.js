// 5.2.7 Try it: beta proportions.
// The share of faulty seals in a batch lives between 0 and 1. Shape numbers a and b set the beta curve:
// mean = a / (a + b); a bigger a + b makes it narrower. Shade the area above a cut-off and simulate batches.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 330, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const comb = (n, k) => fact(n) / (fact(k) * fact(n - k));

  let A = 2, B = 8, cut = 0.5, shares = [];
  const pdf = x => x < 0 || x > 1 ? 0 : fact(A + B - 1) / (fact(A - 1) * fact(B - 1)) * x ** (A - 1) * (1 - x) ** (B - 1);
  // P(X > c) for integer a, b equals P(Binomial(a + b − 1, c) ≤ a − 1)
  const tail = c => { let p = 0; const n = A + B - 1; for (let j = 0; j <= A - 1; j++) p += comb(n, j) * c ** j * (1 - c) ** (n - j); return p; };
  const draw1 = () => { let ga = 0, gb = 0; for (let i = 0; i < A; i++) ga -= Math.log(1 - Math.random()); for (let i = 0; i < B; i++) gb -= Math.log(1 - Math.random()); return ga / (ga + gb); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sa = slider('a (pulls right)', 1, 20, 1, A, v => { A = v; shares = []; draw(); });
  const sb = slider('b (pulls left)', 1, 20, 1, B, v => { B = v; shares = []; draw(); });
  const sc = slider('Cut-off', 0.05, 0.95, 0.05, cut, v => { cut = v; draw(); });
  const set = (a, b) => { A = a; B = b; sa.inp.value = a; sb.inp.value = b; shares = []; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shape a share between 0 and 1'),
    h('p', { class: 'sub' }, 'Move a and b to shape the curve. The shaded area right of the cut-off is the chance of a batch with more faulty seals than that.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sa.el, sb.el, sc.el,
        h('div', { class: 'sim-row' },
          btn('Simulate 200 batches', () => { for (let i = 0; i < 200; i++) shares.push(draw1()); draw(); }, 'go'),
          btn('New data (random a, b)', () => set(1 + Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 12))),
          btn('Start again', () => { cut = 0.5; sc.inp.value = 0.5; set(2, 8); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make the curve flat: nobody pulls harder.',
      check: st => st.A === 1 && st.B === 1, why: 'a = 1 and b = 1 give the uniform law: every share equally likely.' },
    { text: 'With a = 2 and b = 8, set the cut-off to 0.4. How often is a batch worse than 4 in 10?',
      check: st => st.A === 2 && st.B === 8 && Math.abs(st.cut - 0.4) < 1e-9, why: 'About 0.07: roughly 7 batches in 100.' },
    { text: 'Keep the mean at 0.2 but make the curve narrower than a = 2, b = 8.',
      check: st => st.A * 5 === st.A + st.B && st.A + st.B > 10, why: 'Same mean a ÷ (a + b) = 0.2, bigger a + b: less variation between batches, fewer bad ones.' },
    { text: 'Make the mirror image of a = 2, b = 8: mean 0.8, for good seals instead of faulty ones.',
      check: st => st.A === 8 && st.B === 2, why: 'Swapping a and b mirrors the curve: 8 ÷ (8 + 2) = 0.8.' },
  ]);

  const X0 = NARROW ? 20 : 28, X1 = VW - X0, BASE = VH - 50, TOP = 44;
  const px = x => X0 + x * (X1 - X0);
  function draw() {
    sa.out.textContent = A; sb.out.textContent = B; sc.out.textContent = cut.toFixed(2);
    const n = shares.length, nb = 20, cnt = new Array(nb).fill(0);
    shares.forEach(x => cnt[Math.min(nb - 1, Math.floor(x * nb))]++);
    const hs = cnt.map(c => n ? c / (n / nb) : 0);
    let mx = 0; for (let i = 0; i <= 200; i++) mx = Math.max(mx, pdf(i / 200));
    const ymax = Math.max(mx, ...hs, 6) * 1.1, /* fixed floor so a narrower curve really looks taller */ py = y => BASE - y / ymax * (BASE - TOP);
    const k = [];
    const sh = []; for (let i = 0; i <= 80; i++) { const x = cut + (1 - cut) * i / 80; sh.push(`${px(x)},${py(pdf(x))}`); }
    k.push(s('polygon', { points: `${px(cut)},${BASE} ${sh.join(' ')} ${px(1)},${BASE}`, fill: C.pink, 'fill-opacity': .45 }));
    hs.forEach((v, i) => { if (v > 0) k.push(s('rect', { x: px(i / nb) + .5, y: py(v), width: px(1 / nb) - px(0) - 1, height: BASE - py(v), fill: C.cyan, 'fill-opacity': .35 })); });
    const cp = []; for (let i = 0; i <= 200; i++) cp.push(`${px(i / 200)},${py(pdf(i / 200))}`);
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }));
    const m = A / (A + B);
    k.push(s('line', { x1: px(m), x2: px(m), y1: BASE, y2: TOP - 4, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      T(Math.min(Math.max(px(m), X0 + 50), X1 - 50), TOP - 12, `mean ${fmt(Math.round(m * 1000) / 1000)}`, C.amber, 14, 'middle', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: BASE, y2: BASE, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= 10; g += NARROW ? 2 : 1) k.push(s('line', { x1: px(g / 10), x2: px(g / 10), y1: BASE, y2: BASE + 5, stroke: C.muted }), T(px(g / 10), BASE + 22, fmt(g / 10), C.muted, 13));
    k.push(T(X1, BASE + 42, 'share faulty', C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    const P = tail(cut), over = n ? shares.filter(x => x > cut).length / n : 0;
    fbox(box, [
      `share follows beta (a = ${A}, b = ${B})`,
      `mean = a ÷ (a + b) = ${A} ÷ ${A + B} ${(A * 1000) % (A + B) === 0 ? '=' : '≈'} ${fmt(Math.round(m * 1000) / 1000)}`,
      `a + b = ${A + B}  (same mean, bigger a + b = narrower)`,
      [`chance share > ${cut.toFixed(2)} ≈ ${P.toFixed(3)}`, C.pink],
      n ? [`sim: ${shares.filter(x => x > cut).length} of ${n} = ${over.toFixed(3)}`, C.cyan] : ['sim: press “Simulate 200 batches”', C.muted]]);
    note.textContent = 'Nothing falls below 0 or above 1: a share cannot be negative or more than the whole.';
    chal.update({ A, B, cut });
  }
  draw();
}
