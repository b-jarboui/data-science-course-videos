// 17.3.11 Try it: label every pixel chipped (1) or sound (0) with a brightness rule; shadows fool it.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const N = 4;
  const START = () => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => i >= 1 && i <= 2 && j >= 2));
  let truth = START(), bright, limit = 1, saw = false, shadows = { light: 0, dark: 0 };
  const fromTruth = () => { bright = truth.map(r => r.map(t => (t ? 1 : 4))); shadows = { light: 0, dark: 0 }; saw = false; };
  fromTruth();

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Picture and segmentation map' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: give every pixel a label'),
    h('p', { class: 'sub' }, 'Left: brightness readings. Right: the segmentation map the small network makes. Tap a pixel on the left to make it chipped or sound.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Lower the brightness limit', () => { limit = Math.max(1, limit - 1); draw(); }), btn('Raise the brightness limit', () => { limit = Math.min(3, limit + 1); draw(); })),
        h('div', { class: 'sim-row' },
          btn('Add a light shadow (2)', () => shade(2)), btn('Add a dark shadow (1)', () => shade(1))),
        h('div', { class: 'sim-row' },
          btn('New chip', () => { newChip(); draw(); }, 'go'),
          btn('Start again', () => { truth = START(); limit = 1; fromTruth(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Tap pixels to make a chip of exactly 6 pixels, with no mistakes in the map.', check: st => st.ones === 6 && st.wrong === 0,
      why: 'Every chipped pixel got the label 1, so the map follows the exact shape and size of the chip.' },
    { text: 'Add a light shadow, raise the limit to 2 and see the mistake. Then fix the map.', check: st => st.saw && st.light > 0 && st.wrong === 0,
      why: 'With the limit at 1, a shadow of brightness 2 stays above the limit, so it is labelled sound again.' },
    { text: 'Keep at least one chipped pixel and add a dark shadow. Can any limit fix this mistake?', check: st => st.dark > 0 && st.chip > 0,
      why: 'No: the shadow and the chip both read 1, so a brightness-only rule cannot tell them apart. Real networks also use the pixels around it.' },
  ]);

  function shade(v) {
    const sound = [];
    truth.forEach((r, i) => r.forEach((t, j) => { if (!t && bright[i][j] === 4) sound.push([i, j]); }));
    if (!sound.length) return;
    const [i, j] = sound[rnd(0, sound.length - 1)];
    bright[i][j] = v; if (v === 2) shadows.light++; else shadows.dark++;
    draw();
  }
  function newChip() {
    truth = Array.from({ length: N }, () => Array(N).fill(false));
    let i = rnd(0, N - 1), j = rnd(0, N - 1); const size = rnd(3, 7);
    for (let n = 0; n < 40 && truth.flat().filter(Boolean).length < size; n++) {
      truth[i][j] = true;
      const d = rnd(0, 3); i = Math.max(0, Math.min(N - 1, i + [1, -1, 0, 0][d])); j = Math.max(0, Math.min(N - 1, j + [0, 0, 1, -1][d]));
    }
    fromTruth();
  }

  const CELL = 48, LX = 24, RX = 264, Y0 = 44;
  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const lab = bright.map(r => r.map(b => (b <= limit ? 1 : 0)));
    shadows.light = bright.flat().filter(b => b === 2).length;   // recount: tapping a shadow pixel removes its shadow
    shadows.dark = bright.flat().filter((b, n) => b === 1 && !truth.flat()[n]).length;
    let ones = 0, wrong = 0;
    const k = [T(LX + 2 * CELL, 26, 'Brightness', C.muted, 15), T(RX + 2 * CELL, 26, 'Segmentation map', C.muted, 15)];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const b = bright[i][j], l = lab[i][j], bad = l !== (truth[i][j] ? 1 : 0);
      ones += l; wrong += bad;
      const shade = ['', '#141b33', '#2a3557', '#7a88aa', '#c9d6f0'][b];
      const sq = s('rect', { x: LX + j * CELL + 1, y: Y0 + i * CELL + 1, width: CELL - 2, height: CELL - 2, rx: 3, fill: shade, stroke: truth[i][j] ? C.amber : 'none', 'stroke-width': 2, cursor: 'pointer' });
      sq.addEventListener('click', () => { truth[i][j] = !truth[i][j]; bright[i][j] = truth[i][j] ? 1 : 4; draw(); });
      k.push(sq, T(LX + (j + 0.5) * CELL, Y0 + (i + 0.5) * CELL + 6, b, b >= 3 ? '#0b1020' : C.ink, 17, 'middle', 700));
      k.push(s('rect', { x: RX + j * CELL + 1, y: Y0 + i * CELL + 1, width: CELL - 2, height: CELL - 2, rx: 3, fill: l ? C.pink : C.cyan, 'fill-opacity': l ? 0.7 : 0.18, stroke: bad ? C.amber : 'none', 'stroke-width': 3.5, 'stroke-dasharray': bad ? '6 4' : null }),
        T(RX + (j + 0.5) * CELL, Y0 + (i + 0.5) * CELL + 6, l, C.ink, 17, 'middle', 700));
    }
    k.push(s('path', { d: `M ${LX + 4 * CELL + 10} ${Y0 + 2 * CELL} h 26`, stroke: C.muted, 'stroke-width': 2.5 }), s('path', { d: `M ${LX + 4 * CELL + 36} ${Y0 + 2 * CELL - 7} l 9 7 l -9 7 z`, fill: C.muted }));
    k.push(T(240, 262, 'Amber outline = really chipped', C.amber, 14), T(240, 286, 'Dashed amber in the map = wrong label', C.amber, 14));
    svg.replaceChildren(...k);
    fbox(box, [[`label 1 (chipped): brightness ${limit} or lower`, C.pink], [`label 0 (sound):   brightness above ${limit}`, C.cyan], '',
      `labelled chipped: ${ones}`, `labelled sound:   ${N * N - ones}`, [`wrong labels:   ${wrong}`, wrong ? C.amber : C.green]]);
    note.textContent = wrong ? 'A dark sound pixel looks like a chip to a rule that only uses brightness.' : 'Unlike a box, the map follows the chip pixel by pixel.';
    if (shadows.light && limit >= 2 && wrong) saw = true;
    chal.update({ saw, ones, wrong, light: shadows.light, dark: shadows.dark, chip: truth.flat().filter(Boolean).length });
  }
  draw();
}
