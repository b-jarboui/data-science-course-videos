// 4.2.3 Try it: independence. Knowing the shift leaves the fault chance unchanged; knowing the beep does not.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let mf = 5, af = 5, view = 'shift', given = 'none';

  const svg = s('svg', { viewBox: '0 0 440 340' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const vBtn = btn('', () => { view = view === 'shift' ? 'beep' : 'shift'; given = 'none'; draw(); });
  const g1 = btn('', () => { given = given === 'a' ? 'none' : 'a'; draw(); }), g2 = btn('', () => { given = given === 'b' ? 'none' : 'b'; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the new fact change the chance?'),
    h('p', { class: 'sub' }, '100 parts, orange = faulty. Split them by shift (morning left, afternoon right), or by beep. Learn one fact and compare the fault chance inside that group.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, g1, g2, vBtn),
        h('div', { class: 'sim-row' }, btn('morning faults −1', () => set(-1, 0)), btn('morning faults +1', () => set(1, 0))),
        h('div', { class: 'sim-row' }, btn('afternoon faults −1', () => set(0, -1)), btn('afternoon faults +1', () => set(0, 1)), lab),
        h('div', { class: 'sim-row' }, btn('Start again', () => { mf = 5; af = 5; view = 'shift'; given = 'none'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'You learn your part came from the morning shift. Does the fault chance change?',
      check: st => st.view === 'shift' && st.given === 'a' && st.mf === st.af, why: '5 out of 50 is 10%, the same as before: fault and shift are independent.' },
    { text: 'Move faults so the morning shift makes more faulty parts than the afternoon.',
      check: st => st.view === 'shift' && st.mf > st.af, why: 'Now knowing “morning” raises the fault chance: the two are dependent.' },
    { text: 'Make fault and shift independent again, but with a total of 16 faulty parts.',
      check: st => st.view === 'shift' && st.mf === 8 && st.af === 8, why: '8 of 50 in each shift: 16%, the same as 16 of 100 overall.' },
    { text: 'Switch to the beep and run the product check.',
      check: st => st.view === 'beep', why: '10% × 18% = 1.8%, but faulty-and-beep is really 9%: fault and beep are dependent.' },
  ]);
  ch.addEventListener('click', () => draw());
  function set(dm, da) { if (view !== 'shift') view = 'shift'; mf = Math.max(0, Math.min(50, mf + dm)); af = Math.max(0, Math.min(50, af + da)); draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function draw() {
    const k = [], CELL = 30, X0 = 28;
    // group A = left half (morning, or beeping), group B = right half
    let A, B;   // {n, f}
    if (view === 'shift') { A = { n: 50, f: mf, name: 'morning' }; B = { n: 50, f: af, name: 'afternoon' }; }
    else { A = { n: 18, f: 9, name: 'beep' }; B = { n: 82, f: 1, name: 'no beep' }; }
    const tf = A.f + B.f;
    const place = (grp, x0, cols, fade) => { for (let i = 0; i < grp.n; i++) { const x = x0 + (i % cols) * CELL, y = 34 + Math.floor(i / cols) * CELL;
      k.push(s('rect', { x: x + 3, y: y + 3, width: CELL - 6, height: CELL - 6, rx: 4, fill: i < grp.f ? OR : TEAL, 'fill-opacity': fade ? 0.12 : 1 }));
      if (view === 'beep' && grp === A) k.push(s('rect', { x: x + 1, y: y + 1, width: CELL - 2, height: CELL - 2, rx: 5, fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-opacity': fade ? 0.15 : 1 })); } };
    if (view === 'shift') { place(A, X0, 5, given === 'b'); place(B, X0 + 5 * CELL + 24, 5, given === 'a'); }
    else { place(A, X0, 3, given === 'b'); place(B, X0 + 3 * CELL + 24, 9, given === 'a'); }
    const midX = view === 'shift' ? X0 + 5 * CELL + 12 : X0 + 3 * CELL + 12;
    k.push(s('line', { x1: midX, x2: midX, y1: 26, y2: 340, stroke: C.muted, 'stroke-dasharray': '5 5' }),
      T(view === 'shift' ? X0 + 75 : X0 + 45, 22, A.name, C.amber, 15, 'middle', true), T(view === 'shift' ? X0 + 5 * CELL + 24 + 75 : X0 + 3 * CELL + 24 + 135, 22, B.name, C.amber, 15, 'middle', true));
    svg.replaceChildren(...k);
    const pF = tf / 100, pA = A.n / 100, pFA = A.f / A.n, pFB = B.f / B.n, both = A.f / 100;
    const ind = Math.abs(pFA - pF) < 1e-9;
    fbox(box, [`P(faulty) = ${tf} ÷ 100 = ${pc(pF)}`,
      [`P(faulty | ${A.name}) = ${A.f} ÷ ${A.n} = ${pc(pFA)}`, given === 'a' ? C.amber : C.ink],
      [`P(faulty | ${B.name}) = ${B.f} ÷ ${B.n} = ${pc(pFB)}`, given === 'b' ? C.amber : C.ink],
      `check: ${pc(pA)} × ${pc(pF)} = ${pc(pA * pF)}  vs real ${pc(both)}`,
      [ind ? 'independent: the fact changes nothing' : 'dependent: the fact carries information', ind ? C.green : C.pink]]);
    note.textContent = 'Independent does not mean “never together”: morning parts can still be faulty. It means knowing one does not change the chance of the other.';
    vBtn.textContent = view === 'shift' ? 'Split by beep instead' : 'Split by shift instead';
    g1.textContent = `Given: ${A.name}`; g2.textContent = `Given: ${B.name}`;
    g1.className = 'sim-btn' + (given === 'a' ? ' go' : ''); g2.className = 'sim-btn' + (given === 'b' ? ' go' : '');
    lab.textContent = view === 'shift' ? `morning ${mf}, afternoon ${af} faulty` : '';
    chal.update({ view, given, mf, af });
  }
  draw();
}
