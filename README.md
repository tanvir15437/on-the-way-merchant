# On The Way · Merchant dashboard

The logged-in app: dashboard, for you, messages, bookings, my posts, wallet, earnings, verification, profile, preferences and settings, plus log in and sign up. Bangla and English (`/bn/…`, `/en/…`). `/bn` and `/en` open the dashboard.

DEMO: there is no session yet. Every page opens for anyone and shows sample data for one member.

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
