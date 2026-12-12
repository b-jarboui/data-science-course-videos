// 16.3.11 Try it: retention limits. Nell's dispatch row and its copies on a calendar.
// Move the clock day by day; every copy expires at dispatch + limit (copying does not restart the clock).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START = () => [{ name: 'Dispatch row', made: 0, gone: false }, { name: 'Training row', made: 0, gone: false }];
  let copies = START(), day = 0, limit = 7, removedDispatchOnly = false, lateCopy = false;

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Calendar with copies' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const removeRow = h('div', { class: 'sim-row' });
  const lim = h('input', { type: 'range', min: 3, max: 9, value: limit, 'aria-label': 'Retention limit in days', oninput: () => { limit = +lim.value; draw(); } });
  const limOut = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: retention limits'),
    h('p', { class: 'sub' }, 'Nell leaves on Monday at 8 am. Move the clock forward, make copies, and remove each copy when it expires.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1 day', () => { day = Math.max(0, day - 1); draw(); }), btn('+1 day', () => { day = Math.min(9, day + 1); draw(); }, 'go'),
          btn('Copy into a report', () => { if (copies.length < 4) { copies.push({ name: `Report copy ${copies.length - 1}`, made: day, gone: false }); if (day > 0) lateCopy = true; draw(); } })),
        removeRow,
        h('div', { class: 'sim-row' }, h('label', {}, 'Retention limit ', lim, ' ', limOut)),
        h('div', { class: 'sim-row' }, btn('Start again', () => { copies = START(); day = 0; limit = 7; lim.value = 7; removedDispatchOnly = lateCopy = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Move the clock to the moment Nell’s records expire.', check: st => st.day === 7 && st.limit === 7,
      why: 'Seven days after Monday 8 am is the following Monday at 8 am.' },
    { text: 'Remove only the dispatch row. How many identifiable copies are left?', check: st => st.removedDispatchOnly,
      why: '2 − 1 = 1: the training row is still there. Removing the original does not remove the copy.' },
    { text: 'After a day or more, make a report copy, then reach day 7. Does the new copy get extra days?', check: st => st.lateCopy && st.day >= 7,
      why: 'No: its time counts from Nell’s dispatch, so it expires on the same Monday as the others.' },
    { text: 'Remove every copy so that no identifiable record of Nell is left.', check: st => st.left === 0,
      why: 'Original copies minus removed copies = 0. Follow the information wherever it goes.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X0 = 30, W = 42; // day d at X0 + d*W, days 0..10
  const xd = d => X0 + d * W;

  function draw() {
    const k = [];
    for (let d = 0; d <= 10; d++) {
      k.push(s('line', { x1: xd(d), x2: xd(d), y1: 58, y2: 270, stroke: C.line }), T(xd(d), 26, DAYS[d % 7], d === limit ? C.amber : C.muted, 14), T(xd(d), 46, d, C.muted, 14));
    }
    k.push(s('rect', { x: xd(0), y: 60, width: limit * W, height: 8, rx: 4, fill: C.amber, 'fill-opacity': .5 }),
      T(xd(0), 86, `retention period: ${limit} days from dispatch`, C.amber, 14, 'start'));
    copies.forEach((c, i) => {
      const y = 104 + i * 42, end = limit, overdue = !c.gone && day >= end;
      k.push(T(xd(0), y + 12, c.gone ? `${c.name} (removed)` : overdue ? `${c.name}: EXPIRED` : `${c.name} (made day ${c.made})`, c.gone ? C.muted : overdue ? C.pink : C.ink, 14, 'start', 700),
        s('rect', { x: xd(c.made), y: y + 18, width: Math.max(4, (end - c.made) * W), height: 14, rx: 5, fill: c.gone ? C.line : overdue ? '#ef4444' : C.cyan, 'fill-opacity': c.gone ? .5 : .8 }));
    });
    k.push(s('line', { x1: xd(day), x2: xd(day), y1: 54, y2: 276, stroke: C.pink, 'stroke-width': 3 }),
      T(Math.min(Math.max(xd(day), 90), 388), 294, `now: ${DAYS[day % 7]} 8 am, day ${day}`, C.pink, 14, 'middle', 700));
    svg.replaceChildren(...k);

    removeRow.replaceChildren(...copies.map((c, i) => c.gone ? null : btn(`Remove ${c.name.toLowerCase()}`, () => {
      c.gone = true;
      if (i === 0 && copies.slice(1).every(o => !o.gone)) removedDispatchOnly = true;
      draw();
    })).filter(Boolean));
    limOut.textContent = `${limit} days`;
    const removed = copies.filter(c => c.gone).length, left = copies.length - removed, overdue = copies.filter(c => !c.gone && day >= limit).length;
    fbox(box, ['Remaining = original − removed', [`Copies: ${copies.length} − ${removed} = ${left}`, C.amber],
      `Expiry: day 0 + ${limit} = day ${limit} (${DAYS[limit % 7]} 8 am)`,
      [overdue ? `${overdue} expired cop${overdue > 1 ? 'ies' : 'y'} still kept!` : day >= limit ? 'Nothing expired is kept.' : `${limit - day} day${limit - day === 1 ? '' : 's'} until expiry`, overdue ? C.pink : C.green]]);
    note.textContent = 'A common mistake: removing the original record and forgetting its copies in other tables.';
    chal.update({ day, limit, removedDispatchOnly, lateCopy, left });
  }
  draw();
}
