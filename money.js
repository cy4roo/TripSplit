// Pure, deterministic money logic (integer minor units). No I/O, so it is unit-tested in test/money.test.js.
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

module.exports = { elig, split, settle, stats };
