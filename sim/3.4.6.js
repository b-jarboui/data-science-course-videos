// 3.4.6 Try it: a reproducible notebook. The page holds the code, the shelf (memory) holds the values.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const READ = [20, 22, 25, 30, 24, 21, 26];
  const CELLS = {
    readings: { code: 'readings = [20, 22, 25, 30, 24, 21, 26]', needs: [], gives: 'readings' },
    offset: { code: 'offset = 1', needs: [], gives: 'offset' },
    calibrated: { code: 'calibrated = readings - offset', needs: ['readings', 'offset'], gives: 'calibrated' },
    mean: { code: 'mean(calibrated)', needs: ['calibrated'], gives: null } };
  let page = ['readings', 'offset', 'calibrated', 'mean'], shelf = new Set(), outs = {}, deleted = false, msg = '';
  let flags = { inOrder: false, ghost: false, caught: false, fixed: false };

  const cellsEl = h('div'), svg = s('svg', { viewBox: '0 0 480 150' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const dBtn = btn('', () => toggleCell());
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the page alone give the result?'),
    h('p', { class: 'sub' }, 'Run cells in any order. Each run puts values on the shelf (the computer’s memory). Delete cell 2, then see what a fresh start does.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, cellsEl, svg,
        h('div', { class: 'sim-row' }, btn('Restart (empty the shelf)', () => { shelf = new Set(); outs = {}; seq = []; msg = 'Shelf emptied.'; draw(); }),
          btn('Run all, top to bottom', () => runAll(), 'go')),
        h('div', { class: 'sim-row' }, dBtn, btn('Start again', () => { page = ['readings', 'offset', 'calibrated', 'mean']; shelf = new Set(); outs = {}; deleted = false; msg = ''; flags = { inOrder: false, ghost: false, caught: false, fixed: false }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Run the four cells in order and get the mean.', check: st => st.inOrder, why: 'Total 161 ÷ 7 days = 23, one degree below the uncorrected 24.' },
    { text: 'Delete cell 2 (offset = 1), then run the cells below it again. Does it still work?',
      check: st => st.ghost, why: 'Yes, but only because offset is still on the shelf. A hidden dependency!' },
    { text: 'Now act like your colleague: restart, then run all from the top.',
      check: st => st.caught, why: 'Empty shelf, no offset: “offset is not defined”. The clean run reveals the problem.' },
    { text: 'Fix it: put the offset cell back, restart and run all.',
      check: st => st.fixed, why: 'Now the page alone is enough to produce 23: the notebook is reproducible.' },
  ]);
  ch.addEventListener('click', () => draw());

  function run(name, all) {
    const c = CELLS[name], miss = c.needs.find(n => !shelf.has(n));
    if (miss) { msg = `NameError: ${miss} is not defined`; outs[name] = msg; return false; }
    if (c.gives) shelf.add(c.gives);
    outs[name] = name === 'mean' ? '23' : 'done';
    if (name === 'mean') msg = 'Result: 23';
    return true;
  }
  let seq = [];   // the cells run one by one, to check real top-to-bottom order
  function runOne(name) {
    const ok = run(name);
    seq = ok ? [...seq, name].slice(-4) : [];
    if (ok && name === 'mean' && deleted && !page.includes('offset') && outs.calibrated === 'done') flags.ghost = true;
    if (ok && !deleted && seq.join() === 'readings,offset,calibrated,mean') flags.inOrder = true;
    draw();
  }
  function runAll() {
    const fresh = shelf.size === 0; outs = {}; msg = ''; seq = [];
    for (const n of page) if (!run(n)) break;
    const ok = outs.mean === '23';
    if (!deleted && ok) flags.inOrder = true;
    if (!page.includes('offset') && !ok && fresh) flags.caught = true;
    if (page.includes('offset') && ok && fresh && flags.caught) flags.fixed = true;
    if (!page.includes('offset') && ok) flags.ghost = true;
    draw();
  }
  function toggleCell() {
    seq = [];
    if (page.includes('offset')) { page = page.filter(n => n !== 'offset'); deleted = true; delete outs.calibrated; delete outs.mean;
      msg = shelf.has('offset') ? 'Cell 2 deleted from the page. The shelf still has offset.' : 'Cell 2 deleted from the page. offset is not on the shelf either.'; }
    else { page = ['readings', 'offset', 'calibrated', 'mean']; deleted = false; msg = 'offset = 1 is back on the page, above calibrated.'; }
    draw();
  }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    cellsEl.replaceChildren(h('div', { class: 'sim-note', style: { marginTop: 0 } }, 'THE PAGE (your code)'), ...page.map((n, i) => {
      const o = outs[n], err = o && o.startsWith('NameError');
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', border: '1px solid #344264', borderRadius: '.6rem', padding: '.4rem .55rem', margin: '.4rem 0', background: '#0b1020' } },
        btn(`Run cell ${Object.keys(CELLS).indexOf(n) + 1}`, () => runOne(n)),   // keep the lesson's cell numbers after a delete
        h('code', { style: { font: '0.95rem/1.4 Consolas, monospace', color: C.ink, flex: '1 1 12rem' } }, CELLS[n].code),
        o ? h('span', { style: { font: '700 0.95rem Consolas, monospace', color: err ? C.pink : n === 'mean' ? C.amber : C.green } }, n === 'mean' && !err ? '→ 23' : err ? o : '✓') : '');
    }));
    const k = [T(14, 22, 'THE SHELF (memory)', C.muted, 15, 'start')];
    ['readings', 'offset', 'calibrated'].forEach((n, i) => { const x = 14 + i * 156, on = shelf.has(n);
      k.push(s('rect', { x, y: 40, width: 144, height: 80, rx: 10, fill: on ? C.bg : 'none', stroke: on ? (n === 'offset' && !page.includes('offset') ? C.pink : C.cyan) : C.line, 'stroke-width': 2, 'stroke-dasharray': on ? null : '5 5' }),
        T(x + 72, 66, n, on ? C.cyan : C.muted, 16, 'middle', true),
        T(x + 72, 100, on ? (n === 'offset' ? '1' : n === 'readings' ? '7 values' : '7 values') : 'empty', on ? C.ink : C.muted, 16)); });
    k.push(s('line', { x1: 0, x2: 480, y1: 140, y2: 140, stroke: C.line }));
    svg.replaceChildren(...k);
    const hidden = shelf.has('offset') && !page.includes('offset');
    fbox(box, [`cells on the page: ${page.length}`, `boxes on the shelf: ${shelf.size ? [...shelf].join(', ') : 'none'}`,
      msg ? [msg, msg.startsWith('NameError') ? C.pink : C.amber] : ['run a cell', C.muted]]);
    note.textContent = hidden ? 'offset is on the shelf but not on the page: a hidden dependency. A fresh start will break.'
      : 'Before you share or trust a result: restart, then run every cell from top to bottom.';
    dBtn.textContent = page.includes('offset') ? 'Delete cell 2 (offset = 1)' : 'Put offset = 1 back';
    chal.update(flags);
  }
  draw();
}
