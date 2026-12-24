/* Small working versions of each part of the ERP. Every name and number here is invented:
   nothing is copied from the real system, and nothing is sent or saved. */
const h = (tag, props = {}, ...kids) => {
  const { on, ...rest } = props, e = Object.assign(document.createElement(tag), rest);
  if (on) e.onclick = on; e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
};
const btn = (text, on, pressed) => { const b = h('button', { type: 'button', className: 'g-btn', on }, text); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); return b; };
const live = () => { const p = h('p', { className: 'g-say' }); p.setAttribute('role', 'status'); return p; };
// Redraw after a click without losing the keyboard's place
function redraw(el, kids) {
  const all = () => [...el.querySelectorAll('button, select, input')], at = all().indexOf(document.activeElement);
  el.replaceChildren(...kids.flat().filter(Boolean)); if (at >= 0) (all()[at] ?? all().pop())?.focus({ preventScroll: true });
}

/* Sales: is this company already on the list? */
function sales(el, beat) {
  const list = ['Tall Tree Timber', 'Paper Boat Printing', 'Night Owl Couriers', 'Lantern Street Bakery'];
  const plain = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), pairs = s => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));
  const alike = (a, b) => { const x = pairs(plain(a)), y = pairs(plain(b)), rest = [...y]; let n = 0; for (const q of x) { const i = rest.indexOf(q); if (i >= 0) { n++; rest.splice(i, 1); } } return x.length + y.length ? 2 * n / (x.length + y.length) : 0; };
  const input = h('input', { value: 'Nite Owl Courier', autocomplete: 'off', spellcheck: false, maxLength: 40 }), say = live(), rows = h('ul', { className: 'g-rows' }), add = btn('', () => { list.unshift(input.value.trim()); input.value = ''; beat(); check('Added.'); });
  function check(done) {
    const v = input.value.trim(), best = v.length < 2 ? null : list.map(n => [n, alike(n, v)]).sort((a, b) => b[1] - a[1])[0], same = best && plain(best[0]) === plain(v), near = best && !same && best[1] > .55;
    rows.replaceChildren(...list.slice(0, 5).map(n => h('li', { className: (same || near) && n === best[0] ? 'g-hot' : '' }, n)));
    say.textContent = typeof done === 'string' ? done : v.length < 2 ? 'Type a company name.' : same ? 'Already on the list.' : near ? `This looks like ${best[0]}.` : 'No match. It’s a new company.';
    add.textContent = near ? 'It’s a different company, add it' : 'Add it'; add.disabled = v.length < 2 || same;
  }
  input.oninput = check; el.append(h('label', { className: 'g-field' }, 'Add a company', input), say, add, rows); check();
}

/* Underwriting: compare three bids by what matters to the client */
function under(el, beat) {
  const bids = [{ n: 'Insurer A', price: 48200, excess: 5000, cover: 2.0 }, { n: 'Insurer B', price: 52900, excess: 2500, cover: 2.5 }, { n: 'Insurer C', price: 61400, excess: 4000, cover: 4.0 }];
  const asks = [['Lowest price', 'price', 1], ['Smallest excess', 'excess', 1], ['Widest cover', 'cover', -1]]; let k = 0, placed = false; const say = live(), body = h('div'); el.append(body, say);
  (function draw() {
    const [, key, dir] = asks[k], win = [...bids].sort((a, b) => (a[key] - b[key]) * dir)[0], num = n => n.toLocaleString('en');
    const row = (label, q, f) => h('tr', {}, h('th', { scope: 'row' }, label), bids.map(b => h('td', { className: b === win ? 'g-win' : '' }, q === key && b === win ? h('strong', {}, f(b[q])) : f(b[q]))));
    redraw(body, [h('p', { className: 'g-ask' }, 'What matters most to the client?'), h('div', { className: 'g-set' }, asks.map(([t], i) => btn(t, () => { k = i; placed = false; beat(); draw(); }, i === k))),
      h('table', {}, h('thead', {}, h('tr', {}, h('td'), bids.map(b => h('th', { scope: 'col', className: b === win ? 'g-win' : '' }, b.n)))), h('tbody', {}, row('Price', 'price', num), row('Excess', 'excess', num), row('Cover', 'cover', n => n.toFixed(1) + 'M'))),
      btn(placed ? 'Cover placed' : `Place cover with ${win.n}`, () => { placed = true; beat(); draw(); })]);
    say.textContent = placed ? `The cover is placed with ${win.n}.` : `${win.n} fits best.`;
  })();
}

/* Claims: decide the next one, and the dashboard follows */
function claims(el, beat) {
  const all = [['Medical', 1840, 5000, true], ['Medical', 7200, 5000, true], ['Life', 30000, 30000, true], ['Medical', 960, 5000, false], ['Medical', 3150, 5000, true]]; let i = 0, yes = 0, no = 0, note = ''; const body = h('div'), say = live(); el.append(body, say);
  (function draw() {
    const c = all[i % all.length], left = 5 - yes - no, over = c[1] > c[2], fact = (a, b, hot) => h('div', { className: hot ? 'g-hot' : '' }, h('dt', {}, a), h('dd', {}, b));
    const decide = ok => () => { ok ? yes++ : no++; note = `Claim ${i + 1} ${ok ? 'approved' : 'rejected'}.`; i++; beat(); draw(); };
    redraw(body, [h('dl', { className: 'g-count' }, fact('Waiting', left), fact('Approved', yes), fact('Rejected', no)),
      left ? [h('dl', { className: 'g-slip' }, fact('Claim', `${i + 1}, ${c[0].toLowerCase()}`), fact('Amount', c[1].toLocaleString('en'), over), fact('Limit', c[2].toLocaleString('en')), fact('Papers', c[3] ? 'All here' : 'One missing', !c[3])), h('div', { className: 'g-set' }, btn('Approve', decide(true)), btn('Reject', decide(false)))]
        : [btn('Start again', () => { i = yes = no = 0; note = ''; draw(); })]]);
    say.textContent = left ? note || (over ? 'This one is over the limit.' : 'You’re the claims officer.') : 'The queue is clear.';
  })();
}

/* Policies: change who and what is covered, and keep the record */
function policies(el, beat) {
  let list, log; const body = h('div'), say = live(); el.append(body, say);
  const adds = [['Add a member', 'Hanna, new employee'], ['Add a dependent', 'Hanna’s son'], ['Add a vehicle', 'Delivery van']];
  const start = () => { list = ['Dawit, employee', 'Dawit’s daughter', 'Office building']; log = 0; };
  start();
  (function draw(text = 'A policy covers people, vehicles and property.') {
    redraw(body, [h('p', { className: 'g-ask' }, 'Covered by this policy'), h('ul', { className: 'g-rows g-cut' }, list.map(n => h('li', {}, n, h('button', { type: 'button', className: 'g-x', ariaLabel: 'Remove ' + n, on: () => { list = list.filter(q => q !== n); log++; beat(); draw(`Change ${log} recorded: ${n} removed.`); } }, 'Remove')))),
      h('div', { className: 'g-set' }, adds.filter(a => !list.includes(a[1])).map(([t, n]) => btn(t, () => { list.push(n); log++; beat(); draw(`Change ${log} recorded: ${n} added.`); })), log > 5 && btn('Start again', () => { start(); draw(); }))]);
    say.textContent = text;
  })();
}

/* Finance: what is still owed, and for how long */
function finance(el, beat) {
  const start = () => [['Up to 30 days', 42000], ['31 to 60 days', 27500], ['61 to 90 days', 14000], ['Over 90 days', 8200]]; let rows = start(), waiting = null; const body = h('div'), say = live(); el.append(body, say);
  (function draw(text = 'The oldest money needs chasing first.') {
    const top = 42000, due = rows.reduce((s, r) => s + r[1], 0), old = [...rows].reverse().find(r => r[1]);
    redraw(body, [h('dl', { className: 'g-count' }, h('div', {}, h('dt', {}, 'Still owed'), h('dd', {}, due.toLocaleString('en')))),
      h('div', { className: 'g-bars' }, rows.map(([t, n], i) => { const bar = h('i', { className: i === 3 && n ? 'g-hot' : '' }); bar.style.width = n / top * 100 + '%'; return h('div', {}, h('span', {}, t), h('b', {}, n.toLocaleString('en')), h('div', {}, bar)); })),
      !old ? btn('Start again', () => { rows = start(); draw(); }) : waiting ? btn('Approve as a second person', () => { waiting[1] = 0; waiting = null; beat(); draw('Approved. The payment is on the books.'); }) : btn(`Record the ${old[0].toLowerCase()} payment`, () => { waiting = old; draw('Recorded. Someone else has to approve it.'); })]);
    say.textContent = text;
  })();
}

/* Access: each role sees only its own work */
function access(el, beat) {
  const can = ['Add a client', 'Ask insurers for quotes', 'Decide a claim', 'Approve a payment', 'See every team’s work'], roles = { 'Sales rep': [0], Underwriter: [0, 1], 'Claims officer': [2], Manager: [0, 1, 2, 3, 4] }; let at = 'Sales rep'; const body = h('div'), say = live(); el.append(body, say);
  (function draw() {
    redraw(body, [h('p', { className: 'g-ask' }, 'Sign in as'), h('div', { className: 'g-set' }, Object.keys(roles).map(r => btn(r, () => { at = r; beat(); draw(); }, r === at))), h('ul', { className: 'g-rows' }, can.map((t, i) => { const yes = roles[at].includes(i); return h('li', { className: yes ? 'g-win' : 'g-no' }, t, h('b', {}, yes ? 'Yes' : 'No')); }))]);
    say.textContent = `${at}: ${roles[at].length} of ${can.length} abilities.`;
  })();
}

/* What each part of the system does */
const fruit = {
  sales: [['Pipeline', 'Follows each prospect from the first call to a signed policy.'], ['Duplicate check', 'Warns a rep when a company is already on the list, even if it’s spelled differently.'], ['Bulk upload', 'Previews a whole spreadsheet and checks every row before anything is saved.'], ['Targets', 'Shows each rep and team how close they are to their goal.'], ['Phone app', 'Keeps working without a connection, then catches up.'], ['Reports', 'Ranks reps by any column and exports to Excel.']],
  under: [['Quote letters', 'Builds the request to insurers from the client’s own details, for each type of cover.'], ['Insurer portal', 'Lets each insurer answer online instead of by email.'], ['Bid comparison', 'Lines up every offer side by side, with taxes and fees worked out.'], ['Negotiation', 'Keeps every revised offer, so nothing gets lost.'], ['Placement', 'Walks the client’s choice through to a policy, step by step.']],
  policies: [['Policy register', 'Keeps every policy, and everything it covers, in one place.'], ['Members', 'Lists employees and their dependents, with the benefits each one has.'], ['Asset register', 'Records insured vehicles and property.'], ['Changes', 'Adds or removes people and property mid-policy, and records each change.']],
  claims: [['Claim entry', 'Takes life and medical claims, and saves drafts.'], ['Limit check', 'Compares each claim with what the policy still allows.'], ['Approvals', 'Sends each claim to the officer’s own team leader.'], ['Rejections', 'Records the reason and prints the notice.'], ['Settlement', 'Tracks the money from the insurer to the client.']],
  finance: [['Payment sheets', 'Groups approved claims into one payment.'], ['Second approval', 'The person who prepares a payment can’t approve it.'], ['Commission', 'Shows what insurers still owe the brokerage, and how old it is.'], ['Books', 'Keeps receipts, journals and the trial balance together.'], ['Exports', 'Produces Excel, PDF and Word files.']],
  access: [['Abilities', 'Gives people exactly what their job needs, one ability at a time.'], ['Audit log', 'Shows who changed what, and when.'], ['Notifications', 'Tells people when something is waiting for them.'], ['Teams', 'Matches the way the company is organised.']],
};
function basket(id, pick) {
  const all = fruit[id], box = h('div', { className: 'g-fruit' }); let at = -1;
  (function draw() { redraw(box, [h('h4', {}, 'What it does'), h('div', { className: 'g-set' }, all.map(([t], i) => btn(t, () => { at = at === i ? -1 : i; pick(at, all.length); draw(); }, i === at))), h('p', { className: 'g-tell' }, at < 0 ? 'Pick one to see how it helps.' : all[at][1])]); box.lastChild.setAttribute('role', 'status'); })();
  return box;
}

const kinds = { sales, under, policies, claims, finance, access };
export function glimpse(root, beat = () => {}, pick = () => {}) {
  root.querySelectorAll('.g-fruit').forEach(e => e.remove());
  for (const el of root.querySelectorAll('[data-glimpse]')) {
    const id = el.dataset.glimpse; el.replaceChildren(); el.className = 'glimpse g-' + id; kinds[id](el, beat); el.before(basket(id, pick));
    el.append(h('p', { className: 'g-note' }, 'A small working copy with made-up names and numbers. The real system stays private.'));
  }
}
