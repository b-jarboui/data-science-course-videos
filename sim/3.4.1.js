// 3.4.1 Try it: a variable is a labelled box; an expression is worked out step by step into a new box.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  let f = 77, brackets = true, step = 0, ranWith = null;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const code = h('div', { class: 'sim-fbox', style: { fontSize: '1.05rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bBtn = btn('', () => { brackets = !brackets; step = 0; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: run the conversion'),
    h('p', { class: 'sub' }, 'Change the number in the box temp_f, then press “Run one step” to watch the computer work out the expression. Try it with and without brackets.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, code, svg,
        h('div', { class: 'sim-row' }, btn('−10', () => setF(f - 10)), btn('−1', () => setF(f - 1)), btn('+1', () => setF(f + 1)), btn('+10', () => setF(f + 10))),
        h('div', { class: 'sim-row' }, btn('Run one step', () => { if (step < 4) step++; if (step === 4) ranWith = { f, brackets }; draw(); }, 'go'),
          btn('Run all', () => { step = 4; ranWith = { f, brackets }; draw(); }), bBtn),
        h('div', { class: 'sim-row' }, btn('New reading (random)', () => setF(rnd(40, 110))), btn('Start again', () => { f = 77; brackets = true; step = 0; ranWith = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const conv = x => brackets ? (x - 32) * 5 / 9 : x - 32 * 5 / 9;
  const r2 = x => Math.round(x * 100) / 100;
  const chal = challenges(ch, [
    { text: 'Tomorrow the supplier sends 86 °F. Put it in temp_f and run the line.',
      check: st => st.ran && st.ran.f === 86 && st.ran.brackets, why: 'Same line, new value in the box: 30 °C, with no new working on paper.' },
    { text: 'Find the Fahrenheit reading that gives exactly 0 °C, then run.',
      check: st => st.ran && st.ran.f === 32 && st.ran.brackets, why: '32 minus 32 is 0, and 0 times anything is 0: 32 °F is freezing point.' },
    { text: 'Remove the brackets and run with 77 °F. Is the answer still 25?',
      check: st => st.ran && st.ran.f === 77 && !st.ran.brackets, why: 'No: without brackets, 32 × 5 ÷ 9 is done first, giving about 59.2. No warning appears!' },
    { text: 'With brackets, find the reading where °F and °C show the same number.',
      check: st => st.ran && st.ran.brackets && st.ran.f === -40, why: '−40 °F is −40 °C: the one place where the two scales meet.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setF(x) { f = Math.max(-60, Math.min(150, x)); step = 0; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const boxDraw = (x, y, name, val, col, lit) => [
    s('rect', { x, y, width: 150, height: 74, rx: 10, fill: C.bg, stroke: col, 'stroke-width': lit ? 4 : 2 }),
    s('rect', { x: x + 14, y: y - 15, width: 122, height: 28, rx: 6, fill: col }),
    T(x + 75, y + 5, name, '#06202a', 16, 'middle', true), T(x + 75, y + 52, val, C.ink, 26, 'middle', true)];

  function draw() {
    const eq9 = n => n % 9 === 0 ? '=' : '≈';   // rounded results get ≈
    const steps = brackets
      ? [`open temp_f: ${f}`, `(${f} − 32) = ${f - 32}`, `${f - 32} × 5 = ${(f - 32) * 5}`, `${(f - 32) * 5} ÷ 9 ${eq9((f - 32) * 5)} ${fmt(r2((f - 32) * 5 / 9))}`]
      : [`open temp_f: ${f}`, `32 × 5 = 160  (× before −)`, `160 ÷ 9 ≈ ${fmt(r2(160 / 9))}`, `${f} − 17.77… ≈ ${fmt(r2(conv(f)))}`];
    code.replaceChildren(h('div', {}, h('span', { style: { color: C.cyan } }, 'temp_f'), ` = ${f}`),
      h('div', {}, h('span', { style: { color: C.amber } }, 'temp_c'), brackets ? ' = (temp_f - 32) * 5 / 9' : ' = temp_f - 32 * 5 / 9'));
    const k = [...boxDraw(20, 40, 'temp_f', f, C.cyan, step === 1), ...boxDraw(310, 40, 'temp_c', step === 4 ? fmt(r2(conv(f))) : '?', C.amber, step === 4)];
    k.push(s('path', { d: 'M180 77 L300 77', stroke: C.muted, 'stroke-width': 2, 'marker-end': 'url(#ar341)' }),
      s('defs', {}, s('marker', { id: 'ar341', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto' }, s('path', { d: 'M0 0 L10 5 L0 10 z', fill: C.muted }))));
    steps.forEach((t, i) => k.push(s('rect', { x: 20, y: 140 + i * 38, width: 440, height: 32, rx: 8, fill: i < step ? '#18213a' : 'none', stroke: i === step - 1 ? C.amber : C.line }),
      T(36, 162 + i * 38, `${i + 1}. ${i < step ? t : '…'}`, i < step ? C.ink : C.muted, 16, 'start')));
    svg.replaceChildren(...k);
    const c = conv(f);
    fbox(box, [`temp_f = ${f}`, [`temp_c = ${step === 4 ? fmt(r2(c)) : '(not run yet)'}`, C.amber],
      brackets ? 'brackets: on (− first)' : ['brackets: off (× and ÷ first!)', C.pink]]);
    note.textContent = step < 4 ? 'In the code, the equals sign means: put the value on the right into the box on the left.'
      : brackets ? (c > 35 ? 'Very hot for a greenhouse!' : c < 0 ? 'Below freezing!' : c < 5 ? 'Close to frost!' : 'A normal greenhouse temperature.')
      : f === 0 ? 'Without brackets the computer multiplies and divides first. At 0 °F the answer matches by luck, but the line is still wrong.'
      : 'Without brackets the computer multiplies and divides first. The answer is wrong, and nothing warns you.';
    bBtn.textContent = brackets ? 'Remove the brackets' : 'Put the brackets back';
    chal.update({ ran: step === 4 ? ranWith : null });
  }
  draw();
}
