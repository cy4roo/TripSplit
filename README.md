# TripSplit 🧭

### Plan together. Split fairly.

TripSplit is a collaborative group trip planner designed to make travelling with friends easier to organize and expenses fairer to manage. It combines multi-stop route planning, shared trip management, real-time expense tracking, late-joiner-aware expense splitting, and automated debt settlement in one platform.

**Built solo for the GDG IIT Patna × Hack2Skill Prompt Wars hackathon**, based on the *TripSplit* problem statement.

|                      |                                                                            |
| -------------------- | -------------------------------------------------------------------------- |
| **Live Application** | [https://tripsplit-2lli.onrender.com](https://tripsplit-2lli.onrender.com) |
| **Source Code**      | [https://github.com/cy4roo/TripSplit](https://github.com/cy4roo/TripSplit) |
| **Deployment**       | Render                                                                     |
| **Database**         | MongoDB Atlas                                                              |

> **Note:** The application is hosted on Render's free tier. After a period of inactivity, the server may take up to a minute to wake up on the first request.

---

## Table of Contents

1. [Overview](#overview)
2. [Evaluator Quick-Start Guide](#evaluator-quick-start-guide)
3. [Features](#features)
4. [How TripSplit Works](#how-tripsplit-works)
5. [Edge Cases and Reliability](#edge-cases-and-reliability)
6. [Technology Stack](#technology-stack)
7. [Getting Started](#getting-started)
8. [Environment Variables](#environment-variables)
9. [MongoDB Atlas Configuration](#mongodb-atlas-configuration)
10. [Deployment](#deployment)
11. [Project Structure](#project-structure)
12. [Known Limitations](#known-limitations)
13. [Author](#author)
14. [Screenshots](#screenshots)

---

## Overview

Planning a group trip involves more than choosing destinations. Travellers need to coordinate routes, manage shared information, track expenses, account for people joining or leaving midway, and settle outstanding balances at the end.

TripSplit addresses these challenges through a shared trip-management platform.

Users can create trips, invite other travellers, plan multi-stop journeys, record shared expenses, and monitor individual balances as the trip progresses.

One of TripSplit's central features is its **late-joiner-aware expense-splitting system**. Members are not automatically charged for expenses incurred before they joined the trip. Similarly, members who leave early are excluded from expenses incurred after their departure, subject to the trip's rules and administrative overrides.

All financial calculations are deterministic and performed by application logic. No AI or LLM is involved in calculating expenses, balances, or settlements.

---

## Evaluator Quick-Start Guide

The following walkthrough demonstrates the major features without requiring evaluators to create an entire trip from scratch.

### 1. Create an account

1. Open the [TripSplit live application](https://tripsplit-2lli.onrender.com).
2. Select **Sign Up**.
3. Register using an email address and a password of at least 8 characters.

### 2. Explore the pre-filled demo trip

1. Navigate to **My Trips**.
2. Select **Join a Trip**.
3. Enter the following demo code:
   ```text
   DEMO01
   ```

The demo represents a Rajasthan trip based on the hackathon problem statement:

**Delhi → Jaipur → Ajmer → Pushkar → Udaipur**

It includes 6-7 members, fixed costs, and a late-joining member.

By joining the demo trip, you can observe how the late-joiner rule works: you are not automatically charged for expenses dated before your joining date.

Explore the following tabs:

- **Balances:** View each member's current net balance.
- **Summary:** View the trip's spending breakdown and settlement plan.

### 3. Explore administrative features

To test the administrative controls:

1. Return to the globe home page.
2. Select any country.
3. Choose **Plan a Trip Here**.
4. The newly created trip will assign you the Admin role.

As the administrator, you can:

- Manage trip members.
- Mark members as having left the trip.
- Reactivate members.
- Explicitly include late joiners in earlier expenses.
- Close and reopen a trip.

### 4. Test collaboration

To test shared trip updates:

1. Open an existing trip.
2. Copy the invitation link or join code using the code button.
3. Open the invitation in another browser or an incognito window.
4. Register another account and join the trip.
5. Make changes from either account.

Trip data refreshes automatically every four seconds, allowing members to see updates without manually reloading the page.

---

## Features

### 1. Trip and Group Management

TripSplit provides a shared workspace for every group trip.

- Create trips with a name, origin, destination, dates, and base currency.
- Invite participants through a shareable invitation link or a six-character join code.
- Allow users to join trips that are already in progress.
- Record each member's joining date.
- Mark members as having left from a specified date.
- Reactivate previously inactive members.
- Support two user roles:
  - **Admin:** Manages members, trip status, and late-joiner overrides.
  - **Member:** Participates in trip planning and expense management.
- Keep trip information synchronized across participants.
- Automatically refresh shared trip data every four seconds.

### 2. Multi-Stop Route Planning

Plan journeys with flexible routes and multiple destinations.

- Set an origin and final destination.
- Add any number of intermediate stops.
- Insert new stops between existing destinations.
- Edit, delete, and reorder stops.
- Assign a travel mode to every route leg:
  - Car / Cab
  - Bus
  - Train
  - Flight
  - Bike / Two-wheeler
  - Walking
- Record arrival and departure times.
- Specify the duration of stay at each stop.
- Add notes and additional information to destinations.
- Share route changes with all trip participants.

### 3. Expense Management

Track shared expenses throughout the journey.

Each expense supports:

- Expense title.
- Amount.
- Category.
- Date.
- Payer.
- Selected participants.

Supported expense categories:

- Stay
- Food
- Transport
- Activities
- Shopping
- Other

**Splitting methods**

- Equal splitting between selected participants.
- Exact-amount splitting when participants have different shares.

**Pre-booked and fixed costs**

TripSplit also supports expenses paid in advance, such as hotel reservations, cab bookings, and tickets.

These expenses can have an explicitly specified list of payers, allowing the application to account for costs that were paid before the actual journey.

### 4. Late-Joiner and Early-Leaver Handling

TripSplit accounts for changes in group membership throughout a journey.

- A member joining midway is not automatically charged for earlier expenses.
- A member leaving early is excluded from expenses dated after their departure.
- Administrators can explicitly override the normal late-joiner restriction for earlier expenses.
- Pre-booked fixed costs support their own explicit payer configuration.

This prevents the application from treating every participant as though they were present for the entire trip.

### 5. Live Balances and Settlement

TripSplit calculates each member's financial position using their total contributions and consumption.

The application provides:

- Running net balances for every member.
- Total trip expenditure.
- Individual spending breakdowns.
- Paid versus consumed amounts.
- A live settlement preview.
- A final settlement view when the trip is closed.

The settlement system simplifies debts by working with net balances rather than requiring every original expense to be settled individually.

It first matches debtors and creditors with equal balances, then repeatedly matches the largest remaining debtor with the largest remaining creditor. This produces a simplified settlement plan with no more than *n − 1* transfers for *n* participants with non-zero net balances.

### 6. End-of-Trip Analytics

The Summary section provides an overview of the trip's financial activity.

It includes:

- Total trip expenditure.
- Per-person spending.
- Paid versus consumed amounts.
- Category-wise expense distribution.
- Day-wise spending analysis.
- Simplified settlement instructions.

This allows participants to understand both the overall cost of the trip and their individual financial responsibilities.

---

## Additional Features

### Interactive 3D Globe

TripSplit uses an interactive globe as its home-page experience.

- An orbiting 3D globe that can be paused.
- Drag to rotate the globe.
- Select a country to zoom into it.
- Choose **Plan a Trip Here** to start creating a trip in the selected country.
- A zoom-in introduction animation after login.

### Immersive background:
- A slowly rotating, zoomed-in globe sits behind every other page (it respects the device's reduced-motion setting)

### Smarter travel times and transport: 
-Every leg shows an estimated distance and time using a model per mode (route factor, distance-based speeds, airport time for flights, rest breaks, ferry boarding). The app also detects sea crossings on the world map, so driving, bus, train, bike or walking are blocked between places on different landmasses, and a ferry option is added for overseas legs

### User Accounts and Profiles

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Edit profile name.
- Change password.
- Logout functionality.

### My Trips Dashboard

A dedicated dashboard displays all trips associated with the logged-in account.

Users can view their trips and identify their role in each group.

### Real-Place Validation

TripSplit integrates with OpenStreetMap to validate:

- Trip origins.
- Trip destinations.
- Intermediate route stops.

This helps prevent invalid or nonsensical locations from being added to a route.

### Places to Visit

Users can discover attractions around their planned destinations.

- Nearby attraction suggestions using OpenStreetMap and Wikipedia.
- Cached results to reduce repeated requests.
- Add suggested attractions directly to a stop's notes with one tap.

### Concurrent Editing

Trip updates are processed through a per-trip server-side operation queue.

This serializes operations for the same trip within the running server process, helping prevent simultaneous edits from overwriting one another.

### Pre-filled Demo Trip

A dedicated demo trip is available through the join code `DEMO01`.

It mirrors the Rajasthan scenario from the hackathon problem statement and demonstrates multi-stop planning, shared expenses, fixed costs, late joining, balances, and settlement.

---

## How TripSplit Works

### 1. Money Representation and Rounding

All monetary values are stored as integers in the smallest currency unit, such as paise or cents.

This avoids floating-point precision issues during financial calculations.

For an equal split:

1. Divide the total amount by the number of participants.
2. Assign the floor of that value to each participant.
3. Distribute the remaining units one at a time to participants in the list.

This ensures that the sum of individual shares always equals the original expense amount.

### 2. Late Joiners and Early Leavers

Each trip member has a joining date (`joined`) and an optional leaving date (`left`).

For an expense dated `d`, a member is normally eligible when:

```text
joined <= d <= left
```

If no leaving date exists, the member is considered active for subsequent eligible expenses.

The expense form automatically excludes ineligible participants by default.

- Ineligible participants are unticked and visually disabled for regular members.
- The server validates participant eligibility.
- An administrator can explicitly override the normal restriction.
- Pre-booked fixed costs use their own explicitly configured payer list.

For example, a participant who joins on Day 4 will not automatically be charged for expenses dated Day 1, Day 2, or Day 3.

Likewise, a participant who leaves on Day 3 will not be charged for expenses dated after Day 3.

### 3. Payer and Participant Accounting

A person can both pay for an expense and participate in its split.

The application calculates each person's net balance as:

```text
Net Balance = Total Paid - Total Consumed
```

A positive balance means the person should receive money, while a negative balance means the person owes money.

The payer's own share is included in their consumption, so they are not incorrectly treated as owing that portion to themselves.

### 4. Debt Simplification

Settlement is calculated from the final net balances.

This automatically removes circular debts. For example, when three participants owe one another in a cycle, their individual transactions can be reduced to the resulting net obligations.

The algorithm:

1. Identifies participants with negative balances (debtors).
2. Identifies participants with positive balances (creditors).
3. Matches equal opposing balances first.
4. Repeatedly matches the largest remaining debtor with the largest remaining creditor.
5. Continues until all balances are settled.

The resulting plan uses at most *n − 1* transfers for *n* participants with non-zero net balances.

### 5. Concurrent Updates

Trip changes are handled as server-side operations.

For each trip, operations are queued so that updates within the same server process are applied sequentially:

```text
Load trip
    ↓
Apply requested change
    ↓
Save updated trip
```

Route reordering is also validated against the current route before being saved.

---

## Edge Cases and Reliability

| Scenario                                      | Expected behaviour                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| A member joins midway                         | Earlier expenses are excluded by default.                                      |
| A member leaves early                         | Expenses after their leaving date are excluded.                                |
| An expense is shared by only selected members | Only selected participants are affected.                                       |
| The payer is also included in the split       | Their own share is accounted for correctly.                                    |
| An amount cannot be divided evenly            | Remaining paise or cents are distributed so the total remains exact.           |
| Circular debts exist                          | Net balances simplify the obligations.                                         |
| Multiple users edit the same trip             | Per-trip operation queues serialize updates within the running server process. |
| A stop is added between existing stops        | Route order is updated for all participants.                                   |
| A travel mode is changed                      | The updated mode is saved and displayed for the relevant leg.                  |

---

## Technology Stack

| Layer                  | Technology                          |
| ---------------------- | ----------------------------------- |
| Backend                | Node.js, Express                    |
| Database               | MongoDB Atlas                       |
| Database Driver        | Official MongoDB Node.js driver     |
| Authentication         | bcryptjs, jsonwebtoken              |
| Frontend               | HTML, CSS, Vanilla JavaScript       |
| Globe and Geography    | D3.js, topojson-client, world-atlas |
| Place Validation       | OpenStreetMap Nominatim             |
| Attraction Suggestions | OpenStreetMap, Wikipedia API        |
| Hosting                | Render                              |

### Open-Source Libraries

- `express`
- `mongodb`
- `bcryptjs`
- `jsonwebtoken`
- `d3`
- `topojson-client`
- `world-atlas`

The frontend uses vanilla HTML, CSS, and JavaScript without a frontend build step.

The globe's supporting libraries and geographic data are loaded from the jsDelivr CDN on the home page.

---

## Getting Started

Follow these instructions to run TripSplit locally.

### Prerequisites

Make sure you have:

- Node.js 18 or later.
- npm.
- A MongoDB database (a free MongoDB Atlas cluster is sufficient).
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/cy4roo/TripSplit.git
cd TripSplit
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Open `.env` and provide your MongoDB connection string and a secure JWT secret.

### 4. Start the application

```bash
npm start
```

The application should now be accessible at:

```text
http://localhost:3000
```

The application creates the required MongoDB collections and indexes during its initial startup.

---

## Environment Variables

TripSplit uses environment variables to keep configuration and credentials separate from the application source code.

| Variable      | Required | Description                                                    |
| ------------- | -------- | -------------------------------------------------------------- |
| `MONGODB_URI` | Yes      | MongoDB Atlas connection string.                               |
| `JWT_SECRET`  | Yes      | Random secret used to sign JWT authentication tokens.          |
| `MONGODB_DB`  | No       | Database name. Defaults to `tripsplit`.                        |
| `PORT`        | No       | Server port. Defaults to `3000`; Render provides its own port. |

### Generating a JWT Secret

Generate a secure random secret using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into your local `.env` file and configure the corresponding environment variable in Render.

**Security considerations:**

- Never commit your real `.env` file.
- Never expose MongoDB credentials or JWT secrets in frontend code.
- Keep `.env` in `.gitignore`.
- Commit only `.env.example` with placeholder values.
- If credentials are exposed, rotate them immediately.

---

## MongoDB Atlas Configuration

To configure a MongoDB Atlas database:

1. Create a MongoDB Atlas account.
2. Create a free M0 cluster.
3. Create a database user with only the permissions required by TripSplit.
4. Configure Atlas Network Access so your Render service can connect.
5. Copy the Node.js connection string.
6. Set the connection string as `MONGODB_URI` in your environment variables.

For a Render deployment without a fixed outbound IP, Atlas may require an IP access-list entry that permits connections from Render's network. If using `0.0.0.0/0`, understand that this allows network access attempts from any IP; use strong credentials and least-privilege database permissions.

The application initializes its required collections and indexes on first startup.

---

## Deployment on Render

TripSplit is deployed as a Render Web Service.

To deploy your own instance:

1. Push the project to a GitHub repository.

2. Open Render and create a new **Web Service**.

3. Connect your GitHub repository.

4. Select the Node runtime.

5. Configure the following commands:

   **Build Command**

   ```bash
   npm install
   ```

   **Start Command**

   ```bash
   npm start
   ```

6. Add the required environment variables:

   - `MONGODB_URI`
   - `JWT_SECRET`
   - `MONGODB_DB`

7. Deploy the service.

After a successful deployment, the server logs should indicate:

```text
TripSplit running
```

Render automatically provides the `PORT` environment variable.

---

## Project Structure

```text
TripSplit/
│
├── server.js
│   └── Express API, authentication, trip management,
│       expenses, settlement and place validation
│
├── public/
│   └── index.html
│       └── Frontend interface, globe, route planning,
│           expense tracking and trip dashboard
│
├── package.json
│   └── Dependencies and application scripts
│
├── .env.example
│   └── Placeholder environment configuration
│
└── .gitignore
    └── Files excluded from Git tracking
```

---

## Known Limitations

The following limitations are present in the current version:

- Place validation depends on OpenStreetMap data. Some obscure locations may not be recognized.
- If the map service is unavailable, place validation is skipped rather than blocking the application.
- The map only works when the date of arrival, departure etc. are filled and the places are verified place.
- The globe uses relatively low-detail country shapes, making very small countries and islands harder to select.
- Email verification and password reset functionality have not yet been implemented.
- The free Render tier may put the server to sleep after inactivity, resulting in a longer first load.

---

## Author

**Built by [@cy4roo](https://github.com/cy4roo)**

Developed independently during the one-day GDG IIT Patna × Hack2Skill Prompt Wars hackathon event window.

**TripSplit — Plan together. Split fairly.**

---

## Screenshots

The following screenshots showcase the major sections of TripSplit. 

### 1. Globe Home Page

<img width="959" height="399" alt="image" src="https://github.com/user-attachments/assets/2a7fba2a-c082-4eb7-a741-6b378a7d646c" />


### 2. Route Planning

<img width="707" height="369" alt="image" src="https://github.com/user-attachments/assets/a016514f-70c2-4c0e-9f5d-ded5e49b2a8f" />
<img width="947" height="410" alt="image" src="https://github.com/user-attachments/assets/2e1d0d2c-5ee9-4a93-aa7f-2f2450ec7501" />


### 3. Expense Management

<img width="941" height="409" alt="image" src="https://github.com/user-attachments/assets/9eace144-5506-4785-b077-60996989c5e2" />


### 4. Live Balances

<img width="946" height="410" alt="image" src="https://github.com/user-attachments/assets/998fe608-f48f-41da-8122-47278b27d0a1" />


### 5. End-of-Trip Summary and Settlement

<img width="946" height="414" alt="image" src="https://github.com/user-attachments/assets/8fb9c7bd-4ee3-4fec-8a35-5184786e1ba1" />

<img width="947" height="416" alt="image" src="https://github.com/user-attachments/assets/d8474571-2278-4c89-8131-feda7284a14d" />
