import React, { useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Users, Receipt, BarChart3, Repeat, Wallet, Bell, UserRound, Plus, Search,
  ArrowUpRight, ArrowDownLeft, Scale, Plane, Home, Heart, Sparkles, ChevronRight, X, Check,
  Trash2, Pencil, Archive, UserPlus, ScanLine, Moon, Sun, LogOut, Send, BadgeCheck, Clock,
  TrendingUp, IndianRupee, CircleAlert, Download, Eye, Settings2, HandCoins, Split,
} from "lucide-react";
import { useStore, colorFor } from "./lib/store";
import type { Expense, Group, Member, Settlement, SplitMode } from "./lib/types";
import { CATEGORIES, GROUP_TYPES, uid, today } from "./lib/types";
import { fmtINR, toPaise, splitExpense, validateSplit, computeBalances, simplifyDebts, categoryTotals, monthlyTotals } from "./lib/logic.mjs";
import { backendMode } from "./lib/supabase";
import { QRCodeSVG } from "qrcode.react";

type View = "dashboard" | "groups" | "group" | "analytics" | "recurring" | "personal" | "notifications" | "profile" | "receipt";
const initials = (n: string) => n.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
const Avatar = ({ name, color, size = 40 }: { name: string; color: string; size?: number }) => (
  <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-navy-950" style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}>{initials(name)}</span>
);
const Empty = ({ title, body, action }: any) => (
  <div className="card p-8 text-center animate-rise">
    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald2-500/10 text-emerald2-600"><Sparkles /></div>
    <h3 className="font-extrabold text-lg">{title}</h3><p className="text-sm text-navy-400 mt-1 max-w-sm mx-auto">{body}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
function Modal({ title, onClose, children, wide }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-950/60 backdrop-blur-sm p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`animate-pop w-full ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-navy-900 shadow-lift`} onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/90 dark:bg-navy-900/90 backdrop-blur border-b border-navy-100 dark:border-white/10">
          <h2 className="font-extrabold text-lg">{title}</h2>
          <button className="btn-ghost !min-h-[40px] !px-3" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- Auth ---------------- */
function Auth() {
  const { db, setDb, toast } = useStore();
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (mode === "recover") { setError("Demo mode: no recovery email is sent until Supabase Auth is connected. Use the demo login below."); return; }
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (mode === "register") {
        if (!name.trim()) return setError("Enter your name.");
        if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return setError("An account with this email already exists. Log in instead.");
        const user = { id: uid(), name: name.trim(), email: email.toLowerCase(), password, color: colorFor(db.users.length), dark: false };
        setDb(d => { d.users.push(user); d.sessionUserId = user.id; return d; });
        toast("Welcome to Smart Split — your account starts empty.");
      } else {
        const u = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
        if (!u) return setError("Email or password doesn't match. Try the demo login below.");
        setDb(d => { d.sessionUserId = u.id; return d; });
        toast(`Welcome back, ${u.name}.`);
      }
    }, 450);
  };
  const demo = () => { setDb(d => { d.sessionUserId = "u-demo"; return d; }); toast("Demo account — fictional data, labelled."); };
  return (
    <div className="min-h-dvh bg-navy-950 text-white overflow-hidden relative">
      <div aria-hidden className="absolute -top-40 -right-40 h-[480px] w-[480px] rounded-full bg-emerald2-500/25 blur-3xl" />
      <div aria-hidden className="absolute -bottom-48 -left-32 h-[420px] w-[420px] rounded-full bg-lime2-400/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl lg:grid-cols-2 min-h-dvh">
        <section className="flex flex-col justify-center px-6 py-12 lg:px-12">
          <div className="flex items-center gap-3 animate-rise">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime2-400 text-navy-950 shadow-glow"><Split /></span>
            <div><p className="font-black tracking-widest">SMART SPLIT</p><p className="text-sm text-navy-200">Split smarter. Settle simpler.</p></div>
          </div>
          <h1 className="mt-10 text-5xl sm:text-6xl font-black leading-[1.02] tracking-tight animate-rise">Shared money,<br /><span className="text-lime2-400">zero confusion.</span></h1>
          <p className="mt-5 max-w-md text-navy-200 text-lg animate-rise">Groups, trips and roommates — every rupee tracked to the paise, debts simplified, settlements clear.</p>
          <div className="mt-10 hidden lg:block animate-floaty">
            <div className="w-72 rounded-[28px] bg-navy-900 border border-white/10 p-5 shadow-lift rotate-[-2deg]">
              <p className="text-xs font-bold tracking-widest text-navy-300">SPLIT BILL</p>
              <p className="text-4xl font-black mt-2">₹4,850</p>
              <div className="mt-4 space-y-2">{["You", "Aarav", "Meera"].map((n, i) => (
                <div key={n} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2"><Avatar name={n} color={colorFor(i)} size={30} /><span className="font-semibold text-sm flex-1">{n}</span><span className="font-bold text-emerald2-400">₹1,617</span></div>
              ))}</div>
              <div className="mt-4 rounded-2xl border border-emerald2-500/50 bg-emerald2-500/10 p-3 text-center text-sm font-semibold text-emerald2-400">Perfectly Optimized.<br />(₹4,850.00 / ₹4,850.00)</div>
            </div>
          </div>
        </section>
        <section className="flex items-center px-6 pb-12 lg:py-12">
          <form onSubmit={submit} className="w-full rounded-[28px] bg-white text-navy-950 p-6 sm:p-8 shadow-lift animate-rise" aria-label="Authentication">
            <h2 className="text-2xl font-black">{mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : "Recover password"}</h2>
            <p className="text-sm text-navy-400 mt-1">{backendMode === "supabase" ? "Connected to Supabase." : "Demo mode — accounts stay on this device until Supabase is connected."}</p>
            {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 text-red-700 px-4 py-3 text-sm font-semibold flex gap-2"><CircleAlert size={18} />{error}</p>}
            <div className="mt-6 space-y-4">
              {mode === "register" && <div><label className="label" htmlFor="name">Your name</label><input id="name" className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ignesh" autoComplete="name" /></div>}
              <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div>
              {mode !== "recover" && <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>}
            </div>
            <button className="btn-primary w-full mt-6 !min-h-[54px] text-base" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : mode === "register" ? "Create account" : "Send recovery link"}</button>
            <div className="mt-4 flex justify-between text-sm font-semibold">
              {mode !== "register" ? <button type="button" className="text-emerald2-600" onClick={() => setMode("register")}>Create account</button> : <button type="button" className="text-emerald2-600" onClick={() => setMode("login")}>Log in</button>}
              {mode !== "recover" && <button type="button" className="text-navy-400" onClick={() => setMode("recover")}>Forgot password?</button>}
            </div>
            <div className="my-6 flex items-center gap-3 text-xs font-bold text-navy-300"><span className="h-px flex-1 bg-navy-100" />TRY THE LABELLED DEMO<span className="h-px flex-1 bg-navy-100" /></div>
            <button type="button" onClick={demo} className="btn-lime w-full !min-h-[54px]">Open demo · Goa Trip, Flatmates, Family</button>
            <p className="mt-3 text-center text-xs text-navy-400">demo@smartsplit.in / demo1234 · fictional data</p>
          </form>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Charts ---------------- */
function Bars({ data, color = "#10b981" }: { data: { label: string; totalPaise: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map(d => d.totalPaise));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <div className="flex h-36 items-end gap-2" role="img" aria-label="Bar chart">
        {data.map((d, i) => (
          <button key={d.label + i} className="group flex flex-1 flex-col items-center gap-2 h-full justify-end" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} aria-label={`${d.label}: ${fmtINR(d.totalPaise)}`}>
            <span className={`text-[11px] font-bold ${hover === i ? "opacity-100" : "opacity-0"} transition`}>{fmtINR(d.totalPaise)}</span>
            <span className="bar-grow w-full max-w-[38px] rounded-t-xl transition group-hover:brightness-125" style={{ height: `${Math.max(4, (d.totalPaise / max) * 72)}%`, background: hover === i ? "#a3e635" : color, animationDelay: `${i * 60}ms` }} />
            <span className="text-[11px] font-bold text-navy-400">{d.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
function Donut({ data }: { data: { category: string; totalPaise: number }[] }) {
  const total = data.reduce((s, d) => s + d.totalPaise, 0) || 1;
  const colors = ["#10b981", "#3756b8", "#a3e635", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6"];
  let acc = 0; const R = 52, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-5">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Spending by category donut chart" className="-rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#e6ebf7" strokeWidth="18" />
        {data.slice(0, 7).map((d, i) => { const frac = d.totalPaise / total; const el = <circle key={d.category} cx="70" cy="70" r={R} fill="none" stroke={colors[i]} strokeWidth="18" strokeDasharray={`${frac * C} ${C}`} strokeDashoffset={-acc * C} />; acc += frac; return el; })}
      </svg>
      <ul className="space-y-1.5 text-sm font-semibold flex-1">
        {data.slice(0, 6).map((d, i) => <li key={d.category} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[i] }} />{d.category}<span className="ml-auto font-bold">{fmtINR(d.totalPaise)}</span></li>)}
        {!data.length && <li className="text-navy-400">No spending yet.</li>}
      </ul>
    </div>
  );
}

/* ---------------- Split Bill sheet (reference-inspired, premium) ---------------- */
const MODE_LABELS: { id: SplitMode; label: string; hint: string }[] = [
  { id: "equal", label: "Equally", hint: "Same share for everyone" },
  { id: "unequal", label: "Unequal", hint: "Type what each person owes" },
  { id: "percentage", label: "Percent", hint: "Shares by percentage" },
  { id: "shares", label: "Shares", hint: "2 shares = double" },
  { id: "exact", label: "Exact", hint: "Exact ₹ to the paise" },
];
function ExpenseSheet({ group, editing, personal, onClose }: { group: Group | null; editing?: Expense; personal?: boolean; onClose: () => void }) {
  const { db, setDb, user, toast, notify } = useStore();
  const members: Member[] = personal || !group ? [{ id: user!.id, name: user!.name, role: "admin", color: user!.color }] : group.members;
  const [desc, setDesc] = useState(editing?.description || "");
  const [amount, setAmount] = useState(editing ? String(editing.amountPaise / 100) : "");
  const [payerId, setPayerId] = useState(editing?.payerId || user!.id);
  const [participants, setParticipants] = useState<string[]>(editing?.participants || members.map(m => m.id));
  const [mode, setMode] = useState<SplitMode>(editing?.mode || "equal");
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(Object.entries(editing?.values || {}).map(([k, v]) => [k, String(v)])));
  const [category, setCategory] = useState(editing?.category || "Food");
  const [date, setDate] = useState(editing?.date || today());
  const [receiptName, setReceiptName] = useState(editing?.receiptName || "");
  const [error, setError] = useState("");
  const amountPaise = toPaise(amount);
  const numValues = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v) || 0]));
  const shares = splitExpense({ amountPaise, participants, mode, values: numValues });
  const allocated = Object.values(shares).reduce((s, v) => s + v, 0);
  const problems = validateSplit({ amountPaise, payerId, participants, mode, values: numValues });
  const perfect = amountPaise > 0 && allocated === amountPaise && !problems.length;
  const toggle = (id: string) => setParticipants(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const save = () => {
    if (!desc.trim()) return setError("Give this expense a name, e.g. Dinner split bill.");
    if (problems.length) return setError(problems[0]);
    const exp: Expense = { id: editing?.id || uid(), groupId: personal ? null : group!.id, description: desc.trim(), amountPaise, payerId, participants, mode, values: numValues, category, date, receiptName: receiptName || undefined, createdBy: user!.id };
    setDb(d => {
      if (editing) d.expenses = d.expenses.map(e => e.id === editing.id ? exp : e); else d.expenses.unshift(exp);
      const g = d.groups.find(x => x.id === exp.groupId);
      if (g) g.activity.unshift({ id: uid(), text: `${user!.name} ${editing ? "edited" : "added"} “${exp.description}” · ${fmtINR(amountPaise)}`, date: today() });
      return d;
    });
    notify(editing ? "expense-edited" : "expense", editing ? "Expense updated" : "Expense added", `${exp.description} · ${fmtINR(amountPaise)}${group ? ` in ${group.name}` : ""}`);
    toast(editing ? "Expense updated — balances recalculated." : "Request sent — balances updated for everyone.");
    onClose();
  };
  const remove = () => {
    if (!editing || !confirm("Delete this expense? Balances will recalculate.")) return;
    setDb(d => { d.expenses = d.expenses.filter(e => e.id !== editing.id); return d; });
    toast("Expense deleted."); onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-950/70 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-label="Split bill" onClick={onClose}>
      <div className="animate-pop w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-navy-950 text-white shadow-lift border border-white/10" onClick={e => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-8">
          <div className="flex items-center justify-between">
            <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Back">←</button>
            <h2 className="text-xl font-extrabold">{personal ? "Personal Expense" : editing ? "Edit Split" : "Split Bill"}</h2>
            <span className="chip bg-white/10 text-navy-200">{group ? group.name : "Personal"}</span>
          </div>

          <div className="mt-6 rounded-[24px] bg-white/[.06] border border-white/10 p-3">
            <label className="flex items-center justify-center gap-1 rounded-2xl bg-navy-900 px-4 py-5 cursor-text">
              <span className="text-4xl font-black text-emerald2-400">₹</span>
              <input aria-label="Total amount in rupees" inputMode="decimal" autoFocus={!editing} value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="0" className="w-44 bg-transparent text-center text-5xl font-black tracking-tight outline-none placeholder:text-navy-600" />
              <Pencil className="text-emerald2-400" size={20} />
            </label>
            <input aria-label="Description" value={desc} onChange={e => setDesc(e.target.value)} placeholder="✎  Dinner split bill"
              className="mt-2 w-full rounded-2xl bg-navy-900 px-4 py-3.5 font-semibold italic placeholder:text-navy-400 outline-none focus:ring-2 focus:ring-emerald2-500/60" />
          </div>

          {!personal && (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3" role="tablist" aria-label="Split type">
                <button role="tab" aria-selected={mode === "equal"} onClick={() => setMode("equal")} className={`min-h-[52px] rounded-full font-extrabold transition active:scale-[.98] ${mode === "equal" ? "bg-emerald2-500 text-navy-950 shadow-glow" : "bg-white/10 text-navy-200 hover:bg-white/15"}`}>Split Equally</button>
                <button role="tab" aria-selected={mode !== "equal"} onClick={() => setMode(mode === "equal" ? "unequal" : mode)} className={`min-h-[52px] rounded-full font-extrabold transition active:scale-[.98] ${mode !== "equal" ? "bg-emerald2-500 text-navy-950 shadow-glow" : "bg-white/10 text-navy-200 hover:bg-white/15"}`}>Custom</button>
              </div>
              {mode !== "equal" && (
                <div className="mt-3 flex flex-wrap gap-2 animate-rise">
                  {MODE_LABELS.filter(m => m.id !== "equal").map(m => (
                    <button key={m.id} onClick={() => setMode(m.id)} title={m.hint} className={`chip !px-4 !py-2.5 !text-[13px] transition ${mode === m.id ? "bg-lime2-400 text-navy-950" : "bg-white/10 text-navy-100 hover:bg-white/20"}`}>{m.label}</button>
                  ))}
                  <p className="w-full text-xs text-navy-300">{MODE_LABELS.find(m => m.id === mode)?.hint}</p>
                </div>
              )}
            </>
          )}

          <div className="mt-6 flex items-center justify-between">
            <h3 className="font-extrabold text-lg">{personal ? "Details" : "Split Bill Details"}</h3>
            {!personal && <span className="chip bg-emerald2-500 text-navy-950 !px-3.5 !py-2"><Users size={14} /> {participants.length} of {members.length} in</span>}
          </div>

          <div className="mt-3 space-y-2.5">
            {members.map(m => {
              const inSplit = participants.includes(m.id);
              return (
                <div key={m.id} className={`flex items-center gap-3 rounded-[20px] border px-3.5 py-3 transition ${inSplit ? "bg-white/[.07] border-white/10" : "bg-white/[.02] border-white/5 opacity-45"}`}>
                  <button onClick={() => !personal && toggle(m.id)} aria-pressed={inSplit} aria-label={`Include ${m.name}`} className="flex items-center gap-3 flex-1 text-left min-w-0">
                    <Avatar name={m.name} color={m.color} size={42} />
                    <span className="min-w-0"><span className="block font-bold truncate">{m.name}{m.id === user!.id ? " (You)" : ""}</span>
                    <span className="block text-xs text-navy-300">{payerId === m.id ? "Paid the bill" : inSplit ? "In this split" : "Tap to include"}</span></span>
                  </button>
                  {!personal && inSplit && mode !== "equal" ? (
                    <label className="flex items-center gap-1 rounded-xl bg-navy-900 px-3 py-2.5 w-[118px]">
                      <span className="text-emerald2-400 font-bold text-sm">{mode === "percentage" ? "%" : mode === "shares" ? "×" : "₹"}</span>
                      <input aria-label={`${m.name} ${mode} value`} inputMode="decimal" value={values[m.id] || ""} onChange={e => setValues(v => ({ ...v, [m.id]: e.target.value.replace(/[^0-9.]/g, "") }))}
                        placeholder="0" className="w-full bg-transparent text-right font-extrabold outline-none placeholder:text-navy-600" />
                    </label>
                  ) : (
                    <span className="rounded-xl bg-navy-900 px-3.5 py-2.5 font-extrabold min-w-[92px] text-right">{inSplit ? fmtINR(shares[m.id] || 0) : "—"}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div><label className="label !text-navy-300" htmlFor="payer">Paid by</label>
              <select id="payer" value={payerId} onChange={e => setPayerId(e.target.value)} className="input !bg-navy-900 !border-white/10 text-white">{members.map(m => <option key={m.id} value={m.id}>{m.name}{m.id === user!.id ? " (You)" : ""}</option>)}</select></div>
            <div><label className="label !text-navy-300" htmlFor="cat">Category</label>
              <select id="cat" value={category} onChange={e => setCategory(e.target.value)} className="input !bg-navy-900 !border-white/10 text-white">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
            <div><label className="label !text-navy-300" htmlFor="date">Date</label>
              <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} className="input !bg-navy-900 !border-white/10 text-white [color-scheme:dark]" /></div>
            <div><label className="label !text-navy-300" htmlFor="receipt">Receipt</label>
              <label className="input !bg-navy-900 !border-white/10 flex items-center gap-2 cursor-pointer text-sm truncate"><ScanLine size={16} className="text-emerald2-400 shrink-0" />{receiptName || "Attach image"}
                <input id="receipt" type="file" accept="image/*" className="sr-only" onChange={e => setReceiptName(e.target.files?.[0]?.name || "")} /></label></div>
          </div>

          {!personal && (
            <div role="status" className={`mt-5 rounded-[22px] border p-4 text-center transition ${perfect ? "border-emerald2-500/70 bg-emerald2-500/10" : "border-amber-400/50 bg-amber-400/10"}`}>
              <p className={`font-bold ${perfect ? "text-emerald2-400" : "text-amber-300"}`}>{perfect ? "Perfectly Optimized." : amountPaise ? "Not balanced yet" : "Enter an amount to split"}</p>
              <p className="text-lg font-semibold mt-0.5">({fmtINR(allocated)} / {fmtINR(amountPaise)})</p>
              {!perfect && problems[0] && amountPaise > 0 && <p className="text-xs text-amber-200 mt-1">{problems[0]}</p>}
            </div>
          )}
          {error && <p role="alert" className="mt-4 rounded-2xl bg-red-500/15 text-red-300 px-4 py-3 text-sm font-semibold">{error}</p>}
          <button onClick={save} disabled={!personal && !perfect} className="mt-5 flex w-full min-h-[58px] items-center justify-center gap-2 rounded-full bg-emerald2-500 text-navy-950 text-lg font-black shadow-glow transition hover:bg-emerald2-400 active:scale-[.99] disabled:opacity-40 disabled:shadow-none">
            <Send size={20} /> {editing ? "Save Changes" : personal ? "Add Expense" : "Send Request"}
          </button>
          {editing && <button onClick={remove} className="btn-danger w-full mt-3 !bg-red-500/10"><Trash2 size={17} /> Delete expense</button>}
          <p className="mt-3 text-center text-xs text-navy-400">Money is tracked in paise — shares always sum exactly to the bill.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Settle ---------------- */
function SettleSheet({ group, suggestion, onClose }: { group: Group; suggestion: { fromId: string; toId: string; amountPaise: number }; onClose: () => void }) {
  const { setDb, user, toast, notify } = useStore();
  const [amount, setAmount] = useState(String(suggestion.amountPaise / 100));
  const [method, setMethod] = useState("UPI"); const [reference, setReference] = useState(""); const [error, setError] = useState("");
  const [upiId, setUpiId] = useState(() => { try { return JSON.parse(localStorage.getItem("ss-upi-ids") || "{}")[suggestion.toId] || ""; } catch { return ""; } });
  const [done, setDone] = useState<Settlement | null>(null); const [scanName, setScanName] = useState("");
  const upiLink = upiId.includes("@") ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(group.members.find(m=>m.id===suggestion.toId)?.name||"Payee")}&am=${(toPaise(amount)/100).toFixed(2)}&cu=INR&tn=${encodeURIComponent("Smart Split · " + group.name)}` : "";
  const name = (id: string) => group.members.find(m => m.id === id)?.name || "Member";
  const remaining = Math.max(0, suggestion.amountPaise - toPaise(amount));
  const save = () => {
    const paise = toPaise(amount);
    if (!(paise > 0)) return setError("Enter an amount greater than ₹0.");
    if (paise > suggestion.amountPaise) return setError(`That's more than the ${fmtINR(suggestion.amountPaise)} owed.`);
    const s: Settlement = { id: uid(), groupId: group.id, fromId: suggestion.fromId, toId: suggestion.toId, amountPaise: paise, method, reference: reference.trim(), date: today(), status: "recorded" };
    setDb(d => { d.settlements.unshift(s); const g = d.groups.find(x => x.id === group.id); if (g) g.activity.unshift({ id: uid(), text: `${name(s.fromId)} recorded ${fmtINR(paise)} to ${name(s.toId)} (${method})`, date: today() }); return d; });
    if (upiId.includes("@")) { try { const map = JSON.parse(localStorage.getItem("ss-upi-ids") || "{}"); map[suggestion.toId] = upiId; localStorage.setItem("ss-upi-ids", JSON.stringify(map)); } catch {} }
    notify("settlement", "Settlement recorded", `${name(s.fromId)} → ${name(s.toId)} · ${fmtINR(paise)} in ${group.name}`);
    setDone(s);
  };
  return (
    <Modal title="Record settlement" onClose={onClose}>
      <div className="flex items-center justify-center gap-4 rounded-3xl bg-navy-50 dark:bg-white/5 p-5">
        <div className="text-center"><Avatar name={name(suggestion.fromId)} color={group.members.find(m => m.id === suggestion.fromId)?.color || "#ccc"} size={52} /><p className="font-bold mt-1.5 text-sm">{name(suggestion.fromId)}</p></div>
        <div className="text-center"><p className="text-2xl font-black text-emerald2-600">{fmtINR(suggestion.amountPaise)}</p><p className="text-xs font-bold text-navy-400">owes →</p></div>
        <div className="text-center"><Avatar name={name(suggestion.toId)} color={group.members.find(m => m.id === suggestion.toId)?.color || "#ccc"} size={52} /><p className="font-bold mt-1.5 text-sm">{name(suggestion.toId)}</p></div>
      </div>
      {done ? (
        <div className="mt-6 text-center animate-pop">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald2-500 text-white shadow-glow"><Check size={40} /></span>
          <h3 className="text-2xl font-black mt-4">Payment recorded</h3>
          <p className="text-navy-400 font-semibold mt-1">{fmtINR(done.amountPaise)} · {name(done.fromId)} → {name(done.toId)} · {done.method}{done.reference ? ` · Ref ${done.reference}` : ""}</p>
          <p className="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-400/10 text-amber-800 dark:text-amber-200 px-4 py-3 text-sm font-semibold">Recorded in Smart Split only — not bank-verified. Mark it Verified in the group Settlements tab after checking your UPI/bank app.</p>
          <button className="btn-lime w-full mt-5 !min-h-[54px]" onClick={onClose}>Done</button>
        </div>
      ) : (<>
      <div className="mt-5 space-y-4">
        <div className="rounded-3xl bg-navy-950 text-white p-5">
          <p className="font-extrabold flex items-center gap-2"><ScanLine size={18} className="text-lime2-400" /> Pay via UPI</p>
          <label className="label !text-navy-300 mt-4" htmlFor="upiid">{name(suggestion.toId)}'s UPI ID</label>
          <input id="upiid" className="input !bg-white/10 !border-white/15 text-white" value={upiId} onChange={e=>setUpiId(e.target.value.trim())} placeholder="name@okhdfcbank" />
          {upiLink ? (
            <div className="mt-4 flex flex-col items-center gap-3">
              <div className="rounded-3xl bg-white p-3"><QRCodeSVG value={upiLink} size={168} aria-label="UPI payment QR code" /></div>
              <p className="text-xs font-semibold text-navy-200 text-center">Real QR for {fmtINR(toPaise(amount))} to {upiId} — scan with any UPI app.</p>
              <div className="flex gap-2 w-full">
                <a href={upiLink} className="btn-lime flex-1 !min-h-[48px]">Open UPI app</a>
                <button className="btn bg-white/10 text-white flex-1 !min-h-[48px]" onClick={()=>{navigator.clipboard?.writeText(upiLink); toast("UPI link copied.");}}>Copy link</button>
              </div>
            </div>
          ) : <p className="text-sm text-navy-300 font-medium mt-3">Add a UPI ID (name@bank) to generate a real payment QR and deep link.</p>}
          <label className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 px-4 py-3 font-bold text-sm cursor-pointer hover:border-lime2-400 transition">
            <ScanLine size={17} className="text-lime2-400" /> {scanName || "Scan / upload their QR (placeholder)"}
            <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Scan or upload QR code" onChange={e=>{setScanName(e.target.files?.[0]?.name||""); toast("QR image attached. Auto-reading UPI IDs from images needs an OCR/QR backend — type the UPI ID above to pay.");}} />
          </label>
        </div>
        <div><label className="label" htmlFor="samt">Amount paid (₹) — partial is fine</label><input id="samt" inputMode="decimal" className="input text-lg font-extrabold" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
          {remaining > 0 && <p className="text-sm font-semibold text-amber-600 mt-1.5">{fmtINR(remaining)} will remain after this payment.</p>}</div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="method">Method</label><select id="method" className="input" value={method} onChange={e => setMethod(e.target.value)}>{["UPI", "Cash", "Bank transfer", "Card", "Other"].map(m => <option key={m}>{m}</option>)}</select></div>
          <div><label className="label" htmlFor="ref">Reference (optional)</label><input id="ref" className="input" value={reference} onChange={e => setReference(e.target.value)} placeholder="UPI txn ID" /></div>
        </div>
        <p className="rounded-2xl bg-amber-50 dark:bg-amber-400/10 text-amber-800 dark:text-amber-200 px-4 py-3 text-sm font-semibold flex gap-2"><Clock size={18} className="shrink-0" />This records a repayment in Smart Split. It does not verify that money actually moved — mark verified only after checking your bank/UPI app.</p>
        {error && <p role="alert" className="rounded-2xl bg-red-50 text-red-700 px-4 py-3 text-sm font-semibold">{error}</p>}
        <button className="btn-lime w-full !min-h-[54px]" onClick={save}><HandCoins size={19} /> Record {fmtINR(toPaise(amount))}</button>
      </div></>)}
    </Modal>
  );
}

/* ---------------- Main app ---------------- */
export default function App() {
  const { db, setDb, user, toast, toasts, notify } = useStore();
  const [view, setView] = useState<View>("dashboard");
  const [groupId, setGroupId] = useState<string | null>(null);
  const [expenseFor, setExpenseFor] = useState<{ group: Group | null; personal?: boolean; editing?: Expense } | null>(null);
  const [settleFor, setSettleFor] = useState<{ group: Group; s: any } | null>(null);
  const [groupForm, setGroupForm] = useState<Group | "new" | null>(null);
  const [query, setQuery] = useState("");
  if (!user) return <><Auth /><Toasts toasts={toasts} /></>;

  const myGroups = db.groups.filter(g => g.members.some(m => m.id === user.id));
  const activeGroups = myGroups.filter(g => !g.archived);
  const group = myGroups.find(g => g.id === groupId) || null;
  const groupExpenses = (gid: string) => db.expenses.filter(e => e.groupId === gid);
  const groupSettlements = (gid: string) => db.settlements.filter(s => s.groupId === gid);
  const balancesFor = (g: Group) => computeBalances(groupExpenses(g.id), groupSettlements(g.id), g.members.map(m => m.id));
  let owed = 0, receivable = 0;
  for (const g of activeGroups) { const b = balancesFor(g)[user.id] || 0; if (b < 0) owed += -b; else receivable += b; }
  const net = receivable - owed;
  const unread = db.notifications.filter(n => n.userId === user.id && !n.read).length;
  const recent = db.expenses.filter(e => e.groupId && myGroups.some(g => g.id === e.groupId)).slice(0, 6);
  const pending: { group: Group; s: any }[] = [];
  for (const g of activeGroups) for (const s of simplifyDebts(balancesFor(g))) if (s.fromId === user.id || s.toId === user.id) pending.push({ group: g, s });
  const memberName = (g: Group | null, id: string) => id === user.id ? "You" : g?.members.find(m => m.id === id)?.name || "Member";
  const go = (v: View, gid?: string) => { setView(v); if (gid) setGroupId(gid); window.scrollTo({ top: 0 }); };

  const NAV: { id: View; label: string; icon: any; badge?: number }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "groups", label: "Groups", icon: Users },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "recurring", label: "Recurring", icon: Repeat },
    { id: "personal", label: "Personal", icon: Wallet },
    { id: "receipt", label: "Receipt Scan", icon: ScanLine },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unread },
    { id: "profile", label: "Profile", icon: UserRound },
  ];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col bg-navy-950 text-white p-5 sticky top-0 h-dvh">
        <div className="flex items-center gap-3 px-2"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime2-400 text-navy-950 shadow-glow"><Split /></span>
          <div><p className="font-black tracking-widest leading-none">SMART SPLIT</p><p className="text-xs text-navy-300 mt-1">Split smarter. Settle simpler.</p></div></div>
        <button className="btn-lime w-full mt-7" onClick={() => activeGroups[0] ? setExpenseFor({ group: group || activeGroups[0] }) : setGroupForm("new")}><Plus size={19} /> Quick add expense</button>
        <nav className="mt-6 space-y-1" aria-label="Main">
          {NAV.map(n => <button key={n.id} onClick={() => go(n.id)} className={`navlink ${view === n.id || (view === "group" && n.id === "groups") ? "active" : ""}`} aria-current={view === n.id ? "page" : undefined}><n.icon size={20} />{n.label}{!!n.badge && <span className="ml-auto chip bg-red-500 text-white">{n.badge}</span>}</button>)}
        </nav>
        <div className="mt-auto rounded-3xl bg-white/5 border border-white/10 p-4">
          <p className="text-xs font-bold tracking-widest text-navy-300">NET BALANCE</p>
          <p className={`text-2xl font-black mt-1 ${net >= 0 ? "text-lime2-400" : "text-red-400"}`}>{net >= 0 ? "+" : "−"}{fmtINR(Math.abs(net))}</p>
          <p className="text-xs text-navy-300 mt-1">{user.demo ? "Demo account · fictional data" : backendMode === "supabase" ? "Supabase connected" : "Local account · this device"}</p>
        </div>
        <button className="navlink mt-3" onClick={() => { setDb(d => { d.sessionUserId = null; return d; }); toast("Logged out."); }}><LogOut size={20} /> Log out</button>
      </aside>

      <main className="min-w-0 pb-28 lg:pb-10">
        {/* Top bar */}
        <header className="sticky top-0 z-40 bg-[#f4f6fb]/85 dark:bg-navy-950/85 backdrop-blur border-b border-navy-100 dark:border-white/10">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 sm:px-6 py-3.5">
            <span className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl bg-navy-950 dark:bg-lime2-400 text-lime2-400 dark:text-navy-950"><Split size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-black truncate">{view === "group" && group ? group.name : NAV.find(n => n.id === view)?.label}</p>
              <p className="text-xs text-navy-400 truncate">Hi {user.name} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
            <label className="hidden md:flex items-center gap-2 rounded-2xl bg-white dark:bg-white/10 border border-navy-100 dark:border-white/10 px-3.5 min-h-[44px] w-56">
              <Search size={17} className="text-navy-300" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search expenses…" className="bg-transparent outline-none text-sm font-semibold w-full" aria-label="Search expenses" />
            </label>
            <button className="btn-ghost !min-h-[44px] !px-3 relative" onClick={() => go("notifications")} aria-label="Notifications"><Bell size={19} />{unread > 0 && <span className="absolute -top-1 -right-1 chip bg-red-500 text-white !px-1.5">{unread}</span>}</button>
            <button className="btn-ghost !min-h-[44px] !px-3" onClick={() => setDb(d => { const u = d.users.find(x => x.id === user.id); if (u) u.dark = !u.dark; return d; })} aria-label="Toggle dark mode">{user.dark ? <Sun size={19} /> : <Moon size={19} />}</button>
            <Avatar name={user.name} color={user.color} size={40} />
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6">
          {query.trim() && (
            <section className="card p-5 mb-6 animate-rise"><h2 className="font-extrabold mb-3">Search results</h2>
              {db.expenses.filter(e => e.description.toLowerCase().includes(query.toLowerCase())).slice(0, 8).map(e => (
                <ExpenseRow key={e.id} e={e} group={myGroups.find(g => g.id === e.groupId) || null} userId={user.id} onEdit={() => setExpenseFor({ group: myGroups.find(g => g.id === e.groupId) || null, personal: !e.groupId, editing: e })} />
              ))}
              {!db.expenses.some(e => e.description.toLowerCase().includes(query.toLowerCase())) && <p className="text-navy-400 font-semibold">No expenses match “{query}”.</p>}
            </section>
          )}

          {view === "dashboard" && (
            <div className="space-y-6">
              <section className="relative overflow-hidden rounded-[32px] bg-navy-950 text-white p-6 sm:p-8 shadow-lift animate-rise">
                <div aria-hidden className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald2-500/30 blur-3xl" />
                <div aria-hidden className="absolute right-40 -bottom-32 h-56 w-56 rounded-full bg-lime2-400/25 blur-3xl" />
                <div className="relative grid sm:grid-cols-[1.3fr_1fr] gap-8">
                  <div>
                    <p className="text-xs font-black tracking-[.2em] text-lime2-400">NET BALANCE</p>
                    <p className="text-5xl sm:text-6xl font-black tracking-tight mt-2">{net >= 0 ? "+" : "−"}{fmtINR(Math.abs(net))}</p>
                    <p className="text-navy-200 mt-2 font-medium">{net > 0 ? "Overall, people owe you money." : net < 0 ? "Overall, you owe money. Settle below." : "All settled. Beautiful."}</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button className="btn-lime" onClick={() => activeGroups[0] ? setExpenseFor({ group: activeGroups[0] }) : setGroupForm("new")}><Plus size={18} /> Add expense</button>
                      <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => go("receipt")}><ScanLine size={18} /> Scan receipt</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-3xl bg-white/[.07] border border-white/10 p-4"><ArrowDownLeft className="text-lime2-400" /><p className="text-xs font-bold text-navy-200 mt-2">YOU ARE OWED</p><p className="text-2xl font-black mt-0.5">{fmtINR(receivable)}</p></div>
                    <div className="rounded-3xl bg-white/[.07] border border-white/10 p-4"><ArrowUpRight className="text-red-400" /><p className="text-xs font-bold text-navy-200 mt-2">YOU OWE</p><p className="text-2xl font-black mt-0.5">{fmtINR(owed)}</p></div>
                    <div className="rounded-3xl bg-white/[.07] border border-white/10 p-4"><Users className="text-emerald2-400" /><p className="text-xs font-bold text-navy-200 mt-2">ACTIVE GROUPS</p><p className="text-2xl font-black mt-0.5">{activeGroups.length}</p></div>
                    <div className="rounded-3xl bg-white/[.07] border border-white/10 p-4"><Scale className="text-amber-300" /><p className="text-xs font-bold text-navy-200 mt-2">PENDING</p><p className="text-2xl font-black mt-0.5">{pending.length}</p></div>
                  </div>
                </div>
              </section>

              <div className="grid lg:grid-cols-2 gap-6 items-start">
                <section className="card p-6">
                  <div className="flex items-center justify-between"><h2 className="font-extrabold text-lg">Pending settlements</h2><span className="chip bg-emerald2-500/10 text-emerald2-600">Debt-simplified</span></div>
                  <div className="mt-4 space-y-3">
                    {pending.slice(0, 5).map(({ group: g, s }, i) => (
                      <div key={i} className="flex items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 p-3.5">
                        <Avatar name={memberName(g, s.fromId)} color={g.members.find(m => m.id === s.fromId)?.color || "#ccc"} size={38} />
                        <p className="flex-1 text-sm font-semibold"><b>{memberName(g, s.fromId)}</b> owes <b>{memberName(g, s.toId)}</b><span className="block text-xs text-navy-400">{g.name}</span></p>
                        <span className="font-black">{fmtINR(s.amountPaise)}</span>
                        <button className="btn-lime !min-h-[40px] !px-4 text-sm" onClick={() => setSettleFor({ group: g, s })}>Settle</button>
                      </div>
                    ))}
                    {!pending.length && <p className="text-navy-400 font-semibold py-4 text-center">Nothing pending. Everyone is square. 🎉</p>}
                  </div>
                </section>
                <section className="card p-6">
                  <h2 className="font-extrabold text-lg">Spending · last 6 months</h2>
                  <div className="mt-4"><Bars data={monthlyTotals(db.expenses.filter(e => e.groupId && myGroups.some(g => g.id === e.groupId)), 6)} /></div>
                </section>
              </div>

              <section>
                <div className="flex items-center justify-between mb-3"><h2 className="font-extrabold text-lg">Your groups</h2><button className="btn-ghost !min-h-[40px] text-sm" onClick={() => setGroupForm("new")}><Plus size={16} /> New group</button></div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
                  {activeGroups.map(g => <GroupCard key={g.id} g={g} balance={balancesFor(g)[user.id] || 0} spent={groupExpenses(g.id).reduce((s, e) => s + e.amountPaise, 0)} onOpen={() => go("group", g.id)} />)}
                </div>
                {!activeGroups.length && <Empty title="No groups yet" body="Create a trip, flatmates or family group and start splitting in seconds." action={<button className="btn-primary" onClick={() => setGroupForm("new")}><Plus size={17} /> Create group</button>} />}
              </section>

              <section className="card p-6">
                <h2 className="font-extrabold text-lg mb-2">Recent expenses</h2>
                {recent.map(e => <ExpenseRow key={e.id} e={e} group={myGroups.find(g => g.id === e.groupId) || null} userId={user.id} onEdit={() => setExpenseFor({ group: myGroups.find(g => g.id === e.groupId) || null, editing: e })} />)}
                {!recent.length && <p className="text-navy-400 font-semibold py-3">No shared expenses yet.</p>}
              </section>
            </div>
          )}

          {view === "groups" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between"><div><h2 className="text-2xl font-black">Groups</h2><p className="text-navy-400 font-medium">Trips, roommates, friends and family.</p></div>
                <button className="btn-primary" onClick={() => setGroupForm("new")}><Plus size={17} /> New group</button></div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
                {myGroups.map(g => <GroupCard key={g.id} g={g} balance={balancesFor(g)[user.id] || 0} spent={groupExpenses(g.id).reduce((s, e) => s + e.amountPaise, 0)} onOpen={() => go("group", g.id)} />)}
              </div>
              {!myGroups.length && <Empty title="No groups yet" body="Your groups will live here." action={<button className="btn-primary" onClick={() => setGroupForm("new")}>Create group</button>} />}
            </div>
          )}

          {view === "group" && group && (
            <GroupDetail group={group} expenses={groupExpenses(group.id)} settlements={groupSettlements(group.id)} balances={balancesFor(group)} userId={user.id}
              onAdd={() => setExpenseFor({ group })} onEditExpense={(e: Expense) => setExpenseFor({ group, editing: e })}
              onSettle={(s: any) => setSettleFor({ group, s })} onEditGroup={() => setGroupForm(group)} memberName={memberName} />
          )}

          {view === "analytics" && <Analytics db={db} myGroups={myGroups} userId={user.id} balancesFor={balancesFor} />}
          {view === "recurring" && <RecurringView myGroups={myGroups} />}
          {view === "personal" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between"><div><h2 className="text-2xl font-black">Personal expenses</h2><p className="text-navy-400 font-medium">Kept separate from group balances.</p></div>
                <button className="btn-primary" onClick={() => setExpenseFor({ group: null, personal: true })}><Plus size={17} /> Add</button></div>
              <section className="card p-6"><h3 className="font-extrabold mb-3">By category</h3><Donut data={categoryTotals(db.expenses.filter(e => !e.groupId && e.createdBy === user.id))} /></section>
              <section className="card p-6">
                {db.expenses.filter(e => !e.groupId && e.createdBy === user.id).map(e => <ExpenseRow key={e.id} e={e} group={null} userId={user.id} onEdit={() => setExpenseFor({ group: null, personal: true, editing: e })} />)}
                {!db.expenses.some(e => !e.groupId && e.createdBy === user.id) && <p className="text-navy-400 font-semibold">No personal expenses yet.</p>}
              </section>
            </div>
          )}
          {view === "receipt" && <ReceiptView myGroups={activeGroups} onDone={(g) => go("group", g)} />}
          {view === "notifications" && <NotificationsView />}
          {view === "profile" && <ProfileView />}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-navy-950 text-white border-t border-white/10 px-2 pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        <div className="grid grid-cols-5">
          {[NAV[0], NAV[1], null, NAV[2], NAV[7]].map((n, i) => n ? (
            <button key={n.id} onClick={() => go(n.id)} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${view === n.id || (view === "group" && n.id === "groups") ? "text-lime2-400" : "text-navy-300"}`} aria-current={view === n.id ? "page" : undefined}><n.icon size={21} />{n.label}</button>
          ) : (
            <button key="add" aria-label="Add expense" onClick={() => activeGroups[0] ? setExpenseFor({ group: group || activeGroups[0] }) : setGroupForm("new")} className="mx-auto -mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-lime2-400 text-navy-950 shadow-glow active:scale-95 transition"><Plus size={26} /></button>
          ))}
        </div>
      </nav>

      {expenseFor && <ExpenseSheet group={expenseFor.group} personal={expenseFor.personal} editing={expenseFor.editing} onClose={() => setExpenseFor(null)} />}
      {settleFor && <SettleSheet group={settleFor.group} suggestion={settleFor.s} onClose={() => setSettleFor(null)} />}
      {groupForm && <GroupForm group={groupForm === "new" ? undefined : groupForm} onClose={() => setGroupForm(null)} onCreated={(id) => go("group", id)} />}
      <Toasts toasts={toasts} />
    </div>
  );
}
function Toasts({ toasts }: { toasts: { id: string; msg: string }[] }) {
  return <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] space-y-2 w-[calc(100%-2rem)] max-w-md" aria-live="polite">
    {toasts.map(t => <p key={t.id} className="animate-toast flex items-center gap-2.5 rounded-2xl bg-navy-950 dark:bg-lime2-400 text-white dark:text-navy-950 px-4 py-3.5 font-semibold text-sm shadow-lift"><BadgeCheck size={18} className="text-lime2-400 dark:text-navy-950 shrink-0" />{t.msg}</p>)}
  </div>;
}
function GroupCard({ g, balance, spent, onOpen }: { g: Group; balance: number; spent: number; onOpen: () => void }) {
  const pct = g.budgetPaise ? Math.min(100, (spent / g.budgetPaise) * 100) : 0;
  return (
    <button onClick={onOpen} className="card p-5 text-left hover:-translate-y-0.5 hover:shadow-lift transition group">
      <div className="flex items-start justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-black text-white" style={{ background: g.color }}>{g.icon}</span>
        {g.archived ? <span className="chip bg-navy-100 dark:bg-white/10 text-navy-500">Archived</span> : <ChevronRight className="text-navy-300 group-hover:translate-x-0.5 transition" />}
      </div>
      <h3 className="font-extrabold text-lg mt-3">{g.name}</h3>
      <p className="text-xs font-bold tracking-wide text-navy-400 uppercase">{GROUP_TYPES.find(t => t.id === g.type)?.label} · {g.members.length} members</p>
      <div className="flex -space-x-2 mt-3">{g.members.slice(0, 5).map(m => <span key={m.id} className="ring-2 ring-white dark:ring-navy-900 rounded-full"><Avatar name={m.name} color={m.color} size={30} /></span>)}</div>
      <p className={`mt-3 font-extrabold ${balance > 0 ? "text-emerald2-600" : balance < 0 ? "text-red-500" : "text-navy-400"}`}>
        {balance > 0 ? `You are owed ${fmtINR(balance)}` : balance < 0 ? `You owe ${fmtINR(-balance)}` : "All settled"}
      </p>
      {g.budgetPaise ? <div className="mt-3"><div className="h-2 rounded-full bg-navy-100 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-emerald2-500 transition-all" style={{ width: `${pct}%` }} /></div>
        <p className="text-xs font-semibold text-navy-400 mt-1.5">{fmtINR(spent)} of {fmtINR(g.budgetPaise)} budget · {fmtINR(Math.max(0, g.budgetPaise - spent))} left</p></div> : null}
    </button>
  );
}
function ExpenseRow({ e, group, userId, onEdit }: { e: Expense; group: Group | null; userId: string; onEdit: () => void }) {
  const payer = e.payerId === userId ? "You" : group?.members.find(m => m.id === e.payerId)?.name || "Member";
  const myShare = splitExpense(e)[userId] || 0;
  return (
    <button onClick={onEdit} className="flex w-full items-center gap-3.5 rounded-2xl px-2 py-3 text-left hover:bg-navy-50 dark:hover:bg-white/5 transition">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald2-500/10 text-emerald2-600"><Receipt size={20} /></span>
      <span className="flex-1 min-w-0"><span className="block font-bold truncate">{e.description}</span>
        <span className="block text-xs font-semibold text-navy-400">{payer} paid · {e.category} · {new Date(e.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{group ? ` · ${group.name}` : ""}{e.receiptName ? " · 📎 receipt" : ""}</span></span>
      <span className="text-right"><span className="block font-black">{fmtINR(e.amountPaise)}</span>
        {e.groupId && <span className={`block text-xs font-bold ${e.payerId === userId ? "text-emerald2-600" : "text-red-500"}`}>{e.payerId === userId ? `you lent ${fmtINR(e.amountPaise - myShare)}` : myShare ? `you owe ${fmtINR(myShare)}` : "not in split"}</span>}</span>
    </button>
  );
}

function GroupDetail({ group, expenses, settlements, balances, userId, onAdd, onEditExpense, onSettle, onEditGroup, memberName }: any) {
  const { setDb, toast, notify } = useStore();
  const [tab, setTab] = useState<"expenses" | "balances" | "activity" | "map" | "members">("expenses"); const [pin, setPin] = useState<any>(null);
  const plan = simplifyDebts(balances);
  const spent = expenses.reduce((s: number, e: Expense) => s + e.amountPaise, 0);
  const contributions = group.members.map((m: Member) => ({ m, paid: expenses.filter((e: Expense) => e.payerId === m.id).reduce((s: number, e: Expense) => s + e.amountPaise, 0) })).sort((a: any, b: any) => b.paid - a.paid);
  const maxPaid = Math.max(1, ...contributions.map((c: any) => c.paid));
  const naivePairs = new Set(expenses.flatMap((e: Expense) => e.participants.filter(id => id !== e.payerId).map(id => [id, e.payerId].sort().join("|")))).size;
  const txSaved = Math.max(0, naivePairs - plan.length);
  const myBal = balances[userId] || 0;
  const exportCsv = () => {
    const rows = [["Description", "Amount (₹)", "Paid by", "Category", "Date", "Split"], ...expenses.map((e: Expense) => [e.description, e.amountPaise / 100, memberName(group, e.payerId), e.category, e.date, e.mode])];
    const blob = new Blob([rows.map((r:any[]) => r.map((x:any) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${group.name.replace(/\s+/g, "-").toLowerCase()}-expenses.csv`; a.click();
    toast("CSV exported.");
  };
  const verify = (s: Settlement) => {
    setDb(d => { const x = d.settlements.find(y => y.id === s.id); if (x) x.status = x.status === "verified" ? "recorded" : "verified"; return d; });
    toast(s.status === "verified" ? "Marked back to recorded." : "Marked verified — payment confirmed by you.");
  };
  return (
    <div className="space-y-6 animate-rise">
      <section className="relative overflow-hidden rounded-[32px] text-white p-6 sm:p-8 shadow-lift" style={{ background: `linear-gradient(135deg,#0a1433 30%,${group.color})` }}>
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="chip bg-white/15 text-white">{group.icon} {GROUP_TYPES.find(t => t.id === group.type)?.label}{group.archived ? " · Archived" : ""}</span>
            <h2 className="text-4xl font-black mt-3">{group.name}</h2>
            <div className="flex -space-x-2 mt-3">{group.members.map((m: Member) => <span key={m.id} className="ring-2 ring-navy-900 rounded-full" title={m.name}><Avatar name={m.name} color={m.color} size={36} /></span>)}</div>
            <p className="text-white/80 font-semibold mt-2 text-sm">{group.members.map((m: Member) => m.id === userId ? "You" : m.name).join(" · ")}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-black tracking-widest text-white/70">TOTAL SPENT</p>
            <p className="text-4xl font-black">{fmtINR(spent)}</p>
            {group.budgetPaise ? <p className="font-semibold text-white/85 text-sm mt-1">{fmtINR(Math.max(0, group.budgetPaise - spent))} of {fmtINR(group.budgetPaise)} budget left</p> : null}
            <div className="mt-4 flex gap-2 justify-end">
              <button className="btn bg-white/15 text-white hover:bg-white/25 !min-h-[44px]" onClick={exportCsv}><Download size={17} /> CSV</button>
              <button className="btn bg-white/15 text-white hover:bg-white/25 !min-h-[44px]" onClick={onEditGroup}><Settings2 size={17} /> Manage</button>
              <button className="btn-lime !min-h-[44px]" onClick={onAdd}><Plus size={17} /> Add expense</button>
            </div>
          </div>
        </div>
        {group.budgetPaise ? <div className="relative mt-6 h-2.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full rounded-full bg-lime2-400 transition-all" style={{ width: `${Math.min(100, (spent / group.budgetPaise) * 100)}%` }} /></div> : null}
      </section>

      
      {group.type === "trip" && (
        <section className="card overflow-hidden animate-rise">
          <div className="relative h-44 sm:h-56" role="img" aria-label="Trip cover illustration">
            <svg viewBox="0 0 800 260" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
              <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc"/><stop offset=".55" stopColor="#bae6fd"/><stop offset="1" stopColor="#fef9c3"/></linearGradient>
              <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2dd4bf"/><stop offset="1" stopColor="#0e7490"/></linearGradient></defs>
              <rect width="800" height="150" fill="url(#sky)"/><circle cx="660" cy="52" r="30" fill="#fde68a"/>
              <ellipse cx="180" cy="52" rx="90" ry="20" fill="#fff" opacity=".9"/><ellipse cx="430" cy="38" rx="70" ry="16" fill="#fff" opacity=".8"/>
              <rect y="138" width="800" height="122" fill="url(#sea)"/>
              <path d="M0 210 Q200 185 420 208 T800 200 V260 H0Z" fill="#fde68a"/>
              <g stroke="#166534" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M96 214 Q90 150 108 108"/><path d="M108 108 Q70 82 38 96 M108 108 Q104 72 76 58 M108 108 Q132 74 164 66 M108 108 Q146 88 176 102"/></g>
              <g stroke="#15803d" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M170 222 Q166 168 182 132"/><path d="M182 132 Q150 112 124 122 M182 132 Q196 104 224 100 M182 132 Q212 118 236 130"/></g>
            </svg>
            <span className="chip absolute left-4 top-4 bg-navy-950/70 text-white backdrop-blur">✈ Trip Mode</span>
          </div>
          <div className="p-6">
            <p className="text-lg font-bold">{myBal < 0 ? <>You owe <span className="text-red-500 font-black">{fmtINR(-myBal)}</span></> : myBal > 0 ? <>You are owed <span className="text-emerald2-600 font-black">{fmtINR(myBal)}</span></> : "All settled on this trip 🎉"}</p>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="rounded-2xl border border-navy-100 dark:border-white/10 p-3.5"><p className="text-xs font-bold text-navy-400">Total Spent</p><p className="font-black text-emerald2-600 mt-1">{fmtINR(spent)}</p></div>
              <div className="rounded-2xl border border-navy-100 dark:border-white/10 p-3.5"><p className="text-xs font-bold text-navy-400">Trip Fund Paid</p><p className="font-black text-emerald2-600 mt-1">{fmtINR(contributions.reduce((s:number,c:any)=>s+c.paid,0))}</p></div>
              <div className="rounded-2xl border border-navy-100 dark:border-white/10 p-3.5"><p className="text-xs font-bold text-navy-400">Budget</p><p className="font-black mt-1">{group.budgetPaise ? fmtINR(group.budgetPaise) : "Not set"}</p></div>
            </div>
            {group.budgetPaise ? <div className="mt-5"><div className="flex justify-between text-sm font-bold"><span>Budget Progress</span><span>{Math.round((spent/group.budgetPaise)*100)}% used</span></div>
              <div className="h-2.5 mt-2 rounded-full bg-navy-100 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-emerald2-500 transition-all" style={{width:Math.min(100,(spent/group.budgetPaise)*100)+"%"}}/></div>
              <div className="flex justify-between text-xs font-semibold text-navy-400 mt-1.5"><span>{fmtINR(spent)} of {fmtINR(group.budgetPaise)} used</span><span>{fmtINR(Math.max(0,group.budgetPaise-spent))} left</span></div></div> : null}
            <p className="font-extrabold mt-6 mb-3">Quick Actions</p>
            <div className="grid grid-cols-4 gap-3 text-center">
              {[{label:"Add Expense",icon:Plus,fn:onAdd},{label:"Add Fund",icon:HandCoins,fn:onAdd},{label:"Settle Up",icon:Scale,fn:()=>setTab("balances")},{label:"Invite",icon:UserPlus,fn:onEditGroup}].map((q:any)=>(
                <button key={q.label} onClick={q.fn} className="group"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald2-500/10 text-emerald2-600 group-hover:bg-emerald2-500 group-hover:text-white transition"><q.icon size={22}/></span><span className="block text-xs font-bold mt-2">{q.label}</span></button>))}
            </div>
          </div>
        </section>
      )}
<div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className="card p-6">
          <h3 className="font-extrabold text-lg flex items-center gap-2"><Scale className="text-emerald2-600" /> Smart balances</h3>
          <p className="text-sm text-navy-400 font-medium">Intelligent debt simplification — fewest payments, exact to the paise.</p>
          <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 rounded-3xl bg-navy-950 text-white p-4 text-center">
            <div><p className="text-2xl font-black">{plan.length}</p><p className="text-[11px] font-black tracking-widest text-navy-300">ACTIVE</p></div>
            <div><p className="text-2xl font-black text-emerald2-400">{settlements.length}</p><p className="text-[11px] font-black tracking-widest text-navy-300">SETTLED</p></div>
            <div><p className="text-2xl font-black text-lime2-400">{txSaved}</p><p className="text-[11px] font-black tracking-widest text-navy-300">TXNS SAVED</p></div>
          </div>
          <div className="mt-4 space-y-2.5">
            {plan.map((s: any, i: number) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 p-3.5">
                <Avatar name={memberName(group, s.fromId)} color={group.members.find((m: Member) => m.id === s.fromId)?.color || "#ccc"} size={38} />
                <p className="flex-1 text-sm font-semibold"><b>{memberName(group, s.fromId)}</b> → <b>{memberName(group, s.toId)}</b></p>
                <span className="font-black">{fmtINR(s.amountPaise)}</span>
                <button className="btn-lime !min-h-[40px] !px-4 text-sm" onClick={() => onSettle(s)}>Settle</button>
              </div>
            ))}
            {!plan.length && <p className="text-center font-bold text-emerald2-600 py-4">All settled in {group.name}. 🎉</p>}
          </div>
          <div className="mt-5 space-y-2">
            {group.members.map((m: Member) => { const b = balances[m.id] || 0; return (
              <div key={m.id} className="flex items-center gap-3 text-sm font-semibold"><Avatar name={m.name} color={m.color} size={30} /><span className="flex-1">{m.id === userId ? "You" : m.name}</span>
                <span className={b > 0 ? "text-emerald2-600 font-extrabold" : b < 0 ? "text-red-500 font-extrabold" : "text-navy-400 font-bold"}>{b > 0 ? `gets back ${fmtINR(b)}` : b < 0 ? `owes ${fmtINR(-b)}` : "settled"}</span></div>); })}
          </div>
        </section>
        <section className="card p-6">
          <h3 className="font-extrabold text-lg flex items-center gap-2"><TrendingUp className="text-emerald2-600" /> Who paid what</h3>
          <div className="mt-4 space-y-3.5">
            {contributions.map(({ m, paid }: any) => (
              <div key={m.id}><div className="flex justify-between text-sm font-bold"><span>{m.id === userId ? "You" : m.name}</span><span>{fmtINR(paid)}</span></div>
                <div className="h-2.5 mt-1.5 rounded-full bg-navy-100 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${(paid / maxPaid) * 100}%`, background: m.color }} /></div></div>
            ))}
          </div>
          <h3 className="font-extrabold mt-6 mb-3">By category</h3>
          <Donut data={categoryTotals(expenses)} />
        </section>
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Group sections">
        {(["expenses", "balances", "map", "members", "activity"] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`btn !min-h-[44px] capitalize ${tab === t ? "bg-navy-950 dark:bg-lime2-400 text-white dark:text-navy-950" : "bg-white dark:bg-white/10 border border-navy-100 dark:border-white/10"}`}>{t === "balances" ? "Settle" : t === "map" ? "Trip Map" : t}</button>
        ))}
      </div>
      {tab === "expenses" && <section className="card p-6">
        {expenses.map((e: Expense) => <ExpenseRow key={e.id} e={e} group={group} userId={userId} onEdit={() => onEditExpense(e)} />)}
        {!expenses.length && <Empty title="No expenses yet" body="Add the first bill and split it in seconds." action={<button className="btn-primary" onClick={onAdd}><Plus size={16} /> Add expense</button>} />}
      </section>}
      {tab === "balances" && <section className="card p-6 space-y-3">
        {settlements.map((s: Settlement) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 p-4">
            <HandCoins className="text-emerald2-600" />
            <p className="flex-1 text-sm font-semibold min-w-[180px]"><b>{memberName(group, s.fromId)}</b> paid <b>{memberName(group, s.toId)}</b> · {s.method}{s.reference ? ` · ${s.reference}` : ""}
              <span className="block text-xs text-navy-400">{new Date(s.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}{s.note ? ` · ${s.note}` : ""}</span></p>
            <span className="font-black">{fmtINR(s.amountPaise)}</span>
            <button onClick={() => verify(s)} title="Toggle verified after checking your bank/UPI app" className={`chip !py-2 !px-3.5 ${s.status === "verified" ? "bg-emerald2-500 text-white" : "bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300"}`}>
              {s.status === "verified" ? <><BadgeCheck size={14} /> Verified</> : <><Clock size={14} /> Recorded</>}</button>
          </div>
        ))}
        {!settlements.length && <p className="text-navy-400 font-semibold text-center py-4">No settlements recorded yet.</p>}
      </section>}
      
      {tab === "map" && <section className="card overflow-hidden">
        <div className="relative">
          <svg viewBox="0 0 800 420" className="w-full" role="img" aria-label="Trip map with expense pins">
            <rect width="800" height="420" fill="#dbeafe"/>
            <path d="M0 0H520Q470 120 540 210Q610 300 520 420H0Z" fill="#dcfce7"/>
            <path d="M120 420Q220 300 180 190Q150 100 260 0" stroke="#fff" strokeWidth="16" fill="none" opacity=".8"/>
            <path d="M0 300Q260 260 520 330" stroke="#fde68a" strokeWidth="10" fill="none"/>
            <path d="M540 210Q660 240 800 200V420H520Q610 300 540 210Z" fill="#7dd3fc" opacity=".7"/>
            <text x="90" y="80" fontSize="17" fontWeight="700" fill="#166534">North Goa</text>
            <text x="600" y="360" fontSize="17" fontWeight="700" fill="#0369a1">Arabian Sea</text>
            <text x="300" y="390" fontSize="15" fontWeight="600" fill="#64748b">Expense pins · tap a pin</text>
          </svg>
          {expenses.map((e: Expense, i: number) => { const x = 12 + ((i * 37) % 62); const y = 14 + ((i * 29) % 62); return (
            <button key={e.id} onClick={() => setPin(e)} aria-label={`Pin: ${e.description}`} className="absolute -translate-x-1/2 -translate-y-full text-2xl drop-shadow hover:scale-125 transition" style={{ left: x + "%", top: y + "%" }}>{pin?.id === e.id ? "📍" : i % 3 === 0 ? "🟢" : i % 3 === 1 ? "🔴" : "🔵"}</button>); })}
          {!expenses.length && <p className="absolute inset-0 flex items-center justify-center font-bold text-navy-500">Add expenses to see them on the trip map.</p>}
        </div>
        {pin && <div className="flex items-center gap-4 p-5 animate-rise">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald2-500/10 text-emerald2-600"><Receipt size={26}/></span>
          <div className="flex-1 min-w-0"><p className="font-extrabold truncate">{pin.description}</p>
            <p className="text-sm text-navy-400 font-semibold">{memberName(group, pin.payerId)} · {pin.date} · {pin.category}</p>
            <p className="font-black text-lg">{fmtINR(pin.amountPaise)}</p></div>
          <button className="btn-ghost" onClick={() => onEditExpense(pin)}>Open</button>
        </div>}
      </section>}
      {tab === "members" && <section className="card p-6 space-y-3">
        {group.members.map((m: Member) => { const b = balances[m.id] || 0; return (
          <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 p-4">
            <Avatar name={m.name} color={m.color} size={44} />
            <p className="flex-1 font-bold">{m.id === userId ? "You" : m.name}<span className="block text-xs text-navy-400 capitalize">{m.role}</span></p>
            <span className={b > 0 ? "text-emerald2-600 font-extrabold" : b < 0 ? "text-red-500 font-extrabold" : "text-navy-400 font-bold"}>{b > 0 ? `gets ${fmtINR(b)}` : b < 0 ? `owes ${fmtINR(-b)}` : "settled"}</span>
          </div>); })}
        <button className="btn-ghost w-full" onClick={onEditGroup}><UserPlus size={17}/> Invite / manage members</button>
      </section>}
{tab === "activity" && <section className="card p-6">
        <ul className="space-y-3">{group.activity.map((a: any) => <li key={a.id} className="flex gap-3 text-sm font-semibold"><span className="mt-1.5 h-2 w-2 rounded-full bg-emerald2-500 shrink-0" />{a.text}<span className="ml-auto text-navy-400 text-xs">{a.date}</span></li>)}
          {!group.activity.length && <li className="text-navy-400">No activity yet.</li>}</ul>
      </section>}
    </div>
  );
}

function GroupForm({ group, onClose, onCreated }: { group?: Group; onClose: () => void; onCreated: (id: string) => void }) {
  const { db, setDb, user, toast, notify } = useStore();
  const [name, setName] = useState(group?.name || "");
  const [type, setType] = useState(group?.type || "trip");
  const [budget, setBudget] = useState(group?.budgetPaise ? String(group.budgetPaise / 100) : "");
  const [members, setMembers] = useState<Member[]>(group?.members || [{ id: user!.id, name: user!.name, role: "admin", color: user!.color }]);
  const [newName, setNewName] = useState(""); const [inviteEmail, setInviteEmail] = useState(""); const [error, setError] = useState("");
  const isAdmin = !group || group.members.find(m => m.id === user!.id)?.role === "admin";
  const addMember = () => {
    if (!newName.trim()) return;
    setMembers(ms => [...ms, { id: uid(), name: newName.trim(), role: "member", color: colorFor(ms.length + 2) }]);
    setNewName("");
  };
  const save = () => {
    if (!name.trim()) return setError("Give the group a name.");
    if (members.length < 2) return setError("Add at least one more member.");
    const icon = GROUP_TYPES.find(t => t.id === type)?.icon || "◆";
    if (group) {
      setDb(d => { const g = d.groups.find(x => x.id === group.id); if (g) { g.name = name.trim(); g.type = type; g.icon = icon; g.members = members; g.budgetPaise = budget ? toPaise(budget) : undefined; g.activity.unshift({ id: uid(), text: `${user!.name} updated group details`, date: today() }); } return d; });
      toast("Group updated."); onClose();
    } else {
      const g: Group = { id: uid(), name: name.trim(), type, icon, color: colorFor(db.groups.length + 1), members, archived: false, budgetPaise: budget ? toPaise(budget) : undefined, createdBy: user!.id, activity: [{ id: uid(), text: `${user!.name} created the group`, date: today() }] };
      setDb(d => { d.groups.unshift(g); return d; });
      notify("invite", "Group created", `${g.name} · ${members.length} members`);
      toast(`${g.name} created. Add your first expense.`);
      onCreated(g.id); onClose();
    }
  };
  const archive = () => { if (!group) return; setDb(d => { const g = d.groups.find(x => x.id === group.id); if (g) g.archived = !g.archived; return d; }); toast(group.archived ? "Group unarchived." : "Group archived."); onClose(); };
  const invite = () => {
    if (!/^\S+@\S+\.\S+$/.test(inviteEmail)) return setError("Enter a valid invite email.");
    notify("invite", "Invitation recorded", `${inviteEmail} invited to ${name || "group"} — email sends once Supabase is connected (demo mode).`);
    toast("Invite recorded. In demo mode no email is sent — connect Supabase to send real invites.");
    setInviteEmail("");
  };
  return (
    <Modal title={group ? "Manage group" : "Create group"} onClose={onClose}>
      <div className="space-y-4">
        <div><label className="label" htmlFor="gname">Group name</label><input id="gname" className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Goa Trip" autoFocus /></div>
        <div><span className="label">Type</span><div className="flex flex-wrap gap-2">
          {GROUP_TYPES.map(t => <button key={t.id} onClick={() => setType(t.id)} className={`chip !px-4 !py-2.5 !text-[13px] ${type === t.id ? "bg-navy-950 dark:bg-lime2-400 text-white dark:text-navy-950" : "bg-navy-50 dark:bg-white/10"}`}>{t.icon} {t.label}</button>)}
        </div></div>
        <div><label className="label" htmlFor="budget">Trip / group budget ₹ (optional)</label><input id="budget" inputMode="decimal" className="input" value={budget} onChange={e => setBudget(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="e.g. 60000" /></div>
        <div><span className="label">Members</span>
          <ul className="space-y-2">{members.map(m => (
            <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 px-3.5 py-2.5">
              <Avatar name={m.name} color={m.color} size={34} /><span className="flex-1 font-bold text-sm">{m.name}{m.id === user!.id ? " (You)" : ""}</span>
              <span className="chip bg-white dark:bg-white/10 text-navy-500 dark:text-navy-200">{m.role}</span>
              {isAdmin && m.id !== user!.id && <button className="text-red-500 p-1.5" aria-label={`Remove ${m.name}`} onClick={() => { if (confirm(`Remove ${m.name}? Their past expenses stay in history.`)) setMembers(ms => ms.filter(x => x.id !== m.id)); }}><Trash2 size={17} /></button>}
            </li>))}</ul>
          <div className="flex gap-2 mt-3"><input className="input flex-1" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Add member by name" aria-label="New member name" onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addMember())} />
            <button className="btn-ghost" onClick={addMember}><UserPlus size={17} /> Add</button></div>
          <div className="flex gap-2 mt-2"><input className="input flex-1" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Invite by email" aria-label="Invite email" />
            <button className="btn-ghost" onClick={invite}><Send size={16} /> Invite</button></div>
        </div>
        {error && <p role="alert" className="rounded-2xl bg-red-50 text-red-700 px-4 py-3 text-sm font-semibold">{error}</p>}
        <button className="btn-primary w-full !min-h-[54px]" onClick={save}>{group ? "Save changes" : "Create group"}</button>
        {group && isAdmin && <button className="btn-ghost w-full" onClick={archive}><Archive size={17} /> {group.archived ? "Unarchive group" : "Archive group"}</button>}
      </div>
    </Modal>
  );
}

function Analytics({ db, myGroups, userId, balancesFor }: any) {
  const shared = db.expenses.filter((e: any) => e.groupId && myGroups.some((g: Group) => g.id === e.groupId));
  const outstanding = myGroups.filter((g: Group) => !g.archived).map((g: Group) => ({ g, b: balancesFor(g)[userId] || 0 })).filter((x: any) => x.b !== 0);
  const byGroup = myGroups.map((g: Group) => ({ label: g.name.slice(0, 9), totalPaise: shared.filter((e: any) => e.groupId === g.id).reduce((s: number, e: any) => s + e.amountPaise, 0) }));
  const cats = categoryTotals(shared); const total = shared.reduce((s: number, e: any) => s + e.amountPaise, 0);
  const months = monthlyTotals(shared, 6); const maxM = Math.max(1, ...months.map(m => m.totalPaise));
  const pts = months.map((m, i) => `${40 + i * 104},${170 - (m.totalPaise / maxM) * 130}`).join(" ");
  const payers: Record<string, { name: string; color: string; total: number; count: number }> = {};
  for (const e of shared) { const g = myGroups.find((x: Group) => x.id === e.groupId); const m = g?.members.find((x: Member) => x.id === e.payerId);
    const key = e.payerId; payers[key] = payers[key] || { name: e.payerId === userId ? "You" : m?.name || "Member", color: m?.color || "#10b981", total: 0, count: 0 };
    payers[key].total += e.amountPaise; payers[key].count++; }
  const recipients = Object.values(payers).sort((x, y) => y.total - x.total).slice(0, 5);
  const ringColors = ["#10b981", "#3756b8", "#a3e635", "#f59e0b"];
  return (
    <div className="space-y-6 animate-rise">
      <section className="relative overflow-hidden rounded-[32px] bg-navy-950 text-white p-6 sm:p-8 shadow-lift">
        <div aria-hidden className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald2-500/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-black tracking-[.2em] text-lime2-400">SPENDING ANALYTICS</p>
            <p className="text-5xl font-black tracking-tight mt-2">{fmtINR(total)}</p>
            <p className="text-navy-200 font-medium mt-1">Total shared expenses · {shared.length} bills tracked</p></div>
          <div className="flex gap-2">{["1M", "3M", "6M", "1Y"].map((r, i) => <span key={r} className={`chip !px-4 !py-2 ${i === 2 ? "bg-lime2-400 text-navy-950" : "bg-white/10 text-navy-100"}`}>{r}</span>)}</div>
        </div>
        <svg viewBox="0 0 600 200" className="relative mt-6 w-full" role="img" aria-label="Spending trend line, last 6 months">
          {[40, 90, 140].map(y => <line key={y} x1="30" x2="580" y1={y} y2={y} stroke="#ffffff" strokeOpacity=".08" />)}
          <polyline points={`40,185 ${pts} 560,185`} fill="#10b981" fillOpacity=".18" stroke="none" />
          <polyline points={pts} fill="none" stroke="#a3e635" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {months.map((m, i) => <g key={m.key}><circle cx={40 + i * 104} cy={170 - (m.totalPaise / maxM) * 130} r="6" fill="#0a1433" stroke="#a3e635" strokeWidth="3" />
            <text x={40 + i * 104} y={196} textAnchor="middle" fontSize="12" fontWeight="700" fill="#b8c7f5">{m.label}</text>
            <text x={40 + i * 104} y={158 - (m.totalPaise / maxM) * 130} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">{fmtINR(m.totalPaise)}</text></g>)}
        </svg>
      </section>
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className="card p-6"><h3 className="font-extrabold mb-4">Spending by category</h3><Donut data={cats} /></section>
        <section className="card p-6"><h3 className="font-extrabold mb-4">Category share</h3>
          <div className="grid grid-cols-2 gap-4">
            {cats.slice(0, 4).map((c, i) => { const pct = total ? Math.round((c.totalPaise / total) * 100) : 0; const R = 34, C = 2 * Math.PI * R; return (
              <div key={c.category} className="flex items-center gap-3">
                <svg width="84" height="84" viewBox="0 0 84 84" className="-rotate-90 shrink-0" role="img" aria-label={`${c.category} ${pct}%`}>
                  <circle cx="42" cy="42" r={R} fill="none" stroke="#e6ebf7" strokeWidth="10" />
                  <circle cx="42" cy="42" r={R} fill="none" stroke={ringColors[i]} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} />
                </svg>
                <div className="-ml-[68px] w-[52px] text-center font-black">{pct}%</div>
                <div className="ml-3"><p className="font-extrabold text-sm">{c.category}</p><p className="text-sm font-bold text-navy-400">{fmtINR(c.totalPaise)}</p></div>
              </div>); })}
            {!cats.length && <p className="text-navy-400 font-semibold">No spending yet.</p>}
          </div>
        </section>
        <section className="card p-6"><h3 className="font-extrabold mb-3">Top payers</h3>
          {recipients.map(r => <div key={r.name} className="flex items-center gap-3 py-2.5"><Avatar name={r.name} color={r.color} size={40} />
            <p className="flex-1 font-bold">{r.name}<span className="block text-xs text-navy-400 font-semibold">{r.count} bills paid</span></p>
            <span className="font-black">{fmtINR(r.total)}</span></div>)}
          {!recipients.length && <p className="text-navy-400 font-semibold">No payments yet.</p>}
        </section>
        <section className="card p-6"><h3 className="font-extrabold mb-4">Spending by group</h3><Bars data={byGroup} color="#3756b8" />
          <h3 className="font-extrabold mt-6 mb-2">Outstanding</h3>
          {outstanding.map(({ g, b }: any) => <div key={g.id} className="flex items-center gap-3 py-2 font-semibold text-sm"><span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: g.color }}>{g.icon}</span><span className="flex-1">{g.name}</span>
            <span className={b > 0 ? "text-emerald2-600 font-extrabold" : "text-red-500 font-extrabold"}>{b > 0 ? `+${fmtINR(b)}` : `−${fmtINR(-b)}`}</span></div>)}
          {!outstanding.length && <p className="text-navy-400 font-semibold">No outstanding balances.</p>}
        </section>
      </div>
    </div>
  );
}

function RecurringView({ myGroups }: { myGroups: Group[] }) {
  const { db, setDb, user, toast, notify } = useStore();
  const [desc, setDesc] = useState(""); const [amount, setAmount] = useState(""); const [freq, setFreq] = useState<any>("monthly");
  const [groupId, setGroupId] = useState(""); const [nextDate, setNextDate] = useState(today()); const [error, setError] = useState("");
  const mine = db.recurring.filter(r => !r.groupId || myGroups.some(g => g.id === r.groupId));
  const add = () => {
    if (!desc.trim() || !(toPaise(amount) > 0)) return setError("Add a name and an amount greater than ₹0.");
    const g = myGroups.find(x => x.id === groupId);
    setDb(d => { d.recurring.unshift({ id: uid(), groupId: groupId || null, description: desc.trim(), amountPaise: toPaise(amount), payerId: user!.id, participants: g ? g.members.map(m => m.id) : [user!.id], category: "Other", frequency: freq, nextDate }); return d; });
    notify("recurring", "Recurring expense set", `${desc} · ${fmtINR(toPaise(amount))} · ${freq}`);
    toast("Recurring expense saved."); setDesc(""); setAmount(""); setError("");
  };
  const postNow = (r: any) => {
    setDb(d => { d.expenses.unshift({ id: uid(), groupId: r.groupId, description: r.description, amountPaise: r.amountPaise, payerId: r.payerId, participants: r.participants, mode: "equal", values: {}, category: r.category, date: today(), createdBy: user!.id }); return d; });
    toast(`Posted “${r.description}” as today's expense.`);
  };
  return (
    <div className="space-y-6 animate-rise">
      <section className="relative overflow-hidden rounded-[32px] bg-navy-950 text-white p-6 sm:p-8 shadow-lift">
        <div aria-hidden className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald2-500/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-black tracking-[.2em] text-lime2-400">RECURRING BILLS</p>
            <p className="text-5xl font-black tracking-tight mt-2">{fmtINR(mine.reduce((s,r)=>s+r.amountPaise,0))}<span className="text-lg text-navy-300 font-bold"> / cycle</span></p>
            <p className="text-navy-200 font-medium mt-1">{mine.length} active bills · rent, subscriptions, household</p></div>
          <span className="chip bg-white/10 text-white !px-4 !py-2">{new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</span>
        </div>
        <div className="relative mt-6"><p className="text-xs font-black tracking-widest text-navy-300 mb-2">BILL HISTORY</p>
          <Bars data={monthlyTotals(db.expenses.filter(e=>mine.some(r=>r.description===e.description)),6)} color="#a3e635" /></div>
      </section>
      <section className="card p-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input className="input lg:col-span-2" value={desc} onChange={e => setDesc(e.target.value)} placeholder="e.g. House rent" aria-label="Description" />
          <input className="input" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="₹ amount" aria-label="Amount" />
          <select className="input" value={freq} onChange={e => setFreq(e.target.value)} aria-label="Frequency">{["weekly", "monthly", "yearly"].map(f => <option key={f} value={f}>{f}</option>)}</select>
          <select className="input" value={groupId} onChange={e => setGroupId(e.target.value)} aria-label="Group"><option value="">Personal</option>{myGroups.filter(g => !g.archived).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <input type="date" className="input" value={nextDate} onChange={e => setNextDate(e.target.value)} aria-label="Next occurrence" />
          <button className="btn-primary sm:col-span-2 lg:col-span-4" onClick={add}><Plus size={17} /> Add recurring</button>
        </div>
        {error && <p role="alert" className="mt-3 text-red-600 font-semibold text-sm">{error}</p>}
      </section>
      <section className="card p-6 space-y-3">
        {mine.map(r => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-navy-50 dark:bg-white/5 p-4">
            <Repeat className="text-emerald2-600" />
            <p className="flex-1 font-bold min-w-[160px]">{r.description}<span className="block text-xs text-navy-400 font-semibold capitalize">{r.frequency} · {r.groupId ? myGroups.find(g => g.id === r.groupId)?.name : "Personal"}</span>
            <span className={`chip mt-1 ${new Date(r.nextDate) < new Date(today()) ? "bg-red-100 text-red-600" : "bg-emerald2-500/10 text-emerald2-600"}`}>{new Date(r.nextDate) < new Date(today()) ? "Overdue · " : "Due "}{new Date(r.nextDate+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span></p>
            <span className="font-black">{fmtINR(r.amountPaise)}</span>
            <button className="btn-ghost !min-h-[40px] text-sm" onClick={() => postNow(r)}>Post now</button>
            <button className="btn-danger !min-h-[40px] !px-3" aria-label={`Delete ${r.description}`} onClick={() => { setDb(d => { d.recurring = d.recurring.filter(x => x.id !== r.id); return d; }); toast("Recurring deleted."); }}><Trash2 size={16} /></button>
          </div>
        ))}
        {!mine.length && <p className="text-navy-400 font-semibold text-center py-3">No recurring expenses yet.</p>}
      </section>
      <section className="card p-6">
        <h3 className="font-extrabold mb-2">Paid bills</h3>
        {db.expenses.filter(e=>mine.some(r=>r.description===e.description)).slice(0,6).map(e=>(
          <div key={e.id} className="flex items-center gap-3 py-2.5 font-semibold text-sm"><BadgeCheck className="text-emerald2-600 shrink-0"/>
            <span className="flex-1">{e.description}<span className="block text-xs text-navy-400">{e.date} · paid</span></span>
            <span className="font-black">{fmtINR(e.amountPaise)}</span></div>))}
        {!db.expenses.some(e=>mine.some(r=>r.description===e.description)) && <p className="text-navy-400 font-semibold text-sm">Use “Post now” on a bill and it will appear here as paid.</p>}
      </section>
    </div>
  );
}

function ReceiptView({ myGroups, onDone }: { myGroups: Group[]; onDone: (gid: string) => void }) {
  const { setDb, user, toast, notify } = useStore();
  const [img, setImg] = useState(""); const [fileName, setFileName] = useState("");
  const [merchant, setMerchant] = useState(""); const [groupId, setGroupId] = useState(myGroups[0]?.id || "");
  const [items, setItems] = useState<{ id: string; name: string; amount: string; assignees: string[] }[]>([{ id: uid(), name: "", amount: "", assignees: [] }]);
  const [reviewed, setReviewed] = useState(false); const [error, setError] = useState("");
  const [step, setStep] = useState<"scan" | "review">("scan"); const [rDate, setRDate] = useState(today()); const [payment, setPayment] = useState("UPI"); const [rCategory, setRCategory] = useState("Food");
  const group = myGroups.find(g => g.id === groupId);
  const totalPaise = items.reduce((s, i) => s + toPaise(i.amount), 0);
  const onFile = (f: File | undefined) => { if (!f) return; setFileName(f.name); const r = new FileReader(); r.onload = () => { setImg(String(r.result)); setStep("review"); }; r.readAsDataURL(f); };
  const save = () => {
    if (!group) return setError("Create a group first, then scan receipts into it.");
    if (!merchant.trim()) return setError("Enter the merchant / bill name after reviewing the receipt.");
    if (!items.some(i => i.name.trim() && toPaise(i.amount) > 0 && i.assignees.length)) return setError("Add at least one item with an amount and assign it to someone.");
    if (!reviewed) return setError("Tick the review box — OCR/manual entries are never saved as confirmed without your review.");
    const values: Record<string, number> = {};
    for (const item of items) { const share = splitExpense({ amountPaise: toPaise(item.amount), participants: item.assignees, mode: "equal" }); for (const [id, p] of Object.entries(share)) values[id] = (values[id] || 0) + p / 100; }
    const participants = Object.keys(values);
    const exp: Expense = { id: uid(), groupId: group.id, description: merchant.trim(), amountPaise: totalPaise, payerId: user!.id, participants, mode: "exact", values, category: rCategory, date: rDate, receiptName: fileName || undefined, createdBy: user!.id };
    const problems = validateSplit(exp);
    if (problems.length) return setError(problems[0]);
    setDb(d => { d.expenses.unshift(exp); const g = d.groups.find(x => x.id === group.id); if (g) g.activity.unshift({ id: uid(), text: `${user!.name} added receipt “${exp.description}” · ${fmtINR(totalPaise)}`, date: today() }); return d; });
    notify("expense", "Receipt expense added", `${exp.description} · ${fmtINR(totalPaise)} in ${group.name}`);
    toast("Receipt split saved — item-wise, exact to the paise.");
    onDone(group.id);
  };
  return (
    <div className="space-y-6 animate-rise">
      <div><h2 className="text-2xl font-black">Receipt scanner</h2><p className="text-navy-400 font-medium">Upload, review every line, assign items — then save.</p></div>
      <p className="rounded-3xl bg-amber-50 dark:bg-amber-400/10 text-amber-800 dark:text-amber-200 px-5 py-4 font-semibold text-sm flex gap-2.5"><CircleAlert className="shrink-0" />Honest note: no OCR backend is connected yet, so extraction is manual review here. Nothing is saved as a confirmed expense until you review and tick the box. Connect an OCR API (e.g. Google Vision) to auto-fill these fields.</p>
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className="card p-6">
          <div className="relative overflow-hidden rounded-[28px] bg-navy-950 text-white">
            <div className="flex items-center justify-between px-5 py-3.5 text-xs font-bold"><span>● Smart Scan</span><span className="chip bg-white/10 text-white">Receipt</span></div>
            <label className="relative block cursor-pointer px-6 pb-4" aria-label="Scan or upload receipt">
              <span className="relative block min-h-[300px] overflow-hidden rounded-2xl bg-gradient-to-b from-white/15 to-white/5">
                {img ? <img src={img} alt="Uploaded receipt preview" className="absolute inset-0 h-full w-full object-contain bg-white" /> : (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
                    <Receipt size={52} className="text-white/70" />
                    <span className="font-black tracking-widest text-white/90">CASH RECEIPT</span>
                    <span className="text-xs text-white/60 font-semibold">Align the receipt inside the frame</span>
                    <span className="mt-2 w-40 space-y-1.5">{[90,70,82,55].map((w,i)=><span key={i} className="block h-1.5 rounded bg-white/25" style={{width:w+"%"}} />)}</span>
                  </span>)}
                <span aria-hidden className="absolute left-3 top-3 h-8 w-8 border-l-4 border-t-4 border-lime2-400 rounded-tl-xl" />
                <span aria-hidden className="absolute right-3 top-3 h-8 w-8 border-r-4 border-t-4 border-lime2-400 rounded-tr-xl" />
                <span aria-hidden className="absolute bottom-3 left-3 h-8 w-8 border-b-4 border-l-4 border-lime2-400 rounded-bl-xl" />
                <span aria-hidden className="absolute bottom-3 right-3 h-8 w-8 border-b-4 border-r-4 border-lime2-400 rounded-br-xl" />
                {!img && <span aria-hidden className="animate-scanline absolute left-4 right-4 h-0.5 bg-emerald2-400 shadow-glow" />}
              </span>
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => onFile(e.target.files?.[0])} aria-label="Scan or upload receipt image" />
            </label>
            <div className="flex items-center justify-between px-6 pb-5">
              <span className="text-xs font-semibold text-navy-200">Snap or upload a receipt<br/>to auto-track expenses</span>
              <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-emerald2-500 shadow-glow" />
              <span className="chip bg-white/10 text-white">{step === "scan" ? "1 · Scan" : "2 · Review"}</span>
            </div>
          </div>
          {fileName && <p className="text-sm font-semibold text-navy-400 mt-3">📎 {fileName}</p>}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div><label className="label" htmlFor="merchant">Merchant / bill</label><input id="merchant" className="input" value={merchant} onChange={e => setMerchant(e.target.value)} placeholder="e.g. Beach Shack" /></div>
            <div><label className="label" htmlFor="rgroup">Group</label><select id="rgroup" className="input" value={groupId} onChange={e => setGroupId(e.target.value)}>{myGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
          </div>
        </section>
        <section className="card p-6">
          <div className="rounded-[24px] bg-navy-50 dark:bg-white/5 p-5 text-center mb-5">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white dark:bg-white/10 shadow-soft text-emerald2-600"><Receipt size={26} /></span>
            <p className="font-bold mt-3">{merchant || "Review Receipt Details"}</p>
            <p className="text-4xl font-black mt-1">{fmtINR(totalPaise)}</p>
            <p className="text-xs font-semibold text-navy-400 mt-1">Review every field — make changes if needed. Nothing is auto-confirmed.</p>
          </div>
          <dl className="space-y-3 mb-5 text-sm">
            <div className="flex items-center justify-between gap-3"><dt className="font-bold text-navy-400">Merchant</dt><dd className="font-extrabold">{merchant || "—"}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="font-bold text-navy-400">Date</dt><dd><input type="date" aria-label="Receipt date" value={rDate} onChange={e=>setRDate(e.target.value)} className="input !min-h-[40px] !w-44 text-right font-bold" /></dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="font-bold text-navy-400">Total</dt><dd className="font-extrabold">{fmtINR(totalPaise)}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="font-bold text-navy-400">Payment Method</dt><dd><select aria-label="Payment method" value={payment} onChange={e=>setPayment(e.target.value)} className="input !min-h-[40px] !w-44 font-bold">{["UPI","Cash","Card","Bank transfer"].map(m=><option key={m}>{m}</option>)}</select></dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="font-bold text-navy-400">Category</dt><dd><select aria-label="Receipt category" value={rCategory} onChange={e=>setRCategory(e.target.value)} className="input !min-h-[40px] !w-44 font-bold">{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></dd></div>
          </dl>
          <h3 className="font-extrabold">Line items</h3>
          <div className="space-y-4 mt-4">
            {items.map(item => (
              <div key={item.id} className="rounded-3xl bg-navy-50 dark:bg-white/5 p-4">
                <div className="flex gap-2">
                  <input className="input flex-1" value={item.name} placeholder="Item, e.g. Butter chicken" aria-label="Item name" onChange={e => setItems(xs => xs.map(x => x.id === item.id ? { ...x, name: e.target.value } : x))} />
                  <input className="input !w-28" inputMode="decimal" value={item.amount} placeholder="₹" aria-label="Item amount" onChange={e => setItems(xs => xs.map(x => x.id === item.id ? { ...x, amount: e.target.value.replace(/[^0-9.]/g, "") } : x))} />
                  <button className="btn-danger !px-3" aria-label="Remove item" onClick={() => setItems(xs => xs.filter(x => x.id !== item.id))}><Trash2 size={16} /></button>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {group?.members.map(m => { const on = item.assignees.includes(m.id); return (
                    <button key={m.id} aria-pressed={on} onClick={() => setItems(xs => xs.map(x => x.id === item.id ? { ...x, assignees: on ? x.assignees.filter(a => a !== m.id) : [...x.assignees, m.id] } : x))}
                      className={`chip !px-3.5 !py-2 ${on ? "bg-emerald2-500 text-white" : "bg-white dark:bg-white/10 text-navy-500 dark:text-navy-200"}`}>{on && <Check size={13} />}{m.id === user!.id ? "You" : m.name}</button>); })}
                </div>
              </div>
            ))}
          </div>
          <button className="btn-ghost w-full mt-4" onClick={() => setItems(xs => [...xs, { id: uid(), name: "", amount: "", assignees: [] }])}><Plus size={16} /> Add item</button>
          <div className="mt-5 rounded-[22px] border border-emerald2-500/60 bg-emerald2-500/10 p-4 text-center">
            <p className="font-bold text-emerald2-700 dark:text-emerald2-400">{totalPaise ? "Ready after review." : "Add items to see the total."}</p>
            <p className="text-xl font-black">Receipt total {fmtINR(totalPaise)}</p>
          </div>
          <label className="flex items-start gap-3 mt-4 font-semibold text-sm cursor-pointer">
            <input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} className="mt-0.5 h-5 w-5 accent-emerald-600" />
            I reviewed the merchant, items, amounts and assignments against the receipt.
          </label>
          {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 text-red-700 px-4 py-3 text-sm font-semibold">{error}</p>}
          <button className="btn-lime w-full mt-4 !min-h-[54px]" onClick={save}><Send size={18} /> Save Receipt · {fmtINR(totalPaise)}</button>
        </section>
      </div>
    </div>
  );
}

function NotificationsView() {
  const { db, setDb, user } = useStore();
  const mine = db.notifications.filter(n => n.userId === user!.id);
  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-center justify-between"><div><h2 className="text-2xl font-black">Notifications</h2><p className="text-navy-400 font-medium">Invites, expenses, settlements and reminders.</p></div>
        <button className="btn-ghost" onClick={() => setDb(d => { d.notifications.forEach(n => { if (n.userId === user!.id) n.read = true; }); return d; })}>Mark all read</button></div>
      <section className="card p-4 sm:p-6 space-y-2">
        {mine.map(n => (
          <button key={n.id} onClick={() => setDb(d => { const x = d.notifications.find(y => y.id === n.id); if (x) x.read = true; return d; })}
            className={`flex w-full items-start gap-3.5 rounded-2xl p-4 text-left transition ${n.read ? "opacity-60" : "bg-emerald2-500/[.07]"}`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-950 dark:bg-lime2-400 text-lime2-400 dark:text-navy-950"><Bell size={18} /></span>
            <span className="flex-1"><span className="block font-bold">{n.title}</span><span className="block text-sm text-navy-400 font-medium">{n.body}</span></span>
            <span className="text-xs font-bold text-navy-300">{n.date}</span>
            {!n.read && <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-emerald2-500 shrink-0" aria-label="Unread" />}
          </button>
        ))}
        {!mine.length && <p className="text-navy-400 font-semibold text-center py-6">No notifications yet.</p>}
      </section>
    </div>
  );
}

function ProfileView() {
  const { db, setDb, user, toast } = useStore();
  const [name, setName] = useState(user!.name);
  const save = () => { if (!name.trim()) return; setDb(d => { const u = d.users.find(x => x.id === user!.id); if (u) u.name = name.trim(); d.groups.forEach(g => g.members.forEach(m => { if (m.id === user!.id) m.name = name.trim(); })); return d; }); toast("Profile saved."); };
  return (
    <div className="space-y-6 animate-rise max-w-2xl">
      <div><h2 className="text-2xl font-black">Profile & settings</h2><p className="text-navy-400 font-medium">{user!.email}{user!.demo ? " · demo account, fictional data" : ""}</p></div>
      <section className="card p-6">
        <div className="flex items-center gap-4"><Avatar name={user!.name} color={user!.color} size={64} />
          <div className="flex-1"><label className="label" htmlFor="pname">Display name</label><input id="pname" className="input" value={name} onChange={e => setName(e.target.value)} /></div></div>
        <button className="btn-primary mt-5" onClick={save}>Save profile</button>
      </section>
      <section className="card p-6 space-y-4">
        <h3 className="font-extrabold">Preferences</h3>
        <label className="flex items-center justify-between gap-4 font-semibold">Dark mode
          <button role="switch" aria-checked={user!.dark} onClick={() => setDb(d => { const u = d.users.find(x => x.id === user!.id); if (u) u.dark = !u.dark; return d; })}
            className={`h-8 w-14 rounded-full p-1 transition ${user!.dark ? "bg-lime2-400" : "bg-navy-200 dark:bg-white/15"}`}><span className={`block h-6 w-6 rounded-full bg-white shadow transition ${user!.dark ? "translate-x-6" : ""}`} /></button></label>
        <p className="text-sm text-navy-400 font-medium">Currency: Indian Rupee (₹) · Money stored in paise for exact splits.</p>
        <p className="text-sm text-navy-400 font-medium">Backend: {backendMode === "supabase" ? "Supabase connected." : "Local demo adapter — add Supabase keys in .env.local and run supabase/schema.sql for real accounts, invites and sync."}</p>
      </section>
      <button className="btn-danger w-full !min-h-[52px]" onClick={() => { setDb(d => { d.sessionUserId = null; return d; }); toast("Logged out."); }}><LogOut size={18} /> Log out</button>
    </div>
  );
}
