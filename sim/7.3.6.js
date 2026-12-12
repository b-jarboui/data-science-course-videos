// 7.3.6 Try it: McNemar's test.
// The learner sets the four kinds of matched tickets (resolved by both, neither, only old, only new),
// sees that only the disagreements count, McNemar's (b − c)² ÷ (b + c) with its chi-square p-value,
// the exact binomial check, the wrong two-group answer, and can flip coins for the disagreements.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const KINDS = [['Resolved by both', C.muted], ['Only old resolved (b)', C.amber], ['Only new resolved (c)', C.cyan], ['Resolved by neither', C.muted]];
  let v = [20, 3, 12, 15], sims = null, runs = 0, hits = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const labs = KINDS.map(() => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '2rem' } }));
  const ins = KINDS.map(([t], i) => h('input', { type: 'range', min: 0, max: 40, step: 1, value: v[i], 'aria-label': t, style: { flex: '1 1 8rem' },
    oninput: () => { v = ins.map(el => +el.value); changed(); } }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: McNemar’s test for matched pairs'),
    h('p', { class: 'sub' }, 'Every ticket is answered twice, once by each script. Hollow tickets agree (green: both resolved, grey: neither) and tell us nothing. Only the disagreements count: amber when only the old script resolved it, cyan when only the new one did.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...KINDS.map(([t, col], i) => h('div', { class: 'sim-row' }, h('span', { style: { color: col === C.muted ? C.ink : col, minWidth: '11rem' } }, t), ins[i], labs[i])),
        h('div', { class: 'sim-row' },
          btn('Flip 1,000 rounds of coins', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // erfc accurate to about 1 part in 10 million; chi-square with 1 df: P(X ≥ x) = erfc(√(x/2))
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const comb = (n, k) => { let r = 1; for (let j = 0; j < k; j++) r = r * (n - j) / (j + 1); return r; };
  function stats() {
    const [a, b, c, d] = v, m = b + c, N = a + b + c + d;
    const x = m ? (b - c) ** 2 / m : 0, p = m ? Math.min(1, erfc(Math.sqrt(x / 2))) : 1;
    const pmf = Array.from({ length: m + 1 }, (_, k) => comb(m, k) / 2 ** m);
    const far = k => Math.abs(2 * k - m) >= Math.abs(2 * c - m);
    const exact = Math.min(1, pmf.reduce((t, q, k) => t + (far(k) ? q : 0), 0));
    // the trap: treating old and new as two separate groups (two-proportion z-test)
    const p1 = N ? (a + b) / N : 0, p2 = N ? (a + c) / N : 0, pp = (p1 + p2) / 2, se = Math.sqrt(pp * (1 - pp) * 2 / Math.max(N, 1));
    const zt = se > 0 ? (p2 - p1) / se : 0, pt = se > 0 ? Math.min(1, erfc(Math.abs(zt) / Math.SQRT2)) : null;
    return { a, b, c, d, m, N, x, p, pmf, far, exact, zt, pt };
  }
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3);

  const chal = challenges(ch, [
    { text: 'Change the number resolved by both (keep 3 and 12). Does McNemar’s statistic change?',
      check: st => st.b === 3 && st.c === 12 && st.a !== 20,
      why: 'No, it stays 5.4: tickets where both scripts agree say nothing about which script is better. Only the separate-groups answer moves.' },
    { text: 'Make the disagreements perfectly balanced (the same number each way, at least one).',
      check: st => st.b === st.c && st.b > 0,
      why: 'b − c = 0, so the statistic is 0 and p = 1: no lean either way.' },
    { text: 'Set only 2 tickets for old and 7 for new (under 10 disagreements). Compare the chi-square p with the exact binomial p.',
      check: st => st.b === 2 && st.c === 7,
      why: 'Chi-square says about 0.096, the exact binomial says about 0.18. With so few disagreements the curve is rough: trust the exact test.' },
    { text: 'Press “Flip 1,000 rounds of coins”: every disagreement becomes a fair coin. How often is luck as lopsided as yours?',
      check: st => st.runs >= 1000,
      why: 'For 3 against 12, only about 3 or 4 rounds in 100: close to the exact p of 0.035. Lopsided disagreements are rare when the scripts are equal.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);
  const X0 = 20, X1 = VW - 20, COLS = NARROW ? 20 : 32, BT = 215, BB = 375;
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  function clearSims() { cancelAnimationFrame(anim); sims = null; runs = 0; hits = 0; }
  function changed() { clearSims(); draw(); }
  function animate(total) {
    cancelAnimationFrame(anim);
    const st = stats(); if (!st.m) return;
    if (!sims) sims = new Array(st.m + 1).fill(0);
    let left = total;
    const step = () => {
      const k = Math.min(25, left);
      for (let i = 0; i < k; i++) {
        let cc = 0; for (let j = 0; j < st.m; j++) if (Math.random() < 0.5) cc++;
        sims[cc]++; runs++; if (st.far(cc)) hits++;
      }
      left -= k; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setV(n) { v = n.slice(); ins.forEach((el, i) => el.value = v[i]); changed(); }
  function fresh() {
    const b = Math.floor(Math.random() * 12), c = Math.floor(Math.random() * 16);
    setV([10 + Math.floor(Math.random() * 25), b, c, 5 + Math.floor(Math.random() * 20)]);
  }
  function reset() { setV([20, 3, 12, 15]); }

  function draw() {
    const st = stats(), out = [];
    // the tickets: disagreements first so they stand out
    const order = [[1, C.amber], [2, C.cyan], [0, C.green], [3, C.muted]], cw = (X1 - X0) / COLS, r = Math.min(7, cw * 0.36);
    out.push(s('text', { x: X0, y: 20, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, `${st.N} matched tickets · ${st.m} disagree`));
    let k = 0;
    order.forEach(([i, col]) => { for (let j = 0; j < v[i]; j++, k++) {
      const x = X0 + cw * (k % COLS + 0.5), y = 40 + Math.floor(k / COLS) * (2 * r + 4);
      const agree = i === 0 || i === 3;
      out.push(s('circle', { cx: x, cy: y, r, fill: agree ? 'none' : col, stroke: col, 'stroke-width': 1.5, opacity: agree ? 0.45 : 1 }));
    } });
    const rowsH = 40 + Math.ceil(160 / COLS) * (2 * r + 4);
    out.push(s('text', { x: X0, y: rowsH + 8, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700, 'font-family': mono }, `b = ${st.b}`));
    out.push(s('text', { x: X0 + (NARROW ? 90 : 110), y: rowsH + 8, fill: C.cyan, 'font-size': 14 * F, 'font-weight': 700, 'font-family': mono }, `c = ${st.c}`));
    out.push(s('text', { x: X1, y: rowsH + 8, fill: C.pink, 'font-size': 14 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': 'end' }, st.m ? `stat = ${st.x.toFixed(2)}` : 'stat: none'));

    // if the scripts are equal: how the disagreements split (exact binomial chances)
    if (st.m) {
      const n = st.m + 1, bw = (X1 - X0) / n, ymax = Math.max(...st.pmf, ...(sims && runs ? sims.map(q => q / runs) : [0])) * 1.1, y = q => BB - q / ymax * (BB - BT);
      out.push(s('text', { x: X0, y: BT - 14, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, `If the scripts are equal: how ${st.m} disagreements split`));
      const every = Math.ceil((NARROW ? 26 : 22) / bw);
      st.pmf.forEach((q, j) => {
        const x = X0 + j * bw, t = st.far(j);
        out.push(s('rect', { x: x + bw * 0.12, y: y(q), width: bw * 0.76, height: BB - y(q), rx: 2, fill: t ? C.pink : C.cyan, 'fill-opacity': t ? 0.9 : 0.45, stroke: j === st.c ? C.ink : 'none', 'stroke-width': 2 }));
        if (sims && runs) { const f = sims[j] / runs; out.push(s('rect', { x: x + bw * 0.12, y: y(f), width: bw * 0.76, height: BB - y(f), fill: 'none', stroke: C.amber, 'stroke-width': 2 })); }
        if (j % every === 0 || j === st.c) out.push(s('text', { x: x + bw / 2, y: BB + 18 * F, fill: j === st.c ? C.ink : C.muted, 'font-size': 12 * F, 'font-weight': j === st.c ? 700 : 400, 'font-family': mono, 'text-anchor': 'middle' }, j));
      });
      out.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line }));
      out.push(s('text', { x: X1, y: BB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'won by the new script (c)'));
      if (sims && runs) out.push(s('text', { x: X0, y: BB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber: coin rounds'));
    } else out.push(s('text', { x: X0, y: BT + 40, fill: C.muted, 'font-size': 13 * F, 'font-family': sans }, 'No disagreements: nothing to test.'));
    svg.replaceChildren(...out);

    fbox(box, [
      `disagree: b + c = ${st.b} + ${st.c} = ${st.m}`,
      st.m ? `(b−c)²÷(b+c) = ${(st.b - st.c) ** 2}÷${st.m} = ${st.x.toFixed(2)}` : 'no disagreements: statistic cannot be found',
      [`p (chi-square, 1 df) = ${fp(st.p)}`, C.pink],
      [`p (exact binomial)  = ${fp(st.exact)}`, C.violet],
      [`old ${st.a + st.b}/${st.N}, new ${st.a + st.c}/${st.N}`, C.muted],
      [st.pt == null ? 'wrong way (two groups): cannot be worked out' : `wrong way (two groups): p = ${fp(st.pt)}`, C.muted],
      runs ? [`coin rounds: ${hits} of ${runs.toLocaleString('en-US')} as lopsided (${(hits / runs).toFixed(3)})`, C.amber] : ['coin rounds: none yet', C.muted]]);
    note.textContent = !st.m ? 'Both scripts agree on every ticket, so the test has no information.'
      : (st.m < 10 ? 'Fewer than 10 disagreements, so we judge by the exact binomial p. ' : '')
        + ((st.m < 10 ? st.exact : st.p) < 0.05 ? 'p is below 0.05: the disagreements lean one way more than coin flips would, so we reject the claim that the scripts are equally good.' : 'p is not below 0.05: coin flips often split this unevenly, so there is not enough evidence that one script is better.');
    labs.forEach((l, i) => l.textContent = v[i]);
    chal.update({ a: st.a, b: st.b, c: st.c, runs });
  }
  reset();
  return () => cancelAnimationFrame(anim);
}
