// 16.1.5 Try it: a prediction is not a cause. Editing the request moves the risk; repairing the leak changes the home.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const RISK = { older: [30, 60, 90], newer: [10, 30, 50] };
  let calls = 2, repaired = false, town = [], editedAll = false, repairedAll = false;

  function newTown() {
    town = Array.from({ length: 100 }, () => {
      const leak = Math.random() < 0.4, u = Math.random();
      const c = leak ? (u < 0.7 ? 2 : u < 0.9 ? 1 : 0) : (u < 0.7 ? 0 : u < 0.9 ? 1 : 2);
      return { leak, calls: c, pipe: Math.random() < 0.5 ? 'older' : 'newer' };
    });
    editedAll = repairedAll = false;
  }
  newTown();

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: edit the data or fix the leak?'),
    h('p', { class: 'sub' }, 'Home A has a hidden leak. The leak causes the calls and the need for an urgent visit. The model only sees the calls and the pipe.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Edit copy: calls −1', () => { calls = Math.max(0, calls - 1); draw(); }),
          btn('Edit copy: calls +1', () => { calls = Math.min(2, calls + 1); draw(); }),
          btn('Repair the leak', () => { repaired = true; draw(); }, 'go')),
        h('div', { class: 'sim-row' },
          btn('Town: edit every request to 0 calls', () => { town.forEach(o => { o.calls = 0; }); editedAll = true; draw(); }),
          btn('Town: repair every leak', () => { town.forEach(o => { if (o.leak) { const u = Math.random(); o.calls = u < 0.7 ? 0 : u < 0.9 ? 1 : 2; } o.leak = false; }); repairedAll = true; draw(); }),
          btn('New town', () => { newTown(); draw(); }),
          btn('Start again', () => { calls = 2; repaired = false; newTown(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Edit Home A’s copy down to 0 calls. Does Home A still need an urgent visit?',
      check: st => st.calls === 0 && !st.repaired, why: 'Yes. The risk dropped 60 points, but the leak is still there.' },
    { text: 'Now change the real home so it no longer needs an urgent visit.',
      check: st => st.repaired, why: 'Only the repair, an intervention, changes the real condition of the home.' },
    { text: 'In the town of 100 homes, edit every request to 0 calls. Watch the two counts.',
      check: st => st.editedAll, why: 'The mean predicted risk falls, but the number of homes that really need a visit stays the same.' },
    { text: 'Press “New town”, then repair every leak in the town.',
      check: st => st.repairedAll && !st.editedAll, why: 'Now the real need disappears. Fewer calls follow next week, because the leaks caused the calls.' },
  ]);

  const node = (x, y, w, label, col, sub) => [s('rect', { x: x - w / 2, y: y - 24, width: w, height: 48, rx: 10, fill: C.card, stroke: col, 'stroke-width': 2 }),
    T(x, sub ? y - 3 : y + 5, label, { c: col, w: 700 }), sub ? T(x, y + 16, sub, { c: C.ink, f: 14 }) : null];
  const arrow = (x1, y1, x2, y2, col, dash) => s('line', { x1, y1, x2, y2, stroke: col, 'stroke-width': 3, 'marker-end': 'url(#ah)', 'stroke-dasharray': dash ? '7 6' : null });

  function draw() {
    const k = [s('defs', {}, s('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
      s('path', { d: 'M0,0 L10,5 L0,10 z', fill: C.muted })))];
    const risk = RISK.older[calls], need = !repaired;
    k.push(T(240, 20, 'Home A', { c: C.muted, f: 14 }));
    k.push(...node(240, 62, 150, repaired ? 'leak repaired' : 'hidden leak', repaired ? C.green : C.pink));
    k.push(...node(90, 160, 150, 'calls', C.cyan, `copy shows ${calls}`), ...node(390, 160, 150, 'urgent need', need ? C.pink : C.green, need ? 'yes' : 'no'));
    if (!repaired) k.push(arrow(190, 86, 120, 132, C.muted), arrow(290, 86, 360, 132, C.muted));
    k.push(...node(90, 250, 150, 'model', C.amber, `risk ${risk}%`), arrow(90, 186, 90, 222, C.amber, true));
    k.push(T(330, 245, 'The model cannot see', { c: C.muted, f: 14 }), T(330, 265, 'the leak.', { c: C.muted, f: 14 }));
    // town grid
    const realNeed = town.filter(o => o.leak).length, meanRisk = town.reduce((a, o) => a + RISK[o.pipe][o.calls], 0) / town.length;
    k.push(T(240, 306, 'Town of 100 homes (pink = really needs a visit)', { c: C.muted, f: 14 }));
    town.forEach((o, i) => {
      const x = 75 + (i % 20) * 17.5, y = 326 + Math.floor(i / 20) * 18, r = RISK[o.pipe][o.calls];
      k.push(s('circle', { cx: x, cy: y, r: 3 + 5 * r / 100, fill: o.leak ? C.pink : C.cyan, 'fill-opacity': o.leak ? .95 : .55 }));
    });
    k.push(T(130, 438, `really need: ${realNeed}`, { c: C.pink, w: 700 }), T(350, 438, `mean risk: ${meanRisk.toFixed(1)}%`, { c: C.amber, w: 700 }),
      T(240, 462, 'dot size = predicted risk', { c: C.muted, f: 14 }));
    svg.replaceChildren(...k);
    fbox(box, ['drop in predicted risk', '= original risk − new risk', [`= 90 − ${risk} = ${90 - risk} points`, C.amber],
      [`real need for an urgent visit: ${need ? 'yes' : 'no'}`, need ? C.pink : C.green]]);
    note.textContent = calls < 2 && need ? 'We changed the prediction, not the real problem: water still damages the home.'
      : repaired ? 'The repair is an intervention: it changes the real world, not just the data.' : 'Edit the copy of the request, or act on the home.';
    chal.update({ calls, repaired, editedAll, repairedAll });
  }
  draw();
}
