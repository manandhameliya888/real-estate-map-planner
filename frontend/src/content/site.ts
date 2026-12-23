/**
 * Marketing-site content: products, roles, typologies and free tools.
 * Every product and typology carries an honest status so pages never promise what the app can't do yet.
 */

export type Status = 'live' | 'beta' | 'roadmap';

export const STATUS_LABEL: Record<Status, string> = {
  live: 'Live',
  beta: 'Beta',
  roadmap: 'On the roadmap',
};

// ---------------------------------------------------------------- products

export type Product = {
  slug: string;
  name: string;
  kind: 'product' | 'add-on';
  status: Status;
  menu: string; // one line for the menu
  headline: string;
  intro: string;
  today: string[]; // what works right now
  next: string[]; // what is planned
  cta: { label: string; href: string };
  tools?: string[]; // related free tools
};

export const PRODUCTS: Product[] = [
  {
    slug: 'site-planner',
    name: 'Site Planner',
    kind: 'product',
    status: 'live',
    menu: 'Turn a parcel into a code-checked site plan in minutes',
    headline: 'From parcel to site plan before your coffee cools',
    intro:
      'Outline any plot on a satellite map and PlotPlanner packs buildings, parking and open space inside your setbacks, then re-plans instantly every time you change an input. Use it to answer “how many units fit?” on the first call, not the third week.',
    today: [
      'Size parcels on free satellite imagery anywhere in the world',
      'Generative layouts for townhomes, garden apartments, walk-ups and subdivisions',
      'Live re-planning as you drag setbacks, unit mix, stories or parking ratios',
      'Hand edits: drag, rotate, duplicate or add buildings, stalls and open space',
      'Live checks for setbacks, parcel line, height, lot coverage, FAR and parking',
      'Generated design options you can sort by yield, profit, homes or beds and filter to compliant ones',
      'Up to 12 saved schemes per plan, compared side by side with the best value in each column highlighted',
      'Map, 2D and 3D views, imperial or metric',
      'Exports: DXF for CAD, glTF 3D model, CSV spreadsheet and a PDF with a true-scale site plan',
      'Deal pipeline: mark plans active, on hold, won, passed or completed and see them all on a map',
    ],
    next: ['Irregular-parcel optimisation and rotated building rows', 'Building cores, corridors and unit layouts inside buildings', 'Share links and annotations for partners', 'Revit add-in and native SketchUp files'],
    cta: { label: 'Start a free plan', href: '/signup' },
    tools: ['unit-density', 'far', 'site-checklist'],
  },
  {
    slug: 'parking-planner',
    name: 'Parking Planner',
    kind: 'product',
    status: 'live',
    menu: 'Surface parking that is laid out and counted for you',
    headline: 'Parking that adds up — automatically',
    intro:
      'Parking usually decides how many homes a site can hold. PlotPlanner lays out double-loaded surface parking with drive aisles and accessible stalls, and keeps the provided-versus-required count in view while you plan.',
    today: [
      'Double-loaded surface parking modules with drive aisles',
      'Accessible stalls sized from the ADA 208.2 table (or your own percentage), with van-accessible count',
      'EV-ready stalls as a share of required parking, shown in green on every view',
      'Stall width, depth and aisle width you can change',
      'Required stalls from your per-unit ratio, checked live',
      'Buildings are trimmed automatically when parking can’t keep up',
    ],
    next: ['Structured parking decks and podium parking', 'Angled stalls and one-way aisles', 'Loading zones and fire-lane checks'],
    cta: { label: 'Try it free', href: '/signup' },
    tools: ['parking-ratio', 'impervious-coverage'],
  },
  {
    slug: 'massing-studio',
    name: 'Massing Studio',
    kind: 'product',
    status: 'beta',
    menu: '3D massing with live yield and sun studies',
    headline: 'See the building before anyone draws it',
    intro:
      'Every plan in PlotPlanner is also a 3D massing model. Orbit around it, scrub the sun through the day and watch yield update as you change heights and footprints.',
    today: ['3D massing of every plan with roof heights from stories', 'Time-of-day sun and shadow preview', 'Live floor area, FAR and density as you edit'],
    next: ['Multi-parcel district models for planners', 'Podium and tower typologies', 'Shadow-hour studies on neighbours'],
    cta: { label: 'Open the 3D demo', href: '/#demo' },
    tools: ['far'],
  },
  {
    slug: 'site-data',
    name: 'Site Data',
    kind: 'add-on',
    status: 'beta',
    menu: 'Terrain, topo and wetland layers on your map',
    headline: 'Know the site’s risks before you spend on it',
    intro:
      'Free public map layers sit right under your plan, so you can spot a wetland or a steep slope before you commit to a layout. Official parcel lines and flood zones are next.',
    today: [
      'US wetlands inventory overlay (US Fish & Wildlife Service)',
      'Terrain hillshade overlay and two topographic base maps with contours (OpenTopoMap, USGS)',
      'Free satellite and street base maps',
      'Zoning presets you can start from (always confirm locally)',
    ],
    next: [
      'FEMA flood zones (NFHL)',
      'Official parcel boundaries and lookup by APN (US county data, Canadian provincial data)',
      'SSURGO soils and slope analysis',
      'Zoning lookups by address',
    ],
    cta: { label: 'Use the free site checklist', href: '/resources/tools/site-checklist' },
    tools: ['site-checklist', 'impervious-coverage'],
  },
  {
    slug: 'pro-forma',
    name: 'Pro Forma',
    kind: 'add-on',
    status: 'live',
    menu: 'Costs, rents and returns that update with your site plan',
    headline: 'Does the plan pencil?',
    intro:
      'Turn units into dollars. Every plan carries its own pro forma: change the layout and total cost, NOI, yield on cost and profit move with it. Options and schemes are ranked on the same numbers.',
    today: [
      'Live pro forma in the planner: land, hard cost per sf, parking, sitework, soft costs, contingency and financing',
      'Rent per unit type, other income, vacancy and operating costs',
      'Yield on cost, value at your cap rate, profit, margin and spread',
      'CSV export of the pro forma for Excel; costs in the PDF report',
      'Free stand-alone pro forma calculator',
    ],
    next: ['Hard-cost and rent libraries by region', 'Levered returns (IRR, equity multiple) and construction draw schedule'],
    cta: { label: 'Try it in the live demo', href: '/#demo' },
    tools: ['pro-forma', 'density-bonus'],
  },
  {
    slug: 'ai-assistant',
    name: 'AI Assistant',
    kind: 'add-on',
    status: 'beta',
    menu: 'Ask for a layout in plain language',
    headline: 'Describe the plan. Get a starting layout.',
    intro:
      'With an Anthropic API key configured, the AI layout button asks Claude to propose building and parking zones for your parcel, then PlotPlanner packs and checks them like any other plan.',
    today: ['AI layout proposals when an Anthropic key is configured (falls back to the built-in planner otherwise)'],
    next: ['Chat with your plan (“add 10 more units, keep parking at 1.5”)', 'MCP connection so AI assistants can create and edit plans'],
    cta: { label: 'Start free', href: '/signup' },
  },
];

// ---------------------------------------------------------------- roles

export type Role = {
  slug: string;
  name: string;
  headline: string;
  intro: string;
  pains: string[];
  helps: { title: string; body: string }[];
  tools: string[];
};

export const ROLES: Role[] = [
  {
    slug: 'developers',
    name: 'Developers',
    headline: 'Kill bad deals early. Move fast on good ones.',
    intro: 'Underwrite more sites with the same team by getting a credible unit count and parking story in minutes.',
    pains: ['Paying for test fits on land you won’t buy', 'Waiting days for a yield number', 'Surprises from parking or coverage late in diligence'],
    helps: [
      { title: 'Yield on day one', body: 'Units, beds, density and floor area from a parcel outline and your product type.' },
      { title: 'Constraints up front', body: 'Setbacks, coverage, FAR and parking checked on every change.' },
      { title: 'Scenario speed', body: 'Change the mix, stories or ratio and see the new yield instantly.' },
      { title: 'Shareable output', body: 'PDF deal sheet with costs and returns for partners and lenders; CSV for your model.' },
    ],
    tools: ['unit-density', 'pro-forma', 'density-bonus'],
  },
  {
    slug: 'architects',
    name: 'Architects',
    headline: 'Spend your hours on design, not on counting stalls.',
    intro: 'Use PlotPlanner for the first pass so your team starts schematic design from a layout that already works.',
    pains: ['Unbilled feasibility studies for prospective clients', 'Re-drawing layouts for every “what if”', 'Explaining trade-offs without visuals'],
    helps: [
      { title: 'Fast test fits', body: 'Generate a compliant starting layout, then refine by hand.' },
      { title: 'Massing in 3D', body: 'Show clients height and sun before schematic design.' },
      { title: 'Your unit types', body: 'Set footprints, stories, bedrooms and homes per building.' },
      { title: 'Live checks', body: 'Know immediately when an edit breaks a setback or coverage limit.' },
    ],
    tools: ['far', 'impervious-coverage'],
  },
  {
    slug: 'contractors',
    name: 'Contractors',
    headline: 'Price work earlier with quantities you can trust.',
    intro: 'Get footprints, floor area, paving and parking counts for preconstruction conversations before drawings exist.',
    pains: ['Budget requests with no drawings', 'Guessing paving and earthwork quantities', 'Late design changes that wreck estimates'],
    helps: [
      { title: 'Quantities from the plan', body: 'Floor area, stall counts and building footprints update live.' },
      { title: 'Earthwork rough-out', body: 'Use the free cut and fill calculator alongside the plan.' },
      { title: 'Compare options', body: 'Re-plan in seconds to price alternates.' },
      { title: 'Into your CAD', body: 'Export the test fit as a layered DXF or a glTF 3D model and keep designing.' },
    ],
    tools: ['cut-fill', 'impervious-coverage', 'parking-ratio'],
  },
  {
    slug: 'civil-engineers',
    name: 'Civil Engineers',
    headline: 'Start grading and stormwater thinking on day one.',
    intro: 'Rough out impervious area, parking fields and earthwork while the site layout is still moving.',
    pains: ['Layouts that ignore drainage and grading', 'Recomputing impervious area for every change', 'Late parking-count fights'],
    helps: [
      { title: 'Impervious area', body: 'Free calculator for coverage limits and stormwater triggers.' },
      { title: 'Cut & fill estimates', body: 'Ballpark import/export volumes and cost.' },
      { title: 'Parking geometry', body: 'Stall and aisle sizes you control, ADA counts included.' },
      { title: 'Shared plan', body: 'One live plan the whole team can look at.' },
    ],
    tools: ['impervious-coverage', 'cut-fill', 'parking-ratio'],
  },
  {
    slug: 'urban-planners',
    name: 'Urban Planners',
    headline: 'Show what a code change would actually build.',
    intro: 'Test how setbacks, height and parking rules translate into homes on real parcels.',
    pains: ['Abstract debates about density', 'Slow consultant studies', 'Hard-to-explain parking trade-offs'],
    helps: [
      { title: 'Rules to buildings', body: 'Change setbacks, stories, FAR or parking and watch yield move.' },
      { title: 'Visual storytelling', body: '3D massing for public meetings.' },
      { title: 'Metric and imperial', body: 'Works in du/ac or du/ha.' },
      { title: 'Repeatable', body: 'Run the same test across many parcels.' },
    ],
    tools: ['unit-density', 'far', 'density-bonus'],
  },
  {
    slug: 'city-planners',
    name: 'City Planners',
    headline: 'Review applications with a quick independent check.',
    intro: 'Sanity-check what an applicant proposes against the code in minutes.',
    pains: ['Long review queues', 'Unclear density bonus math', 'Limited staff for modelling'],
    helps: [
      { title: 'Quick test fit', body: 'Draw the parcel, apply the district rules, compare yields.' },
      { title: 'Bonus math', body: 'Free density bonus calculator.' },
      { title: 'Parking checks', body: 'Required stalls and accessible counts at a glance.' },
      { title: 'Free to start', body: 'No procurement needed to try it.' },
    ],
    tools: ['density-bonus', 'parking-ratio', 'far'],
  },
  {
    slug: 'brokers',
    name: 'Brokers',
    headline: 'Sell the land’s potential, not just its acreage.',
    intro: 'Put a site plan and unit count in your offering memorandum and win listings with it.',
    pains: ['Buyers who can’t picture the site', 'Pricing land without a yield story', 'Waiting on architects for marketing material'],
    helps: [
      { title: 'Yield for listings', body: 'Show what fits: homes, beds and parking.' },
      { title: 'Visuals that sell', body: '2D plans and 3D massing for marketing.' },
      { title: 'PDF deal sheet', body: 'Drop it straight into an OM.' },
      { title: 'Minutes, not weeks', body: 'Do it yourself, for free.' },
    ],
    tools: ['unit-density', 'pro-forma'],
  },
  {
    slug: 'brands',
    name: 'Brands & Franchises',
    headline: 'Screen sites against your prototype fast.',
    intro: 'Check whether your standard footprint, parking and drive-through fit before you send a site to design.',
    pains: ['Hundreds of candidate sites', 'Prototype that has to fit with parking', 'Expensive early diligence'],
    helps: [
      { title: 'Prototype as a type', body: 'Enter your footprint as a building type and test it on any parcel.' },
      { title: 'Parking count', body: 'See stalls provided against your requirement.' },
      { title: 'Coverage checks', body: 'Know immediately if the site is too tight.' },
      { title: 'Roadmap', body: 'Retail and drive-through layouts are planned.' },
    ],
    tools: ['parking-ratio', 'impervious-coverage'],
  },
  {
    slug: 'universities',
    name: 'Universities',
    headline: 'Plan student housing and campus land with confidence.',
    intro: 'Test housing capacity and parking on campus parcels, and teach site planning with a live tool.',
    pains: ['Housing shortfalls', 'Competing uses for limited land', 'Long master-planning cycles'],
    helps: [
      { title: 'Capacity studies', body: 'Beds and units per parcel for different building types.' },
      { title: 'Teaching tool', body: 'Students see how rules shape buildings, instantly.' },
      { title: '3D context', body: 'Massing and sun for committee reviews.' },
      { title: 'Free accounts', body: 'Every student can sign up.' },
    ],
    tools: ['unit-density', 'parking-ratio'],
  },
  {
    slug: 'municipalities',
    name: 'Municipalities',
    headline: 'Find the housing capacity hiding in public land.',
    intro: 'Screen surplus parcels for housing and show councils what each could hold.',
    pains: ['Housing targets to meet', 'Surplus land with unknown potential', 'Consultant budgets'],
    helps: [
      { title: 'Parcel screening', body: 'Quick yield on any parcel with your own rules.' },
      { title: 'Policy testing', body: 'See how parking minimums change housing numbers.' },
      { title: 'Public-ready visuals', body: '3D massing and PDF sheets.' },
      { title: 'Canada and the US', body: 'Imperial or metric, any address.' },
    ],
    tools: ['density-bonus', 'unit-density', 'parking-ratio'],
  },
];

// ---------------------------------------------------------------- typologies

export type Typology = {
  slug: string;
  name: string;
  status: Status;
  template?: string; // id in lib/templates.ts → /app/new?template=<id>
  headline: string;
  intro: string;
  inputs: string[];
  outputs: string[];
  tools: string[];
};

export const TYPOLOGIES: Typology[] = [
  {
    slug: 'multifamily',
    name: 'Multifamily',
    status: 'live',
    template: 'multifamily',
    headline: 'Walk-up and mid-rise apartments',
    intro: '4-storey buildings of studios to 2BRs with surface parking. Set homes per building, stories and parking ratio; the planner trims buildings if parking can’t keep up.',
    inputs: ['Homes per building', 'Stories and footprint', 'Unit mix', 'Parking ratio'],
    outputs: ['Homes and beds', 'Density (du/ac or du/ha)', 'FAR and coverage', 'Stalls provided vs required'],
    tools: ['unit-density', 'parking-ratio', 'pro-forma'],
  },
  {
    slug: 'garden',
    name: 'Garden',
    status: 'live',
    template: 'garden',
    headline: 'Garden-style apartments',
    intro: '3-storey breezeway buildings spaced around surface parking — the workhorse of suburban rental housing.',
    inputs: ['Building size and spacing', 'Homes per building', 'Parking ratio', 'Setbacks'],
    outputs: ['Homes and beds', 'Open space left over', 'Parking count', 'Coverage and FAR'],
    tools: ['unit-density', 'parking-ratio', 'impervious-coverage'],
  },
  {
    slug: 'townhomes',
    name: 'Low-Density',
    status: 'live',
    template: 'townhomes',
    headline: 'Townhomes and low-density housing',
    intro: 'Rows of 2- and 3-storey townhomes. Mix types and widths and watch the count update live.',
    inputs: ['Townhome widths and depths', 'Stories', 'Mix', 'Parking ratio'],
    outputs: ['Homes and beds', 'Density', 'Coverage and FAR', 'Parking'],
    tools: ['unit-density', 'density-bonus'],
  },
  {
    slug: 'subdivision',
    name: 'Subdivision',
    status: 'live',
    template: 'subdivision',
    headline: 'Single-family subdivisions',
    intro: 'Detached homes with side yards. Parking is assumed on each lot, so no shared lot is laid out. Individual lot lines are on the roadmap.',
    inputs: ['House footprints', 'Side-yard spacing', 'Setbacks', 'Coverage limit'],
    outputs: ['Homes', 'Density', 'Coverage', 'Floor area'],
    tools: ['unit-density', 'cut-fill'],
  },
  {
    slug: 'parking',
    name: 'Parking',
    status: 'live',
    headline: 'Surface parking fields',
    intro: 'Every PlotPlanner plan includes a surface parking layout sized to your ratio, with accessible stalls.',
    inputs: ['Ratio per home', 'Accessible %', 'Stall and aisle sizes'],
    outputs: ['Stalls provided vs required', 'Accessible stalls', 'Paved area'],
    tools: ['parking-ratio', 'impervious-coverage'],
  },
  {
    slug: 'urban-planning',
    name: 'Urban Planning',
    status: 'beta',
    headline: 'Massing and policy testing',
    intro: 'Use 3D massing and live yield to test how zoning rules translate into buildings. Multi-parcel district models are on the roadmap.',
    inputs: ['Setbacks, height, FAR, coverage', 'Parking minimums'],
    outputs: ['Homes per parcel', '3D massing', 'Sun preview'],
    tools: ['far', 'density-bonus'],
  },
  {
    slug: 'industrial',
    name: 'Industrial',
    status: 'roadmap',
    headline: 'Warehouses and logistics',
    intro: 'Planned: warehouse footprints with truck courts, dock doors and trailer parking. Until then, use the FAR and coverage calculators for a first check.',
    inputs: ['Building depth', 'Truck court', 'Dock ratio'],
    outputs: ['Building SF', 'Dock doors', 'Trailer stalls'],
    tools: ['far', 'impervious-coverage'],
  },
  {
    slug: 'data-center',
    name: 'Data Center',
    status: 'roadmap',
    headline: 'Data center campuses',
    intro: 'Planned: data halls, power yards and cooling with campus phasing.',
    inputs: ['IT load', 'Hall size', 'Yard and cooling'],
    outputs: ['MW per site', 'Building SF', 'Coverage'],
    tools: ['far', 'impervious-coverage'],
  },
  {
    slug: 'retail',
    name: 'Retail',
    status: 'roadmap',
    headline: 'Retail pads and drive-throughs',
    intro: 'Planned: pad sites, drive-through stacking and parking by gross leasable area.',
    inputs: ['Pad footprint', 'Drive-through stacking', 'Parking per 1,000 sf'],
    outputs: ['GLA', 'Stalls', 'Stacking length'],
    tools: ['parking-ratio', 'impervious-coverage'],
  },
  {
    slug: 'hotel',
    name: 'Hotel',
    status: 'roadmap',
    headline: 'Hotels',
    intro: 'Planned: keys per floor, corridor types and parking per key.',
    inputs: ['Keys', 'Floors', 'Parking per key'],
    outputs: ['Keys', 'Building SF', 'Stalls'],
    tools: ['parking-ratio', 'far'],
  },
];

// ---------------------------------------------------------------- free tools

export type Topic = 'Affordable housing' | 'Multifamily' | 'Parking' | 'Feasibility' | 'Site work' | 'Finance';

export type Tool = {
  slug: string;
  title: string;
  topics: Topic[];
  blurb: string;
};

export const TOOLS: Tool[] = [
  {
    slug: 'density-bonus',
    title: 'Density Bonus Calculator',
    topics: ['Affordable housing', 'Feasibility'],
    blurb: 'Base units, bonus units and affordable set-aside from your site and program.',
  },
  {
    slug: 'unit-density',
    title: 'Unit Count & Density Calculator',
    topics: ['Multifamily', 'Feasibility'],
    blurb: 'How many homes the zoning allows — by density, by FAR, and which one controls.',
  },
  {
    slug: 'parking-ratio',
    title: 'Parking Ratio Calculator',
    topics: ['Parking', 'Multifamily'],
    blurb: 'Required stalls by unit type, guest parking, accessible stalls and paved area.',
  },
  {
    slug: 'far',
    title: 'Floor Area Ratio Calculator',
    topics: ['Feasibility'],
    blurb: 'Maximum floor area, the FAR of a proposal, and the stories it implies.',
  },
  {
    slug: 'cut-fill',
    title: 'Cut & Fill Cost Calculator',
    topics: ['Site work', 'Feasibility'],
    blurb: 'Earthwork volumes, import/export and a ballpark cost.',
  },
  {
    slug: 'impervious-coverage',
    title: 'Impervious Surface Coverage Calculator',
    topics: ['Site work', 'Feasibility'],
    blurb: 'Total impervious area and percentage against your limit.',
  },
  {
    slug: 'pro-forma',
    title: 'Development Pro Forma Calculator',
    topics: ['Finance', 'Multifamily'],
    blurb: 'Cost, NOI, yield on cost and value for a rental project.',
  },
  {
    slug: 'site-checklist',
    title: 'Site Analysis Checklist',
    topics: ['Feasibility', 'Site work'],
    blurb: 'An interactive due-diligence checklist that saves your progress.',
  },
];

export const TOPICS: Topic[] = ['Affordable housing', 'Multifamily', 'Parking', 'Feasibility', 'Site work', 'Finance'];

export const findProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
export const findRole = (slug: string) => ROLES.find((r) => r.slug === slug);
export const findTypology = (slug: string) => TYPOLOGIES.find((t) => t.slug === slug);
export const findTool = (slug: string) => TOOLS.find((t) => t.slug === slug);
