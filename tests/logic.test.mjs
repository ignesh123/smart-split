import { test } from "node:test";
import assert from "node:assert/strict";
import { splitExpense, validateSplit, computeBalances, simplifyDebts, remainingAfter, toPaise, categoryTotals, monthlyTotals } from "../src/lib/logic.mjs";

const sum = (o) => Object.values(o).reduce((s, v) => s + v, 0);

test("equal split with rounding remainder sums exactly", () => {
  const s = splitExpense({ amountPaise: 10000, participants: ["a", "b", "c"], mode: "equal" });
  assert.equal(sum(s), 10000);
  assert.deepEqual(Object.values(s).sort((x, y) => y - x), [3334, 3333, 3333]);
});
test("equal split 1 paise among 3", () => {
  const s = splitExpense({ amountPaise: 1, participants: ["a", "b", "c"], mode: "equal" });
  assert.equal(sum(s), 1);
});
test("percentage split", () => {
  const s = splitExpense({ amountPaise: 100000, participants: ["a", "b"], mode: "percentage", values: { a: 70, b: 30 } });
  assert.deepEqual(s, { a: 70000, b: 30000 });
});
test("percentage validation must total 100", () => {
  assert.ok(validateSplit({ amountPaise: 1000, payerId: "a", participants: ["a", "b"], mode: "percentage", values: { a: 60, b: 30 } }).length);
  assert.equal(validateSplit({ amountPaise: 1000, payerId: "a", participants: ["a", "b"], mode: "percentage", values: { a: 60, b: 40 } }).length, 0);
});
test("shares split weighted with rounding", () => {
  const s = splitExpense({ amountPaise: 9999, participants: ["a", "b", "c"], mode: "shares", values: { a: 2, b: 1, c: 1 } });
  assert.equal(sum(s), 9999);
  assert.ok(s.a > s.b);
});
test("unequal and exact splits", () => {
  for (const mode of ["unequal", "exact"]) {
    const s = splitExpense({ amountPaise: toPaise(500), participants: ["a", "b"], mode, values: { a: 320.5, b: 179.5 } });
    assert.deepEqual(s, { a: 32050, b: 17950 });
    assert.ok(validateSplit({ amountPaise: toPaise(500), payerId: "a", participants: ["a", "b"], mode, values: { a: 300, b: 100 } }).length);
  }
});
test("multiple expenses, multiple payers balances net to zero", () => {
  const expenses = [
    { amountPaise: 30000, payerId: "a", participants: ["a", "b", "c"], mode: "equal" },
    { amountPaise: 12000, payerId: "b", participants: ["a", "b"], mode: "equal" },
    { amountPaise: 9000, payerId: "c", participants: ["b", "c"], mode: "percentage", values: { b: 25, c: 75 } },
  ];
  const bal = computeBalances(expenses, [], ["a", "b", "c"]);
  assert.equal(sum(bal), 0);
  assert.equal(bal.a, 30000 - 10000 - 6000);
});
test("partial then full settlement", () => {
  const expenses = [{ amountPaise: 10000, payerId: "a", participants: ["a", "b"], mode: "equal" }];
  let bal = computeBalances(expenses, [{ fromId: "b", toId: "a", amountPaise: 2000 }], ["a", "b"]);
  assert.equal(bal.b, -3000);
  assert.equal(remainingAfter(5000, 2000), 3000);
  bal = computeBalances(expenses, [
    { fromId: "b", toId: "a", amountPaise: 2000 },
    { fromId: "b", toId: "a", amountPaise: 3000 },
  ], ["a", "b"]);
  assert.deepEqual(bal, { a: 0, b: 0 });
});
test("expense edit and delete recompute", () => {
  const e1 = { amountPaise: 10000, payerId: "a", participants: ["a", "b"], mode: "equal" };
  const edited = { ...e1, amountPaise: 20000 };
  assert.equal(computeBalances([edited], [], ["a", "b"]).b, -10000);
  assert.deepEqual(computeBalances([], [], ["a", "b"]), { a: 0, b: 0 });
});
test("membership change: removed member with no expenses drops out", () => {
  const expenses = [{ amountPaise: 6000, payerId: "a", participants: ["a", "b"], mode: "equal" }];
  const bal = computeBalances(expenses, [], ["a", "b"]);
  assert.equal(bal.b, -3000);
  assert.ok(!("c" in bal));
});
test("debt simplification preserves net and reduces transfers", () => {
  const balances = { a: 5000, b: -3000, c: -2000, d: 0 };
  const plan = simplifyDebts(balances);
  assert.equal(plan.length, 2);
  const after = { ...balances };
  for (const p of plan) { after[p.fromId] += p.amountPaise; after[p.toId] -= p.amountPaise; }
  assert.deepEqual(after, { a: 0, b: 0, c: 0, d: 0 });
});
test("simplification chain a->b->c collapses", () => {
  const expenses = [
    { amountPaise: 10000, payerId: "b", participants: ["a"], mode: "equal" },
    { amountPaise: 10000, payerId: "c", participants: ["b"], mode: "equal" },
  ];
  const bal = computeBalances(expenses, [], ["a", "b", "c"]);
  const plan = simplifyDebts(bal);
  assert.deepEqual(plan, [{ fromId: "a", toId: "c", amountPaise: 10000 }]);
});
test("rounding edge: odd paise percentage", () => {
  const s = splitExpense({ amountPaise: 333, participants: ["a", "b", "c"], mode: "percentage", values: { a: 33.33, b: 33.33, c: 33.34 } });
  assert.equal(sum(s), 333);
});
test("analytics helpers", () => {
  const ex = [
    { amountPaise: 1000, category: "Food", date: "2026-12-01" },
    { amountPaise: 2000, category: "Food", date: "2026-12-05" },
    { amountPaise: 500, category: "Travel", date: "2026-11-01" },
  ];
  assert.deepEqual(categoryTotals(ex)[0], { category: "Food", totalPaise: 3000 });
  const m = monthlyTotals(ex, 2, new Date(2026, 11, 15));
  assert.equal(m[1].totalPaise, 3000);
});
test("validation basics", () => {
  assert.ok(validateSplit({ amountPaise: 0, payerId: "a", participants: ["a"], mode: "equal" }).length);
  assert.ok(validateSplit({ amountPaise: 100, payerId: "", participants: ["a"], mode: "equal" }).length);
  assert.ok(validateSplit({ amountPaise: 100, payerId: "a", participants: [], mode: "equal" }).length);
});
