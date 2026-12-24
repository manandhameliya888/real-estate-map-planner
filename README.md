# PlotPlanner

**Site feasibility in minutes.** Outline a parcel on a free satellite map and PlotPlanner packs a
true-scale, code-checked site plan (buildings, parking and open space), then re-plans live as you change
setbacks, unit mix, height, parking or the parcel itself. See yield, costs and returns update on every change,
compare options in 2D and 3D, and export to PDF, CAD (DXF), 3D (glTF) or a spreadsheet.

Built for real-estate developers, brokers, architects and planners in the **US and Canada**, and usable
anywhere (imperial or metric). It answers the first question on any site — *"how much can we build here, and
does it pencil?"* — before anyone pays for a design.

> Free during beta. No API keys are needed to run the whole product locally.

<p align="center"><img src="docs/screenshots/editor-3d.png" alt="PlotPlanner editor in 3D: townhomes, parking and live yield"></p>
<p align="center"><sub>The editor: a 2.15-acre townhome site packed with buildings and parking, shown in 3D with an afternoon sun. Settings are on the left; yield, costs, returns and zoning checks on the right update on every change.</sub></p>

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/single-family-3d.png" alt="Single-family community"><br><sub><b>Single-family community</b> — 66 houses on 66 lots along new streets, with a community park and 2-car garages.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/highrise-3d.png" alt="High-rise towers"><br><sub><b>High-rise towers</b> — Two 30-storey towers, 620 homes, ground-floor retail and 2 levels of underground parking.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/mixed-use-3d.png" alt="Mid-rise mixed-use (5-over-1)"><br><sub><b>Mid-rise mixed-use (5-over-1)</b> — Apartments over ground-floor shops, with a multi-level parking garage for 744 cars.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/datacenter-3d.png" alt="Data center campus"><br><sub><b>Data center campus</b> — 30 data halls (4.8M sf) on a 138-acre site, with yield on cost and profit.</sub></td>
</tr>
</table>

---

## Contents

- [What you can do](#what-you-can-do)
- [Building types](#building-types)
- [Screenshot gallery](#screenshot-gallery)
- [Feature status](#feature-status)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Project structure](#project-structure)
- [Map data and third-party services](#map-data-and-third-party-services)
- [Development](#development)
- [Limitations](#limitations)
- [Roadmap](#roadmap)

---

## What you can do

A plan goes from an empty map to a shareable deal sheet in eight steps.

### 1. Find and size the parcel — `/app/new`

- Search any address worldwide, then draw the parcel as a polygon or rectangle on satellite imagery.
- Drag corners to resize; click a side's midpoint to add a corner. Area, perimeter and every side length
  update live.
- Or type a frontage × depth to place a rectangular plot.
- Start from one of **17 building types** (see [Building types](#building-types)) — from single-family lots to
  high-rise towers, offices, warehouses and data centers. Picking one suggests a typical parcel size. Optionally
  add a **zoning preset** (Austin MF-2/3/4, Denver R-MU-20, Seattle LR2 — examples only; always confirm local code).

<p align="center"><img src="docs/screenshots/new-plan.jpg" alt="Sizing a 14.46-acre parcel on satellite imagery"></p>
<p align="center"><sub>Search an address, place or draw the parcel on free satellite imagery and read its area and side lengths live. Picking <i>Single-family community</i> suggested a typical 900 × 700 ft site.</sub></p>

### 2. Generate a site plan

Two layouts, both computed in milliseconds in the browser:

- **Buildings & parking** — buildings in rows inside the setback envelope, with parking for the required
  stalls as a surface lot, a **parking garage** or **underground levels**, and leftover land as open space.
- **Lots & streets** — a subdivision: internal streets, a lot for every house (with front yard and garage), and
  a community park. Streets run east–west or north–south, whichever fits more lots.

An optional **AI layout** button asks Claude to propose building and parking zones, which the planner then
packs and checks like any other plan (falls back to the built-in planner when no API key is set).

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/single-family-2d.png" alt="Lots & streets"><br><sub><b>Lots & streets</b> — Every house sits on its own lot (dashed lines) behind a 20 ft front yard. Streets A and B plus an entry street; the last lots become a community park.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/office-garage-2d.png" alt="Buildings & parking"><br><sub><b>Buildings & parking</b> — A 4-storey office campus. Switching parking to <i>Garage</i> replaced the surface lot with a 4-level structure that holds 866 stalls (3 per 1,000 sf).</sub></td>
</tr>
</table>

### 3. Adjust anything — the editor at `/app/project/:id`

| Tab | What you control |
|---|---|
| **Site** | Setbacks (front, sides, rear), layout (buildings & parking, or lots & streets with street width, front yard and park share), max stories (to 80), max lot coverage, max FAR (to 20), zoning presets, boundary editing |
| **Buildings** | Building types: use (residential, hotel, office, medical, retail, industrial, self-storage, data center), width, depth, stories, floor height, mix ratio; homes per building, bedrooms, ground-floor retail floors and private garage spaces for homes; keys for hotels; leasable share for commercial; lot size in lots mode. Add types from a library of every template |
| **Parking** | Surface lot, garage (max levels) or underground (max levels); stalls per home and per 1,000 sf (or per hotel room) for each use in the plan; accessible stalls (ADA 208.2 table or a percentage), EV-ready share, stall width/depth, aisle width |
| **Finance** | Land, default hard cost, surface / garage / underground cost per stall, sitework, soft costs, contingency, financing; per building type: rent (per home/month, per leasable sf/year, or revenue per key/month), hard cost and operating costs; other income, vacancy, opex per home, exit cap rate |
| **Elements** | Add guest parking, courtyards, playgrounds, trash enclosures, mail kiosks, bike parking, retention ponds, fences, gates or custom blocks |

With **auto-plan** on, every input change re-runs the planner instantly. Drag, rotate, duplicate, lock or
delete any element by hand; auto-plan then pauses so your edits are kept (one click turns it back on).

Three views of the same plan, switched with keys `1` `2` `3`:

- **Map** — the plan drawn on the real site, with satellite, street, topographic, hillshade and US wetlands layers.
- **2D** — true-scale, north-up drawing with scale bar, dimensioned parcel sides, setback envelope, 2 ft snapping, zoom and pan.
- **3D** — buildings extruded with floor heights by use (homes ~10.5 ft, offices 13.5 ft, warehouses 40 ft), retail podiums, parking garages, streets, parking striping, landscaping, orbit/zoom, and a time-of-day sun slider with live shadows.

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/editor-map.jpg" alt="Map"><br><sub><b>Map</b> — The plan on real satellite imagery. Drag the white corners to reshape the parcel and the plan re-packs.</sub></td>
<td width="33%" valign="top"><img src="docs/screenshots/editor-2d.png" alt="2D"><br><sub><b>2D</b> — A true-scale drawing with dimensions, the setback line (dashed) and labelled buildings.</sub></td>
<td width="33%" valign="top"><img src="docs/screenshots/editor-3d.png" alt="3D"><br><sub><b>3D</b> — Massing with heights by use, parking striping and a sun slider for shadows.</sub></td>
</tr>
</table>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/buildings-tab.png" alt="Buildings tab"><br><sub><b>Buildings tab</b> — Each building type has a use, size, storeys, homes per building, retail floors and garage spaces. Floor area and height are shown under each card.</sub></td>
<td width="33%" valign="top"><img src="docs/screenshots/parking-tab.png" alt="Parking tab"><br><sub><b>Parking tab</b> — Pick surface, garage or underground; set ratios per home and per 1,000 sf for each use; ADA and EV rules.</sub></td>
<td width="33%" valign="top"><img src="docs/screenshots/finance-tab.png" alt="Finance tab"><br><sub><b>Finance tab</b> — Land and construction costs, then rent, hard cost and operating costs for each building type.</sub></td>
</tr>
</table>

Also: unlimited undo/redo, autosave about a second after each change, and imperial ↔ metric
(ft/acres/du-ac ↔ m/hectares/du-ha) in one click.

| Shortcut | Action |
|---|---|
| `Ctrl+Z` / `Ctrl+Shift+Z` or `Ctrl+Y` | Undo / redo |
| `Ctrl+D` | Duplicate selected element |
| `Delete` / `Backspace` | Delete selected element |
| `R` | Rotate selected element 90° |
| `Esc` | Clear selection |
| `1` / `2` / `3` | Map / 2D / 3D view |

### 4. Check compliance live

Every change re-checks: inside setbacks, inside the parcel line, height ≤ max stories, lot coverage ≤ max,
FAR ≤ max, and parking provided ≥ required. Problem buildings are outlined in red and listed.

### 5. See yield, costs and returns

The right-hand panel shows units, bedrooms or lots, density, floor area — or, for commercial plans, floor
area, leasable area, buildings, hotel keys and FAR — plus the program mix, land area, buildable envelope,
coverage, FAR, parking (provided/required, garage, below grade, private garages, accessible, EV-ready) and a
live pro forma: **yield on cost, total cost, cost per home / key / sf, NOI, value at cap rate, profit, margin
and spread over the cap rate.**

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/retail-2d.png" alt="Commercial yield"><br><sub><b>Commercial yield</b> — A grocery-anchored retail center: the panel switches to floor area, leasable area and buildings, with parking per 1,000 sf.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/hotel-3d.png" alt="Hotel yield"><br><sub><b>Hotel yield</b> — A 120-key hotel shows keys and cost per key; revenue per key and hotel operating costs drive NOI.</sub></td>
</tr>
</table>

### 6. Compare options and schemes

- **Options** re-packs the parcel with mix, height and parking-mode variations and prices each one. Sort by
  yield, profit, homes, bedrooms, floor area, FAR or parking; filter by minimum homes, minimum yield, or "passes all checks";
  apply any option with one click.
- **Schemes** saves up to 12 versions of a plan and compares them side by side, with the best value in each
  column highlighted. Load, rename or delete any scheme; undo brings back what you had.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/options.png" alt="Design options"><br><sub><b>Design options</b> — Six priced alternatives, ranked by yield on cost, each with homes, beds, FAR, profit and parking. One click applies an option.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/schemes.png" alt="Schemes"><br><sub><b>Schemes</b> — Saved versions side by side. Green marks the best value in each column.</sub></td>
</tr>
</table>

### 7. Export

| Format | Contents | Built |
|---|---|---|
| **PDF** | Deal summary: yield (homes, lots, commercial sf, keys), program mix, parking breakdown, costs & returns, true-scale site plan with scale bar | Server |
| **DXF** (R12, feet) | Closed polylines on layers `PARCEL`, `SETBACK`, `BUILDINGS`, `PARKING`, `PARKING_ADA`, `PARKING_EV`, `DRIVE_AISLES`, `PARKING_STRUCTURE`, `STREETS`, `LOTS`, `OPEN_SPACE`, plus `LABELS` — opens in AutoCAD, Revit, Civil 3D | Browser |
| **glTF** (.glb, metres) | 3D massing with heights by use and garage levels — Blender, Rhino, SketchUp (via importer), web viewers | Browser |
| **CSV** | Summary, building types (use, homes, keys, height, floor area, rent basis), pro forma and every element — for Excel or your own model | Browser |

<p align="center"><img src="docs/screenshots/export.png" alt="Export menu: PDF, DXF, glTF and CSV"></p>
<p align="center"><sub>The Export menu in the editor.</sub></p>

### 8. Track deals — `/app`

Give each plan a status (**active, on hold, won, passed, completed**). The dashboard shows plan thumbnails
with key numbers, filters by status, and switches to a **map view** with a pin per plan.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/dashboard.png" alt="Plans dashboard"><br><sub><b>Plans dashboard</b> — Thumbnails with homes, acres and stalls. Change a deal status from the card and filter by it.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/dashboard-map.png" alt="Deals map"><br><sub><b>Deals map</b> — Every plan as a pin coloured by status, from Toronto and Kitchener to Phoenix.</sub></td>
</tr>
</table>

### Public website

| Route | What it is |
|---|---|
| `/` | Landing page. The hero packs each building type live; **`/#demo` "See it in action"** runs the real planner in four guided steps (generate → edit → returns → export) instead of a video |
| `/product`, `/product/:slug` | Products and add-ons, each marked Live / Beta / On the roadmap |
| `/solutions`, `/solutions/roles/:slug`, `/solutions/typologies/:slug` | Pages per role (developers, brokers, architects, …) and building type; live typologies open the planner with that template |
| `/resources`, `/resources/tools/:slug` | Free calculators with search and topic filters kept in the URL: density bonus, unit count & density, parking ratio, FAR, cut & fill, impervious coverage, development pro forma, site analysis checklist |
| `/pricing` | Plans and feature comparison |
| `/signup`, `/login` | Email + password accounts; every new account gets a sample plan |

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/landing.png" alt="Landing page"><br><sub><b>Landing page</b> — The hero runs the real planner on a typical parcel for each building type and shows the numbers it produces.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/demo.png" alt=""See it in action" (/#demo)"><br><sub><b>"See it in action" (/#demo)</b> — An interactive four-step demo instead of a video. Pick any of the 17 building types and generate, edit, price and export.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/typologies.png" alt="Building-type pages"><br><sub><b>Building-type pages</b> — One page per building type, each linking to a new plan that starts from that template.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/calculators.png" alt="Free calculators"><br><sub><b>Free calculators</b> — Density, parking, FAR, cut & fill, impervious coverage, pro forma and a site checklist.</sub></td>
</tr>
</table>

---

## Building types

Each building type is a template (`frontend/src/lib/templates.ts`) with typical US / Canadian sizes, zoning
inputs, parking ratios, rents and costs. Every value can be changed in the editor, and building types can be
mixed in one plan (for example townhomes next to a retail pad).

| Group | Building type | Layout · parking | Measured by | Typical site |
|---|---|---|---|---|
| Residential | Single-family community (3BR / 4BR houses) | Lots & streets · 2-car garages, community park | Homes, lots | 14.5 ac |
| | Duplexes & fourplexes ("missing middle") | Lots & streets · garage per home | Homes, lots | 8.4 ac |
| | Townhomes | Rows · surface lot | Homes | 6.2 ac |
| | Build-to-rent cottages | Rows · surface lot | Homes | 6.2 ac |
| | Garden apartments (3 storeys) | Rows · surface lot | Homes | 6.2 ac |
| | Walk-up multifamily (4 storeys) | Rows · surface lot | Homes | 6.2 ac |
| | Senior apartments (55+) | Rows · 0.75 stalls per home | Homes | 6.2 ac |
| | Manufactured home community | Lots & private streets · pad parking | Pads (pad rent) | 14.5 ac |
| Mixed-use | Mid-rise 5-over-1 (apartments over retail) | Rows · parking garage | Homes + retail sf | 6.2 ac |
| | High-rise residential tower (30 storeys) | Rows · underground parking | Homes + retail sf | 3.1 ac |
| Commercial | Suburban office (4 storeys) | Rows · surface, 3 per 1,000 sf | Floor / leasable sf | 8.4 ac |
| | Office tower (20 storeys) | Rows · parking garage, 2 per 1,000 sf | Floor / leasable sf | 3.5 ac |
| | Medical office | Rows · surface, 4.5 per 1,000 sf | Floor / leasable sf | 6.2 ac |
| | Retail center (anchor, inline shops, pads) | Rows · surface, 4 per 1,000 sf | GLA | 11 ac |
| | Select-service hotel (120 keys) | Rows · surface, 1 per room | Keys | 4.6 ac |
| Industrial & special | Industrial / warehouse + small-bay flex | Rows with truck courts · 0.5 per 1,000 sf | Floor sf | 18.4 ac |
| | Self-storage (3 storeys) | Rows · 0.15 per 1,000 sf | Rentable sf | 4.6 ac |
| | Data center (2-storey data halls) | Rows · 0.3 per 1,000 sf | Floor sf | 18.4 ac |

How uses are modelled:

- **Homes** — rent per home per month; parking per home; optional ground-floor retail floors (16 ft, rented per
  sf, parked per 1,000 sf) and private garage spaces that count toward parking.
- **Hotels** — keys per building; revenue per key per month and operating costs as a % of revenue; parking per room.
- **Office, medical, retail, industrial, storage, data center** — floor area × leasable share × rent per sf per
  year, less unrecovered operating costs (%); parking per 1,000 sf; default floor heights, costs and rents per use
  in `USE_DEFAULTS` (`frontend/src/lib/types.ts`).
- **Parking garages** take about 330 sf per stall per level and are sized to the stalls still needed;
  **underground** parking fills the buildable area at about 350 sf per stall per level, in whole levels.
- On a parcel too small for a commercial building at its full size, the planner shrinks the footprint until one
  fits with its parking.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/single-family-3d.png" alt="Single-family community"><br><sub><b>Single-family community</b> — Lots & streets, 14.5 ac: 66 homes, 4.6 du/ac, a park, 132 garage/driveway stalls.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/highrise-3d.png" alt="High-rise residential"><br><sub><b>High-rise residential</b> — 3.1 ac: 620 homes at FAR 5.9, underground parking.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/mixed-use-3d.png" alt="Mid-rise mixed-use"><br><sub><b>Mid-rise mixed-use</b> — 6.2 ac: 450 homes plus 97,000 sf of retail, 744 stalls in a garage.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/office-garage-2d.png" alt="Suburban office"><br><sub><b>Suburban office</b> — 8.4 ac: 288,000 sf in three 4-storey buildings with a parking garage.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/retail-2d.png" alt="Retail center"><br><sub><b>Retail center</b> — 11 ac: grocery anchor, inline shops and restaurant pads, 103,000 sf, 412 stalls.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/hotel-3d.png" alt="Select-service hotel"><br><sub><b>Select-service hotel</b> — 4.6 ac: 120 keys over 5 storeys, 1 stall per room.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/industrial-3d.png" alt="Industrial / warehouse"><br><sub><b>Industrial / warehouse</b> — 18.4 ac: a 200,000 sf distribution warehouse and small-bay flex, with truck courts.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/datacenter-3d.png" alt="Data center"><br><sub><b>Data center</b> — 138 ac: 30 two-storey data halls with 50 ft setbacks.</sub></td>
</tr>
</table>

---

## Screenshot gallery

Every screenshot in this README is in [`docs/screenshots/`](docs/screenshots). They were taken from a local
build using the example plans and default assumptions, so the numbers are illustrative, not market advice.

| Area | Screenshots |
|---|---|
| Public site | [Landing](docs/screenshots/landing.png) · [Live demo](docs/screenshots/demo.png) · [Building types](docs/screenshots/typologies.png) · [Calculators](docs/screenshots/calculators.png) |
| Sizing a parcel | [New plan on satellite](docs/screenshots/new-plan.jpg) |
| Editor views | [Map](docs/screenshots/editor-map.jpg) · [2D](docs/screenshots/editor-2d.png) · [3D](docs/screenshots/editor-3d.png) |
| Editor tabs | [Buildings](docs/screenshots/buildings-tab.png) · [Parking](docs/screenshots/parking-tab.png) · [Finance](docs/screenshots/finance-tab.png) |
| Building types | [Single-family 2D](docs/screenshots/single-family-2d.png) · [Single-family 3D](docs/screenshots/single-family-3d.png) · [High-rise](docs/screenshots/highrise-3d.png) · [Mixed-use](docs/screenshots/mixed-use-3d.png) · [Office + garage](docs/screenshots/office-garage-2d.png) · [Retail](docs/screenshots/retail-2d.png) · [Hotel](docs/screenshots/hotel-3d.png) · [Industrial](docs/screenshots/industrial-3d.png) · [Data center](docs/screenshots/datacenter-3d.png) |
| Compare & share | [Options](docs/screenshots/options.png) · [Schemes](docs/screenshots/schemes.png) · [Export](docs/screenshots/export.png) |
| Deals | [Dashboard](docs/screenshots/dashboard.png) · [Deals map](docs/screenshots/dashboard-map.png) |

---

## Feature status

| Area | Status |
|---|---|
| Parcel sizing on satellite maps, address search | Live |
| Generative layouts for 17 building types (residential, mixed-use, high-rise, commercial, industrial, data center) | Live |
| Lots & streets subdivisions; surface, garage and underground parking | Live |
| Live re-planning, hand editing, undo/redo, autosave | Live |
| Zoning & parking checks, ADA-table accessible stalls, EV-ready stalls | Live |
| Map / 2D / 3D views, sun & shadow preview, imperial/metric | Live |
| Live pro forma, generated options, saved schemes | Live |
| PDF, DXF, glTF and CSV export | Live |
| Deal status and dashboard map | Live |
| Wetlands (US), hillshade and topographic layers | Beta |
| AI layout (needs an Anthropic API key) | Beta |
| Comments, CRM and white-label endpoints | API stubs only — no UI yet |
| Parcel lookup (`/gis/parcel`) | Returns a demo parcel until a data provider is wired |

---

## Quick start

Requires **Node 20+** and a local **[MongoDB Community Server](https://www.mongodb.com/try/download/community)**
on `127.0.0.1:27017` (on Windows it installs as the `MongoDB` service). The `plotplanner` database is created
automatically.

```bash
# 1. Backend
cd backend
cp .env.example .env        # set JWT_SECRET; everything else is optional
npm install
npm run start:dev           # http://localhost:4000/health

# 2. Frontend (second terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

Open http://localhost:3000, try the demo at `/#demo`, then sign up to create plans.

---

## Configuration

| File | Variable | Required? | Purpose |
|---|---|---|---|
| `backend/.env` | `PORT` | no (4000) | API port |
| `backend/.env` | `CORS_ORIGIN` | no | Allowed frontend origin(s), comma-separated |
| `backend/.env` | `MONGODB_URI` | no | Default `mongodb://127.0.0.1:27017/plotplanner` |
| `backend/.env` | `JWT_SECRET` | yes in production | Signs login tokens. If unset, a random one is generated at start-up and everyone is logged out on restart |
| `backend/.env` | `ANTHROPIC_API_KEY` | no | Enables Claude for "AI layout"; otherwise the built-in planner is used |
| `backend/.env` | `ANTHROPIC_MODEL` / `ANTHROPIC_EFFORT` | no | Defaults `claude-opus-5-5` / `medium` |
| `backend/.env` | `REGRID_API_KEY` | no | Reserved for real parcel lookup (not wired yet) |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | no | Backend URL (default `http://localhost:4000`) |
| `frontend` (build time) | `NEXT_DIST_DIR` | no | Build output folder (default `.next`), handy for a second build next to a running dev server |

---

## How it works

### The planner (`frontend/src/lib/packing.ts`)

A deterministic, zoning-aware packer, fast enough to run on every slider move:

1. Convert the parcel to local feet around its centroid and shrink it by the setbacks to get the buildable envelope.
2. Place fixed-size buildings in rows in the north band of the envelope, respecting the spacing between
   buildings, and stop before lot coverage or FAR would exceed the zoning maximums.
3. Work out the parking each building needs (per home, per 1,000 sf by use, per hotel room, minus private
   garages), then provide it: below grade (whole levels under the envelope), in a garage at the west end of the
   parking band, and/or as a double-loaded surface field (stalls, drive aisle, accessible stalls with access
   aisles, EV-ready stalls) in the south band.
4. Mark leftover pockets as open space.
5. Repeat with several parking/building splits and keep the result with the most **fully parked floor area**.
   If parking falls short, buildings are trimmed until the requirement is met, then unused stalls, garage
   levels and aisles are removed.

In **lots & streets** mode (`packLots`) the envelope is cut into blocks of two lot rows facing a street, plus a
final row on the property line; an entry street runs along one side. Houses sit on their lots behind the front
yard; the last lots become a community park until the open-space share is met. Both street directions are
tried and the one with more homes wins.

With an AI proposal, the planner packs inside the proposed zones instead of trying splits.

### Metrics and checks (`frontend/src/lib/geo.ts`)

`computeMetrics` derives units, bedrooms, unit mix, gross floor area (by building type and by use), commercial
floor area, hotel keys, lots, density, lot coverage, FAR, stalls (surface, garage, underground, private,
accessible, EV-ready), required stalls and violations from the placed elements.
Accessible stalls follow the **2010 ADA Standards table 208.2** (1 per 25 up to 100 stalls, stepping up after
that, at least one van-accessible), or a percentage you choose.

### Pro forma (`computeFinance` in `geo.ts`)

```
hard        = Σ floor area per building type × its hard cost per sf (use default if unset)
parking     = surface stalls × cost + garage stalls × cost + underground stalls × cost
sitework    = site area × sitework per sf
soft, contingency = % of (hard + parking + sitework)
financing   = % of (land + hard + parking + sitework + soft + contingency)
total cost  = everything above + land

gross rent  = Σ homes × rent per home × 12
            + Σ retail sf × leasable share × rent per sf          (ground-floor retail)
            + Σ hotel keys × revenue per key × 12
            + Σ commercial sf × leasable share × rent per sf      (office, medical, retail, industrial, …)
EGI         = (gross rent + other income) × (1 − vacancy)
NOI         = EGI − opex per home × homes − operating-cost % of hotel and commercial income
yield on cost = NOI / total cost      value = NOI / cap rate
profit      = value − total cost      spread = yield on cost − cap rate (bps)
```

Defaults (`DEFAULT_FINANCE` in `frontend/src/lib/types.ts`) are generic US Sunbelt wood-frame figures —
$150/sf hard cost, 15 % soft, 5 % contingency, 4 % financing, 5.5 % cap rate. Set your own per plan.

### Options (`frontend/src/lib/options.ts`)

Builds mix variations (current, even, all-of-one-type, one-type-heavy) × height variations (as drawn, taller
— only for apartments, offices, hotels and storage, at most +50 %) × parking variations (garage for 4+ storeys on
a surface plan, surface for low-rise plans in a structure), packs each with the real planner, prices it, removes duplicates and yields to the browser between
batches so the page stays responsive.

### Saving

The editor state lives in a Zustand store (`frontend/src/lib/store.ts`). Each change is committed to the undo
history and autosaved with a `PATCH /projects/:id` about a second later.

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser — Next.js 14"]
    UI["Marketing site<br/>Editor & dashboard"]
    Store["Zustand store<br/>undo · autosave"]
    Planner["Planner<br/>packing · metrics · finance · options"]
    Exp["DXF · glTF · CSV export"]
    UI <--> Store --> Planner
    Store --> Exp
  end
  subgraph API["API — NestJS 10"]
    Auth["Auth (JWT)"]
    Proj["Projects"]
    Lay["Layout (pack / AI)"]
    PDF["PDF export"]
    Zon["Zoning presets"]
  end
  DB[("MongoDB")]
  Claude["Anthropic API<br/>(optional)"]
  Tiles["Esri · OSM · USGS · USFWS<br/>tiles & Nominatim"]

  Store -- REST/JSON --> Proj
  UI --> Auth
  Store --> Lay
  UI --> PDF
  UI --> Zon
  Auth & Proj & PDF --> DB
  Lay --> Claude
  UI --> Tiles
```

- **Frontend:** Next.js 14 (App Router), React-Konva (2D), react-three-fiber / three.js (3D), Leaflet +
  Geoman (map editing), Zustand, Tailwind CSS.
- **Backend:** NestJS 10, Mongoose 8, JWT auth with bcrypt-hashed passwords, pdf-lib, optional Anthropic SDK.
- **Shared code:** the planner (`types.ts`, `geo.ts`, packing) runs in both apps, so the browser re-plans
  instantly while the server can pack and export the same result.

---

## API reference

Base URL `http://localhost:4000`. Routes marked 🔒 need `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Liveness check |
| POST | `/auth/signup` | Create account (+ workspace and sample plan); returns token and user |
| POST | `/auth/login` | Log in; returns token and user |
| GET 🔒 | `/auth/me` | Current user |
| GET 🔒 | `/projects` | List plans in your workspace (without schemes and comments) |
| POST 🔒 | `/projects` | Create a plan (boundary, params, typologies, optional finance) |
| GET 🔒 | `/projects/:id` | Get a plan |
| PATCH 🔒 | `/projects/:id` | Update name, address, boundary, params, typologies, elements, metrics, auto-plan, finance, schemes (≤ 12), status |
| DELETE 🔒 | `/projects/:id` | Delete a plan |
| POST 🔒 | `/projects/:id/comments` | Add a comment (no UI yet) |
| POST 🔒 | `/layout/pack` | Run the planner on the server |
| POST 🔒 | `/layout/generate` | AI layout proposal + pack (heuristic without an API key) |
| GET 🔒 | `/export/:projectId/pdf` | Download the PDF deal sheet |
| GET | `/zoning/presets`, `/zoning/presets/:id` | Example zoning presets |
| GET | `/gis/parcel?address=&lat=&lng=` | Parcel lookup — returns a demo parcel for now |
| POST | `/gis/parcel/snap` | Accepts a drawn boundary (no snapping yet) |
| GET 🔒 | `/api/v1/crm/projects`, `/api/v1/crm/projects/:id` | CRM-style summaries for integrations |
| GET 🔒 | `/api/v1/white-label/config` | Branding config (static for now) |

JSON bodies up to 5 MB are accepted (large plans with many elements).

---

## Data model

Collections in MongoDB:

- **users** — email, bcrypt password hash, name, workspace (`orgId`), plan.
- **projects** — one per plan, scoped to a workspace:

| Field | Contents |
|---|---|
| `name`, `address`, `status` | Plan name, address, deal status |
| `boundary`, `centroid` | GeoJSON polygon (WGS84) and its centre |
| `params` | Setbacks, max stories / coverage / FAR, layout (rows or lots, street width, front yard, open space), parking ratios per home and per use, parking mode and levels, stall geometry, ADA mode, EV-ready %, zoning name |
| `typologies` | Building types: use, size, stories, floor height, beds, homes or keys per building, retail floors, garage spaces, lot size, mix, rent, hard cost, operating costs |
| `elements` | Every placed item in local feet from the centroid: type, category, position, size, rotation, lock |
| `metrics` | Last computed yield and checks |
| `finance` | Pro forma assumptions |
| `schemes` | Up to 12 saved versions (params, typologies, elements, metrics, finance) |
| `autoPlan`, `comments`, timestamps | Editor mode, comments, created/updated |

---

## Project structure

```
backend/src/
  auth/        signup, login, JWT guard, user schema
  projects/    plan CRUD, validation, sample plan
  layout/      server-side packing and optional Claude layout proposals
  export/      PDF deal sheet (pdf-lib)
  zoning/      example zoning presets
  gis/         parcel lookup stub
  collab/      comments / CRM / white-label stubs
  common/      shared types and geometry (synced from frontend)
  packing/     shared planner (synced from frontend)

frontend/src/
  app/(marketing)/   landing, product, solutions, resources, pricing
  app/app/           dashboard, new plan, editor
  components/editor/ controls, finance, yield panel, options / schemes / export / status
  components/plan/   2D (Konva), 3D (three.js), thumbnails, colours
  components/map/    parcel map (Leaflet + Geoman), dashboard map
  components/landing/ hero visual and "See it in action" demo
  components/tools/  free calculators
  content/site.ts    products, roles, typologies, tools, topics (marketing copy)
  lib/               planner (packing, geo, options), store, API client, exporters, templates, formatters

scripts/sync-shared.mjs  copies the shared planner files to the backend
docs/screenshots/        images used in this README
```

---

## Map data and third-party services

All free, with attribution shown on the map:

| Layer | Source |
|---|---|
| Satellite | Esri World Imagery |
| Streets | OpenStreetMap |
| Topographic | OpenTopoMap; USGS Topo (US) |
| Terrain hillshade | Esri World Hillshade |
| Wetlands (US) | US Fish & Wildlife Service, National Wetlands Inventory (WMS) |
| Address search | OpenStreetMap Nominatim (one request per search, no autocomplete) |

These are fine for development and demos. For a paid public launch, move to a commercial plan (Esri,
MapTiler, Mapbox) or self-host tiles and geocoding — the free OSM tile and Nominatim services do not allow
heavy production traffic.

---

## Development

- **Shared planner code.** `types.ts`, `geo.ts` and the packing engine exist in both apps. Edit the frontend
  copies in `frontend/src/lib/`, then run `node scripts/sync-shared.mjs` to update the backend
  (`--check` exits non-zero if they have drifted).
- **Type check.** `npx tsc --noEmit -p .` in `frontend/` and `backend/`.
- **Production build.** `npm run build` in each app; `npm run start` (frontend) and `node dist/main` (backend).
- **Content.** Marketing copy lives in `frontend/src/content/site.ts`; plan templates in
  `frontend/src/lib/templates.ts`; zoning presets in `backend/src/zoning/zoning.controller.ts`.
- **Tests.** There is no automated test suite in the repository yet.

---

## Limitations

- PlotPlanner produces **preliminary test fits for feasibility only.** Zoning presets, ADA counts and cost
  defaults are examples — verify zoning, accessibility, fire access and costs with the local authority and
  your consultants.
- Parcel lines are drawn by hand; official parcel data is not connected yet.
- Buildings are placed in north-facing rows; irregular parcels are packed inside their setback envelope but
  rows are not rotated to fit them.
- Parking is 90° stalls with two-way aisles; garages and underground levels are sized by area per stall, not
  drawn ramp by ramp.
- Buildings are massing blocks: no cores, corridors or unit layouts inside them. Towers are simple extrusions
  (no stepbacks).
- Commercial and industrial models are simplified: rent per sf with a leasable share and operating-cost %;
  data center rent per sf stands in for per-kW pricing; no dock doors, trailer stalls or drive-through stacking yet.
- Lots & streets layouts use straight streets on a rectangular grid; cul-de-sacs and curved streets are not drawn.

---

## Roadmap

- FEMA flood zones, official parcel boundaries and lookup by APN (US counties, Canadian provinces), SSURGO soils and slope
- Angled stalls, one-way aisles, fire-lane checks; garage ramps and podium parking under buildings
- Rotated rows for irregular parcels; building cores, corridors and unit layouts
- Share links, comments and annotations in the UI; team workspaces
- Revit add-in and native SketchUp files
- Dock doors and trailer parking for industrial, drive-through stacking for retail, MW sizing for data centers
- Cul-de-sacs and curved streets for subdivisions; tower stepbacks
- Levered returns (IRR, equity multiple), regional cost and rent libraries
- Chat with your plan, and an MCP connection so AI assistants can create and edit plans
