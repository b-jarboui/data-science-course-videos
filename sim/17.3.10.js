// 17.3.10 Try it: move and resize the predicted box; intersection over union updates live.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const N = 4;
  // boxes as {r, c, h, w} with 0-based top-left row/column
  let ref = { r: 1, c: 2, h: 2, w: 2 }, pred = { r: 1, c: 1, h: 2, w: 2 }, img = makeImg(ref);
  function makeImg(b) { return Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => inside(b, i, j) ? 1 : 4)); }
  function inside(b, i, j) { return i >= b.r && i < b.r + b.h && j >= b.c && j < b.c + b.w; }

  const svg = s('svg', { viewBox: '0 0 480 330', role: 'img', 'aria-label': 'Tile with reference and predicted boxes' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how well do the two boxes match?'),
    h('p', { class: 'sub' }, 'The amber box is the worker’s reference box. The cyan box is the network’s predicted box. Move or resize the predicted box, or tap a square to move the box’s top-left corner towards it (the box stays inside the tile). IoU is short for intersection over union.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ Left', () => mv(0, -1)), btn('Right ▶', () => mv(0, 1)), btn('▲ Up', () => mv(-1, 0)), btn('Down ▼', () => mv(1, 0))),
        h('div', { class: 'sim-row' }, btn('Wider', () => rs(0, 1)), btn('Narrower', () => rs(0, -1)), btn('Taller', () => rs(1, 0)), btn('Shorter', () => rs(-1, 0))),
        h('div', { class: 'sim-row' },
          btn('New chip', () => { const hh = rnd(1, 3), ww = rnd(1, 3); ref = { r: rnd(0, N - hh), c: rnd(0, N - ww), h: hh, w: ww }; img = makeImg(ref); draw(); }, 'go'),
          btn('Start again', () => { ref = { r: 1, c: 2, h: 2, w: 2 }; pred = { r: 1, c: 1, h: 2, w: 2 }; img = makeImg(ref); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Move the predicted box so it matches the reference box perfectly.', check: st => st.i === st.u && st.i > 0,
      why: 'Both boxes cover the same squares, so the intersection equals the union and IoU = 1.' },
    { text: 'Move the predicted box so the IoU is 0.', check: st => st.i === 0,
      why: 'No square is covered by both boxes. The intersection is 0, so the IoU is 0.' },
    { text: 'Make the IoU exactly one half.', check: st => st.i > 0 && 2 * st.i === st.u,
      why: 'The boxes share half of all covered squares, for example 2 shared squares out of 4 covered.' },
    { text: 'Make the predicted box cover the whole tile. Is a bigger box always better?', check: st => st.pa === N * N,
      why: 'No: the big box covers the chip, but the union now contains all 16 squares, so the IoU is less than 1.' },
  ]);

  function clamp() { pred.h = Math.max(1, Math.min(N, pred.h)); pred.w = Math.max(1, Math.min(N, pred.w)); pred.r = Math.max(0, Math.min(N - pred.h, pred.r)); pred.c = Math.max(0, Math.min(N - pred.w, pred.c)); }
  function mv(dr, dc) { pred.r += dr; pred.c += dc; clamp(); draw(); }
  function rs(dh, dw) { pred.h += dh; pred.w += dw; clamp(); draw(); }
  const gcd = (a, b) => b ? gcd(b, a % b) : a;

  const CELL = 62, X0 = 30, Y0 = 32;
  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    let i = 0, u = 0; const k = [T(X0 + 2 * CELL, 22, 'Rows 1–4 down, columns 1–4 across', C.muted, 14)];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const a = inside(ref, r, c), b = inside(pred, r, c);
      if (a && b) i++; if (a || b) u++;
      const sq = s('rect', { x: X0 + c * CELL + 1, y: Y0 + r * CELL + 1, width: CELL - 2, height: CELL - 2, rx: 3, fill: img[r][c] === 4 ? '#3c4a70' : '#141b33', cursor: 'pointer' });
      sq.addEventListener('click', () => { pred.r = r; pred.c = c; clamp(); draw(); });
      k.push(sq);
      if (a && b) k.push(s('rect', { x: X0 + c * CELL + 5, y: Y0 + r * CELL + 5, width: CELL - 10, height: CELL - 10, rx: 4, fill: C.green, 'fill-opacity': 0.45, 'pointer-events': 'none' }));
      else if (a || b) k.push(s('rect', { x: X0 + c * CELL + 5, y: Y0 + r * CELL + 5, width: CELL - 10, height: CELL - 10, rx: 4, fill: a ? C.amber : C.cyan, 'fill-opacity': 0.18, 'pointer-events': 'none' }));
      k.push(T(X0 + (c + 0.5) * CELL, Y0 + (r + 0.5) * CELL + 6, img[r][c], C.muted, 15));
    }
    const rect = (b, col, off, dash) => s('rect', { x: X0 + b.c * CELL + off, y: Y0 + b.r * CELL + off, width: b.w * CELL - 2 * off, height: b.h * CELL - 2 * off, rx: 6, fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-dasharray': dash, 'pointer-events': 'none' });
    k.push(rect(ref, C.amber, 2, null), rect(pred, C.cyan, 7, '10 6'));
    const LX = 300;
    [['Reference box', C.amber], ['Predicted box', C.cyan], ['In both boxes', C.green]].forEach(([t, col], n) => {
      k.push(s('rect', { x: LX, y: 60 + n * 40, width: 22, height: 22, rx: 4, fill: col, 'fill-opacity': 0.6 }), T(LX + 32, 77 + n * 40, t, C.ink, 15, 'start'));
    });
    const g = gcd(i, u) || 1;
    k.push(T(LX + 80, 220, 'IoU', C.muted, 15), T(LX + 80, 256, i === 0 ? '0' : i === u ? '1' : `${i / g}/${u / g}`, i === u ? C.green : C.amber, 32, 'middle', 700),
      T(LX + 80, 286, `${i} of ${u} squares`, C.muted, 14));
    svg.replaceChildren(...k);
    fbox(box, [`reference: rows ${ref.r + 1}–${ref.r + ref.h}, columns ${ref.c + 1}–${ref.c + ref.w}`.replace(/(\d)–\1\b/g, '$1'),
      `predicted: rows ${pred.r + 1}–${pred.r + pred.h}, columns ${pred.c + 1}–${pred.c + pred.w}`.replace(/(\d)–\1\b/g, '$1'),
      `intersection = ${i} squares`, `union        = ${u} squares`,
      [`IoU = ${i} ÷ ${u} = ${i === 0 ? '0' : i === u ? '1' : (i / g) + '/' + (u / g)}${i && i !== u ? ' ≈ ' + (i / u).toFixed(2) : ''}`, C.amber]]);
    note.textContent = 'Each covered square is counted once in the union, even when both boxes cover it.';
    chal.update({ i, u, pa: pred.h * pred.w });
  }
  draw();
}
