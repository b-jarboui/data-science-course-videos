// 4.2.6 Try it: base rates. The same scanner means different things in factories with different shares of faulty parts.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let rA = 10, rB = 5, bf = 90, bs = 10;     // percents

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const stepper = (label, get, set, steps) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
    const c = d => () => { set(Math.max(0, Math.min(100, Math.round((get() + d) * 10) / 10))); draw(); };
    const el = h('div', { class: 'sim-row' }, sp, ...steps.map(d => btn((d > 0 ? '+' : '−') + Math.abs(d), c(d))));
    el.lab = () => { sp.textContent = `${label}: ${fmt(get())}%`; }; return el; };
  const st = [stepper('factory B base rate', () => rB, v => { rB = v; }, [-5, -1, 1, 5]),
    stepper('beep, given faulty', () => bf, v => { bf = v; }, [-5, -1, 1, 5]), stepper('beep, given sound', () => bs, v => { bs = v; }, [-5, -1, 1, 5])];
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: same scanner, two factories'),
    h('p', { class: 'sub' }, 'Picture 1000 parts in each factory. The bar shows every part that beeps: orange = really faulty (true alarm), teal = sound (false alarm).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, ...st,
        h('div', { class: 'sim-row' }, btn('Start again', () => { rB = 5; bf = 90; bs = 10; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const post = r => { const t = r * bf, f = (100 - r) * bs; return t + f ? t / (t + f) * 100 : 0; };
  const chal = challenges(ch, [
    { text: 'Set factory B’s base rate to 1%. What does a beep mean there?',
      check: st => st.rB === 1 && st.bf === 90 && st.bs === 10, why: '9 true alarms and 99 false alarms: 9 ÷ 108, about 8%. Same scanner, very different meaning.' },
    { text: 'Find a base rate for factory B where a beep means at least 75% faulty.',
      check: st => st.pB >= 75 && st.bs === 10 && st.bf === 90, why: 'At 25% faulty: 225 true alarms and 75 false ones. The more common the problem, the more a beep means.' },
    { text: 'Back at 1%, cut the false alarms to 1% of sound parts. What does a beep mean now?',
      check: st => st.rB === 1 && st.bs === 1 && st.bf === 90, why: 'About 9 true and 9.9 false alarms: near 48%. Rare problems need very few false alarms.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const c1 = x => fmt(Math.round(x * 10) / 10);

  function draw() {
    const k = [], X0 = 20, W = 440;
    const maxB = Math.max(...[rA, rB].map(r => 10 * r * bf / 100 + 10 * (100 - r) * bs / 100), 1);
    [[rA, 'Factory A'], [rB, 'Factory B']].forEach(([r, nm], j) => {
      const y = 30 + j * 150, tA = 10 * r * bf / 100, fA = 10 * (100 - r) * bs / 100, sc = W / maxB;
      k.push(T(X0, y, `${nm}: ${c1(r)}% faulty → ${c1(10 * r)} faulty, ${c1(1000 - 10 * r)} sound`, C.ink, 15, 'start', true));
      k.push(s('rect', { x: X0, y: y + 14, width: Math.max(0, tA * sc), height: 34, fill: OR }), s('rect', { x: X0 + tA * sc, y: y + 14, width: Math.max(0, fA * sc), height: 34, fill: TEAL }));
      k.push(T(X0, y + 70, `true alarms ${c1(tA)}`, OR, 15, 'start', true), T(X0 + W, y + 70, `false alarms ${c1(fA)}`, TEAL, 15, 'end', true));
      k.push(T(X0, y + 98, `a beep means ${c1(post(r))}% faulty`, C.amber, 17, 'start', true));
    });
    svg.replaceChildren(...k);
    const tB = 10 * rB * bf / 100, fB = 10 * (100 - rB) * bs / 100;
    fbox(box, [`scanner: beeps for ${bf}% of faulty, ${bs}% of sound`, `A: ${c1(10 * rA * bf / 100)} ÷ ${c1(10 * rA * bf / 100 + 10 * (100 - rA) * bs / 100)} = ${c1(post(rA))}%`,
      [`B: ${c1(tB)} ÷ (${c1(tB)} + ${c1(fB)}) = ${c1(post(rB))}%`, C.amber]]);
    note.textContent = post(rB) < 20 ? 'In factory B the false alarms bury the true ones. Ignoring the base rate (base rate neglect) leads to a wrong guess.'
      : 'Before trusting a beep, always ask: how common is the problem here?';
    st.forEach(x => x.lab());
    chal.update({ rB, bf, bs, pB: post(rB) });
  }
  draw();
}
