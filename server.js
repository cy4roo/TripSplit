// TripSplit backend (MongoDB). All money logic is deterministic integer math (minor units, e.g. paise).
const express = require('express'), path = require('path'), crypto = require('crypto'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), { MongoClient, ObjectId } = require('mongodb');
const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

let trips, users; // MongoDB collections
// Each save bumps `rev` so clients can detect changes.
const sse = new Map(); // trip code -> open live connections (server-sent events)
const notify = t => { for (const r of sse.get(t.code) || []) r.write(`data: ${t.rev}\n\n`); };
const save = async t => { t.rev = (t.rev || 0) + 1; await trips.replaceOne({ _id: t.code }, t); notify(t); };
const W = f => (req, res, next) => f(req, res, next).catch(next); // forwards async errors to the error handler

const uid = () => crypto.randomBytes(5).toString('hex');
const today = () => new Date().toISOString().slice(0, 10);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const day = b => isDate(b && b.today) ? b.today : today();
const str = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const MODES = ['car', 'bus', 'train', 'flight', 'bike', 'walk'];
const CATS = ['stay', 'food', 'transport', 'activities', 'shopping', 'other'];
const err = (m, status = 400) => Object.assign(new Error(m), { status });

const mkMember = (name, role, joined) => ({ id: uid(), token: uid() + uid(), name: str(name, 40), role, joined, left: null });
const mkStop = (o = {}) => ({ id: uid(), name: str(o.name, 80), arrive: str(o.arrive, 20), depart: str(o.depart, 20), stay: str(o.stay, 40), notes: str(o.notes, 500), mode: MODES.includes(o.mode) ? o.mode : 'car' });
// A member is charged for an expense dated d only if d is within [joined, left].
const elig = (m, d) => d >= m.joined && (!m.left || d <= m.left);

// ---- money logic -------------------------------------------------------------------------
function split(e) {
  if (e.splitType === 'exact') return e.shares;
  const n = e.participants.length, base = Math.floor(e.amount / n), rem = e.amount - base * n, out = {};
  e.participants.forEach((id, i) => out[id] = base + (i < rem ? 1 : 0)); // leftover paise spread 1 each => sum is exact
  return out;
}
function settle(net) {
  const c = [], d = [];
  for (const [k, v] of Object.entries(net)) { if (v > 0) c.push([k, v]); else if (v < 0) d.push([k, -v]); }
  const out = [];
  // Pass 1: pair debtor/creditor with identical amounts (1 payment clears 2 people).
  for (const x of d) { const j = c.find(z => z[1] === x[1] && z[1] > 0); if (j && x[1] > 0) { out.push({ from: x[0], to: j[0], amount: x[1] }); j[1] = 0; x[1] = 0; } }
  // Pass 2: greedy largest-debtor -> largest-creditor. Always <= n-1 payments; cycles vanish because only net balances are used.
  for (;;) {
    const cs = c.filter(z => z[1] > 0), ds = d.filter(z => z[1] > 0);
    if (!cs.length || !ds.length) break;
    cs.sort((a, b) => b[1] - a[1]); ds.sort((a, b) => b[1] - a[1]);
    const x = Math.min(cs[0][1], ds[0][1]);
    out.push({ from: ds[0][0], to: cs[0][0], amount: x }); cs[0][1] -= x; ds[0][1] -= x;
  }
  return out;
}
function stats(t) {
  const paid = {}, owed = {}, cat = {}, dayTotals = {}; let total = 0;
  t.members.forEach(m => { paid[m.id] = 0; owed[m.id] = 0; });
  for (const e of t.expenses) {
    total += e.amount; paid[e.paidBy] += e.amount;
    for (const [k, v] of Object.entries(split(e))) owed[k] += v;
    cat[e.category] = (cat[e.category] || 0) + e.amount; dayTotals[e.date] = (dayTotals[e.date] || 0) + e.amount;
  }
  const net = {}; t.members.forEach(m => net[m.id] = paid[m.id] - owed[m.id]); // payer's own share cancels out automatically
  return { total, paid, owed, net, cat, day: dayTotals, settlement: settle(net) };
}
const view = t => { const { _id, ...rest } = t; return { ...rest, members: t.members.map(({ token, ...m }) => m), stats: stats(t) }; };

// ---- auth helpers ------------------------------------------------------------------------
function need(req) {
  const m = req.user && req.t.members.find(x => x.userId === String(req.user._id));
  if (!m) throw err('Join this trip to make changes', 401);
  if (req.t.closed && !req.allowClosed) throw err('Trip is closed');
  return m;
}
const admin = req => { if (need(req).role !== 'admin') throw err('Admin only', 403); };

// ---- account authentication ---------------------------------------------------------------
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) console.warn('WARNING: JWT_SECRET is not set; authenticated routes will reject requests.');
const signToken = user => jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: '7d' });
const publicUser = u => ({ id: String(u._id), name: u.name, email: u.email, createdAt: u.createdAt });
const auth = W(async (req, res, next) => {
  const h = req.get('authorization') || '';
  if (!h.startsWith('Bearer ')) throw err('Please log in to continue', 401);
  let payload;
  try { payload = jwt.verify(h.slice(7), JWT_SECRET); } catch { throw err('Your session has expired. Please log in again.', 401); }
  const user = await users.findOne({ _id: new ObjectId(payload.sub) });
  if (!user) throw err('Account not found. Please log in again.', 401);
  req.user = user; next();
});
app.post('/api/auth/signup', W(async (req, res) => {
  const name = str(req.body.name, 50), email = str(req.body.email, 254).toLowerCase(), password = String(req.body.password || '');
  if (name.length < 2) throw err('Name must contain at least 2 characters');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw err('Enter a valid email address');
  if (password.length < 8) throw err('Password must be at least 8 characters');
  if (await users.findOne({ email })) throw err('An account with this email already exists', 409);
  const user = { name, email, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date() };
  const result = await users.insertOne(user); user._id = result.insertedId;
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));
app.post('/api/auth/login', W(async (req, res) => {
  const email = str(req.body.email, 254).toLowerCase(), password = String(req.body.password || '');
  const user = await users.findOne({ email });
  if (!user || !await bcrypt.compare(password, user.passwordHash)) throw err('Incorrect email or password', 401);
  res.json({ token: signToken(user), user: publicUser(user) });
}));
app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));
app.put('/api/auth/profile', auth, W(async (req, res) => {
  const name = str(req.body.name, 50);
  if (name.length < 2) throw err('Name must contain at least 2 characters');
  await users.updateOne({ _id: req.user._id }, { $set: { name } });
  req.user.name = name; res.json({ user: publicUser(req.user) });
}));
app.post('/api/auth/change-password', auth, W(async (req, res) => {
  const oldPassword = String(req.body.oldPassword || ''), newPassword = String(req.body.newPassword || '');
  if (!await bcrypt.compare(oldPassword, req.user.passwordHash)) throw err('Current password is incorrect', 400);
  if (newPassword.length < 8) throw err('New password must be at least 8 characters');
  await users.updateOne({ _id: req.user._id }, { $set: { passwordHash: await bcrypt.hash(newPassword, 12) } });
  res.json({ ok: true });
}));
app.get('/api/me/trips', auth, W(async (req, res) => {
  const list = await trips.find({ 'members.userId': String(req.user._id) }, { projection: { _id: 0, members: 1, code: 1, name: 1, origin: 1, destination: 1, start: 1, end: 1, currency: 1, closed: 1 } }).toArray();
  res.json({ trips: list.map(t => ({ ...t, myRole: t.members.find(m => m.userId === String(req.user._id))?.role, members: undefined })) });
}));

// ---- routes ------------------------------------------------------------------------------
app.post('/api/trips', auth, W(async (req, res) => {
  const b = req.body;
  if (![b.name, b.origin, b.destination].every(v => str(v)) || !isDate(b.start) || !isDate(b.end)) throw err('Trip name, origin, destination and valid dates are required');
  if (b.end < b.start) throw err('End date is before start date');
  const og = await checkPlace(str(b.origin, 80)), dg = await checkPlace(str(b.destination, 80)), so = mkStop({ name: b.origin }), sd = mkStop({ name: b.destination });
  if (og) so.geo = og; if (dg) sd.geo = dg;
  let code; do code = crypto.randomBytes(3).toString('hex').toUpperCase(); while (await trips.findOne({ _id: code }, { projection: { _id: 1 } }));
  const d = day(b), m = { ...mkMember(req.user.name, 'admin', d > b.start ? d : b.start), userId: String(req.user._id) };
  await trips.insertOne({ _id: code, code, name: str(b.name, 80), country: str(b.country, 60), origin: str(b.origin, 80), destination: str(b.destination, 80), start: b.start, end: b.end, currency: str(b.currency, 5) || 'INR', closed: false, rev: 1, members: [m], stops: [so, sd], expenses: [] });
  res.json({ code, member: { id: m.id, token: m.token } });
}));

// Per-trip queue: requests for the same trip run one at a time (load -> change -> save), so simultaneous edits never overwrite each other.
const locks = new Map();
// Live updates. Registered BEFORE the per-trip queue below so an open connection never blocks edits.
app.get('/api/trips/:code/events', (req, res) => {
  const code = req.params.code.toUpperCase();
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders(); res.write('retry: 3000\n\n');
  if (!sse.has(code)) sse.set(code, new Set()); sse.get(code).add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000); // keeps the connection open through proxies
  req.on('close', () => { clearInterval(ping); const set = sse.get(code); if (set) { set.delete(res); if (!set.size) sse.delete(code); } });
});
app.use('/api/trips/:code', async (req, res, next) => {
  const code = req.params.code.toUpperCase(), prev = locks.get(code) || Promise.resolve();
  let release; const mine = new Promise(r => release = r), chain = prev.then(() => mine);
  locks.set(code, chain);
  const done = () => { release(); if (locks.get(code) === chain) locks.delete(code); };
  res.on('finish', done); res.on('close', done);
  try {
    await prev;
    const t = await trips.findOne({ _id: code });
    if (!t) return res.status(404).json({ error: 'Trip not found. Check the code.' });
    req.t = t; next();
  } catch (e) { next(e); }
});
app.get('/api/trips/:code', (req, res) => res.json(view(req.t)));

app.post('/api/trips/:code/join', auth, W(async (req, res) => {
  const t = req.t; if (t.closed) throw err('Trip is closed');
  const existing = t.members.find(x => x.userId === String(req.user._id));
  if (existing) return res.json({ joined: true, code: t.code });
  const d = day(req.body), m = { ...mkMember(req.user.name, 'member', d > t.start ? d : t.start), userId: String(req.user._id) };
  t.members.push(m); await save(t); res.json({ joined: true, code: t.code });
}));
app.post('/api/trips/:code/members/:mid/leave', auth, W(async (req, res) => {
  admin(req); const m = req.t.members.find(x => x.id === req.params.mid); if (!m) throw err('No such member', 404);
  m.left = isDate(req.body.date) ? req.body.date : null; await save(req.t); res.json(view(req.t)); // null date = rejoin
}));
app.post('/api/trips/:code/close', auth, W(async (req, res) => { admin(req); req.t.closed = true; await save(req.t); res.json(view(req.t)); }));
app.post('/api/trips/:code/reopen', auth, W(async (req, res) => { req.allowClosed = true; admin(req); req.t.closed = false; await save(req.t); res.json(view(req.t)); }));

app.post('/api/trips/:code/stops', auth, W(async (req, res) => {
  need(req); const t = req.t, s = mkStop(req.body); if (!s.name) throw err('Place name required');
  const g = await checkPlace(s.name); if (g) s.geo = g;
  const i = Number.isInteger(req.body.index) ? Math.min(Math.max(req.body.index, 0), t.stops.length) : t.stops.length - 1;
  t.stops.splice(i, 0, s); await save(t); res.json(view(t));
}));
app.post('/api/trips/:code/stops/reorder', auth, W(async (req, res) => {
  need(req); const t = req.t, o = req.body.order;
  if (!Array.isArray(o) || o.length !== t.stops.length || !t.stops.every(s => o.includes(s.id))) throw err('Route changed, refresh and retry');
  t.stops = o.map(id => t.stops.find(s => s.id === id)); await save(t); res.json(view(t));
}));
app.put('/api/trips/:code/stops/:sid', auth, W(async (req, res) => {
  need(req); const s = req.t.stops.find(x => x.id === req.params.sid); if (!s) throw err('Stop not found', 404);
  const n = mkStop({ ...s, ...req.body }); if (!n.name) throw err('Place name required');
  const renamed = n.name.toLowerCase() !== s.name.toLowerCase(), g = renamed ? await checkPlace(n.name) : null;
  Object.assign(s, n, { id: s.id }); if (renamed) { if (g) s.geo = g; else delete s.geo; }
  await save(req.t); res.json(view(req.t));
}));
app.delete('/api/trips/:code/stops/:sid', auth, W(async (req, res) => {
  need(req); const t = req.t; if (t.stops.length <= 2) throw err('A route needs at least two stops');
  t.stops = t.stops.filter(s => s.id !== req.params.sid); await save(t); res.json(view(t));
}));

function parseExpense(t, m, b) {
  const amount = Math.round(Number(b.amount) * 100);
  if (!str(b.title) || !(amount > 0)) throw err('Title and a positive amount are required');
  if (!CATS.includes(b.category)) throw err('Pick a category');
  if (!isDate(b.date)) throw err('Valid date required');
  const payer = t.members.find(x => x.id === b.paidBy); if (!payer) throw err('Choose who paid');
  const ids = [...new Set(b.participants || [])]; if (!ids.length) throw err('Select at least one person');
  const fixed = !!b.fixed;
  for (const id of ids) {
    const p = t.members.find(x => x.id === id); if (!p) throw err('Unknown member');
    // Late-joiner / early-leaver rule: only the admin (or a pre-booked cost with an explicit list) may include them.
    if (!elig(p, b.date) && !fixed && !(m.role === 'admin' && b.force)) throw err(`${p.name} was not on the trip on ${b.date}. Only an admin can include them.`);
  }
  const e = { title: str(b.title, 80), amount, category: b.category, date: b.date, paidBy: payer.id, splitType: b.splitType === 'exact' ? 'exact' : 'equal', participants: ids, fixed };
  if (e.splitType === 'exact') {
    e.shares = {}; let sum = 0;
    for (const id of ids) { const v = Math.round(Number(b.shares && b.shares[id] || 0) * 100); if (v < 0) throw err('Negative share'); e.shares[id] = v; sum += v; }
    if (sum !== amount) throw err(`Exact amounts add up to ${sum / 100} but the expense is ${amount / 100}`);
  }
  return e;
}
app.post('/api/trips/:code/expenses', auth, W(async (req, res) => {
  const m = need(req), t = req.t; t.expenses.push({ id: uid(), by: m.id, created: Date.now(), ...parseExpense(t, m, req.body) });
  await save(t); res.json(view(t));
}));
app.put('/api/trips/:code/expenses/:eid', auth, W(async (req, res) => {
  const m = need(req), t = req.t, old = t.expenses.find(x => x.id === req.params.eid); if (!old) throw err('Expense not found', 404);
  if (m.role !== 'admin' && old.by !== m.id) throw err('Only the creator or an admin can edit this', 403);
  const e = parseExpense(t, m, req.body); delete old.shares; Object.assign(old, e); // id, creator and created time are kept
  await save(t); res.json(view(t));
}));
app.delete('/api/trips/:code/expenses/:eid', auth, W(async (req, res) => {
  const m = need(req), e = req.t.expenses.find(x => x.id === req.params.eid); if (!e) throw err('Expense not found', 404);
  if (m.role !== 'admin' && e.by !== m.id) throw err('Only the creator or an admin can delete this', 403);
  req.t.expenses = req.t.expenses.filter(x => x !== e); await save(req.t); res.json(view(req.t));
}));

// ---- real-place check: OpenStreetMap Nominatim (no API key). Unknown places are rejected; if the map service is down we don't block the app. ----
const geoCache = new Map(); let geoQ = Promise.resolve();
const GEO_OK = new Set(['place', 'boundary', 'tourism', 'natural', 'historic', 'railway', 'aeroway', 'leisure', 'waterway', 'amenity']);
function geocode(q) {
  const key = q.toLowerCase(); if (geoCache.has(key)) return Promise.resolve(geoCache.get(key));
  const run = geoQ.then(async () => {
    const r = (await jget('https://nominatim.openstreetmap.org/search?format=json&limit=3&addressdetails=1&q=' + encodeURIComponent(q))).find(x => GEO_OK.has(x.class));
    const g = r ? { lat: +r.lat, lon: +r.lon, label: str(r.display_name, 160), country: (r.address && r.address.country) || '' } : null;
    if (g) geoCache.set(key, g);
    await new Promise(ok => setTimeout(ok, 1100)); // Nominatim allows 1 request per second
    return g;
  });
  geoQ = run.catch(() => {}); return run;
}
async function checkPlace(name) {
  try {
    const g = await geocode(name);
    if (!g) throw err(`"${name}" doesn't look like a real place. Try a city, town, landmark or station.`);
    return g;
  } catch (e) { if (e.status) throw e; return null; }
}

// ---- place suggestions (free OpenStreetMap + Wikipedia, no API key; failures never affect the core app) ----
const sugCache = new Map(); // place -> { t, data }, 24h
const SIGHT = /temple|fort|palace|museum|lake|garden|market|beach|park|monument|mosque|church|cathedral|tower|bridge|ghat|cave|waterfall|zoo|gate|heritage|shrine|viewpoint|sanctuary|haveli|square|castle|falls|hill|reserve/i;
const jget = async url => { const r = await fetch(url, { headers: { 'User-Agent': 'TripSplit/1.0 (hackathon project)' }, signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('upstream ' + r.status); return r.json(); };
app.get('/api/suggest', auth, W(async (req, res) => {
  const q = str(req.query.place, 80); if (q.length < 2) throw err('Place name required');
  const country = str(req.query.country, 60), key = (q + '|' + country).toLowerCase(), hit = sugCache.get(key);
  if (hit && Date.now() - hit.t < 864e5) return res.json(hit.data);
  try {
    const g = (country && await geocode(q + ', ' + country)) || await geocode(q);
    if (!g) return res.json({ places: [], note: `Couldn't find "${q}" on the map.` });
    const w = await jget(`https://en.wikipedia.org/w/api.php?action=query&format=json&generator=geosearch&ggscoord=${g.lat}%7C${g.lon}&ggsradius=10000&ggslimit=20&prop=extracts&exintro=1&explaintext=1&exsentences=1&exlimit=max`);
    const all = Object.values((w.query && w.query.pages) || {}).sort((a, b) => a.index - b.index).map(p => ({ title: p.title, blurb: str(p.extract, 160), url: 'https://en.wikipedia.org/?curid=' + p.pageid }));
    const places = [...all.filter(p => SIGHT.test(p.title + ' ' + p.blurb)), ...all.filter(p => !SIGHT.test(p.title + ' ' + p.blurb))].slice(0, 8);
    const data = { places, note: places.length ? '' : 'No nearby suggestions found for this place.' };
    if (places.length) sugCache.set(key, { t: Date.now(), data });
    res.json(data);
  } catch (e) { res.json({ places: [], note: 'Suggestions are unavailable right now. Please try again later.' }); }
}));

app.use((e, req, res, next) => { if (!e.status) console.error(e); res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error, please try again' }); });

// ---- pre-filled demo trip (the PDF's Rajasthan scenario), created once if missing --------
const DEMO_GEO = { Delhi: [28.6139, 77.209], Jaipur: [26.9124, 75.7873], Ajmer: [26.4499, 74.6399], Pushkar: [26.4899, 74.5511], Udaipur: [24.5854, 73.7125] };
async function fixDemoGeo() {
  const t = await trips.findOne({ _id: 'DEMO01' }); if (!t) return; let ch = false;
  if (!t.country) { t.country = 'India'; ch = true; }
  for (const st of t.stops) if (!st.geo && DEMO_GEO[st.name]) { st.geo = { lat: DEMO_GEO[st.name][0], lon: DEMO_GEO[st.name][1], label: st.name, country: 'India' }; ch = true; }
  if (ch) await save(t);
}
async function seedDemo() {
  if (await trips.findOne({ _id: 'DEMO01' }, { projection: { _id: 1 } })) return;
  const A = mkMember('Aman', 'admin', '2026-12-01'), R = mkMember('Riya', 'member', '2026-12-01'), K = mkMember('Karan', 'member', '2026-12-01'), N = mkMember('Neha', 'member', '2026-12-04');
  const x = (title, a, category, date, by, who, fixed) => ({ id: uid(), title, amount: a * 100, category, date, paidBy: by.id, splitType: 'equal', participants: who.map(w => w.id), fixed: !!fixed, by: by.id, created: Date.now() });
  const three = [A, R, K], four = [A, R, K, N];
  await trips.insertOne({ _id: 'DEMO01', code: 'DEMO01', name: 'Rajasthan Trip', origin: 'Delhi', destination: 'Udaipur', start: '2026-12-01', end: '2026-12-06', currency: 'INR', closed: false, rev: 1, members: four,
    stops: [['Delhi', 'train'], ['Jaipur', 'car'], ['Ajmer', 'car'], ['Pushkar', 'bus'], ['Udaipur', 'car']].map(([name, mode], i) => mkStop({ name, mode, stay: i && i < 4 ? '1 night' : '', arrive: `2026-12-0${i + 1}T09:00` })),
    expenses: [
      x('Jaipur hotel', 9000, 'stay', '2026-12-01', A, three, 1), x('Train tickets', 3600, 'transport', '2026-12-01', K, three, 1),
      x('Dinner in Jaipur', 2400, 'food', '2026-12-02', R, three), x('Cab Jaipur to Ajmer', 3200, 'transport', '2026-12-03', A, three),
      x('Scooter rental', 1200, 'transport', '2026-12-04', K, four), x('Pushkar cafe lunch', 1850, 'food', '2026-12-05', N, four), x('Udaipur boat ride', 2000, 'activities', '2026-12-06', R, four)] });
}

(async () => {
  if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is not set'); process.exit(1); }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) { console.error('JWT_SECRET must be set to a random value of at least 32 characters'); process.exit(1); }
  const client = await MongoClient.connect(process.env.MONGODB_URI);
  const database = client.db(process.env.MONGODB_DB || 'tripsplit');
  trips = database.collection('trips'); users = database.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  await trips.createIndex({ 'members.userId': 1 });
  await seedDemo(); await fixDemoGeo();
  app.listen(process.env.PORT || 3000, () => console.log('TripSplit running'));
})().catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
