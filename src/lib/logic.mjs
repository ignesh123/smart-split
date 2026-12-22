/**
 * SMART SPLIT — pure financial logic. No DOM, no storage.
 * All money is integer paise. Every split sums exactly to the total
 * via largest-remainder allocation.
 */
export const SPLIT_MODES = ["equal", "unequal", "percentage", "shares", "exact"];
export const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
export const toRupees = (paise) => Math.round(paise || 0) / 100;
export const fmtINR = (paise) => {
  const v = toRupees(paise);
  const sign = v < 0 ? "-" : "";
  return `${sign}₹${Math.abs(v).toLocaleString("en-IN", { minimumFractionDigits: Math.abs(v) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

/** Weighted allocation of integer paise; leftover paise to largest remainders. */
export function allocate(totalPaise, weights) {
  const entries = Object.entries(weights || {}).filter(([, w]) => Number(w) > 0);
  const out = Object.fromEntries(Object.keys(weights || {}).map((id) => [id, 0]));
  if (!entries.length || !(totalPaise > 0)) return out;
  const sumW = entries.reduce((s, [, w]) => s + Number(w), 0);
  const rows = entries.map(([id, w], i) => {
    const raw = (totalPaise * Number(w)) / sumW;
    return { id, i, paise: Math.floor(raw), frac: raw - Math.floor(raw) };
  });
  let leftover = totalPaise - rows.reduce((s, r) => s + r.paise, 0);
  for (const r of [...rows].sort((a, b) => b.frac - a.frac || a.i - b.i)) {
    if (leftover <= 0) break;
    r.paise += 1; leftover -= 1;
  }
  for (const r of rows) out[r.id] = r.paise;
  return out;
}

/**
 * Shares for one expense, in paise.
 * expense: { amountPaise, participants:[ids], mode, values:{id:number} }
 *  equal      — values ignored
 *  unequal    — values are ₹ amounts each person owes (must sum to total)
 *  exact      — values are ₹ amounts to the paise (must sum to total)
 *  percentage — values are % (must sum to 100)
 *  shares     — values are weights (2 = double share)
 */
export function splitExpense(expense) {
  const ids = [...new Set(expense?.participants ?? [])];
  const total = Math.round(expense?.amountPaise || 0);
  const mode = SPLIT_MODES.includes(expense?.mode) ? expense.mode : "equal";
  if (!ids.length) return {};
  if (mode === "equal") return allocate(total, Object.fromEntries(ids.map((id) => [id, 1])));
  const values = Object.fromEntries(ids.map((id) => [id, Number(expense.values?.[id]) || 0]));
  if (mode === "unequal" || mode === "exact")
    return Object.fromEntries(ids.map((id) => [id, toPaise(values[id])]));
  return allocate(total, values);
}

/** Validation problems for an expense draft ([] = valid). Amounts in paise. */
export function validateSplit(expense) {
  const problems = [];
  const ids = [...new Set(expense?.participants ?? [])];
  const total = Math.round(expense?.amountPaise || 0);
  if (!(total > 0)) problems.push("Enter an amount greater than ₹0.");
  if (!expense?.payerId) problems.push("Choose who paid.");
  if (!ids.length) problems.push("Select at least one participant.");
  const mode = expense?.mode || "equal";
  const values = expense?.values || {};
  if (mode === "percentage") {
    const sum = ids.reduce((s, id) => s + (Number(values[id]) || 0), 0);
    if (Math.abs(sum - 100) > 0.001) problems.push(`Percentages add up to ${sum.toFixed(1)}% — they must total 100%.`);
    if (ids.some((id) => (Number(values[id]) || 0) < 0)) problems.push("Percentages cannot be negative.");
  }
  if (mode === "shares") {
    if (!ids.some((id) => (Number(values[id]) || 0) > 0)) problems.push("Give at least one person a share greater than 0.");
    if (ids.some((id) => (Number(values[id]) || 0) < 0)) problems.push("Shares cannot be negative.");
  }
  if (mode === "unequal" || mode === "exact") {
    const sum = ids.reduce((s, id) => s + toPaise(values[id]), 0);
    if (sum !== total)
      problems.push(`Amounts add up to ${fmtINR(sum)} — they must total ${fmtINR(total)} (${fmtINR(Math.abs(total - sum))} ${sum < total ? "short" : "over"}).`);
    if (ids.some((id) => (Number(values[id]) || 0) < 0)) problems.push("Amounts cannot be negative.");
  }
  return problems;
}

/**
 * Net balances in paise. Positive = is owed money, negative = owes.
 * expenses: [{amountPaise,payerId,participants,mode,values}]
 * settlements: [{fromId,toId,amountPaise}] recorded repayments.
 */
export function computeBalances(expenses = [], settlements = [], memberIds = []) {
  const bal = Object.fromEntries(memberIds.map((id) => [id, 0]));
  const ensure = (id) => { if (!(id in bal)) bal[id] = 0; };
  for (const e of expenses) {
    ensure(e.payerId);
    bal[e.payerId] += Math.round(e.amountPaise || 0);
    const shares = splitExpense(e);
    for (const [id, share] of Object.entries(shares)) { ensure(id); bal[id] -= share; }
  }
  for (const s of settlements) {
    ensure(s.fromId); ensure(s.toId);
    bal[s.fromId] += Math.round(s.amountPaise || 0);
    bal[s.toId] -= Math.round(s.amountPaise || 0);
  }
  return bal;
}

/**
 * Debt simplification: greedy match largest debtor to largest creditor.
 * Preserves every participant's exact net balance, minimises transfers.
 * Returns [{fromId,toId,amountPaise}]
 */
export function simplifyDebts(balances) {
  const debtors = [], creditors = [];
  for (const [id, v] of Object.entries(balances || {})) {
    if (v < 0) debtors.push({ id, amt: -v });
    else if (v > 0) creditors.push({ id, amt: v });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);
  const out = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    if (pay > 0) out.push({ fromId: debtors[i].id, toId: creditors[j].id, amountPaise: pay });
    debtors[i].amt -= pay; creditors[j].amt -= pay;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }
  return out;
}

/** Remaining amount for a suggested settlement after partial payments. */
export function remainingAfter(suggestedPaise, paidPaise) {
  return Math.max(0, Math.round(suggestedPaise || 0) - Math.round(paidPaise || 0));
}

/** Category totals in paise: [{category,totalPaise}] sorted desc. */
export function categoryTotals(expenses = []) {
  const map = {};
  for (const e of expenses) map[e.category || "Other"] = (map[e.category || "Other"] || 0) + Math.round(e.amountPaise || 0);
  return Object.entries(map).map(([category, totalPaise]) => ({ category, totalPaise })).sort((a, b) => b.totalPaise - a.totalPaise);
}

/** Monthly totals for last n months: [{key:'2026-12',label:'Dec',totalPaise}] */
export function monthlyTotals(expenses = [], months = 6, now = new Date()) {
  const out = [];
  for (let k = months - 1; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({ key, label: d.toLocaleString("en-IN", { month: "short" }), totalPaise: 0 });
  }
  const idx = Object.fromEntries(out.map((o, i) => [o.key, i]));
  for (const e of expenses) {
    const key = String(e.date || "").slice(0, 7);
    if (key in idx) out[idx[key]].totalPaise += Math.round(e.amountPaise || 0);
  }
  return out;
}
