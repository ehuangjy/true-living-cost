# True Living Cost

Does cheaper rent actually save you money? This web app compares where you live now with up to four other
NYC-metro neighborhoods (Manhattan, Brooklyn, Queens, Bronx, Staten Island, New Jersey, Westchester) and
works out the **true monthly cost**: rent plus the costs listings leave out.

| Category | What's counted |
|---|---|
| Housing | rent, utilities, laundry, renters insurance |
| Transportation | subway/PATH/NJ Transit/Metro-North fares (OMNY cap, monthly passes), car payment, insurance, gas, home parking, tolls, congestion pricing, work parking |
| Income tax | NY State, NYC city tax, Yonkers surcharge, NJ, NJ↔NY cross-border credits (federal excluded, it's the same everywhere) |
| Everyday living | local price level, sales tax |
| Safety | expected crime-related losses, safety extras (night rideshares, locks/cameras) |
| Moving & fees | movers, broker/application fees, deposit opportunity cost, spread over your planned stay |
| Time | commute hours × your value of time (shown separately, or added to totals if you choose) |

It also ranks **every preset area** for your household and suggests places with a similar commute and safety
level that actually cost less.

## Live data

| Data | Source | Refreshed | Key needed |
|---|---|---|---|
| Rents (all 22 areas) | [Zillow Observed Rent Index](https://www.zillow.com/research/data/), by ZIP | Zillow updates monthly | No |
| Crime (14 NYC areas) | [NYPD Complaint Data, year to date](https://data.cityofnewyork.us/d/5uac-w243) via NYC Open Data | NYPD updates quarterly | No |

`npm run data:refresh` (`scripts/fetch-live-data.ts`) downloads both and writes `src/data/live-data.json`;
the app reads that snapshot at build time (`src/data/live.ts`) and tags every live number in the UI with its
source and date. If a source is down, its previous values are kept. Everything else (fares, tolls, taxes,
insurance, NJ/Westchester crime, price levels) is still a built-in estimate in `src/data/areas.ts`, and every
number can be overridden with a real listing or quote.

How live values become model inputs:
- **1BR rent** = Zillow typical rent (all unit sizes, averaged over the area's ZIP codes) × 86%.
- **Crime index (NYC)** = felonies reported within 1 km of the neighborhood center, relative to the other NYC
  areas, square-root compressed (busy commercial blocks log incidents against visitors), on the same scale as
  the NJ/Westchester estimates.

## Deploy (GitHub Pages, with weekly data refresh)

`.github/workflows/deploy.yml` refreshes the data, runs the tests, builds and publishes the site on every push
to `main`, every Monday, and on demand. One-time setup: **Settings → Pages → Source: GitHub Actions**.
The site is then at `https://<your-user>.github.io/<repo>/`.

## Develop

```bash
npm install
npm run dev          # local dev server
npm test             # engine unit tests (vitest)
npm run build        # static site in dist/
npm run build:single # one self-contained HTML file in dist-single/
npm run data:refresh # pull fresh rents + NYC crime into src/data/live-data.json
```

No backend: state lives in `localStorage` and can be shared as a link (encoded in the URL hash).

## Layout

- `src/data/` – preset areas, work hubs, fares, tax/assumption notes
- `src/engine/` – pure calculation logic (`calculate.ts`, `taxes.ts`, `compare.ts`) + tests
- `src/components/` – React UI
