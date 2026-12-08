
const test = require('node:test'), assert = require('node:assert/strict');
const { elig, split, settle, stats } = require('../money');

const M = (id, joined = '2026-12-01', left = null) => ({ id, joined, left });
const E = o => ({ splitType: 'equal', category: 'food', date: '2026-12-02', ...o });
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

test('equal split always adds up to the total, whatever the rounding', () => {
  for (const [amount, n] of [[10000, 3], [1, 3], [100, 7], [99999, 11], [5, 5]]) {
    const ids = [...Array(n)].map((_, i) => 'p' + i), shares = Object.values(split(E({ amount, participants: ids })));
    assert.equal(sum(shares), amount);
    assert.ok(Math.max(...shares) - Math.min(...shares) <= 1, 'nobody pays more than one minor unit extra');
  }
});

test('exact split is used as entered', () => {
  assert.deepEqual(split(E({ splitType: 'exact', amount: 1000, participants: ['a', 'b'], shares: { a: 250, b: 750 } })), { a: 250, b: 750 });
});

test('late joiners and early leavers are only eligible inside their dates', () => {
  const late = M('n', '2026-12-04'), early = M('e', '2026-12-01', '2026-12-05');
  assert.equal(elig(late, '2026-12-03'), false);
  assert.equal(elig(late, '2026-12-04'), true);
  assert.equal(elig(early, '2026-12-05'), true);
  assert.equal(elig(early, '2026-12-06'), false);
});

test('a payer who is also in the split is not owed their own share', () => {
  const s = stats({ members: [M('A'), M('B'), M('C')], expenses: [E({ amount: 30000, paidBy: 'A', participants: ['A', 'B', 'C'] })] });
  assert.deepEqual(s.net, { A: 20000, B: -10000, C: -10000 });
  assert.equal(s.settlement.length, 2);
});

test('expense split among only some people affects only them', () => {
  const s = stats({ members: [M('A'), M('B'), M('C')], expenses: [E({ amount: 1000, paidBy: 'A', participants: ['A', 'B'] })] });
  assert.equal(s.net.C, 0);
});

test('circular debts (A to B to C to A) cancel out completely', () => {
  const s = stats({ members: [M('A'), M('B'), M('C')], expenses: [
    E({ amount: 10000, paidBy: 'A', participants: ['B'] }), E({ amount: 10000, paidBy: 'B', participants: ['C'] }), E({ amount: 10000, paidBy: 'C', participants: ['A'] })] });
  assert.deepEqual(s.settlement, []);
});

test('problem statement scenario: Neha joins on Day 4 and only pays for Day 4 onwards', () => {
  const t = { members: [M('A'), M('R'), M('K'), M('N', '2026-12-04')], expenses: [
    E({ amount: 900000, paidBy: 'A', participants: ['A', 'R', 'K'], category: 'stay', date: '2026-12-01' }),
    E({ amount: 240000, paidBy: 'R', participants: ['A', 'R', 'K'] }),
    E({ amount: 120000, paidBy: 'K', participants: ['A', 'R', 'K', 'N'], date: '2026-12-04' })] };
  const s = stats(t);
  assert.equal(s.owed.N, 30000);
  assert.equal(sum(s.net), 0);
  assert.equal(s.total, 1260000);
});

test('randomised: a settlement clears every balance in at most n-1 payments', () => {
  let seed = 42; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let round = 0; round < 500; round++) {
    const n = 2 + Math.floor(rnd() * 7), net = {}; let total = 0;
    for (let i = 0; i < n - 1; i++) { net['p' + i] = Math.round((rnd() - .5) * 100000); total += net['p' + i]; }
    net['p' + (n - 1)] = -total;
    const pays = settle(net), left = { ...net };
    for (const p of pays) { assert.ok(p.amount > 0 && p.from !== p.to); left[p.from] += p.amount; left[p.to] -= p.amount; }
    assert.ok(Object.values(left).every(v => v === 0), 'all balances cleared');
    assert.ok(pays.length <= n - 1, 'at most n-1 payments');
  }
});
