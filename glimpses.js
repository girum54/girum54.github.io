/* Small working versions of each project. Every name and number here is invented:
   nothing is copied from the private projects, and nothing is sent or saved. */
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

/* Queenie: GitHub moves the card for you */
function queenie(el, beat) {
  const steps = [['Open a pull request', 'You’re working on “Login screen”.'], ['Merge it', 'The pull request is open, so Queenie moved the card to In review.'], ['Start again', 'It’s merged, so Queenie moved the card to Done.']]; let at = 0; const body = h('div'), say = live(); el.append(body, say);
  (function draw() {
    const cards = [['Login screen', at, true], ['Dark mode', 0], ['Push alerts', 1], ['Invite a friend', 2]];
    redraw(body, [h('div', { className: 'g-board' }, ['In progress', 'In review', 'Done'].map((n, k) => h('section', {}, h('h4', {}, n), cards.filter(c => c[1] === k).map(c => h('p', { className: c[2] ? 'g-card g-win' : 'g-card' }, c[0]))))),
      btn(steps[at][0], () => { at = (at + 1) % 3; beat(); draw(); })]);
    say.textContent = steps[at][1];
  })();
}

/* A chat, for the bots */
function chat(el, start) {
  const log = h('div', { className: 'g-chat' }), keys = h('div', { className: 'g-set' }); log.setAttribute('role', 'log'); log.tabIndex = 0; log.setAttribute('aria-label', 'Chat'); el.append(log, keys);
  const put = (t, me) => { log.append(h('p', { className: me ? 'g-me' : '', lang: /[\u1200-\u137f]/.test(t) ? 'am' : 'en' }, t)); while (log.children.length > 12) log.firstChild.remove(); log.scrollTop = log.scrollHeight; };
  const ask = opts => redraw(keys, opts.map(([t, f]) => btn(t, () => { put(t, true); f(); }))); start(put, ask);
}
function clinic(el, beat) {
  chat(el, (put, ask) => {
    const begin = () => { put('Welcome. What would you like to do?'); ask([['Register', name], ['See memberships', plans]]); };
    const name = () => { beat(); put('You’re registered. Would you like a membership?'); ask([['Yes', plans], ['Not now', begin]]); };
    const plans = () => { put('Who is it for?'); ask([['Just me', pay], ['My family', pay]]); };
    const pay = () => { put('Your membership is ready. Pay to start it.'); ask([['Pay', () => { beat(); put('Paid. Your membership is active.'); ask([['Start again', begin]]); }]]); };
    begin();
  });
}
function word(el, beat) {
  const text = [['Psalm 23', 'The LORD is my shepherd; I shall not want.', 'መዝሙር 23', 'እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።'], ['Psalm 24', 'The earth is the LORD’s, and the fulness thereof; the world, and they that dwell therein.', 'መዝሙር 24', 'ምድርና ሞላዋ ለእግዚአብሔር ናት፥ ዓለምም በእርስዋም የሚኖሩ ሁሉ።'], ['Psalm 25', 'Unto thee, O LORD, do I lift up my soul.', 'መዝሙር 25', 'አቤቱ፥ ወደ አንተ ነፍሴን አነሣለሁ።']];
  chat(el, (put, ask) => {
    let am = 0, hour = '', day = 0;
    const begin = () => { day = 0; put('Which language would you like to read in?'); ask([['English', () => { am = 0; when(); }], ['አማርኛ', () => { am = 2; when(); }]]); };
    const when = () => { put('What time should I send your reading?'); ask(['6:00 AM', '1:00 PM', '9:00 PM'].map(t => [t, () => { hour = t; send(); }])); };
    const send = () => { const q = text[day++]; beat(); put(`${hour}, ${q[am]}`); put(q[am + 1]); put(day === 1 ? 'Reading streak: 1 day' : `Reading streak: ${day} days`); ask([day < text.length ? ['Next day', send] : ['Start again', begin]]); };
    begin();
  });
}

/* Event scheduler: the real sum, on a real calendar */
function events(el, beat) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], now = new Date(); let y = now.getFullYear(), m = now.getMonth(), nth = 2, day = 4; const body = h('div'), say = live(); el.append(body, say);
  const pick = (label, opts, v, f) => { const s = h('select', {}, opts.map(([t, k]) => h('option', { value: k, selected: k === v }, t))); s.setAttribute('aria-label', label); s.onchange = () => { f(+s.value); beat(); draw(); }; return s; };
  function draw() {
    const count = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay(), title = new Date(y, m, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });
    const fits = Array.from({ length: count }, (_, i) => i + 1).filter(d => { const w = (first + d - 1) % 7; return day === 7 ? w > 0 && w < 6 : w === day; }), hit = nth < 0 ? fits.at(-1) : fits[nth];
    const turn = k => () => { const d = new Date(y, m + k, 1); y = d.getFullYear(); m = d.getMonth(); draw(); }, prev = btn('‹', turn(-1)), next = btn('›', turn(1)); prev.setAttribute('aria-label', 'Previous month'); next.setAttribute('aria-label', 'Next month');
    redraw(body, [h('p', { className: 'g-ask g-line' }, 'Every month on the ', pick('Which one', [['first', 0], ['second', 1], ['third', 2], ['fourth', 3], ['last', -1]], nth, v => nth = v), pick('Day', [...days.map((d, i) => [d, i]), ['weekday', 7]], day, v => day = v)),
      h('div', { className: 'g-month' }, prev, h('strong', {}, title), next),
      h('div', { className: 'g-days', ariaHidden: 'true' }, days.map(d => h('b', {}, d[0])), Array.from({ length: first }, () => h('span')), Array.from({ length: count }, (_, i) => h('span', { className: i + 1 === hit ? 'g-win' : '' }, String(i + 1))))]);
    say.textContent = 'It falls on ' + new Date(y, m, hit).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' }) + '.';
  }
  draw();
}

function jabbok(el) { el.append(h('a', { href: 'https://holyspirit-encounter.onrender.com' }, h('img', { src: 'jabbok.webp', width: 1000, height: 660, loading: 'lazy', alt: 'The Jabbok home page: the ministry’s name in Amharic over a river at dawn' }))); }

/* Each feature is a fruit of the tree */
const fruit = {
  sales: [['Duplicate check', 'Catches a company that’s already on the list.'], ['Bulk uploads', 'Brings in a whole list at once.'], ['Leads and tasks', 'Shows each rep who to call next.'], ['Reports', 'Gives reps and managers the same numbers.']],
  under: [['Quote requests', 'Asks the insurers for their prices.'], ['Bid comparison', 'Puts every bid side by side.'], ['Placement', 'Follows the client’s choice through to cover.']],
  claims: [['Claim checks', 'Shows an officer what’s in each claim.'], ['Decisions', 'Records every approval and rejection.'], ['Dashboards', 'Shows officers, team leaders and managers where things stand.']],
  queenie: [['Shared board', 'Keeps a small team’s work in one place.'], ['GitHub link', 'Moves cards when the code moves.'], ['Claude matching', 'Finds the task a pull request belongs to.']],
  clinic: [['Services and prices', 'Answers the first question patients ask.'], ['Registration', 'Signs patients up in a chat.'], ['Memberships', 'Lets patients choose and manage a plan.'], ['Payments', 'Takes payment in the same chat.']],
  events: [['Awkward repeats', 'Works out dates like the last weekday of a month.'], ['Calendar', 'Shows every event in its month.']],
  jabbok: [['Amharic pages', 'Speaks to people in their own language.'], ['Prayer requests', 'Gives visitors a way to ask for prayer.'], ['Programmes', 'Tells people what the ministry does.']],
  word: [['Daily reading', 'Sends the next chapter every day.'], ['Your hour', 'Arrives at the time you choose.'], ['Two languages', 'Reads in English or Amharic.'], ['Streak', 'Counts the days you’ve kept reading.']],
};
function basket(id, pick) {
  const all = fruit[id], box = h('div', { className: 'g-fruit' }); let at = -1;
  (function draw() { redraw(box, [h('h4', {}, 'Its fruit'), h('div', { className: 'g-set' }, all.map(([t], i) => btn(t, () => { at = at === i ? -1 : i; pick(at, all.length); draw(); }, i === at))), h('p', { className: 'g-tell' }, at < 0 ? 'Pick a fruit to see what it does.' : all[at][1])]); box.lastChild.setAttribute('role', 'status'); })();
  return box;
}

const kinds = { sales, under, claims, queenie, clinic, events, jabbok, word };
const notes = { sales: 1, under: 1, claims: 1, clinic: 1 };
export function glimpse(root, beat = () => {}, pick = () => {}) {
  root.querySelectorAll('.g-fruit').forEach(e => e.remove());
  for (const el of root.querySelectorAll('[data-glimpse]')) {
    const id = el.dataset.glimpse; el.replaceChildren(); el.className = 'glimpse g-' + id; kinds[id](el, beat); el.before(basket(id, pick));
    if (notes[id]) el.append(h('p', { className: 'g-note' }, 'A small working copy with made-up names and numbers. The real one stays private.'));
    if (id === 'queenie') el.append(h('p', { className: 'g-note' }, 'A small working copy with made-up tasks.'));
  }
}
