# Pagination Playground

An interactive, single-page demo of two distinct problems that hit every large, **live** list — framed around a feed of settled "bets." Built with Vite + React + TypeScript. **All data is simulated client-side; there is no backend.**

## What it shows

### Act 1 — Pagination correctness ("watch the window move")
Two columns, side by side. On the **left** is the server's list (newest on top); a cyan **band** draws exactly the rows the *next* query would return, with the real query printed next to it. On the **right** is what you've fetched, in the order you got it — any row whose id already arrived is flagged **red: "duplicate — already seen."**

The interaction is fully manual (no timers):

- **Load next / Load more** runs the query and appends the result; the band flashes and moves.
- **Insert a bet** prepends a new highest-id row and the whole left list **slides down one row** — this is the action that causes drift.
- **Strategy** toggles Offset ↔ Cursor; **Presentation** toggles Paged ↔ Infinite scroll (same data, different display — the bug is in the fetch strategy, not the presentation); **Reset** clears the fetched view.

The reveal: load two pages → **Insert a bet** → load one more.
- In **Offset** (`OFFSET n LIMIT 4`) the band stays at the same *position*, so after the insert it re-covers a row already on the right — a **duplicate** appears.
- In **Cursor** (`WHERE id < lastSeenId LIMIT 4`) the band is anchored to a stable id, so the insert moves nothing and it continues cleanly (**no duplicates**).

Prepending new items causes duplicates; deletions or mid-list inserts cause the mirror-image problem (skips).

### Act 2 — Rendering performance
Load the whole feed into one scrollable list.

- **Virtualization Off** renders every row — DOM nodes, JS heap, and frame time climb with the dataset.
- **Virtualization On** (`react-window`) paints only the ~dozen rows on screen.

A live metrics panel tracks rows loaded, DOM nodes rendered, JS heap (Chromium only), and frame time / FPS. A guard rail confirms before mounting tens of thousands of non-virtualized nodes — the jank is the lesson.

**Pagination bounds what you fetch; virtualization bounds what you paint.** Different problem, different fix — a big live list usually needs both.

## Run

```bash
npm install
npm run dev
```

Then open the printed local URL. Production build: `npm run build` (output in `dist/`).

## Deploy

Standard Vite app — deploy to **Vercel** with zero config (framework preset: Vite, build `npm run build`, output `dist`). All data is simulated client-side, so there is nothing else to provision.
