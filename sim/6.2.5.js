// 6.2.5 Try it: proportion intervals.
// k on time out of n. Simple (Wald) net: p̂ ± 1.96 √(p̂(1−p̂)/n) can spill past 100%.
// Wilson net: keep every candidate rate p₀ with |p̂ − p₀| ≤ 1.96 √(p₀(1−p₀)/n). Test candidates one by one.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 300, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const Z = 1.96;
  let N = 16, K = 12, P0 = 0.5;
  const sN = slider('Deliveries n', 5, 100, 1, N, v => { N = v; K = Math.min(K, N); sK.inp.max = N; sK.inp.value = K; draw(); });
  const sK = slider('On time k', 0, 16, 1, K, v => { K = v; draw(); });
  const sP = slider('Candidate rate', 0.01, 0.99, 0.01, P0, v => { P0 = v; draw(); });
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wald = () => { const p = K / N, m = Z * Math.sqrt(p * (1 - p) / N); return [p - m, p + m]; };
  const wilson = () => { const p = K / N, d = 1 + Z * Z / N, c = (p + Z * Z / (2 * N)) / d, m = Z * Math.sqrt(p * (1 - p) / N + Z * Z / (4 * N * N)) / d; return [c - m, c + m, c]; };
  const keep = p0 => Math.abs(K / N - p0) <= Z * Math.sqrt(p0 * (1 - p0) / N);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a net for an on-time share'),
    h('p', { class: 'sub' }, 'Set how many of Sami’s deliveries were on time. Compare the simple net with the Wilson net, and test candidate rates yourself.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sN.el, sK.el, sP.el,
        h('div', { class: 'sim-row' },
          btn('Sami: 15 of 16', () => { N = 16; K = 15; sN.inp.value = 16; sK.inp.max = 16; sK.inp.value = 15; draw(); }),
          btn('New data (random)', () => { N = 10 + Math.floor(Math.random() * 91); K = Math.round(N * (0.5 + Math.random() * 0.5)); sN.inp.value = N; sK.inp.max = N; sK.inp.value = K; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set 15 on time out of 16. Where does the simple net end?',
      check: st => st.N === 16 && st.K === 15, why: 'Past 100%: about 82% to 106%. Impossible, so the simple net breaks near the wall. Wilson gives about 72% to 99%.' },
    { text: 'With 15 of 16, test the candidate rate 99%. Keep or reject?',
      check: st => st.N === 16 && st.K === 15 && st.P0 === 0.99, why: 'Reject: at 99% a late delivery should be very rare, so 1 late in 16 is too surprising.' },
    { text: 'Now test 70%, then 72%. Where is the lower end of the net?',
      check: st => st.N === 16 && st.K === 15 && st.seen70 && st.P0 === 0.72, why: '70% is rejected and 72% kept: each candidate is judged with its own standard error.' },
    { text: 'Make every delivery on time (k = n). What does the simple net say?',
      check: st => st.K === st.N, why: 'A net of zero width at 100%: it claims to be certain. Wilson still gives an honest range below 100%.' },
  ]);

  let seen70 = false;
  const X0 = NARROW ? 24 : 34, X1 = VW - 18, LO = 0, HI = 1.1;
  const px = v => X0 + (Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    sN.out.textContent = N; sK.out.textContent = K; sP.out.textContent = Math.round(P0 * 100) + '%';
    if (N === 16 && K === 15 && Math.abs(P0 - 0.7) < 1e-9) seen70 = true;
    const p = K / N, [wl, wh] = wald(), [vl, vh, vc] = wilson(), k = [];
    k.push(s('rect', { x: px(1), y: 30, width: px(HI) - px(1), height: 200, fill: C.pink, 'fill-opacity': .1 }));
    k.push(s('line', { x1: px(1), x2: px(1), y1: 30, y2: 230, stroke: C.pink, 'stroke-width': 2 }), T(px(1) - 4, 24, 'wall: 100%', C.pink, 13, 'end'));
    const row = (a, b, y, col, label) => {
      k.push(s('line', { x1: px(a), x2: px(b), y1: y, y2: y, stroke: col, 'stroke-width': 8, 'stroke-linecap': 'round' }));
      k.push(T(X0, y - 16, label, col, 14, 'start', 700));
    };
    row(wl, wh, 80, C.muted, `simple: ${(wl * 100).toFixed(0)}% to ${(wh * 100).toFixed(0)}%`);
    k.push(s('circle', { cx: px(p), cy: 80, r: 6, fill: C.ink }));
    row(vl, vh, 145, C.cyan, `Wilson: ${(vl * 100).toFixed(0)}% to ${(vh * 100).toFixed(0)}%`);
    k.push(s('circle', { cx: px(vc), cy: 145, r: 6, fill: C.ink }));
    const kp = keep(P0);
    k.push(s('path', { d: `M${px(P0)},190 l-9,-16 h18 z`, fill: kp ? C.green : C.pink }));
    k.push(T(Math.max(X0 + 70, Math.min(X1 - 70, px(P0))), 212, `${Math.round(P0 * 100)}%: ${kp ? 'keep' : 'reject'}`, kp ? C.green : C.pink, 14, 'middle', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: 230, y2: 230, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= 100; g += NARROW ? 25 : 10) k.push(T(px(g / 100), 252, g + '%', C.muted, 13));
    svg.replaceChildren(...k);
    const se0 = Math.sqrt(P0 * (1 - P0) / N);
    fbox(box, [
      `p̂ = ${K} ÷ ${N} = ${(p * 100).toFixed(1)}%`,
      `simple SE = √(${p.toFixed(3)}×${(1 - p).toFixed(3)}÷${N}) = ${Math.sqrt(p * (1 - p) / N).toFixed(3)}`,
      [`candidate ${Math.round(P0 * 100)}%: its SE = ${se0.toFixed(3)}`, kp ? C.green : C.pink],
      [`gap ${Math.abs(p - P0).toFixed(3)} vs 1.96 × SE = ${(Z * se0).toFixed(3)} → ${kp ? 'keep' : 'reject'}`, kp ? C.green : C.pink],
      [`Wilson centre ≈ ${(vc * 100).toFixed(0)}% (pulled from the wall)`, C.cyan]]);
    note.textContent = 'The Wilson net is the set of all kept candidates. It never spills below 0% or above 100%.';
    chal.update({ N, K, P0: Math.round(P0 * 100) / 100, seen70 });
  }
  draw();
}
