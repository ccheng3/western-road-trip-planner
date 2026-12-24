# Western U.S. Road Trip Planner

An interactive, zero-dependency road trip map planner starting from **Irvine, CA** across **21 major Western U.S. cities** reachable on the Interstate Highway System.

## Quick Start

**Option 1 — Open directly**
Double-click `index.html` in Finder (works completely offline, no build step or server required).

**Option 2 — Run a local server**
```bash
npm start
# Then visit http://localhost:8000
```

**Run tests**
```bash
npm test
```

## Features
- Custom SVG map of 11 Western states (plus West Texas edge for El Paso) with real Interstate corridors (`I-5`, `I-8`, `I-10`, `I-15`, `I-17`, `I-25`, `I-40`, `I-70`, `I-80`, `I-84`, `I-90`, `I-580`).
- **Dijkstra shortest-path routing** strictly along Interstates (e.g., Las Vegas → Reno routes via `I-15 → I-10 → I-5 → I-80` rather than `US-95`, which is shorter than going north through Salt Lake City).
- Multi-stop itinerary builder with reordering, **round-trip** toggle, and **Nearest-Neighbor + 2-opt route optimization**.
- One-click presets (`Southwest Desert`, `I-5 Pacific Run`, `Vegas & Rockies`, `Grand West Loop`).
- **Shareable trip links** synced to the URL hash (`#stops=...`).
- Drive-time radius filter from Irvine, day-by-day driving splits, and fuel cost estimator.
- Light / dark theme toggle (respects system preference by default).

## Project Structure
```text
western-road-trip-planner/
├── index.html            # App layout & entry point
├── package.json          # Zero-dependency scripts (start, test)
├── src/
│   ├── data.js           # State outlines, city/junction nodes, highway edges, presets
│   ├── routing.js        # Dijkstra shortest path, trip calculation & 2-opt optimizer
│   ├── app.js            # SVG renderer, UI state, events, URL hash sync
│   └── styles.css        # Responsive light/dark theme styling
└── tests/
    └── routing.test.js   # Unit tests using Node's built-in test runner
```

## Notes
- Distances are approximate Interstate highway miles between city centers/junctions.
- To deploy publicly, push this repo to GitHub and enable **GitHub Pages** (or drop it on Netlify/Cloudflare Pages) — no build step needed.

## Good Next Ideas
- Add **National Parks** and scenic non-Interstate routes (`US-101 / PCH`, `US-395`) with a toggle for "Interstates only".
- Wire up live routing/traffic via OSRM, OpenRouteService, or Google Maps Routes API.
- Add EV range / charging-stop estimates alongside MPG gas estimates.
- Export itineraries to **Google Maps multi-stop URLs**, JSON, or CSV.
