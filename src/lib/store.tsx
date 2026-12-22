import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { DB, User } from "./types";
import { uid, today } from "./types";

const KEY = "smart-split-db-v3";
const COLORS = ["#84cc16", "#10b981", "#3756b8", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6", "#f97316"];
export const colorFor = (i: number) => COLORS[i % COLORS.length];

function seed(): DB {
  const me: User = { id: "u-demo", name: "Ignesh", email: "demo@smartsplit.in", password: "demo1234", color: "#84cc16", dark: false, demo: true };
  const d = (offset: number) => { const x = new Date(); x.setDate(x.getDate() - offset); return x.toISOString().slice(0, 10); };
  const M = (id: string, name: string, i: number, role: "admin" | "member" = "member") => ({ id, name, role, color: colorFor(i) });
  const goa = [M("u-demo", "Ignesh", 0, "admin"), M("m-aarav", "Aarav", 1), M("m-meera", "Meera", 2), M("m-rohan", "Rohan", 3)];
  const flat = [M("u-demo", "Ignesh", 0, "admin"), M("m-kiran", "Kiran", 4), M("m-divya", "Divya", 5)];
  const fam = [M("u-demo", "Ignesh", 0, "admin"), M("m-amma", "Amma", 6), M("m-anna", "Anna", 7)];
  const groups: DB["groups"] = [
    { id: "g-goa", name: "Goa Trip", type: "trip", icon: "✈", color: "#10b981", members: goa, archived: false, budgetPaise: 6000000, createdBy: "u-demo", activity: [{ id: uid(), text: "Group created · demo data", date: d(9) }] },
    { id: "g-flat", name: "Flatmates", type: "roommates", icon: "⌂", color: "#3756b8", members: flat, archived: false, createdBy: "u-demo", activity: [{ id: uid(), text: "Group created · demo data", date: d(20) }] },
    { id: "g-fam", name: "Family", type: "family", icon: "♥", color: "#f59e0b", members: fam, archived: false, createdBy: "u-demo", activity: [{ id: uid(), text: "Group created · demo data", date: d(15) }] },
  ];
  const E = (groupId: string | null, description: string, rupees: number, payerId: string, participants: string[], category: string, offset: number, mode: any = "equal", values: any = {}) =>
    ({ id: uid(), groupId, description, amountPaise: Math.round(rupees * 100), payerId, participants, mode, values, category, date: d(offset), createdBy: "u-demo" });
  const expenses: DB["expenses"] = [
    E("g-goa", "Beach resort · 2 nights", 18400, "u-demo", goa.map(m => m.id), "Stay", 6),
    E("g-goa", "Flight tickets", 24600, "m-aarav", goa.map(m => m.id), "Travel", 8),
    E("g-goa", "Seafood dinner", 4850, "m-meera", goa.map(m => m.id), "Food", 5),
    E("g-goa", "Scooter rentals", 3200, "u-demo", ["u-demo", "m-rohan"], "Travel", 4),
    E("g-goa", "Beach shack lunch", 2140, "m-rohan", goa.map(m => m.id), "Food", 3, "shares", { "u-demo": 1, "m-aarav": 1, "m-meera": 2, "m-rohan": 1 }),
    E("g-flat", "December rent", 36000, "u-demo", flat.map(m => m.id), "Rent", 10),
    E("g-flat", "Groceries · BigBasket", 3420, "m-divya", flat.map(m => m.id), "Groceries", 2),
    E("g-flat", "Electricity bill", 1875, "m-kiran", flat.map(m => m.id), "Utilities", 7, "percentage", { "u-demo": 40, "m-kiran": 30, "m-divya": 30 }),
    E("g-fam", "Sunday lunch", 2600, "m-amma", fam.map(m => m.id), "Food", 1),
    E("g-fam", "Medicines", 940, "u-demo", ["m-amma", "m-anna"], "Health", 4, "exact", { "m-amma": 540, "m-anna": 400 }),
    E(null, "Coffee & croissant", 420, "u-demo", ["u-demo"], "Food", 0),
    E(null, "Metro card recharge", 500, "u-demo", ["u-demo"], "Travel", 2),
    E(null, "Gym membership", 1500, "u-demo", ["u-demo"], "Health", 12),
  ];
  const settlements: DB["settlements"] = [
    { id: uid(), groupId: "g-goa", fromId: "m-rohan", toId: "u-demo", amountPaise: 200000, method: "UPI", reference: "UPI/DEMO/4821", date: d(2), status: "recorded", note: "Part payment · demo" },
    { id: uid(), groupId: "g-flat", fromId: "m-kiran", toId: "u-demo", amountPaise: 1200000, method: "Bank transfer", reference: "NEFT/DEMO/991", date: d(9), status: "verified", note: "Rent share · demo" },
  ];
  const recurring: DB["recurring"] = [
    { id: uid(), groupId: "g-flat", description: "House rent", amountPaise: 3600000, payerId: "u-demo", participants: flat.map(m => m.id), category: "Rent", frequency: "monthly", nextDate: d(-20) },
    { id: uid(), groupId: null, description: "Music subscription", amountPaise: 14900, payerId: "u-demo", participants: ["u-demo"], category: "Subscriptions", frequency: "monthly", nextDate: d(-6) },
  ];
  const notifications: DB["notifications"] = [
    { id: uid(), userId: "u-demo", type: "expense", title: "New expense in Goa Trip", body: "Meera added Seafood dinner · demo data", date: d(5), read: false },
    { id: uid(), userId: "u-demo", type: "settlement", title: "Settlement recorded", body: "Rohan recorded ₹2,000 to you · demo data", date: d(2), read: false },
    { id: uid(), userId: "u-demo", type: "reminder", title: "Rent recurring soon", body: "House rent repeats monthly · demo data", date: today(), read: false },
  ];
  return { users: [me], groups, expenses, settlements, recurring, notifications, sessionUserId: null };
}

function load(): DB {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch {}
  return seed();
}

interface Ctx { db: DB; setDb: (fn: (d: DB) => DB) => void; user: User | null; toast: (msg: string) => void; toasts: { id: string; msg: string }[]; notify: (type: string, title: string, body: string) => void }
const StoreCtx = createContext<Ctx>(null as any);
export const useStore = () => useContext(StoreCtx);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDbState] = useState<DB>(load);
  const [toasts, setToasts] = useState<{ id: string; msg: string }[]>([]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} }, [db]);
  const user = db.users.find(u => u.id === db.sessionUserId) || null;
  useEffect(() => { document.documentElement.classList.toggle("dark", !!user?.dark); }, [user?.dark]);
  const value = useMemo<Ctx>(() => ({
    db, user, toasts,
    setDb: (fn) => setDbState(prev => fn(structuredClone(prev))),
    toast: (msg) => { const id = uid(); setToasts(t => [...t, { id, msg }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400); },
    notify: (type, title, body) => setDbState(prev => {
      if (!prev.sessionUserId) return prev;
      const d = structuredClone(prev);
      d.notifications.unshift({ id: uid(), userId: prev.sessionUserId, type, title, body, date: today(), read: false });
      return d;
    }),
  }), [db, user, toasts]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
export { uid, today };
