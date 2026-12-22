# Market research

Watchlist research dashboard for a fixed set of major cryptocurrencies and stocks, plus optional accounts, profiles, and personal crypto portfolios. Probability figures are historical frequency estimates with uncertainty. They are not guaranteed predictions and not financial advice.

This repository previously contained a store operations app. That product is no longer served.

## What you can do

- Scan a watchlist of BTC, ETH, SOL, and other large-cap cryptocurrencies, plus large US stocks and SPY
- Open an asset to see a price chart, recent daily history, and a snapshot of trend, momentum, and volatility
- Review up / flat / down frequency estimates for a stated horizon, with the method, sample, and uncertainty interval
- Create an account, sign in, sign out, and edit a personal profile
- Add, review, and remove cryptocurrencies in a portfolio that belongs only to the signed-in user

The watchlist does not cover every asset that has ever traded.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Watchlist research works with no API keys. Accounts, profiles, and portfolios need Supabase credentials.

## Data sources

The app fetches public market data on the server:

1. **Yahoo Finance** daily chart endpoint for crypto, stocks, and SPY
2. **CoinGecko** public market-chart API as a crypto fallback if Yahoo fails

If a source fails, the UI shows an unavailable or empty state. It does not invent prices.

These are unofficial or rate-limited public endpoints. They can lag, change, or block traffic. Optional:

```bash
MARKET_DATA_USER_AGENT="Mozilla/5.0 (compatible; MarketResearch/1.0)"
```

## How probabilities are calculated

For each asset the app uses that asset's own daily history:

1. Measure 20-day return, 20-day realized volatility, and price versus the 50-day average
2. Find earlier days with a similar setup
3. Look at the subsequent move: 7 daily closes for crypto, 5 trading sessions for stocks and SPY
4. Label the move up, down, or flat using a volatility-scaled threshold
5. Report class frequencies, a 95% Wilson interval, the matching rule, and the sample size

Intervals use a reduced effective sample because neighboring windows overlap. Past patterns do not guarantee future results.

See `/method` in the running app for the full description.

## Supabase setup

Accounts, profiles, and portfolios persist in Supabase Auth and Postgres.

No dedicated market-research project exists in the connected Supabase account. Existing projects (`tax-helper`, `bmh-editor`, and an inactive generic project) are unrelated and were not modified. A dedicated project still needs to be created.

When you have that project:

1. In the SQL editor, run `supabase/migrations/20261222010000_market_research.sql`.
2. Copy the project URL and publishable key from Project Settings → API. A legacy anon key also works.
3. Set these environment variables locally or in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - optionally `NEXT_PUBLIC_SITE_URL` for auth email redirects
4. In Authentication → URL configuration, add `http://localhost:3000/auth/callback` and the deployed `/auth/callback` URL.

Never put a service role or secret key in a `NEXT_PUBLIC_` variable. This app does not need a service role key. Row Level Security limits profiles and holdings to the signed-in user.

Until those variables are set, sign-in, profile, and portfolio pages show a configuration empty state. Watchlist research still works.

## Vercel setup

This repo is a Next.js app and can be imported as a Vercel project. Do not deploy until you choose to.

- Framework: Next.js
- Build command: `npm run build`
- Output: default Next.js
- Environment variables for accounts: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon key), for Production and Preview
- Optional: `NEXT_PUBLIC_SITE_URL` set to the deployed origin
- Watchlist pages work without those variables

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint
