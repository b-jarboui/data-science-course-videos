// 4.3.1 Try it: a random variable gives each outcome one number. X = round one payout.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NAMES = ['grey', 'blue one', 'blue two', 'gold'], COLS = ['#9ca3af', '#60a5fa', '#3b82f6', '#fbbf24'];
  let pay = [0, 2, 2, 4], last = -1, angle = 45, anim = 0, spins = 0, tally = {}, sel = 0;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: from outcome to number'),
    h('p', { class: 'sub' }, 'Four equal slices, each with chance 1 in 4. The arrows are the rule X: each outcome gets one payout in tokens. Spin, or change a slice’s payout.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Spin once', () => spin(), 'go'), btn('Spin 100 times', () => many(100)), btn('Clear spins', () => { spins = 0; tally = {}; last = -1; draw(); })),
        h('div', { class: 'sim-row' }, btn('◀ slice', () => { sel = (sel + 3) % 4; draw(); }), btn('slice ▶', () => { sel = (sel + 1) % 4; draw(); }),
          btn('payout −1', () => setPay(-1)), btn('payout +1', () => setPay(1)), lab),
        h('div', { class: 'sim-row' }, btn('Start again', () => { pay = [0, 2, 2, 4]; spins = 0; tally = {}; last = -1; sel = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Spin until the arrow stops on gold. What is X?',
      check: st => st.last === 3 && st.pay[3] === 4, why: 'X(gold) = 4: the rule gives the gold outcome the number 4.' },
    { text: 'Spin 100 times. Is “2 tokens” really a 1 in 4 chance?',
      check: st => st.spins >= 100 && st.std, why: 'No: two outcomes pay 2, so X = 2 has chance 2 in 4, about half the spins.' },
    { text: 'Change the payouts so that three outcomes share the same number.',
      check: st => [0, 1, 2, 3].some(i => st.pay.filter(p => p === st.pay[i]).length === 3), why: 'Different outcomes can share a number. X then takes only two different values.' },
  ]);
  ch.addEventListener('click', () => draw());

  function setPay(d) { pay[sel] = Math.max(0, Math.min(9, pay[sel] + d)); spins = 0; tally = {}; draw(); }
  function many(n) { cancelAnimationFrame(anim); for (let i = 0; i < n; i++) { last = Math.floor(Math.random() * 4); tally[pay[last]] = (tally[pay[last]] || 0) + 1; } spins += n; angle = last * 90 + 45; draw(); }
  function spin() {
    cancelAnimationFrame(anim);
    const res = Math.floor(Math.random() * 4), from = angle % 360, to = 720 + res * 90 + 15 + Math.random() * 60, t0 = performance.now();
    last = -1;
    const step = now => { const k = Math.min(1, (now - t0) / 1100); angle = from + (to - from) * (1 - (1 - k) ** 3); draw();
      if (k < 1) anim = requestAnimationFrame(step); else { last = res; tally[pay[res]] = (tally[pay[res]] || 0) + 1; spins++; draw(); } };
    anim = requestAnimationFrame(step);
  }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const CX = 110, CY = 150, R = 92;
  const arc = (a0, a1) => { const p = a => [CX + R * Math.sin(a * Math.PI / 180), CY - R * Math.cos(a * Math.PI / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${CX} ${CY} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z`; };

  function draw() {
    const k = [];
    for (let i = 0; i < 4; i++) k.push(s('path', { d: arc(i * 90, i * 90 + 90), fill: COLS[i], stroke: i === last ? '#fff' : C.bg, 'stroke-width': i === last ? 4 : 2 }));
    const a = angle * Math.PI / 180;
    k.push(s('line', { x1: CX, y1: CY, x2: CX + 70 * Math.sin(a), y2: CY - 70 * Math.cos(a), stroke: '#0b1020', 'stroke-width': 6, 'stroke-linecap': 'round' }),
      s('circle', { cx: CX, cy: CY, r: 9, fill: '#0b1020' }));
    // arrows: outcome -> number
    const vals = [...new Set(pay)].sort((p, q) => p - q), vy = v => 60 + vals.indexOf(v) * (180 / Math.max(1, vals.length - 1 || 1));
    k.push(T(300, 24, 'outcome', C.muted, 15), T(440, 24, 'X', C.amber, 16, 'middle', true));
    for (let i = 0; i < 4; i++) {
      const y = 60 + i * 60, on = i === last, ty = vals.length === 1 ? 150 : vy(pay[i]);
      k.push(s('rect', { x: 236, y: y - 18, width: 128, height: 36, rx: 8, fill: C.bg, stroke: i === sel ? C.amber : COLS[i], 'stroke-width': i === sel ? 3 : 2 }),
        T(300, y + 6, NAMES[i], COLS[i], 15, 'middle', true),
        s('line', { x1: 366, y1: y, x2: 418, y2: ty, stroke: on ? C.amber : C.muted, 'stroke-width': on ? 4 : 2 }));
    }
    vals.forEach(v => { const ty = vals.length === 1 ? 150 : vy(v), on = last >= 0 && pay[last] === v;
      k.push(s('circle', { cx: 440, cy: ty, r: 20, fill: on ? C.amber : C.bg, stroke: C.amber, 'stroke-width': 2 }), T(440, ty + 6, v, on ? '#1a1300' : C.amber, 18, 'middle', true)); });
    svg.replaceChildren(...k);
    const lines = [last >= 0 ? [`outcome: ${NAMES[last]}  →  X(${NAMES[last].split(' ')[0]}) = ${pay[last]}`, C.amber] : ['spin to get an outcome', C.muted],
      `4 outcomes, ${vals.length} different numbers`];
    if (spins) lines.push(`spins: ${spins}`, ...vals.map(v => `X = ${v}: ${tally[v] || 0} times (${fmt(Math.round((tally[v] || 0) / spins * 1000) / 10)}%)`));
    fbox(box, lines);
    note.textContent = 'Before the spin, X is unknown. After the spin, X is one number. Numbers can be added and averaged; colours cannot.';
    lab.textContent = `${NAMES[sel]} pays ${pay[sel]}`;
    chal.update({ last, pay, spins, std: pay.join() === '0,2,2,4' });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
