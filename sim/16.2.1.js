// 16.2.1 Try it: batch vs stream. Move the clock; run a batch at any time; the stream reads tickets as they arrive.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  // hours counted from Monday 0:00; Tuesday 8:00 = 32
  const LESSON = [
    { id: 'A', shop: 'N', sale: 9, arrive: 9, amt: 4 }, { id: 'C', shop: 'S', sale: 10, arrive: 10, amt: 6 },
    { id: 'B', shop: 'N', sale: 11, arrive: 32, amt: 8 }, { id: 'D', shop: 'S', sale: 12, arrive: 12, amt: 10 },
    { id: 'E', shop: 'S', sale: 14, arrive: 14, amt: 14 }, { id: 'F', shop: 'N', sale: 34, arrive: 34, amt: 8 },
    { id: 'G', shop: 'S', sale: 35, arrive: 35, amt: 12 }];
  const H0 = 8, H1 = 36;
  let tix = LESSON.map(t => ({ ...t })), lesson = true, fixed = false, now = 8, batch = null, timer = null;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const playB = btn('Play', () => (timer ? stop() : play()));
  const fixB = btn('North connection: lost', () => { fixed = !fixed; applyFix(); batch = null; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a fixed batch or an open stream'),
    h('p', { class: 'sub' }, 'Move the clock from Monday morning to Tuesday. Run a batch at any time, and watch the stream read each ticket when it arrives.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Clock −1 h', () => tick(-1)), btn('Clock +1 h', () => tick(1)), playB),
        h('div', { class: 'sim-row' }, btn('Run the batch now', () => { batch = { at: now, list: monday(now) }; draw(); }, 'go'), fixB),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            const ids = 'ABCDEFG'.split('');
            const clash = l => l.some((a, i) => l.some((b, j) => i < j && a.shop === b.shop && Math.abs(a.arrive - b.arrive) < 2));
            do {
              tix = ids.map((id, i) => { const sale = i < 5 ? rnd(8, 20) : rnd(30, 35), late = rnd(0, 3) === 0 && i < 5;
                return { id, shop: rnd(0, 1) ? 'N' : 'S', sale, arrive: late ? rnd(29, 35) : sale, amt: rnd(2, 15) }; });
            } while (clash(tix));
            lesson = false; fixed = false; batch = null; now = 8; draw();
          }),
          btn('Lesson tickets', () => { tix = LESSON.map(t => ({ ...t })); lesson = true; fixed = false; batch = null; now = 8; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function applyFix() { tix.forEach(t => { if (lesson && t.id === 'B') t.arrive = fixed ? 11 : 32; }); }
  const clock = t => (t < 24 ? 'Mon ' : 'Tue ') + (t % 24) + ':00';
  const monday = t => tix.filter(x => x.sale < 24 && x.arrive <= t).sort((a, b) => a.arrive - b.arrive);
  const sum = l => l.reduce((a, x) => a + x.amt, 0);
  function tick(d) { now = Math.max(H0, Math.min(H1, now + d)); draw(); }
  function stop() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function play() { if (now >= H1) now = H0; playB.textContent = 'Pause'; timer = setInterval(() => { tick(1); if (now >= H1) stop(); }, 450); }

  const chal = challenges(ch, [
    { text: 'Set the clock to Tue 6:00 and run the batch. What is Monday’s total so far?',
      check: st => st.lesson && !st.fixed && st.batchAt === 30, why: '4 + 6 + 10 + 14 = 34 dollars. The batch finished, but ticket B is still missing.' },
    { text: 'Keep the stream running until Monday’s total includes ticket B.',
      check: st => st.lesson && !st.fixed && st.now >= 32, why: 'At Tue 8:00 ticket B arrives and the stream updates Monday to 42 dollars.' },
    { text: 'Reconnect North, then run the batch at Tue 6:00 again.',
      check: st => st.lesson && st.fixed && st.batchAt === 30, why: 'Now ticket B arrived on Monday, so the same batch gives the full 42 dollars.' },
  ]);

  function draw() {
    const k = [], X0 = 74, X1 = 450, gx = t => X0 + (X1 - X0) * (t - H0) / (H1 - H0);
    // time axis
    k.push(s('line', { x1: X0, x2: X1, y1: 160, y2: 160, stroke: C.muted }), s('line', { x1: gx(24), x2: gx(24), y1: 40, y2: 170, stroke: C.line, 'stroke-dasharray': '5 5' }));
    [8, 12, 16, 20, 24, 28, 32, 36].forEach(t => k.push(T(gx(t), 182, (t % 24) + 'h', { c: C.muted, f: 14 })));
    k.push(T(gx(16), 30, 'Monday', { c: C.muted, f: 14 }), T(gx(30), 30, 'Tuesday', { c: C.muted, f: 14 }));
    tix.forEach((t, i) => {
      const x = gx(t.arrive), y = t.shop === 'N' ? 70 : 120, here = t.arrive <= now, mon = t.sale < 24;
      if (t.arrive !== t.sale) k.push(s('line', { x1: gx(Math.max(H0, t.sale)), x2: x, y1: y, y2: y, stroke: C.pink, 'stroke-dasharray': '4 4' }));
      k.push(s('rect', { x: x - 13, y: y - 15, width: 26, height: 28, rx: 5, fill: here ? (mon ? C.cyan : C.violet) : 'none', stroke: mon ? C.cyan : C.violet, 'stroke-opacity': here ? 1 : .5 }),
        T(x, y + 5, t.id, { c: here ? '#06202a' : C.muted, w: 700 }));
    });
    k.push(T(8, 75, 'North', { a: 'start', c: C.muted, f: 14 }), T(8, 125, 'South', { a: 'start', c: C.muted, f: 14 }));
    k.push(s('line', { x1: gx(now), x2: gx(now), y1: 40, y2: 164, stroke: C.amber, 'stroke-width': 3 }));
    // tray (batch) and belt (stream)
    k.push(T(24, 224, batch ? `Batch run at ${clock(batch.at)}` : 'Batch: not run yet', { a: 'start', c: C.amber, w: 700 }));
    if (batch) batch.list.forEach((t, i) => k.push(s('rect', { x: 24 + i * 40, y: 236, width: 32, height: 30, rx: 5, fill: C.amber }), T(40 + i * 40, 257, t.id, { c: '#06202a', w: 700 })));
    k.push(T(24, 306, `Stream at ${clock(now)} (keeps going)`, { a: 'start', c: C.green, w: 700 }));
    const st = monday(now);
    st.forEach((t, i) => k.push(s('rect', { x: 24 + i * 40, y: 318, width: 32, height: 30, rx: 5, fill: C.green }), T(40 + i * 40, 339, t.id, { c: '#06202a', w: 700 })));
    k.push(T(24 + st.length * 40 + 6, 339, '→ …', { a: 'start', c: C.green }));
    k.push(T(24, 386, 'Totals count Monday sales. Pink dash = late ticket.', { a: 'start', c: C.muted, f: 14 }));
    svg.replaceChildren(...k);
    fbox(box, [`clock: ${clock(now)}`,
      batch ? [`batch: ${batch.list.map(t => t.amt).join(' + ') || '0'} = ${sum(batch.list)} dollars (finished)`, C.amber] : ['batch: press “Run the batch now”', C.amber],
      [`stream: Monday so far = ${sum(st)} dollars`, C.green],
      `all Monday sales = ${sum(tix.filter(t => t.sale < 24))} dollars`]);
    fixB.textContent = fixed ? 'North connection: working' : 'North connection: lost';
    fixB.disabled = !lesson;
    note.textContent = 'A batch has a fixed end. A stream stays open for new records. A finished batch does not mean every sale has arrived.';
    chal.update({ lesson, fixed, batchAt: batch ? batch.at : null, now });
  }
  draw();
  return stop;
}
