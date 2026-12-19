# Money-Wise
got a problem tracking your pocket money or other income? well its a simple personal finance tracker that helps understand where money goes and plan how much to save. (majority of the code is **vibe-coded** btw and i built it for the Ignite AI Buildathon and this is my first repo.)

**Try The Site Here** - https://dumbflash11.github.io/money-wise/ 

**Demo-Video** - https://youtu.be/i1pZyk2kXRg
>[!NOTE]
>I used Claude (sonnet 5.5) to make the site and chart.js library for the chart. majority of the code is vibe coded. I'm mentioning it alot as sometime people overlook some details

## The problem

Students get pocket money in small amounts and it disappears without them noticing where it went. Money-Wise (the name may change later if i chose to work on it after the buildathon) makes it easy to record every rupee, see where it goes, and plan how much to save each day to reach a goal.

## Features

- **Add an entry:** date, money in or out, category, amount and an optional note, with validation (no blank fields, no zero or negative amounts, no impossible or future dates).
- **Saved history:** all records are listed newest first and stay after a refresh or restart (browser storage).
- **Edit and delete:** fix or remove any record. Totals, chart, progress and alerts update immediately.
- **Filter:** by category and by a date range.
- **Goal and dashboard:** set a target amount and date. The dashboard shows total received, total spent, balance, a spending-by-category chart and a goal progress bar.
- **Smart alerts:** messages that change with your data, for example "Save ₹55 a day to reach your goal in 20 days" and "Food & snacks is 45% of your spending".
- **Monthly budget** with warnings at 80% used and when over budget
- **No-spend streak** (days since your last expense)
- **Savings badges** at 25%, 50%, 75% and 100% of the goal
- Alerts for spending in the last 7 days and for days without logging anything
- Dates shown as dd/mm/yyyy, with typing help and safe autocorrection (for example `12/28/2026` becomes `28/12/2026`, with a note explaining the change)
- Dark theme, responsive layout (one column on phones, two on laptops) and animations that switch off for people who prefer reduced motion

## Screenshots
| Dashboard | History and filters |  Savings goal, Monthly budget and Adding entries   |  
|---|---|---|
| ![srcnshot2](srcnshot2.png) | ![srcnshot3](srcnshot3.png) | ![srcnshot1](srcnshot1.png)  |

## How it works

- plain HTML, CSS and JavaScript, plus [Chart.js](https://www.chartjs.org/) (loaded from a CDN) for the chart. No framework, no backend, no login.
- Data saved in the browser's `localStorage` as JSON. Nothing is sent anywhere.
- The core idea is that the screen is always drawn from the saved data. Every action updates the data, saves it, and calls one `render()` function that redraws everything.
- Dates stored internally as `YYYY-MM-DD` so sorting and comparing are reliable, and displayed as dd/mm/yyyy.
- Goal progress is defined as your current balance (money in minus money out) divided by the target, capped between 0% and 100%.

## Run it locally

1. Just download index.html, style.css and app.js or clone this repository.
2. Open `index.html` in a browser. That's all, there is nothing to install.

## Files

- `index.html`: the page structure
- `style.css`: the dark theme, layout and animations
- `app.js`: all the logic (storage, validation, calculations, alerts, rendering)

## Data and privacy

The app uses no real data. All examples are sample entries. Data stays in your own browser and no accounts or keys are needed.

## libraries  and AI tools used used

- **Claude (Anthropic):** used as a coding assistant to help plan, write and explain the code, and to test the logic. (I used sonnet 5.5)
- **Chart.js:** open-source charting library for the category chart.

## Limitations

- Data is stored per browser and per device. Clearing site data or using a private window removes it, and There is no sync between devices.

## What I would add next or change about money-wise (if i decide to work on it again)
- using a better original name for the site
- Accounts and syncing across devices
- An AI money coach that gives personalised tips and sarcastic taunts (it would need a small secure server to keep the API key private, or a llm running locally on the users machine)
- Export of the history to a spreadsheet
- importing and exporting history locally without sign-ins
- when the project was almost done i thought the reminded me of the camp ledger in red dead redemption too so, in the future i would make the edit the css and make it look like the ledger in the game.



