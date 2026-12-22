# PlotPlanner

Site feasibility in minutes. Find a plot on a free satellite map, outline or size it, and PlotPlanner packs
a true-scale site plan (units, parking, open space) that re-plans live as you change setbacks, unit mix,
parking ratios or the parcel itself. Review it in 2D and 3D, check zoning, and export a PDF deal sheet.

| Part | Stack | Port |
|---|---|---|
| `backend/` | NestJS 10, MongoDB (Mongoose), JWT auth, pdf-lib, optional Anthropic SDK (AI layout) | 4000 |
| `frontend/` | Next.js 14, Leaflet + Esri/OSM tiles, React-Konva (2D), react-three-fiber (3D), Zustand, Tailwind | 3000 |

## Pages

| URL | What it is |
|---|---|
| `/` | Landing page with a live, interactive 2D/3D demo of the planner |
| `/signup`, `/login` | Email + password accounts (stored in MongoDB, free plan) |
| `/app` | Your plans |
| `/app/new` | Search an address, draw or size the parcel on the satellite map, create a plan |
| `/app/project/:id` | Editor: Map / 2D / 3D views, live re-planning, yield and zoning checks, PDF export |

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

### Map data

The map uses free sources, with attribution shown on the map:

- Satellite: Esri World Imagery. Streets: OpenStreetMap tiles.
- Address search: OpenStreetMap Nominatim (one request per search, no autocomplete).

These are fine for development and demos. For a paid, public launch, move to a commercial plan (Esri,
MapTiler, Mapbox) or self-host tiles and geocoding, since the free OSM tile and Nominatim services do not
allow heavy production traffic.
