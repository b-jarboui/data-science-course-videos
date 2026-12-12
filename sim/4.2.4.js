// 4.2.4 Try it: total probability. P(beep) = P(faulty)·P(beep|faulty) + P(sound)·P(beep|sound).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let pf = 10, bf = 90, bs = 10, avg = false, simN = 0, simB = 0;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const stepper = (label, get, set) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
    const ch2 = d => () => { set(Math.max(0, Math.min(100, get() + d))); simN = simB = 0; draw(); };
    const el = h('div', { class: 'sim-row' }, sp, btn('−5', ch2(-5)), btn('−1', ch2(-1)), btn('+1', ch2(1)), btn('+5', ch2(5)));
    el.lab = () => { sp.textContent = `${label}: ${get()}%`; }; return el; };
  const st = [stepper('faulty', () => pf, v => { pf = v; }), stepper('beep, given faulty', () => bf, v => { bf = v; }), stepper('beep, given sound', () => bs, v => { bs = v; })];
  const aBtn = btn('', () => { avg = !avg; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: add every way to a beep'),
    h('p', { class: 'sub' }, 'A beep can come from a faulty part or from a sound part. Find each way with the product rule, then add. Test the answer by making many parts.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, ...st,
        h('div', { class: 'sim-row' }, btn('Make 1000 parts', () => simulate(1000), 'go'), aBtn,
          btn('Start again', () => { pf = 10; bf = 90; bs = 10; avg = false; simN = simB = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make 1000 parts with the scanner’s habits. How often does it beep?',
      check: st => st.simN >= 1000 && st.pf === 10 && st.bf === 90 && st.bs === 10, why: 'Close to 18%: 9% from faulty parts plus 9% from sound parts.' },
    { text: 'Show the common mistake: a plain average of the two beep rates.',
      check: st => st.avg, why: '(90% + 10%) ÷ 2 = 50%, far from 18%. Sound parts are 9 times more common, so their rate weighs more.' },
    { text: 'Change the chances so the scanner beeps for exactly 30% of parts.',
      check: st => Math.abs(st.total - 30) < 1e-9, why: 'Each way is weighted by its group size, then the ways are added.' },
  ]);
  ch.addEventListener('click', () => draw());
  function simulate(n) { for (let i = 0; i < n; i++) { const f = Math.random() * 100 < pf; if (Math.random() * 100 < (f ? bf : bs)) simB++; } simN += n; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 100) / 100) + '%';

  function draw() {
    const ps = 100 - pf, w1 = pf * bf / 100, w2 = ps * bs / 100, total = w1 + w2, k = [];
    // the 100% bar split by group, with the beeping part of each group lit
    const X0 = 20, W = 440, xf = X0 + W * pf / 100;
    k.push(T(X0, 24, 'all parts = 100%', C.muted, 15, 'start'));
    k.push(s('rect', { x: X0, y: 34, width: W * pf / 100, height: 54, fill: OR, 'fill-opacity': 0.3 }), s('rect', { x: xf, y: 34, width: W * ps / 100, height: 54, fill: TEAL, 'fill-opacity': 0.3 }));
    k.push(s('rect', { x: X0, y: 34, width: W * w1 / 100, height: 54, fill: OR, stroke: '#fff', 'stroke-width': 2 }),
      s('rect', { x: xf, y: 34, width: W * w2 / 100, height: 54, fill: TEAL, stroke: '#fff', 'stroke-width': 2 }));
    k.push(T(X0, 110, `faulty ${pc(pf)}`, OR, 15, 'start', true), T(X0 + W, 110, `sound ${pc(ps)}`, TEAL, 15, 'end', true));
    k.push(T(X0, 136, 'white-edged pieces = parts that beep', C.muted, 15, 'start'));
    // the two ways as stacked pieces
    k.push(T(X0, 176, 'way 1', OR, 16, 'start', true), s('rect', { x: 100, y: 160, width: Math.max(1, W * 0.75 * w1 / 100), height: 24, fill: OR }), T(110 + W * 0.75 * w1 / 100, 178, pc(w1), C.ink, 16, 'start', true));
    k.push(T(X0, 212, 'way 2', TEAL, 16, 'start', true), s('rect', { x: 100, y: 196, width: Math.max(1, W * 0.75 * w2 / 100), height: 24, fill: TEAL }), T(110 + W * 0.75 * w2 / 100, 214, pc(w2), C.ink, 16, 'start', true));
    k.push(T(X0, 252, 'total', C.amber, 16, 'start', true), s('rect', { x: 100, y: 236, width: Math.max(1, W * 0.75 * w1 / 100), height: 24, fill: OR }),
      s('rect', { x: 100 + W * 0.75 * w1 / 100, y: 236, width: Math.max(0, W * 0.75 * w2 / 100), height: 24, fill: TEAL }), T(110 + W * 0.75 * total / 100, 254, pc(total), C.amber, 16, 'start', true));
    if (simN) k.push(T(X0, 290, `made ${simN} parts: ${simB} beeped = ${pc(simB / simN * 100)}`, C.green, 15, 'start'));
    svg.replaceChildren(...k);
    const lines = [[`way 1: ${pc(pf)} × ${pc(bf)} = ${pc(w1)}`, OR], [`way 2: ${pc(ps)} × ${pc(bs)} = ${pc(w2)}`, TEAL], [`P(beep) = ${pc(w1)} + ${pc(w2)} = ${pc(total)}`, C.amber]];
    if (avg) lines.push([`plain average: (${bf}% + ${bs}%) ÷ 2 = ${pc((bf + bs) / 2)}  ✗`, C.pink]);
    fbox(box, lines);
    note.textContent = total > 0 ? `${pc(w2 / total * 100)} of the beeps come from sound parts, so a beep alone does not prove a fault.` : 'The scanner never beeps.';
    st.forEach(x => x.lab());
    aBtn.textContent = avg ? 'Hide the mistake' : 'Show a common mistake';
    chal.update({ simN, pf, bf, bs, avg, total });
  }
  draw();
}
