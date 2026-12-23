# PlotPlanner

Site feasibility in minutes. Find a plot on a free satellite map, outline or size it, and PlotPlanner packs
a true-scale site plan (units, parking, open space) that re-plans live as you change setbacks, unit mix,
parking ratios or the parcel itself. Review it in 2D and 3D, check zoning and parking (ADA table, EV-ready),
see live costs and returns, compare generated options and saved schemes, and export to PDF, DXF, glTF or CSV.

| Part | Stack | Port |
|---|---|---|
| `backend/` | NestJS 10, MongoDB (Mongoose), JWT auth, pdf-lib, optional Anthropic SDK (AI layout) | 4000 |
| `frontend/` | Next.js 14, Leaflet + Esri/OSM tiles, React-Konva (2D), react-three-fiber (3D), Zustand, Tailwind | 3000 |

## Pages

| URL | What it is |
|---|---|
| `/` | Landing page: hero that packs each building type live, and a "See it in action" section (`#demo`) — the real planner in 4 guided steps (generate, edit, returns, export) instead of a video |
| `/product`, `/product/:slug` | Products and add-ons, each marked Live / Beta / On the roadmap |
| `/solutions`, `/solutions/roles/:slug`, `/solutions/typologies/:slug` | Pages per role and building type; live typologies open `/app/new?template=…` |
| `/resources`, `/resources/tools/:slug` | Free calculators with search and topic filter (filters are kept in the URL) |
| `/pricing` | Plans and comparison table |
| `/signup`, `/login` | Email + password accounts (stored in MongoDB, free plan) |
| `/app` | Your plans: deal status per plan, status filter, grid or map view |
| `/app/new` | Search an address, draw or size the parcel on the satellite map, create a plan |
| `/app/project/:id` | Editor: Map / 2D / 3D views, live re-planning, yield, costs & returns, zoning checks, Options, Schemes, Export menu, deal status |

## Run locally

Requires Node 20+ and a local [MongoDB Community Server](https://www.mongodb.com/try/download/community)
running on `127.0.0.1:27017` (on Windows it installs as the `MongoDB` service). The `plotplanner`
database is created automatically; every new account gets a sample plan.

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

### Environment variables

| File | Variable | Required? | Purpose |
|---|---|---|---|
| backend/.env | `PORT` | no (4000) | API port |
| backend/.env | `CORS_ORIGIN` | no | Allowed frontend origin(s), comma-separated |
| backend/.env | `MONGODB_URI` | no | Default `mongodb://127.0.0.1:27017/plotplanner` |
| backend/.env | `JWT_SECRET` | yes in production | Signs login tokens. If unset, a random one is generated at start-up and everyone is logged out on restart |
| backend/.env | `ANTHROPIC_API_KEY` | no | Enables Claude for "AI layout"; otherwise a heuristic layout is used |
| backend/.env | `ANTHROPIC_MODEL` / `ANTHROPIC_EFFORT` | no | Defaults `claude-opus-5-5` / `medium` |
| backend/.env | `REGRID_API_KEY` | no | Reserved for real parcel lookup (not wired yet) |
| frontend/.env.local | `NEXT_PUBLIC_API_URL` | no | Backend URL (default `http://localhost:4000`) |

No API keys are needed to run the full product.

### Planner features

- **Costs & returns** (Finance tab, yield panel): land, hard cost per gross sf, parking per stall, sitework,
  soft costs, contingency, financing; rent per unit type, other income, vacancy, opex and exit cap rate give
  total cost, NOI, yield on cost, value, profit and spread. Defaults are generic US Sunbelt wood-frame
  numbers (`DEFAULT_FINANCE` in `frontend/src/lib/types.ts`); set your own per plan.
- **Options**: re-packs the parcel with unit-mix and height variations, prices each, and lets you sort
  (yield, profit, homes, beds, FAR, parking) and filter (min homes, min yield, passes all checks).
- **Schemes**: save up to 12 versions per plan and compare them in a table; loading one keeps its layout.
- **Parking**: accessible stalls from the ADA 208.2 table (or a percentage) and an EV-ready share.
- **Exports**: PDF (server, true-scale site plan + costs), DXF R12 in feet with layers PARCEL, SETBACK,
  BUILDINGS, PARKING, PARKING_ADA, PARKING_EV, DRIVE_AISLES, OPEN_SPACE, LABELS; glTF binary (.glb) in metres;
  CSV with summary, pro forma and every element. DXF, glTF and CSV are built in the browser.
- **Deal status**: active, on hold, won, passed, completed — shown and filterable on the dashboard.

### Map data

The map uses free sources, with attribution shown on the map:

- Satellite: Esri World Imagery. Streets: OpenStreetMap tiles.
- Terrain: OpenTopoMap and USGS Topo base maps (contours), Esri World Hillshade overlay.
- Wetlands (US): US Fish & Wildlife Service National Wetlands Inventory WMS overlay.
- FEMA flood zones are not included yet: the FEMA NFHL services refused connections from the development
  network, so the layer could not be verified.
- Address search: OpenStreetMap Nominatim (one request per search, no autocomplete).

These are fine for development and demos. For a paid, public launch, move to a commercial plan (Esri,
MapTiler, Mapbox) or self-host tiles and geocoding, since the free OSM tile and Nominatim services do not
allow heavy production traffic.

### Shared planner code

`types.ts`, `geo.ts` and the packing engine exist in both apps. Edit the frontend copies in `frontend/src/lib/`, then run
`node scripts/sync-shared.mjs` to update the backend (`--check` fails if they have drifted).

Marketing content (products, roles, typologies, tools) lives in `frontend/src/content/site.ts`; plan templates in
`frontend/src/lib/templates.ts`.
