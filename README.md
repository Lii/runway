# runway

[![CI](https://github.com/Lii/runway/actions/workflows/ci.yml/badge.svg)](https://github.com/Lii/runway/actions/workflows/ci.yml)

**[Try it live](https://lii.github.io/runway/)**

A cash flow forecast for small businesses. Add what comes in and what goes out, and it tells you how long the money lasts, where the low point is and what the bank balance looks like month by month.

Built with React and TypeScript. It runs entirely in the browser: nothing is sent anywhere.

## What it does

- **A clear answer first.** "Cash runs out in March 2027" or "Cash lasts the full 12 months", before any chart.
- **Real-world schedules.** Weekly software, monthly rent, quarterly tax, a yearly insurance bill and one-off purchases all land in the right months.
- **The shape of the year.** A balance line over monthly net bars, drawn by hand in SVG, plus a month-by-month table.
- **6, 12 or 24 months ahead**, with a ready-made example business to explore.
- **Remembers your plan** between visits, in your browser's storage.

## Run it

```sh
npm install
npm run dev
```

## How it is built

```
src/lib/forecast.ts      the forecast: pure functions, no React
src/lib/money.ts         parsing and formatting amounts and months
src/state.ts             a reducer, the example business, and saving to storage
src/components/Chart.tsx the balance chart, in plain SVG
src/App.tsx              the page
test/                    unit tests for the maths, component tests for the page
```

## Design notes

- **The maths knows nothing about React.** `forecast` and `summarize` take items and return rows and numbers. They are tested directly and quickly, and the components only display what they return.
- **Money is integer cents.** Amounts are parsed once at the input and formatted once at the output, so no total ever picks up floating point error.
- **Months are strings, not dates.** A month is `"2027-03"`. Adding months is integer arithmetic on `year * 12 + month`, so there are no time zone or daylight saving surprises.
- **State is a reducer.** Every change is an action (`add`, `remove`, `setOpening`), so updates are easy to follow and to test without rendering anything.
- **Saved data is treated as untrusted.** What comes back from `localStorage` may be from an older version or edited by hand. `parseState` checks every field and throws the whole thing away rather than half-loading it.
- **The chart is hand-drawn SVG.** One chart does not justify a charting library; scaling, ticks and bars are about sixty lines, with a text label for screen readers.
- **The page is tested the way people use it.** Component tests type into fields and click buttons with Testing Library, then check what is on screen, including that the plan survives a reload.

## Development

```sh
npm run typecheck
npm test
npm run build
```

Every push to `main` runs the tests and publishes the build to GitHub Pages.
