# Pagination Playground

An interactive, single-page demo of two distinct problems that hit every large, **live** list — framed around a feed of settled "bets." Built with Vite + React + TypeScript. **All data is simulated client-side; there is no backend.**

## What it shows

### Act 1 — Pagination correctness
Page through a feed while new rows arrive at the top.

- **Offset** pagination fetches `slice(offset, offset+pageSize)` from a list that keeps growing, so every insert shifts later pages by one — rows you already saw reappear (**duplicates**) and rows slip between pages (**gaps**). A live tally counts the drift.
- **Cursor** pagination fetches `id < lastSeenId` (a stable key), so inserts above the cursor never move what you page through. The tally stays **0 — stable**.

Toggle live inserts (Off / Slow / Fast) and click Next/Prev in each mode to feel the difference.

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
