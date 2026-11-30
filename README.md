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

All defaults are rounded planning estimates (see `src/data/areas.ts` and the "How the numbers work" section);
every number can be overridden with a real listing or quote.

## Develop

```bash
npm install
npm run dev          # local dev server
npm test             # engine unit tests (vitest)
npm run build        # static site in dist/
npm run build:single # one self-contained HTML file in dist-single/
```

No backend: state lives in `localStorage` and can be shared as a link (encoded in the URL hash).

## Layout

- `src/data/` – preset areas, work hubs, fares, tax/assumption notes
- `src/engine/` – pure calculation logic (`calculate.ts`, `taxes.ts`, `compare.ts`) + tests
- `src/components/` – React UI
