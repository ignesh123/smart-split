# SMART SPLIT — Premium Expense Sharing Platform

**Split smarter. Settle simpler.**

Smart Split is a collaborative expense platform for friends, roommates, families, students and travel groups. Create groups, add expenses, split five ways, track balances to the paise, simplify debts, settle via UPI, scan receipts, run trip budgets and see where shared money goes.

Built by **Ignesh Sri Vacchav** — B.Tech CSE (AI), SRM Ramapuram, Chennai.

## Demo screenshots

Labelled demo screens based on the actual UI/design (fictional data):

| Dashboard | Split Bill | Trip Mode |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.svg) | ![Split Bill](docs/screenshots/split-bill.svg) | ![Trip Mode](docs/screenshots/trip-mode.svg) |

| Analytics | Receipt Scan | Settle · UPI |
|---|---|---|
| ![Analytics](docs/screenshots/analytics.svg) | ![Receipt Scan](docs/screenshots/receipt-scan.svg) | ![Settle UPI](docs/screenshots/settle-upi.svg) |

## Try it

```bash
npm install
npm run dev        # http://localhost:5173
```

One-tap labelled demo on the login screen (Goa Trip, Flatmates, Family — fictional data), or log in manually: `demo@smartsplit.in` / `demo1234`. New registered accounts start empty.

## Features

- **Authentication** — register, login, password-recovery flow, profiles, preferences (dark mode). Local demo adapter until Supabase keys are connected; no fake emails.
- **Dashboard** — net balance, owed vs receivable, active groups, pending settlements, recent expenses, 6-month spending chart, quick-add.
- **Split Bill sheet** — dark navy premium flow: large ₹ amount, Split Equally / Custom toggle, member rows with avatars and per-person amounts, live "Perfectly Optimized (₹x / ₹x)" validation, Send Request CTA.
- **Groups** — trips, roommates, friends, family, custom; create/edit, members, invite by email (recorded; sends via Supabase), remove with admin permission, activity feed, archive, CSV export.
- **Expenses** — add/edit/delete, payer, participants, group, date, category, receipt attachment. Split **equal, unequal, percentage, shares, exact** — all validated, all summing exactly in integer paise.
- **Smart balances** — who owes whom, individual/group balances, **intelligent debt simplification** (fewest payments, exact net preserved) with Active / Settled / Transactions Saved stats.
- **Settlements + UPI** — full/partial, history, method, transaction reference, remaining balance. Payee UPI ID generates a **real QR code + `upi://pay` deep link**; scan/upload QR placeholder; payment-recorded success screen. **Recorded ≠ bank-verified** until you confirm in your UPI/bank app and mark Verified.
- **Receipt scanner** — camera-frame Smart Scan UI, Review Receipt Details (merchant, date, total, payment method, category), line items assigned per member, review checkbox. No OCR backend yet — extraction is manual review, never auto-confirmed.
- **Trip Mode** — cover illustration, you-owe/owed, total spent / trip fund / budget, budget progress, quick actions (add expense, fund, settle, invite), tabs Expenses · Settle · Trip Map · Members · Activity, SVG trip map with tappable expense pins.
- **Analytics** — dark spending hero, trend line, category donut + percentage rings (₹), top payers, group spending, outstanding balances.
- **Recurring** — cycle total, upcoming bills with due/overdue labels, add bill, post-now, paid bills, bill-history chart.
- **Personal expenses** — tracked separately from group balances, category donut.
- **Notifications** — invites, added/edited expenses, settlements, reminders, recurring.

## Design system

Dark navy primary with electric lime/emerald accents; light mode clean white/green; dark-mode support; Inter typography, Lucide icons, subtle animations, large touch targets, accessible focus/ARIA, responsive mobile-first with premium desktop sidebar dashboard.

## Tech stack & architecture

- **React 18 + TypeScript + Vite**, **Tailwind CSS**, **Lucide**, **qrcode.react**
- Money is **integer paise** everywhere; largest-remainder allocation guarantees shares sum exactly.
- Pure financial logic in `src/lib/logic.mjs` (unit-tested), types in `src/lib/types.ts`, state/persistence in `src/lib/store.tsx` (localStorage demo adapter).
- **Supabase-ready**: client in `src/lib/supabase.ts`, full PostgreSQL schema with **row-level security**, group-membership permissions and server-side share-sum validation in [`supabase/schema.sql`](supabase/schema.sql).

```
src/
  App.tsx            auth · dashboard · groups · trip mode · split sheet · settle/UPI
                     analytics · recurring · personal · receipt scan · notifications · profile
  lib/logic.mjs      split engine · balances · debt simplification · analytics helpers
  lib/store.tsx      state + labelled demo seed + toasts (localStorage)
  lib/types.ts       domain types
  lib/supabase.ts    backend adapter (Supabase or local demo)
supabase/schema.sql  tables + RLS + validation trigger
tests/               node:test financial-logic tests
legacy/              previous vanilla-JS version, kept for reference
```

## Connecting the real backend (Supabase)

1. Create a project at supabase.com.
2. Run `supabase/schema.sql` in the SQL editor.
3. Copy `.env.example` to `.env.local`, fill `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`, restart `npm run dev`.

## Testing

```bash
npm test           # 15 financial-logic tests
npm run typecheck
npm run build
```

Tests cover equal/unequal/percentage/share/exact splits, rounding edge cases, multiple expenses/payers, partial + full settlements, edits/deletes, membership changes, debt simplification preserving net balances, and analytics helpers.

## Honest limitations (demo mode)

Without Supabase keys, accounts/data live in `localStorage` on this device; invite/recovery emails are not sent; receipt OCR is manual review (no OCR API connected); QR-image auto-reading is a placeholder (generated UPI QR/deep link are real); settlements are recorded, not bank-verified, until you confirm payment yourself. All seed people and amounts are fictional.

## Roadmap

- Wire Supabase Auth + realtime sync through the adapter
- OCR receipt extraction (Google Vision / AWS Textract) with review
- UPI intent callbacks + verified settlement webhooks
- Push reminders, multi-currency trips, PWA offline mode

## License

MIT — see [LICENSE](LICENSE).
