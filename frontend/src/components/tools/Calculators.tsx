'use client';

import { useEffect, useState } from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import {
  AREA_UNITS,
  GALLONS_PER_SF_INCH,
  SF_PER_ACRE,
  adaRequired,
  cutFill,
  perHaToPerAc,
  proForma,
  toSqFt,
  vanRequired,
  type AreaUnit,
} from './calcs';
import { Callout, InputGroup, NumField, Result, SelectField, ToolLayout, fmt, money, num, useNum } from './ui';

const pct = (n: number, d = 1) => (Number.isFinite(n) ? `${(n * 100).toFixed(d)}%` : '—');
const pos = (n: number) => (Number.isFinite(n) && n >= 0 ? n : NaN);

// ------------------------------------------------------------ density bonus

function DensityBonus() {
  const [acres, setAcres] = useNum(2);
  const [density, setDensity] = useNum(20);
  const [setAside, setSetAside] = useNum(10);
  const [bonus, setBonus] = useNum(35);
  const [rounding, setRounding] = useState<'up' | 'down'>('up');

  const round = rounding === 'up' ? Math.ceil : Math.floor;
  const a = pos(num(acres));
  const base = round(a * pos(num(density)) - 1e-9);
  const affordable = Math.ceil(base * (pos(num(setAside)) / 100) - 1e-9);
  const bonusUnits = round(base * (pos(num(bonus)) / 100) - 1e-9);
  const total = base + bonusUnits;

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Site & zoning">
            <NumField label="Site area" value={acres} onChange={setAcres} suffix="acres" />
            <NumField label="Base density allowed" value={density} onChange={setDensity} suffix="du/ac" />
            <SelectField
              label="Fractional units"
              value={rounding}
              onChange={setRounding}
              options={[
                { value: 'up', label: 'Round up (e.g. California SDBL)' },
                { value: 'down', label: 'Round down' },
              ]}
            />
          </InputGroup>
          <InputGroup title="Affordable housing program">
            <NumField label="Affordable set-aside" value={setAside} onChange={setSetAside} suffix="% of base" hint="Share of base units restricted as affordable" />
            <NumField label="Density bonus" value={bonus} onChange={setBonus} suffix="%" hint="From your program’s bonus table" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Total homes with bonus" value={fmt(total)} />
          <Result label="Base homes" value={fmt(base)} />
          <Result label="Bonus homes" value={fmt(bonusUnits)} />
          <Result label="Affordable homes" value={fmt(affordable)} />
          <Result label="Market-rate homes" value={fmt(total - affordable)} />
          <Result label="Effective density" value={`${fmt(total / a, 1)} du/ac`} />
        </>
      }
      notes={
        <>
          The bonus percentage and how the set-aside is counted depend on the program. For example, California’s State Density Bonus
          Law scales the bonus with the share and income level of affordable homes, and many US cities and Canadian municipalities run their
          own inclusionary or bonus programs. Confirm with the local planning department.
        </>
      }
    />
  );
}

// ------------------------------------------------------------ unit count & density

function UnitDensity() {
  const [area, setArea] = useNum(3);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('ac');
  const [netPct, setNetPct] = useNum(10);
  const [density, setDensity] = useNum(30);
  const [densityUnit, setDensityUnit] = useState<'ac' | 'ha'>('ac');
  const [far, setFar] = useNum(1.5);
  const [unitSf, setUnitSf] = useNum(950);
  const [eff, setEff] = useNum(85);

  const grossSf = toSqFt(pos(num(area)), areaUnit);
  const netSf = grossSf * (1 - pos(num(netPct)) / 100);
  const duPerAc = densityUnit === 'ac' ? pos(num(density)) : perHaToPerAc(pos(num(density)));
  const byDensity = Math.floor((netSf / SF_PER_ACRE) * duPerAc + 1e-9);
  const farV = num(far);
  const maxGfa = grossSf * farV;
  const byFar = Number.isFinite(farV) && farV > 0 && num(unitSf) > 0 ? Math.floor((maxGfa * (pos(num(eff)) / 100)) / num(unitSf) + 1e-9) : NaN;
  const candidates = [byDensity, byFar].filter(Number.isFinite);
  const allowed = candidates.length ? Math.min(...candidates) : NaN;
  const controls = Number.isFinite(byFar) && byFar < byDensity ? 'FAR' : 'Density';

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Land">
            <NumField label="Lot area (gross)" value={area} onChange={setArea} />
            <SelectField label="Area unit" value={areaUnit} onChange={setAreaUnit} options={AREA_UNITS} />
            <NumField label="Deductions" value={netPct} onChange={setNetPct} suffix="%" hint="Roads, easements, dedications not counted for density" />
          </InputGroup>
          <InputGroup title="Density limit">
            <NumField label="Maximum density" value={density} onChange={setDensity} />
            <SelectField
              label="Density unit"
              value={densityUnit}
              onChange={setDensityUnit}
              options={[
                { value: 'ac', label: 'homes per acre (du/ac)' },
                { value: 'ha', label: 'homes per hectare (du/ha)' },
              ]}
            />
          </InputGroup>
          <InputGroup title="Floor area check (optional)" cols={3}>
            <NumField label="Max FAR" value={far} onChange={setFar} hint="Leave empty to skip" />
            <NumField label="Average home size" value={unitSf} onChange={setUnitSf} suffix="sf net" />
            <NumField label="Building efficiency" value={eff} onChange={setEff} suffix="%" hint="Net ÷ gross floor area" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Homes allowed" value={fmt(allowed)} sub={Number.isFinite(allowed) ? `${controls} controls` : undefined} />
          <Result label="By density" value={fmt(byDensity)} />
          <Result label="By FAR" value={fmt(byFar)} />
          <Result label="Net land" value={`${fmt(netSf / SF_PER_ACRE, 2)} ac`} sub={`${fmt(netSf)} sf`} />
          <Result label="Max floor area" value={Number.isFinite(maxGfa) ? `${fmt(maxGfa)} sf` : '—'} />
          <Result label="Resulting density" value={`${fmt(allowed / (grossSf / SF_PER_ACRE), 1)} du/ac gross`} />
        </>
      }
      notes="Whether density is measured on gross or net land, and whether FAR applies to the whole lot, varies by code. Parking, height and setbacks can lower the real number — test the site in the planner to see what actually fits."
    />
  );
}

// ------------------------------------------------------------ parking ratio

const UNIT_ROWS = [
  { key: 'studio', label: 'Studios', count: 20, ratio: 1 },
  { key: 'one', label: '1 bedroom', count: 50, ratio: 1 },
  { key: 'two', label: '2 bedroom', count: 40, ratio: 1.5 },
  { key: 'three', label: '3+ bedroom', count: 10, ratio: 2 },
];

function ParkingRatio() {
  const [rows, setRows] = useState(UNIT_ROWS.map((r) => ({ ...r, count: String(r.count), ratio: String(r.ratio) })));
  const [guest, setGuest] = useNum(0.2);
  const [sfPerStall, setSfPerStall] = useNum(325);

  const units = rows.reduce((s, r) => s + (pos(num(r.count)) || 0), 0);
  const resident = rows.reduce((s, r) => s + (pos(num(r.count)) || 0) * (pos(num(r.ratio)) || 0), 0);
  const guestStalls = units * (pos(num(guest)) || 0);
  const total = Math.ceil(resident + guestStalls - 1e-9);
  const ada = adaRequired(total);
  const van = vanRequired(ada);
  const paved = total * pos(num(sfPerStall));

  const update = (i: number, key: 'count' | 'ratio', v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Homes and ratios" cols={1}>
            <div className="grid grid-cols-[1fr_120px_120px] gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Type</span>
              <span>Homes</span>
              <span>Stalls / home</span>
            </div>
            {rows.map((r, i) => (
              <div key={r.key} className="grid grid-cols-[1fr_120px_120px] items-center gap-3">
                <span className="text-sm font-medium text-slate-700">{r.label}</span>
                <input aria-label={`${r.label} homes`} inputMode="decimal" value={r.count} onChange={(e) => update(i, 'count', e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-500 focus:outline-none" />
                <input aria-label={`${r.label} stalls per home`} inputMode="decimal" value={r.ratio} onChange={(e) => update(i, 'ratio', e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-500 focus:outline-none" />
              </div>
            ))}
          </InputGroup>
          <InputGroup title="Guests and layout">
            <NumField label="Guest stalls per home" value={guest} onChange={setGuest} />
            <NumField label="Paved area per stall" value={sfPerStall} onChange={setSfPerStall} suffix="sf" hint="Stall plus its share of aisles; 300–350 is typical" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Total stalls required" value={fmt(total)} />
          <Result label="Homes" value={fmt(units)} />
          <Result label="Resident stalls" value={fmt(resident, 1)} />
          <Result label="Guest stalls" value={fmt(guestStalls, 1)} />
          <Result label="Blended ratio" value={units ? `${fmt(total / units, 2)} / home` : '—'} />
          <Result label="Accessible stalls (min.)" value={fmt(ada)} sub={`${fmt(van)} van-accessible`} />
          <Result label="Paved area" value={Number.isFinite(paved) ? `${fmt(paved)} sf` : '—'} sub={Number.isFinite(paved) ? `${fmt(paved / SF_PER_ACRE, 2)} acres` : undefined} />
        </>
      }
      notes="Accessible counts use the general table in the 2010 ADA Standards (208.2). Residential, medical and some other uses have additional rules, and Canadian provinces and municipalities set their own requirements — check your local code and building by-law."
    />
  );
}

// ------------------------------------------------------------ FAR

function FarCalc() {
  const [area, setArea] = useNum(40000);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sf');
  const [far, setFar] = useNum(2);
  const [coverage, setCoverage] = useNum(50);
  const [proposed, setProposed] = useNum(65000);

  const lotSf = toSqFt(pos(num(area)), areaUnit);
  const maxGfa = lotSf * pos(num(far));
  const footprint = lotSf * (pos(num(coverage)) / 100);
  const storiesNeeded = footprint > 0 ? Math.ceil(maxGfa / footprint - 1e-9) : NaN;
  const p = num(proposed);
  const proposedFar = Number.isFinite(p) ? p / lotSf : NaN;
  const ok = Number.isFinite(proposedFar) && proposedFar <= pos(num(far)) + 1e-9;

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Lot and limits">
            <NumField label="Lot area" value={area} onChange={setArea} />
            <SelectField label="Area unit" value={areaUnit} onChange={setAreaUnit} options={AREA_UNITS} />
            <NumField label="Maximum FAR" value={far} onChange={setFar} />
            <NumField label="Maximum lot coverage" value={coverage} onChange={setCoverage} suffix="%" />
          </InputGroup>
          <InputGroup title="Your proposal (optional)" cols={1}>
            <NumField label="Proposed gross floor area" value={proposed} onChange={setProposed} suffix="sf" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Maximum floor area" value={Number.isFinite(maxGfa) ? `${fmt(maxGfa)} sf` : '—'} />
          <Result label="Max building footprint" value={Number.isFinite(footprint) ? `${fmt(footprint)} sf` : '—'} />
          <Result label="Stories to reach max FAR" value={fmt(storiesNeeded)} sub="at full lot coverage" />
          <Result label="Proposed FAR" value={fmt(proposedFar, 2)} />
          {Number.isFinite(proposedFar) && (
            <Callout tone={ok ? 'good' : 'bad'}>
              {ok ? `Within the limit — ${fmt(maxGfa - p)} sf of floor area left.` : `Over the limit by ${fmt(p - maxGfa)} sf.`}
            </Callout>
          )}
        </>
      }
      notes="FAR (floor area ratio) = gross floor area ÷ lot area. What counts as floor area (parking, basements, mechanical space) differs between codes."
    />
  );
}

// ------------------------------------------------------------ cut & fill

function CutFillCalc() {
  const [cutArea, setCutArea] = useNum(20000);
  const [cutDepth, setCutDepth] = useNum(2);
  const [fillArea, setFillArea] = useNum(15000);
  const [fillDepth, setFillDepth] = useNum(1.5);
  const [shrink, setShrink] = useNum(15);
  const [swell, setSwell] = useNum(25);
  const [truck, setTruck] = useNum(12);
  const [rExc, setRExc] = useNum(8);
  const [rComp, setRComp] = useNum(6);
  const [rImp, setRImp] = useNum(28);
  const [rExp, setRExp] = useNum(18);

  const r = cutFill({
    cutAreaSf: pos(num(cutArea)),
    cutDepthFt: pos(num(cutDepth)),
    fillAreaSf: pos(num(fillArea)),
    fillDepthFt: pos(num(fillDepth)),
    shrinkPct: pos(num(shrink)),
    swellPct: pos(num(swell)),
    truckCy: pos(num(truck)),
  });
  const costExc = r.cutBank * pos(num(rExc));
  const costComp = r.fillCompacted * pos(num(rComp));
  const costImp = r.importBank * pos(num(rImp));
  const costExp = r.exportLoose * pos(num(rExp));
  const total = costExc + costComp + costImp + costExp;

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Cut">
            <NumField label="Cut area" value={cutArea} onChange={setCutArea} suffix="sf" />
            <NumField label="Average cut depth" value={cutDepth} onChange={setCutDepth} suffix="ft" />
          </InputGroup>
          <InputGroup title="Fill">
            <NumField label="Fill area" value={fillArea} onChange={setFillArea} suffix="sf" />
            <NumField label="Average fill depth (compacted)" value={fillDepth} onChange={setFillDepth} suffix="ft" />
          </InputGroup>
          <InputGroup title="Soil behaviour" cols={3}>
            <NumField label="Shrinkage" value={shrink} onChange={setShrink} suffix="%" hint="Bank → compacted" />
            <NumField label="Swell" value={swell} onChange={setSwell} suffix="%" hint="Bank → loose (trucked)" />
            <NumField label="Truck capacity" value={truck} onChange={setTruck} suffix="cy" />
          </InputGroup>
          <InputGroup title="Unit costs (illustrative — use local quotes)">
            <NumField label="Excavation" value={rExc} onChange={setRExc} suffix="$/cy bank" />
            <NumField label="Place & compact fill" value={rComp} onChange={setRComp} suffix="$/cy" />
            <NumField label="Imported fill" value={rImp} onChange={setRImp} suffix="$/cy bank" />
            <NumField label="Haul-off & disposal" value={rExp} onChange={setRExp} suffix="$/cy loose" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Estimated earthwork cost" value={money(total)} />
          <Result label="Cut (bank)" value={`${fmt(r.cutBank)} cy`} />
          <Result label="Fill (compacted)" value={`${fmt(r.fillCompacted)} cy`} sub={`needs ${fmt(r.fillBankNeeded)} cy bank`} />
          <Result label="Reused on site" value={`${fmt(r.reusedBank)} cy`} />
          <Result label="Import" value={`${fmt(r.importBank)} cy`} sub={`${fmt(r.importLoads)} truckloads`} />
          <Result label="Export" value={`${fmt(r.exportLoose)} cy loose`} sub={`${fmt(r.exportLoads)} truckloads`} />
          <div className="space-y-1 border-t border-white/10 pt-3 text-xs text-slate-400">
            <p>Excavation {money(costExc)} · Compaction {money(costComp)}</p>
            <p>Import {money(costImp)} · Export {money(costExp)}</p>
          </div>
        </>
      }
      notes="Average-depth estimates are for early budgeting only. Real quantities come from a grading plan and a geotechnical report; shrink and swell factors depend on the soil."
    />
  );
}

// ------------------------------------------------------------ impervious coverage

function Impervious() {
  const [lot, setLot] = useNum(43560);
  const [roof, setRoof] = useNum(12000);
  const [paving, setPaving] = useNum(14000);
  const [walks, setWalks] = useNum(2500);
  const [other, setOther] = useNum(500);
  const [permeable, setPermeable] = useNum(3000);
  const [credit, setCredit] = useNum(50);
  const [max, setMax] = useNum(65);

  const lotSf = pos(num(lot));
  const hard = [roof, paving, walks, other].reduce((s, v) => s + (pos(num(v)) || 0), 0);
  const permeableCounted = (pos(num(permeable)) || 0) * (1 - Math.min(100, pos(num(credit)) || 0) / 100);
  const impervious = hard + permeableCounted;
  const share = impervious / lotSf;
  const maxShare = pos(num(max)) / 100;
  const allowed = lotSf * maxShare;
  const ok = share <= maxShare + 1e-9;

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Lot">
            <NumField label="Lot area" value={lot} onChange={setLot} suffix="sf" hint="1 acre = 43,560 sf" />
            <NumField label="Maximum impervious coverage" value={max} onChange={setMax} suffix="%" />
          </InputGroup>
          <InputGroup title="Hard surfaces">
            <NumField label="Roofs" value={roof} onChange={setRoof} suffix="sf" />
            <NumField label="Driveways & parking" value={paving} onChange={setPaving} suffix="sf" />
            <NumField label="Sidewalks & patios" value={walks} onChange={setWalks} suffix="sf" />
            <NumField label="Other (pads, courts)" value={other} onChange={setOther} suffix="sf" />
          </InputGroup>
          <InputGroup title="Permeable paving">
            <NumField label="Permeable paving area" value={permeable} onChange={setPermeable} suffix="sf" />
            <NumField label="Credit" value={credit} onChange={setCredit} suffix="% pervious" hint="How much your code treats as pervious" />
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Impervious coverage" value={pct(share)} />
          {Number.isFinite(share) && Number.isFinite(maxShare) && (
            <Callout tone={ok ? 'good' : 'bad'}>
              {ok ? `Within the ${fmt(maxShare * 100)}% limit — ${fmt(allowed - impervious)} sf to spare.` : `Over the limit by ${fmt(impervious - allowed)} sf.`}
            </Callout>
          )}
          <Result label="Impervious area" value={`${fmt(impervious)} sf`} />
          <Result label="Allowed" value={`${fmt(allowed)} sf`} />
          <Result label="Pervious area" value={`${fmt(lotSf - impervious)} sf`} />
          <Result label="Runoff from a 1-inch storm" value={`${fmt(impervious * GALLONS_PER_SF_INCH)} gal`} sub="from impervious surfaces" />
        </>
      }
      notes="Definitions of impervious surface and credits for permeable paving, green roofs and gravel vary widely. Stormwater rules may also be triggered by new impervious area, not just the total."
    />
  );
}

// ------------------------------------------------------------ pro forma

function ProForma() {
  const f = {
    units: useNum(120),
    unitSf: useNum(850),
    efficiencyPct: useNum(85),
    landCost: useNum(3000000),
    hardPerGsf: useNum(210),
    softPct: useNum(20),
    contingencyPct: useNum(5),
    financingPct: useNum(6),
    rent: useNum(2100),
    otherIncome: useNum(50),
    vacancyPct: useNum(5),
    opexPerUnit: useNum(6500),
    capRatePct: useNum(5.25),
  };
  const v = Object.fromEntries(Object.entries(f).map(([k, [s]]) => [k, pos(num(s))])) as Record<keyof typeof f, number>;
  const r = proForma(v);
  const field = (k: keyof typeof f, label: string, suffix?: string, hint?: string) => (
    <NumField label={label} value={f[k][0]} onChange={f[k][1]} suffix={suffix} hint={hint} />
  );

  return (
    <ToolLayout
      inputs={
        <>
          <InputGroup title="Program" cols={3}>
            {field('units', 'Homes')}
            {field('unitSf', 'Average home size', 'sf net')}
            {field('efficiencyPct', 'Building efficiency', '%')}
          </InputGroup>
          <InputGroup title="Costs">
            {field('landCost', 'Land', '$')}
            {field('hardPerGsf', 'Hard cost', '$/gross sf')}
            {field('softPct', 'Soft costs', '% of hard', 'Design, permits, fees, legal')}
            {field('contingencyPct', 'Contingency', '% of hard')}
            {field('financingPct', 'Financing & carry', '% of cost')}
          </InputGroup>
          <InputGroup title="Income">
            {field('rent', 'Average rent', '$/home/month')}
            {field('otherIncome', 'Other income', '$/home/month', 'Parking, storage, fees')}
            {field('vacancyPct', 'Vacancy & credit loss', '%')}
            {field('opexPerUnit', 'Operating expenses', '$/home/year', 'Incl. taxes, insurance, management')}
            {field('capRatePct', 'Exit cap rate', '%')}
          </InputGroup>
        </>
      }
      results={
        <>
          <Result big label="Yield on cost" value={pct(r.yieldOnCost, 2)} sub={Number.isFinite(r.spreadBps) ? `${fmt(r.spreadBps)} bps over the cap rate` : undefined} />
          <Result label="Total development cost" value={money(r.total)} sub={`${money(r.perUnit)} per home`} />
          <Result label="Gross floor area" value={`${fmt(r.gsf)} sf`} />
          <Result label="Net operating income" value={money(r.noi)} sub="per year, stabilised" />
          <Result label="Value at exit cap" value={money(r.value)} />
          <Result label="Profit" value={money(r.profit)} sub={`${pct(r.margin)} on cost`} />
          <Callout tone={r.spreadBps >= 100 ? 'good' : r.spreadBps >= 0 ? 'info' : 'bad'}>
            {r.spreadBps >= 100
              ? 'Healthy spread — worth a closer look.'
              : r.spreadBps >= 0
                ? 'Thin spread — most lenders and investors look for more.'
                : 'Negative spread — the project is worth less than it costs.'}
          </Callout>
        </>
      }
      notes="A back-of-the-envelope pro forma with illustrative defaults: no lease-up, phasing, debt sizing or taxes. Use it to compare scenarios, not to underwrite a loan."
    />
  );
}

// ------------------------------------------------------------ site analysis checklist

const CHECKLIST: { title: string; items: string[] }[] = [
  {
    title: 'Ownership & title',
    items: ['Confirm owner and legal description', 'Order a title report; note encumbrances', 'Map easements and rights-of-way', 'Check covenants, deed restrictions and HOA rules'],
  },
  {
    title: 'Zoning & entitlements',
    items: [
      'Zoning district and permitted uses',
      'Density, FAR, height and lot coverage limits',
      'Setbacks and parking minimums',
      'Overlay districts and design guidelines',
      'Approval path: by-right or discretionary, and timeline',
      'Affordable / inclusionary requirements and incentives',
    ],
  },
  {
    title: 'Physical site',
    items: [
      'Boundary and topographic survey (ALTA/NSPS in the US)',
      'Slopes and grading constraints',
      'Geotechnical report: soils, groundwater, bearing capacity',
      'Flood zone (FEMA maps in the US; provincial floodplain maps in Canada)',
      'Wetlands, streams and required buffers',
      'Protected trees and habitat',
    ],
  },
  {
    title: 'Environmental',
    items: [
      'Phase I Environmental Site Assessment (ASTM E1527-21 / CSA Z768)',
      'Past uses: fuel stations, dry cleaners, industry',
      'Underground storage tanks',
      'Asbestos and lead survey if demolishing',
    ],
  },
  {
    title: 'Utilities & access',
    items: ['Water and sewer capacity and connection points', 'Storm drainage outfall', 'Power, gas and telecom', 'Road access, driveway locations and sight lines', 'Traffic study triggers', 'Transit and walkability'],
  },
  {
    title: 'Market & money',
    items: ['Comparable rents or sale prices', 'Impact, permit and connection fees', 'Property taxes', 'Construction cost benchmarks', 'Financing and incentive programs'],
  },
  {
    title: 'Neighbours & community',
    items: ['Adjacent uses and nuisances', 'History of community opposition', 'Heritage or historic designations', 'View and shadow sensitivities'],
  },
];

const CHECKLIST_KEY = 'plotplanner-site-checklist';

function SiteChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}'));
    } catch {
      /* ignore bad saved data */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(CHECKLIST_KEY, JSON.stringify(done));
  }, [done, loaded]);

  const all = CHECKLIST.flatMap((s) => s.items.map((i) => `${s.title}/${i}`));
  const count = all.filter((k) => done[k]).length;

  return (
    <div>
      <div className="sticky top-16 z-10 -mx-6 mb-6 flex flex-wrap items-center gap-4 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur print:static">
        <div className="min-w-[200px] flex-1">
          <div className="flex justify-between text-sm font-semibold">
            <span>
              {count} of {all.length} done
            </span>
            <span className="text-teal-700">{Math.round((count / all.length) * 100)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${(count / all.length) * 100}%` }} />
          </div>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 print:hidden">
          <Printer size={15} /> Print
        </button>
        <button
          type="button"
          onClick={() => window.confirm('Clear all ticks?') && setDone({})}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 print:hidden"
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {CHECKLIST.map((s) => {
          const n = s.items.filter((i) => done[`${s.title}/${i}`]).length;
          return (
            <fieldset key={s.title} className="rounded-2xl border border-slate-200 p-6">
              <legend className="px-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                {s.title} <span className="font-normal text-slate-400">· {n}/{s.items.length}</span>
              </legend>
              <ul className="space-y-2">
                {s.items.map((i) => {
                  const k = `${s.title}/${i}`;
                  return (
                    <li key={k}>
                      <label className="flex cursor-pointer gap-3 rounded-lg p-1.5 hover:bg-slate-50">
                        <input type="checkbox" checked={!!done[k]} onChange={(e) => setDone({ ...done, [k]: e.target.checked })} className="mt-0.5 h-4 w-4 accent-teal-600" />
                        <span className={`text-sm ${done[k] ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{i}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-slate-400">Your ticks are saved in this browser only. This list is a starting point, not legal or engineering advice.</p>
    </div>
  );
}

// ------------------------------------------------------------ registry

const CALCULATORS: Record<string, () => JSX.Element> = {
  'density-bonus': DensityBonus,
  'unit-density': UnitDensity,
  'parking-ratio': ParkingRatio,
  far: FarCalc,
  'cut-fill': CutFillCalc,
  'impervious-coverage': Impervious,
  'pro-forma': ProForma,
  'site-checklist': SiteChecklist,
};

export function ToolRenderer({ slug }: { slug: string }) {
  const C = CALCULATORS[slug];
  return C ? <C /> : null;
}
