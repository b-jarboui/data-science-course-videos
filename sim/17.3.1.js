// 17.3.1 Try it: an image tensor = rows × columns × channels.
// Tap any reading to select it, change it with −1 / +1, change the picture size, make a coloured tile.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NAMES = ['Red', 'Green', 'Blue'], COLS = [C.pink, C.green, C.cyan];
  const chipTile = (r, c) => Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => (i >= 1 && i <= 2 && j >= 2 && j <= 3) ? 1 : 4));
  let rows = 4, cols = 4, t, sel = { r: 0, c: 0, ch: 0 };
  const reset = () => { const g = chipTile(rows, cols); t = [0, 1, 2].map(() => g.map(row => row.slice())); };
  reset();

  const svg = s('svg', { viewBox: '0 0 480 330', role: 'img', 'aria-label': 'Three channel grids' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find a reading in the image tensor'),
    h('p', { class: 'sub' }, 'Each grid is one channel: red, green or blue. Tap a square to pick a reading by its row, column and channel. Use −1 / +1 to change it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), btn('Same number in all 3 channels', () => { for (const k of [0, 1, 2]) t[k][sel.r][sel.c] = t[sel.ch][sel.r][sel.c]; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Add a row', () => resize(1, 0)), btn('Remove a row', () => resize(-1, 0)),
          btn('Add a column', () => resize(0, 1)), btn('Remove a column', () => resize(0, -1))),
        h('div', { class: 'sim-row' },
          btn('New coloured tile', () => { t = [0, 1, 2].map(() => Array.from({ length: rows }, () => Array.from({ length: cols }, () => rnd(0, 4)))); draw(); }, 'go'),
          btn('Back to the chipped tile', () => { rows = 4; cols = 4; reset(); sel = { r: 0, c: 0, ch: 0 }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Select the green reading at row 2, column 3.', check: st => st.r === 2 && st.c === 3 && st.ch === 2,
      why: 'Row 2 from the top, column 3 from the left, and channel 2 because green is the second channel.' },
    { text: 'Change the size so the tensor holds exactly 60 readings.', check: st => st.total === 60,
      why: 'Rows × columns × 3 = 60 needs rows × columns = 20, for example 4 rows by 5 columns.' },
    { text: 'Make one pixel have three different readings for red, green and blue.', check: st => st.mixed,
      why: 'Now the channels are not equal: a coloured pixel has its own number in each channel.' },
  ]);

  function bump(d) { const g = t[sel.ch]; g[sel.r][sel.c] = Math.max(0, Math.min(4, g[sel.r][sel.c] + d)); draw(); }
  function resize(dr, dc) {
    const nr = Math.max(2, Math.min(5, rows + dr)), nc = Math.max(2, Math.min(5, cols + dc));
    t = t.map(g => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (g[i] && g[i][j] != null) ? g[i][j] : 4)));
    rows = nr; cols = nc; sel = { r: Math.min(sel.r, nr - 1), c: Math.min(sel.c, nc - 1), ch: sel.ch }; draw();
  }

  const GW = 136, GAP = 16, X0 = (480 - 3 * GW - 2 * GAP) / 2, Y0 = 46;
  function draw() {
    const cell = Math.min(GW / cols, 120 / rows), k = [];
    for (let chn = 0; chn < 3; chn++) {
      const gx = X0 + chn * (GW + GAP), ox = gx + (GW - cell * cols) / 2;
      k.push(s('text', { x: gx + GW / 2, y: 22, fill: COLS[chn], 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, `${NAMES[chn]} · ch ${chn + 1}`));
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const v = t[chn][i][j], on = sel.ch === chn && sel.r === i && sel.c === j;
        const r = s('rect', { x: ox + j * cell + 1, y: Y0 + i * cell + 1, width: cell - 2, height: cell - 2, rx: 3, fill: COLS[chn], 'fill-opacity': 0.12 + 0.17 * v, stroke: on ? C.amber : C.line, 'stroke-width': on ? 3.5 : 1, cursor: 'pointer' });
        r.addEventListener('click', () => { sel = { r: i, c: j, ch: chn }; draw(); });
        k.push(r, s('text', { x: ox + (j + 0.5) * cell, y: Y0 + (i + 0.5) * cell + 6, fill: C.ink, 'font-size': 17, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas', 'pointer-events': 'none' }, v));
      }
    }
    // the picture the camera saw: all three channels mixed
    const pc = 18, px = 240 - (cols * pc) / 2 + 40, py = 210;
    k.push(s('text', { x: px - 12, y: py + rows * pc / 2 + 5, fill: C.muted, 'font-size': 14, 'text-anchor': 'end', 'font-family': 'Consolas' }, 'The picture:'));
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const [r, g, b] = [0, 1, 2].map(c => Math.round(t[c][i][j] * 63.75));
      k.push(s('rect', { x: px + j * pc, y: py + i * pc, width: pc - 1, height: pc - 1, fill: `rgb(${r},${g},${b})`, stroke: sel.r === i && sel.c === j ? C.amber : 'none', 'stroke-width': 2 }));
    }
    k.push(s('text', { x: 240, y: 318, fill: C.amber, 'font-size': 15, 'text-anchor': 'middle', 'font-family': 'Consolas' }, `Selected: row ${sel.r + 1}, column ${sel.c + 1}, channel ${sel.ch + 1}`));
    svg.replaceChildren(...k);
    const total = rows * cols * 3, v = t[sel.ch][sel.r][sel.c];
    fbox(box, [`size = ${rows} × ${cols} × 3`, `(rows × columns × channels)`, `pixels   = ${rows} × ${cols} = ${rows * cols}`,
      [`readings = ${rows} × ${cols} × 3 = ${total}`, C.cyan], '',
      [`(row ${sel.r + 1}, column ${sel.c + 1}, channel ${sel.ch + 1}) = ${v}`, C.amber],
      `${NAMES[sel.ch].toLowerCase()} reading of this pixel`]);
    let mixed = false;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = t[0][i][j], b = t[1][i][j], c = t[2][i][j]; if (a !== b && b !== c && a !== c) mixed = true; }
    note.textContent = 'Bright is 4, dark is 1. In the chipped tile all three channels hold the same numbers, so the picture is grey.';
    chal.update({ r: sel.r + 1, c: sel.c + 1, ch: sel.ch + 1, total, mixed });
  }
  draw();
}
