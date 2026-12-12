// 4.2.2 Try it: the product rule. Multiply the chances along one branch of the tree.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let pf = 10, bf = 90, bs = 10, leaf = 3, trap = false;    // percents

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const stepper = (label, get, set, lo, hi) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
    const el = h('div', { class: 'sim-row' }, sp, btn('−5', () => { set(Math.max(lo, get() - 5)); draw(); }), btn('−1', () => { set(Math.max(lo, get() - 1)); draw(); }),
      btn('+1', () => { set(Math.min(hi, get() + 1)); draw(); }), btn('+5', () => { set(Math.min(hi, get() + 5)); draw(); }));
    el.lab = () => { sp.textContent = `${label}: ${get()}%`; }; return el; };
  const st1 = stepper('faulty', () => pf, v => { pf = v; }, 0, 100), st2 = stepper('beep, given faulty', () => bf, v => { bf = v; }, 0, 100), st3 = stepper('beep, given sound', () => bs, v => { bs = v; }, 0, 100);
  const tBtn = btn('', () => { trap = !trap; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: multiply along the branch'),
    h('p', { class: 'sub' }, 'Step 1 splits parts into faulty or sound. Step 2 splits each group into beep or no beep. Tap an end of the tree to follow its path, and change the chances.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, st1, st2, st3,
        h('div', { class: 'sim-row' }, tBtn, btn('Start again', () => { pf = 10; bf = 90; bs = 10; leaf = 3; trap = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Follow the path “faulty, then beep”. What is the chance of both?',
      check: st => st.leaf === 0 && st.pf === 10 && st.bf === 90, why: '10% × 90% = 9%: ninety percent of ten percent. Nine of the hundred parts.' },
    { text: 'Change the chances so that “faulty and beep” is exactly 18%.',
      check: st => st.pf * st.bf === 1800, why: 'For example 20% × 90% or 30% × 60%: a share of a share.' },
    { text: 'Show the common mistake: using the beep rate of ALL parts.',
      check: st => st.trap, why: 'The second number must be the beep chance among faulty parts only, not among all parts.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  const pc = x => fmt(Math.round(x * 100) / 100) + '%';
  svg.addEventListener('click', e => { const g = e.target.closest('[data-l]'); if (g) { leaf = +g.getAttribute('data-l'); draw(); } });

  function draw() {
    const ps = 100 - pf, L = [[pf, bf, 'faulty', 'beep', OR], [pf, 100 - bf, 'faulty', 'no beep', OR], [ps, bs, 'sound', 'beep', TEAL], [ps, 100 - bs, 'sound', 'no beep', TEAL]];
    const k = [], RX = 30, RY = 160, MX = 160, LX = 300, my = [90, 230], ly = [45, 135, 185, 275];
    const on = (m, l) => (l === undefined ? Math.floor(leaf / 2) === m : leaf === l);
    k.push(s('circle', { cx: RX, cy: RY, r: 12, fill: C.ink }), T(RX, RY + 34, '100', C.muted, 14));
    [0, 1].forEach(m => {
      k.push(s('line', { x1: RX, y1: RY, x2: MX, y2: my[m], stroke: on(m) ? C.amber : C.line, 'stroke-width': on(m) ? 5 : 3 }),
        T((RX + MX) / 2 - 4, (RY + my[m]) / 2 + (m ? 26 : -12), pc(m ? ps : pf), on(m) ? C.amber : C.ink, 16, 'middle', true),
        s('circle', { cx: MX, cy: my[m], r: 13, fill: m ? TEAL : OR }), T(MX, my[m] + (m ? 34 : -20), m ? 'sound' : 'faulty', m ? TEAL : OR, 15));
      [0, 1].forEach(j => { const l = m * 2 + j, y = ly[l];
        k.push(s('line', { x1: MX, y1: my[m], x2: LX, y2: y, stroke: on(m, l) ? C.amber : C.line, 'stroke-width': on(m, l) ? 5 : 3 }),
          T((MX + LX) / 2, (my[m] + y) / 2 + (j ? 22 : -10), pc(L[l][1]), on(m, l) ? C.amber : C.ink, 15, 'middle', true),
          s('rect', { x: LX, y: y - 18, width: 166, height: 36, rx: 9, fill: on(m, l) ? C.amber : C.bg, stroke: on(m, l) ? C.amber : C.line, 'stroke-width': 2, 'data-l': l, cursor: 'pointer' }),
          T(LX + 10, y + 6, `${L[l][3]}: ${pc(L[l][0] * L[l][1] / 100)}`, on(m, l) ? '#1a1300' : C.ink, 15, 'start', true));
      });
    });
    const tot = L.reduce((a, q) => a + q[0] * q[1] / 100, 0);
    k.push(T(LX + 83, 318, `ends add to ${pc(tot)}`, C.green, 15));
    svg.replaceChildren(...k);
    const [p1, p2, a, b] = L[leaf], beepAll = (pf * bf + ps * bs) / 100;
    const lines = [`path: ${a}, then ${b}`, `P(${a}) = ${pc(p1)}`, `P(${b} | ${a}) = ${pc(p2)}`,
      [`P(${a} and ${b}) = ${pc(p1)} × ${pc(p2)} = ${pc(p1 * p2 / 100)}`, C.amber]];
    if (trap) lines.push([`mistake: ${pc(pf)} × ${pc(beepAll)} (all parts) = ${pc(pf * beepAll / 100)}`, C.pink]);
    fbox(box, lines);
    note.textContent = trap ? `The beep rate of all parts (${pc(beepAll)}) mixes in the sound parts. Use the chance given the first step.`
      : 'Take the first share, then a share of that share. Every part ends on exactly one path, so the ends add to 100%.';
    [st1, st2, st3].forEach(x => x.lab());
    tBtn.textContent = trap ? 'Hide the mistake' : 'Show a common mistake';
    chal.update({ leaf, pf, bf, trap });
  }
  draw();
}
