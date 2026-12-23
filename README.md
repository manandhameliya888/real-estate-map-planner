# PlotPlanner

**Site feasibility in minutes.** Outline a parcel on a free satellite map and PlotPlanner packs a
true-scale, code-checked site plan (buildings, parking and open space), then re-plans live as you change
setbacks, unit mix, height, parking or the parcel itself. See yield, costs and returns update on every change,
compare options in 2D and 3D, and export to PDF, CAD (DXF), 3D (glTF) or a spreadsheet.

Built for real-estate developers, brokers, architects and planners in the **US and Canada**, and usable
anywhere (imperial or metric). It answers the first question on any site — *"how much can we build here, and
does it pencil?"* — before anyone pays for a design.

> Free during beta. No API keys are needed to run the whole product locally.

---

## Contents

- [What you can do](#what-you-can-do)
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
- Start from a **building type** (townhomes, garden apartments, walk-up multifamily, single-family
  subdivision) and optionally a **zoning preset** (Austin MF-2/3/4, Denver R-MU-20, Seattle LR2 — examples
  only; always confirm local code).

### 2. Generate a site plan

The planner places buildings in rows inside the setback envelope, lays out a double-loaded parking field for
the required stalls, and marks leftover land as open space — in milliseconds, entirely in the browser.
An optional **AI layout** button asks Claude to propose building and parking zones, which the planner then
packs and checks like any other plan (falls back to the built-in planner when no API key is set).

### 3. Adjust anything — the editor at `/app/project/:id`

| Tab | What you control |
|---|---|
| **Site** | Setbacks (front, sides, rear), max stories, max lot coverage, max FAR, zoning presets, boundary editing |
| **Units** | Unit types: width, depth, stories, bedrooms, homes per building, mix ratio; add or remove types |
| **Parking** | Stalls per home, accessible stalls (ADA 208.2 table or a percentage), EV-ready share, stall width/depth, aisle width |
| **Finance** | Land, hard cost per sf, parking per stall, sitework, soft costs, contingency, financing, rent per unit type, other income, vacancy, opex, exit cap rate |
| **Elements** | Add guest parking, courtyards, playgrounds, trash enclosures, mail kiosks, bike parking, retention ponds, fences, gates or custom blocks |

With **auto-plan** on, every input change re-runs the planner instantly. Drag, rotate, duplicate, lock or
delete any element by hand; auto-plan then pauses so your edits are kept (one click turns it back on).

Three views of the same plan, switched with keys `1` `2` `3`:

- **Map** — the plan drawn on the real site, with satellite, street, topographic, hillshade and US wetlands layers.
- **2D** — true-scale, north-up drawing with scale bar, dimensioned parcel sides, setback envelope, 2 ft snapping, zoom and pan.
- **3D** — buildings extruded by story count, parking striping, landscaping, orbit/zoom, and a time-of-day sun slider with live shadows.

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

The right-hand panel shows units, bedrooms, density, floor area, unit mix, land area, buildable envelope,
coverage, FAR, parking (provided/required, accessible, EV-ready) and a live pro forma: **yield on cost, total
cost, cost per home, NOI, value at cap rate, profit, margin and spread over the cap rate.**

### 6. Compare options and schemes

- **Options** re-packs the parcel with unit-mix and height variations and prices each one. Sort by yield,
  profit, homes, bedrooms, FAR or parking; filter by minimum homes, minimum yield, or "passes all checks";
  apply any option with one click.
- **Schemes** saves up to 12 versions of a plan and compares them side by side, with the best value in each
  column highlighted. Load, rename or delete any scheme; undo brings back what you had.

### 7. Export

| Format | Contents | Built |
|---|---|---|
| **PDF** | Deal summary: yield, unit mix, costs & returns, true-scale site plan with scale bar | Server |
| **DXF** (R12, feet) | Closed polylines on layers `PARCEL`, `SETBACK`, `BUILDINGS`, `PARKING`, `PARKING_ADA`, `PARKING_EV`, `DRIVE_AISLES`, `OPEN_SPACE`, plus `LABELS` — opens in AutoCAD, Revit, Civil 3D | Browser |
| **glTF** (.glb, metres) | 3D massing — Blender, Rhino, SketchUp (via importer), web viewers | Browser |
| **CSV** | Summary, building types, pro forma and every element — for Excel or your own model | Browser |

### 8. Track deals — `/app`

Give each plan a status (**active, on hold, won, passed, completed**). The dashboard shows plan thumbnails
with key numbers, filters by status, and switches to a **map view** with a pin per plan.

### Public website

| Route | What it is |
|---|---|
| `/` | Landing page. The hero packs each building type live; **`/#demo` "See it in action"** runs the real planner in four guided steps (generate → edit → returns → export) instead of a video |
| `/product`, `/product/:slug` | Products and add-ons, each marked Live / Beta / On the roadmap |
| `/solutions`, `/solutions/roles/:slug`, `/solutions/typologies/:slug` | Pages per role (developers, brokers, architects, …) and building type; live typologies open the planner with that template |
| `/resources`, `/resources/tools/:slug` | Free calculators with search and topic filters kept in the URL: density bonus, unit count & density, parking ratio, FAR, cut & fill, impervious coverage, development pro forma, site analysis checklist |
| `/pricing` | Plans and feature comparison |
| `/signup`, `/login` | Email + password accounts; every new account gets a sample plan |

---

## Feature status

| Area | Status |
|---|---|
| Parcel sizing on satellite maps, address search | Live |
| Generative layouts for townhomes, garden, walk-up multifamily, subdivisions | Live |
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
3. Lay a double-loaded parking field (stalls, drive aisle, accessible stalls with access aisles, EV-ready
   stalls) in the south band for the required stall count.
4. Mark leftover pockets as open space.
5. Repeat with several parking/building splits and keep the result that houses the most **fully parked**
   homes. If parking falls short, buildings are trimmed until the requirement is met.

With an AI proposal, the planner packs inside the proposed zones instead of trying splits.

### Metrics and checks (`frontend/src/lib/geo.ts`)

`computeMetrics` derives units, bedrooms, unit mix, gross floor area, density, lot coverage, FAR, stalls
(standard, accessible, EV-ready), required stalls and violations from the placed elements.
Accessible stalls follow the **2010 ADA Standards table 208.2** (1 per 25 up to 100 stalls, stepping up after
that, at least one van-accessible), or a percentage you choose.

### Pro forma (`computeFinance` in `geo.ts`)

```
hard        = gross floor area × hard cost per sf
parking     = stalls × cost per stall
sitework    = site area × sitework per sf
soft, contingency = % of (hard + parking + sitework)
financing   = % of (land + hard + parking + sitework + soft + contingency)
total cost  = everything above + land

gross rent  = Σ homes per type × rent per type × 12   (default rent for untyped homes)
EGI         = (gross rent + other income) × (1 − vacancy)
NOI         = EGI − opex per home × homes
yield on cost = NOI / total cost      value = NOI / cap rate
profit      = value − total cost      spread = yield on cost − cap rate (bps)
```

Defaults (`DEFAULT_FINANCE` in `frontend/src/lib/types.ts`) are generic US Sunbelt wood-frame figures —
$150/sf hard cost, 15 % soft, 5 % contingency, 4 % financing, 5.5 % cap rate. Set your own per plan.

### Options (`frontend/src/lib/options.ts`)

Builds unit-mix variations (current, even, all-of-one-type, one-type-heavy) × height variations (as drawn,
max stories), packs each with the real planner, prices it, removes duplicates and yields to the browser between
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
| `params` | Setbacks, max stories / coverage / FAR, parking ratio and geometry, ADA mode, EV-ready %, zoning name |
| `typologies` | Unit types: size, stories, beds, homes per building, mix, rent |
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
- Surface parking only (90° stalls, two-way aisles).
- Buildings are massing blocks: no cores, corridors or unit layouts inside them.

---

## Roadmap

- FEMA flood zones, official parcel boundaries and lookup by APN (US counties, Canadian provinces), SSURGO soils and slope
- Structured and podium parking, angled stalls, one-way aisles, fire-lane checks
- Rotated rows for irregular parcels; building cores, corridors and unit layouts
- Share links, comments and annotations in the UI; team workspaces
- Revit add-in and native SketchUp files
- Industrial, retail, hotel and data-center typologies
- Levered returns (IRR, equity multiple), regional cost and rent libraries
- Chat with your plan, and an MCP connection so AI assistants can create and edit plans
