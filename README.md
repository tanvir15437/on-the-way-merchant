# On The Way · Merchant dashboard

The logged-in app: dashboard, for you, messages, bookings, my posts, wallet, earnings, verification, profile, preferences and settings, plus log in and sign up. Bangla and English (`/bn/…`, `/en/…`). `/bn` and `/en` open the dashboard.

DEMO: there is no API yet. Log in accepts any valid number and any 6 digits and sets a demo session cookie that the website also reads (so it shows the member's account menu). Every page shows sample data for one member, and everything the member does is saved in this browser (`src/lib/demo-store.ts`), so a whole flow can be walked through. "Reset demo data" on any booking, post or offers page clears it.

## The flows

| Who | Where | Steps |
|---|---|---|
| Poster (posted a need, or a trip with free space) | My posts → a post | Offers come in → compare → choose one (the rest are declined) → booking |
| Claimer (sent an offer on someone's post) | For you → Send offer, then My offers | Waiting → accepted (→ booking), not chosen, withdrawn or expired |
| Both | Bookings → a booking | Asked → accepted → paid and held → started → marked done → complete, or cancelled / problem reported → resolved |

On a booking, the person who pays sees "Pay", holds the 6-digit code and confirms; the person doing the work starts, marks it done and enters the code to get paid. "Demo controls" do the other person's part. Ride and send posts offer space, so whoever books them pays the member; task and flat posts ask for help, so the member pays. Notifications and the dashboard's "Needs you" list follow every step.

The project has three repos:

| Repo | What it holds |
|---|---|
| [on-the-way-website](https://github.com/tanvir15437/on-the-way-website) | Public website |
| [on-the-way-merchant](https://github.com/tanvir15437/on-the-way-merchant) | This dashboard |
| [on-the-way-backend](https://github.com/tanvir15437/on-the-way-backend) | API |

## Run it

```bash
npm install
cp .env.example .env.local   # addresses of the website and the merchant dashboard
npm run dev                  # http://localhost:3001
```

"Back to site", terms, privacy, find and post a task are pages of the website. Links to them use `NEXT_PUBLIC_WEBSITE_URL`; run that repo too (port 3000) to follow them locally. Every route of both apps is listed in `src/config/routes.ts`, and `href()` adds the other app's address when a page belongs to it.

The history before the split (December 2026) is the history of the former `on-the-way` repo.
