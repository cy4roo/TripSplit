# TripSplit 🧭

**Plan together. Split fairly.**

TripSplit is a collaborative group trip planner that brings multi-stop itinerary planning, shared expense tracking, member management and settlement calculations into one place. Instead of coordinating routes in one chat and expenses in several spreadsheets, a group can organise its trip and keep track of shared costs from a single web application.

<p align="center">
  <a href="https://tripsplit-2lli.onrender.com/"><strong>Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/cy4roo/TripSplit"><strong>GitHub Repository</strong></a>
</p>

> **Project:** GDG IIT Patna × Hack2Skill — TripSplit problem statement  
> **Deployment:** Render  
> **Status:** Working project; see [Current limitations](#current-limitations) for functionality that is not yet implemented or has known constraints.

---

## Contents

- [Live links](#live-links)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [MongoDB Atlas setup](#mongodb-atlas-setup)
- [Deploying to Render](#deploying-to-render)
- [Evaluator demo guide](#evaluator-demo-guide)
- [How expense calculations work](#how-expense-calculations-work)
- [Current limitations](#current-limitations)
- [Screenshots](#screenshots)

## Live links

| Resource | Link |
|---|---|
| **Live application** | https://tripsplit-2lli.onrender.com/ |
| **GitHub repository** | https://github.com/cy4roo/TripSplit |

The application is deployed as a Node.js web service on Render. MongoDB Atlas is used for persistent storage.

## Features

### Accounts and profiles

- Create an account and log in using an email address and password.
- Passwords are hashed with `bcryptjs` before they are stored.
- JWT-based sessions are used to authenticate protected API requests.
- View and update the profile display name.
- Change the account password after confirming the current password.
- Log out of the application.

**Email verification is not implemented yet.** Signup currently does not send a verification email or verify ownership of the supplied email address. Users can create an account and log in without completing an email-verification step.

### Trip and group management

- Create a trip with a name, origin, destination, start date, end date and base currency.
- Invite participants using a trip join code.
- View trips associated with the signed-in account in **My Trips**.
- Support for Trip Admin and Member roles.
- Admins can manage membership status and close or reopen a trip.
- Trip data is stored in MongoDB Atlas.

### Multi-stop route planning

- Plan a route with an origin, destination and intermediate stops.
- Add, edit, remove and reorder stops.
- Store arrival and departure information, duration of stay and notes for each stop.
- Choose a travel mode for each stop/route segment: car/cab, bus, train, flight, bike/two-wheeler or walking.
- Route updates are saved to the shared trip record.

### Expense tracking

- Record an expense title, amount, category, date, payer and participants.
- Expense categories: stay, food, transport, activities, shopping and other.
- Split an expense equally among selected members or enter exact shares per person.
- Record pre-booked/fixed expenses with an explicit participant list.
- Delete an expense if permitted (the expense creator or a trip admin).

### Balances and settlement

- Calculate how much each member paid and how much they were assigned to consume.
- Display each member's net balance: amount owed or amount to receive.
- Generate a simplified list of suggested payments from debtors to creditors.
- Show overall and category/day spending summaries for the trip.

### Shared updates

Trip data is persisted in MongoDB. The frontend periodically refreshes trip data so that updates made by another member become visible without requiring a manual page reload. This is refresh-based synchronisation, not a WebSocket-based real-time connection.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS and vanilla JavaScript |
| Backend | Node.js and Express |
| Database | MongoDB Atlas with the official MongoDB Node.js driver |
| Authentication | JSON Web Tokens (`jsonwebtoken`) |
| Password hashing | `bcryptjs` |
| Hosting | Render |

## Getting started

### Prerequisites

- Node.js 18 or later
- npm
- A MongoDB database (MongoDB Atlas is recommended)
- Git, if cloning the repository

### 1. Clone the repository

```bash
git clone https://github.com/cy4roo/TripSplit.git
cd TripSplit
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your environment file

Copy the supplied environment template to `.env`.

On macOS/Linux:

```bash
cp _.env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item _.env.example .env
```

> The template in the current repository is named `_.env.example`. The local environment file must be named `.env`.

### 4. Configure environment variables

Open `.env` and set the values described in [Environment variables](#environment-variables). Do not commit `.env` or share its secrets.

### 5. Start the application

```bash
npm start
```

Open **http://localhost:3000** in your browser. The server uses the `PORT` environment variable when provided, and otherwise defaults to port `3000`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string for the Atlas cluster or another MongoDB deployment. |
| `MONGODB_DB` | No | Database name. Defaults to `tripsplit`. |
| `JWT_SECRET` | Yes | Random secret used to sign JWT sessions. Use at least 32 characters. |
| `PORT` | No | Server port. Defaults to `3000`; Render supplies this automatically. |

Generate a secure JWT secret locally with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep `MONGODB_URI` and `JWT_SECRET` private. Never place them in frontend JavaScript, screenshots, public issue reports or committed source files.

## MongoDB Atlas setup

1. Create or select a project and cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with the permissions needed by this application.
3. Under **Network Access**, allow the deployed service to reach the cluster. Prefer restricting access to trusted addresses where possible. A broad `0.0.0.0/0` rule allows connections from anywhere and should only be used with care.
4. Select **Connect → Drivers**, choose Node.js and copy the connection string.
5. Replace the username and password placeholders, URL-encode special characters in the password, and set the resulting value as `MONGODB_URI`.
6. Set `MONGODB_DB` to `tripsplit` (or your chosen database name).

At startup, the application connects to MongoDB and creates the `users` and `trips` collections' required indexes. You do not need to create those collections manually.

## Deploying to Render

1. Push the project to your GitHub repository: https://github.com/cy4roo/TripSplit
2. In Render, create a **Web Service** and connect the GitHub repository.
3. Set the build command to:

   ```bash
   npm install
   ```

4. Set the start command to:

   ```bash
   npm start
   ```

5. Add these environment variables in **Render → Service → Environment**:
   - `MONGODB_URI`
   - `MONGODB_DB` (for example, `tripsplit`)
   - `JWT_SECRET` (generate a new secret for the deployed service)
6. Save the environment variables and deploy the service.
7. Check the Render deployment logs for the `TripSplit running` startup message, then open the public service URL.

The database is hosted by MongoDB Atlas, so a Render persistent disk is not required for MongoDB data.

## Evaluator demo guide

The application seeds a sample trip with the join code **`DEMO01`** when that code is not already present in the database. The sample is based on the Rajasthan trip scenario in the problem statement. Evaluators can use it to inspect a populated itinerary, members and expenses without first entering all sample data themselves.

### A. Inspect the pre-filled Rajasthan trip

1. Open the [live application](https://tripsplit-2lli.onrender.com/).
2. Log in with the account: Email - demo_try@gmail.com  password - demo0101.
3. Open **Join a Trip** and enter the join code `DEMO01`.
4. Open the Rajasthan Trip and inspect its route, member list, expenses and calculated balances.
5. Review the pre-filled expenses and compare the participant lists for expenses from earlier and later in the trip.
6. Create Trips to see the admin feature.
The seeded sample contains the following itinerary and example activity:
*Note:* The Number of member in the given journey may be different because of testing on the given sample.
| Day | Stop / activity | Example |
|---|---|---|
| Day 1 | Delhi → Jaipur | Train journey; Jaipur hotel booking (₹9,000) and train tickets (₹3,600), shared by Aman, Riya and Karan. |
| Day 2 | Jaipur | Dinner (₹2,400), paid by Riya and split among the original three members. |
| Day 3 | Ajmer | Route includes Ajmer between Jaipur and Pushkar; cab expense (₹3,200). |
| Day 4 | Pushkar | Neha is included in the sample group; scooter rental (₹1,200) is split among all four. |
| Day 5 | Pushkar | Cafe lunch (₹1,850), split among all four. |
| Day 6 | Udaipur | Boat ride (₹2,000), split among all four. |

**What to look for:** the Jaipur hotel and Day 2 dinner participant lists contain only the original three members, while the Day 4–6 expenses include Neha. This illustrates the intended late-joiner example in the supplied sample data.

> The seeded trip is sample data for inspection. Its sample members are not pre-created login accounts. Joining with your own account adds your account as a participant; it does not sign you in as Aman, Riya, Karan or Neha.

### B. Try the collaborative workflow

For a hands-on test with multiple accounts:

1. In one browser, create an account and create a new trip with a name, origin, destination, dates and currency.
2. Copy the generated join code.
3. Open a private/incognito window or a second browser and create a second account.
4. Join the trip using the join code.
5. Return to the first account and add or edit a route stop. Check that the second account sees the updated trip after the automatic refresh.
6. Add an expense, choose the payer and participants, and try both **Equal** and **Exact** splitting.
7. Check the balances and settlement summary after adding expenses.
8. As the trip admin, inspect the member-management and trip-closing controls.

For a clean test, use a newly created trip rather than changing the shared `DEMO01` sample. Other evaluators may be inspecting that sample at the same time.

## How expense calculations work

- Monetary amounts are converted to integer minor units (paise for INR) before calculations. This avoids floating-point rounding errors in the split totals.
- For equal splits, the base share is calculated using integer division and any remaining paise are distributed one at a time across the selected participants. The shares therefore add up exactly to the expense total.
- For exact splits, the application validates that the entered shares add up to the full expense amount.
- A member's net balance is calculated as **amount paid − amount assigned to that member**. A member's own share of an expense they paid is therefore cancelled automatically.
- Settlement suggestions are calculated from net balances by matching debtors with creditors. The current implementation uses a greedy matching strategy; it simplifies circular debts, but it does not guarantee the globally smallest possible number of transactions for every possible balance configuration.

## Current limitations

The following are known limitations of the current version and are documented here for transparency:

- **Email verification:** not implemented. Signup does not send a verification email or confirm email ownership.
- **Password recovery:** a forgot-password/email reset workflow is not implemented.
- **Membership timing:** membership eligibility currently uses calendar dates rather than precise join/leave timestamps.
- **Settlement optimality:** the current greedy debt simplification produces valid net settlements but is not guaranteed to find the mathematical minimum number of payments in every case.
- **Synchronisation:** updates are periodically refreshed; there is no WebSocket-based instant sync.
- **Concurrency:** same-trip requests are queued within a single running Node.js process. This is not a distributed lock across multiple server instances.
- **TIME VALIDATION:** cannot verify if the trip planned exists in the past or not
## Screenshots

<img width="945" height="410" alt="image" src="https://github.com/user-attachments/assets/9cfba321-57a1-4544-bc27-2855a6ddefa3" />

<img width="958" height="409" alt="image" src="https://github.com/user-attachments/assets/c47948a6-be83-4c81-86b8-fa1fb2b8a34b" />

<img width="944" height="412" alt="image" src="https://github.com/user-attachments/assets/4821ce14-7723-4530-8c8e-d8b184604b2e" />

<img width="944" height="412" alt="image" src="https://github.com/user-attachments/assets/baf702df-c8d7-4eb6-8799-14d240d8c427" />

<img width="949" height="416" alt="image" src="https://github.com/user-attachments/assets/e313b256-e417-4b67-b350-5adfe5682931" />

<img width="947" height="415" alt="image" src="https://github.com/user-attachments/assets/61fb32ea-bfaf-4ff4-894b-d550c3584a7b" />

<img width="941" height="407" alt="image" src="https://github.com/user-attachments/assets/a46f501e-a44d-4985-8fc2-fcdb81b12c12" />

<img width="944" height="407" alt="image" src="https://github.com/user-attachments/assets/44f3e443-b317-4ba6-be5c-533953df473c" />


<p align="center">
  Built for collaborative travel planning · <a href="https://github.com/cy4roo/TripSplit">TripSplit on GitHub</a>
</p>
