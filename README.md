# TripSplit 🧭
Collaborative group trip planner with multi-stop routes, live expense tracking and minimum-payment settlement.
Built for GDG IIT Patna × Hack2Skill (Prompt Wars).

**Live demo:** _https://tripsplit-2lli.onrender.com/_ (open code `DEMO01` for the pre-filled Rajasthan trip) · **Repo:** _https://github.com/cy4roo/TripSplit.git_

# Demo for evaluators: 
open the site, enter join code _DEMO01_ in "Join with a code" to view a pre-filled Rajasthan trip (4 members, a late joiner, fixed costs and expenses). To test *admin features* such as marking someone left, closing the trip or overriding the late-joiner rule, create your own trip, since you become its admin

## Features (core)
- Create a trip (name, origin, destination, dates, currency); invite by link or 6-char join code
- Roles: **Admin** (manages members, closes trip, can override the late-joiner rule) and **Member**
- Join any time (join date recorded); admin can mark someone *left* from a date, or re-activate them
- Route: origin, destination and unlimited stops; add (also in the middle), edit, delete, reorder; per-leg travel mode (car/cab, bus, train, flight, bike, walk); arrival/departure, stay duration, notes
- Expenses: title, amount, category, date, one payer, equal or exact split, pre-booked/fixed costs
- Live per-person balances; everyone sees the same data (auto-refresh every 4 s)
- Closing the trip shows total, per-person spend, category chart, day-wise chart, paid vs consumed, and the settlement plan

## Extra features
- Pre-filled demo trip (`DEMO01`) mirroring the problem statement scenario
- Read-only viewing via link before joining
- Live settlement preview while the trip is still open
- Re-open a closed trip, delete expenses (creator/admin), dark mode
- Zero external APIs, so nothing can fail from rate limits

## Tech stack
Node.js + Express, JSON-file database (atomic write), vanilla JS/HTML/CSS (no build step, no CDN).

## Setup
```bash
npm install
npm start              # http://localhost:3000
```
Env vars: `PORT`, `DATA_FILE` (see `.env.example`). No secrets or API keys are used.

## Deploy (Render, free)
New → Web Service → connect this repo → Build `npm install` → Start `npm start`.
Free instances have an ephemeral disk: trips reset on redeploy (the demo trip is re-seeded). Attach a Render disk and set `DATA_FILE=/var/data/data.json` for permanence.

## How the logic works (all deterministic code, no LLM)
- **Money** is stored as integer minor units (paise/cents). Equal split = `floor(amount/n)` each, and the leftover units go 1 each to the first people, so shares always sum exactly to the total.
- **Late joiner / early leaver:** each member has `joined` and `left` dates. An expense dated `d` can only include members with `joined <= d <= left`. The UI unticks ineligible people; the server rejects them unless the user is Admin (explicit include) or the cost is a pre-booked fixed cost with an explicit list.
- **Payer in the split:** balance = paid − consumed, so the payer's own share nets out and is never "owed to themselves".
- **Settlement:** only net balances are used (so circular debts A→B→C→A vanish). Equal debtor/creditor pairs are matched first, then largest debtor pays largest creditor. Never more than n−1 payments.
- **Concurrency:** every edit is a small server-side operation (not a full overwrite), so simultaneous edits never clobber each other. Reordering is validated against the current route.

## Screenshots
<img width="946" height="409" alt="image" src="https://github.com/user-attachments/assets/a8896fe2-6e4b-48b4-9aaf-a62072ed3078" />

<img width="955" height="413" alt="image" src="https://github.com/user-attachments/assets/b9b131a3-5bfa-4c77-849f-a3c30ef1a5c6" />

<img width="941" height="412" alt="image" src="https://github.com/user-attachments/assets/8c417ae2-1ed9-4dde-820c-a609e133c78b" />

<img width="957" height="410" alt="image" src="https://github.com/user-attachments/assets/fdad9fd4-077f-481f-a648-715b8575c741" />

<img width="934" height="410" alt="image" src="https://github.com/user-attachments/assets/ededa257-e3ba-41c9-8781-d4b197d8fd33" />

<img width="946" height="413" alt="image" src="https://github.com/user-attachments/assets/376bbff3-4a3d-4a38-b14e-2eb7d6fbc149" />

<img width="947" height="409" alt="image" src="https://github.com/user-attachments/assets/7251943a-5bc1-4a29-b9db-68a683de9281" />

<img width="944" height="407" alt="image" src="https://github.com/user-attachments/assets/d379f082-2058-43f4-9ffc-690ef20af6b5" />
