// 2.3.5 Try it: accessible colour. Give each route a line style and a shape, then check the chart in gray.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const ROUTES = [
    { name: 'A', col: '#60a5fa', dash: null, shape: 'circle', style: 'solid line, circles' },
    { name: 'B', col: '#fb923c', dash: '12 8', shape: 'square', style: 'dashed line, squares' },
    { name: 'C', col: '#a78bfa', dash: '2 7', shape: 'triangle', style: 'dotted line, triangles' }];
  const START = [[30, 34, 40, 44, 42, 38, 36, 40], [44, 40, 36, 38, 44, 46, 42, 34], [36, 42, 44, 36, 34, 40, 46, 48]];
  let data = START.map(r => r.slice()), gray = false, styles = false, shapes = false, keyFull = false, picked = -1;

  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const gBtn = btn('', () => { gray = !gray; picked = -1; draw(); }, 'go'), sBtn = btn('', () => { styles = !styles; picked = -1; draw(); });
  const pBtn = btn('', () => { shapes = !shapes; picked = -1; draw(); }), kBtn = btn('', () => { keyFull = !keyFull; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a chart everyone can read'),
    h('p', { class: 'sub' }, 'Three bus routes over a morning (riders per trip). Switch the chart to gray, then add line styles and shapes until you can still follow each route. Tap a line to name it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, gBtn, sBtn, pBtn, kBtn),
        h('div', { class: 'sim-row' },
          btn('New data', () => { data = data.map(r => r.map(() => rnd(28, 50))); picked = -1; draw(); }),
          btn('Start again', () => { data = START.map(r => r.slice()); gray = styles = shapes = keyFull = false; picked = -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Switch to gray with colour only (no styles, no shapes). Can you tell the routes apart?',
      check: st => st.gray && !st.styles && !st.shapes, why: 'Hardly: blue, orange and purple turn into almost the same gray.' },
    { text: 'Still in gray, turn on line styles and shapes. Then tap route C’s line.',
      check: st => st.gray && st.styles && st.shapes && st.picked === 2, why: 'The dotted line with triangles is C, even with no colour at all.' },
    { text: 'Show colours again. Then make the key match the chart: line styles and shapes in the key too.',
      check: st => !st.gray && st.keyFull && st.styles && st.shapes, why: 'Now the key uses the same marks as the chart, so readers can match them.' },
  ]);
  ch.addEventListener('click', () => draw());

  const X0 = 56, X1 = 440, Y0 = 300, Y1 = 90, LO = 25, HI = 55;
  const px = i => X0 + i / 7 * (X1 - X0), py = v => Y0 - (v - LO) / (HI - LO) * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const toGray = hex => { const n = parseInt(hex.slice(1), 16), g = Math.round(0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
    return `rgb(${g},${g},${g})`; };
  const mark = (shape, x, y, col, sz = 7) => shape === 'circle' ? s('circle', { cx: x, cy: y, r: sz, fill: col })
    : shape === 'square' ? s('rect', { x: x - sz, y: y - sz, width: 2 * sz, height: 2 * sz, fill: col })
    : s('polygon', { points: `${x},${y - sz - 2} ${x - sz - 1},${y + sz} ${x + sz + 1},${y + sz}`, fill: col });
  svg.addEventListener('click', e => { const r = e.target.closest('[data-route]'); if (r) { picked = +r.getAttribute('data-route'); draw(); } });

  function draw() {
    const k = [], colOf = r => gray ? toGray(r.col) : r.col;
    // key
    ROUTES.forEach((r, i) => {
      const x = 20 + i * 154, y = 30, c = colOf(r);
      k.push(s('line', { x1: x, x2: x + 44, y1: y, y2: y, stroke: c, 'stroke-width': 4, 'stroke-dasharray': keyFull && styles ? r.dash : null }));
      if (keyFull && shapes) k.push(mark(r.shape, x + 22, y, c));
      k.push(T(x + 52, y + 6, 'route ' + r.name, C.ink, 15, 'start'));
    });
    k.push(T(20, 66, 'key: ' + [gray ? 'gray' : 'colour', keyFull && styles ? 'line style' : null, keyFull && shapes ? 'shape' : null].filter(Boolean).join(' + '), C.muted, 14, 'start'));
    for (let v = 30; v <= 50; v += 10) k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line }), T(X0 - 8, py(v) + 5, v, C.muted, 15, 'end'));
    for (let i = 0; i < 8; i++) k.push(T(px(i), Y0 + 22, `${6 + i}`, C.muted, 15));
    k.push(T((X0 + X1) / 2, 350, 'hour (6 am to 1 pm) →', C.ink, 15));
    ROUTES.forEach((r, ri) => {
      const pts = data[ri].map((v, i) => `${px(i)},${py(v)}`).join(' '), c = colOf(r);
      k.push(s('polyline', { points: pts, fill: 'none', stroke: c, 'stroke-width': picked === ri ? 6 : 4, 'stroke-dasharray': styles ? r.dash : null, 'stroke-linecap': 'round' }));
      if (shapes) data[ri].forEach((v, i) => k.push(mark(r.shape, px(i), py(v), c)));
      if (!gray && !styles && !shapes) k.push(T(X1 + 10, py(data[ri][7]) + 5, r.name, c, 16, 'start', true));   // letters beside the lines, colour stage only
      k.push(s('polyline', { points: pts, fill: 'none', stroke: 'transparent', 'stroke-width': 18, 'data-route': ri, cursor: 'pointer' }));
    });
    svg.replaceChildren(...k);
    const CN = { A: 'blue', B: 'orange', C: 'purple' };
    fbox(box, ROUTES.map(r => { const [ln, sh] = r.style.split(', ');
      return [[`${r.name}: ${gray ? 'gray' : CN[r.name]}`, styles ? ln : null, shapes ? sh : null].filter(Boolean).join(', '), colOf(r)]; })
      .concat([picked >= 0 ? [`You tapped route ${ROUTES[picked].name}.`, C.amber] : ['Tap a line to name it.', C.muted]]));
    note.textContent = gray && !styles && !shapes ? 'In gray, the three colours look almost the same. Where lines cross, it is easy to switch routes by mistake.'
      : styles && shapes ? 'Each route has its own line style and shape, so readers do not need colour.'
      : 'Colour alone is not enough for every reader.';
    gBtn.textContent = gray ? 'Show colours' : 'View in gray';
    sBtn.textContent = styles ? 'Line styles: on' : 'Line styles: off';
    pBtn.textContent = shapes ? 'Shapes: on' : 'Shapes: off';
    kBtn.textContent = keyFull ? 'Key: colour + marks' : 'Key: colour only';
    chal.update({ gray, styles, shapes, keyFull, picked });
  }
  draw();
}
