# Pagination Playground

> **Offset pagination breaks on live data. Cursor pagination fixes it. Virtualization is a different fix for a different problem.** See all three, hands-on — no setup.

### ▶ Live demo — **[pagination-playground.vercel.app](https://pagination-playground.vercel.app)**

An interactive, single-page playground for two problems that hit every large, **live** list — framed around a feed of settled "bets." Built with Vite + React + TypeScript. **All data is simulated client-side; there is no backend.**

---

## Try it in ~20 seconds

1. In **Offset** mode: **Load next** twice → **Insert a bet** (watch the list slide down one row) → **Load next**. A row you already saw comes back, flagged red — that's offset drift.
2. Switch to **Cursor** and repeat the sequence — the same insert changes nothing.
3. Jump to **Act 2**, crank the dataset to **100,000**, and toggle **virtualization** — watch DOM nodes and frame time collapse.

---

## What it shows

### Act 1 — Pagination correctness ("watch the window move")
Two columns. On the **left** is the server's list (newest on top); a cyan **band** draws exactly the rows the *next* query would return, with the real query printed beside it. On the **right** is what you've fetched, in order — any row whose id already arrived is flagged **red: "duplicate — already seen."**

Fully manual, no timers:
- **Load next / Load more** runs the query and appends the result; the band flashes and moves.
- **Insert a bet** prepends a new highest-id row and slides the whole left list down — the action that causes drift.
- **Strategy** toggles Offset ↔ Cursor; **Presentation** toggles Paged ↔ Infinite scroll (same data, different display — the bug is in the fetch strategy, not the presentation); **Reset** clears the fetched view.

The reveal — load two pages → **Insert a bet** → load one more:
- **Offset** (`OFFSET n LIMIT 4`): the band stays at the same *position*, so after the insert it re-covers a row already on the right → a **duplicate** appears.
- **Cursor** (`WHERE id < lastSeenId LIMIT 4`): the band is anchored to a stable id, so the insert moves nothing → it continues cleanly (**no duplicates**).

*(Prepending new items causes duplicates; deletions or mid-list inserts cause the mirror-image problem — skips.)*

### Act 2 — Rendering performance ("a window over the DOM")
Load the whole feed into one scrollable list.
- **Virtualization Off** renders every row — DOM nodes, JS heap, and frame time climb with the dataset.
- **Virtualization On** (`react-window`) mounts only the ~dozen rows on screen.

A live metrics panel tracks **rows loaded**, **DOM nodes rendered**, **JS heap** (Chromium only — `performance.memory` is non-standard and approximate), and **frame time / FPS**. A guard rail confirms before mounting tens of thousands of non-virtualized nodes — the jank *is* the lesson.

> **Pagination bounds what you *fetch*; virtualization bounds what you *paint*.** Different problem, different fix — a big live list usually needs both.

---

## Run locally

```bash
npm install
npm run dev      # open the printed local URL
npm run build    # production build → dist/
```

## Tech

Vite · React 18 · TypeScript · [`react-window`](https://github.com/bvaughn/react-window). Zero backend — every row is generated client-side.

## License

[MIT](./LICENSE) © Vinod S.
