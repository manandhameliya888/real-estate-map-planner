'use client';

import { useEffect, useState } from 'react';
import { Banknote, Building2, Car, LandPlot, Plus, Shapes, Trash2, Eye, EyeOff } from 'lucide-react';
import { useEditorStore, type ControlsTab } from '@/lib/store';
import { FinanceTab } from './FinancePanel';
import { api } from '@/lib/api';
import { adaStallsNeeded, boundingBox, buildingHeightFt, polygonAreaSqFt, polygonEdgeLengthsFt, polygonToLocalFt, useOf } from '@/lib/geo';
import { fmtArea, fmtLand, fmtLength } from '@/lib/format';
import { BUILDING_USES, DEFAULT_PARKING_RATIOS, PALETTE_DEFAULTS, USE_DEFAULTS, type BuildingUse, type PlanElementCategory, type ZoningPreset } from '@/lib/types';
import { PLAN_TEMPLATES, TEMPLATE_GROUPS } from '@/lib/templates';
import { LengthField, Segmented, SliderField } from '@/components/ui/Fields';
import { CATEGORY_LABELS, TYPOLOGY_COLORS } from '@/components/plan/colors';


const TABS: Array<{ id: ControlsTab; label: string; icon: typeof LandPlot }> = [
  { id: 'site', label: 'Site', icon: LandPlot },
  { id: 'units', label: 'Buildings', icon: Building2 },
  { id: 'parking', label: 'Parking', icon: Car },
  { id: 'finance', label: 'Finance', icon: Banknote },
  { id: 'elements', label: 'Elements', icon: Shapes },
];

export function ControlsPanel() {
  const tab = useEditorStore((s) => s.controlsTab);
  const setTab = useEditorStore((s) => s.setControlsTab);
  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-5 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
              tab === t.id
                ? 'border-b-2 border-teal-500 text-teal-700'
                : 'border-b-2 border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {tab === 'site' && <SiteTab />}
        {tab === 'units' && <UnitsTab />}
        {tab === 'parking' && <ParkingTab />}
        {tab === 'finance' && <FinanceTab />}
        {tab === 'elements' && <ElementsTab />}
      </div>
    </div>
  );
}

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function SiteTab() {
  const params = useEditorStore((s) => s.params);
  const setParams = useEditorStore((s) => s.setParams);
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const setView = useEditorStore((s) => s.setView);
  const [presets, setPresets] = useState<ZoningPreset[]>([]);

  useEffect(() => {
    api.zoningPresets().then(setPresets).catch(() => setPresets([]));
  }, []);

  const site = polygonToLocalFt(boundary, centroid);
  const area = polygonAreaSqFt(site);
  const perimeter = polygonEdgeLengthsFt(site).reduce((a, b) => a + b, 0);
  const box = boundingBox(site);

  return (
    <>
      <Section title="Parcel">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <Stat label="Land area" value={fmtLand(area, unitSystem)} sub={fmtArea(area, unitSystem)} />
          <Stat label="Perimeter" value={fmtLength(perimeter, unitSystem)} sub={`${site.length} sides`} />
          <Stat label="Frontage (E–W)" value={fmtLength(box.maxX - box.minX, unitSystem)} />
          <Stat label="Depth (N–S)" value={fmtLength(box.maxY - box.minY, unitSystem)} />
        </div>
        <button
          type="button"
          onClick={() => setView('map')}
          className="w-full rounded-md border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-500 hover:text-teal-700"
        >
          Adjust boundary on satellite map
        </button>
      </Section>

      <Section title="Zoning">
        <select
          className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs"
          value=""
          onChange={(e) => {
            const p = presets.find((x) => x.id === e.target.value);
            if (!p) return;
            setParams({
              zoningDistrict: `${p.jurisdiction} ${p.district}`,
              frontSetbackFt: p.frontSetbackFt,
              sideSetbackFt: p.sideSetbackFt,
              rearSetbackFt: p.rearSetbackFt,
              maxStories: p.maxStories,
              maxLotCoveragePct: p.maxLotCoveragePct,
              maxFar: p.maxFar,
              parkingStallsPerUnit: p.parkingStallsPerUnit,
            });
          }}
        >
          <option value="">Apply a zoning preset…</option>
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.jurisdiction} — {p.district}
            </option>
          ))}
        </select>
        <input
          className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-xs"
          value={params.zoningDistrict}
          onChange={(e) => setParams({ zoningDistrict: e.target.value })}
          aria-label="Zoning district name"
        />
        <p className="text-[11px] leading-snug text-slate-400">
          Presets are examples — always confirm against the local code.
        </p>
      </Section>

      <Section title="Setbacks">
        <LengthField system={unitSystem} label="Front (north)" value={params.frontSetbackFt} min={0} max={80} onChange={(v) => setParams({ frontSetbackFt: v })} />
        <LengthField system={unitSystem} label="Sides (east / west)" value={params.sideSetbackFt} min={0} max={60} onChange={(v) => setParams({ sideSetbackFt: v })} />
        <LengthField system={unitSystem} label="Rear (south)" value={params.rearSetbackFt} min={0} max={80} onChange={(v) => setParams({ rearSetbackFt: v })} />
      </Section>

      <Section title="Layout">
        <Segmented
          value={params.siteLayout ?? 'rows'}
          onChange={(v) => setParams({ siteLayout: v })}
          options={[
            { value: 'rows', label: 'Buildings & parking', title: 'Buildings in rows with a shared parking lot or garage' },
            { value: 'lots', label: 'Lots & streets', title: 'Subdivide into lots along new streets — houses, plexes, manufactured homes' },
          ]}
        />
        {(params.siteLayout ?? 'rows') === 'lots' && (
          <>
            <LengthField system={unitSystem} label="Street right-of-way" value={params.streetWidthFt ?? 50} min={24} max={80} onChange={(v) => setParams({ streetWidthFt: v })} hint="Local streets are often 50–60 ft (15–18 m) incl. sidewalks" />
            <LengthField system={unitSystem} label="Front yard" value={params.frontYardFt ?? 20} min={0} max={50} onChange={(v) => setParams({ frontYardFt: v })} hint="House setback from the street" />
            <SliderField label="Park / open space" value={params.openSpacePct ?? 8} min={0} max={30} suffix="%" onChange={(v) => setParams({ openSpacePct: v })} hint="Share of land kept as a community park" />
          </>
        )}
      </Section>

      <Section title="Massing limits">
        <SliderField label="Max stories" value={params.maxStories} min={1} max={80} onChange={(v) => setParams({ maxStories: v })} />
        <SliderField label="Max lot coverage" value={params.maxLotCoveragePct} min={10} max={100} suffix="%" onChange={(v) => setParams({ maxLotCoveragePct: v })} />
        <SliderField label="Max FAR" value={params.maxFar} min={0.1} max={20} step={0.05} onChange={(v) => setParams({ maxFar: v })} hint="Floor area ratio = total floor area ÷ land area" />
      </Section>
    </>
  );
}

function UnitsTab() {
  const typologies = useEditorStore((s) => s.typologies);
  const params = useEditorStore((s) => s.params);
  const updateTypology = useEditorStore((s) => s.updateTypology);
  const addTypology = useEditorStore((s) => s.addTypology);
  const removeTypology = useEditorStore((s) => s.removeTypology);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const total = typologies.reduce((s, t) => s + t.mixRatio, 0) || 1;
  const lots = (params.siteLayout ?? 'rows') === 'lots';

  return (
    <Section
      title="Building types"
      right={
        <select
          aria-label="Add building type"
          value=""
          onChange={(e) => {
            const [tplId, typoId] = e.target.value.split('::');
            const src = PLAN_TEMPLATES.find((p) => p.id === tplId)?.typologies.find((t) => t.id === typoId);
            if (src) addTypology({ ...src, mixRatio: 0.3 });
            else if (e.target.value === 'blank') addTypology();
          }}
          className="max-w-[9.5rem] rounded-md border-0 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100"
        >
          <option value="">+ Add type…</option>
          <option value="blank">Townhome (blank)</option>
          {TEMPLATE_GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {PLAN_TEMPLATES.filter((p) => p.group === g).flatMap((p) =>
                p.typologies.map((t) => (
                  <option key={`${p.id}::${t.id}`} value={`${p.id}::${t.id}`}>
                    {t.name}
                  </option>
                )),
              )}
            </optgroup>
          ))}
        </select>
      }
    >
      {typologies.map((t, i) => {
        const use = useOf(t);
        const gfa = t.widthFt * t.depthFt * t.stories;
        return (
          <div key={t.id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3" data-testid="building-type">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] }} />
              <input
                className="min-w-0 flex-1 rounded border border-transparent px-1 py-0.5 text-sm font-semibold hover:border-slate-200 focus:border-teal-500 focus:outline-none"
                value={t.name}
                onChange={(e) => updateTypology(t.id, { name: e.target.value })}
                aria-label="Building type name"
              />
              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                {Math.round((t.mixRatio / total) * 100)}%
              </span>
              {typologies.length > 1 && (
                <button type="button" onClick={() => removeTypology(t.id)} className="text-slate-300 hover:text-red-500" title="Remove building type">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
              Use
              <select
                aria-label="Building use"
                value={use}
                onChange={(e) => {
                  const next = e.target.value as BuildingUse;
                  updateTypology(t.id, {
                    use: next,
                    // Rooms for hotels, homes for residential; other uses are measured by floor area
                    unitsPerBuilding: next === 'hotel' ? Math.max(40, t.unitsPerBuilding ?? 0) : next === 'residential' ? t.unitsPerBuilding : undefined,
                    rentMonthly: next === 'hotel' ? 3300 : next === 'residential' ? t.rentMonthly : undefined,
                    hardCostPerSf: undefined,
                    rentPerSfYear: undefined,
                    opexPct: undefined,
                    efficiencyPct: undefined,
                    storyHeightFt: undefined,
                  });
                }}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs"
              >
                {BUILDING_USES.map((u) => (
                  <option key={u} value={u}>
                    {USE_DEFAULTS[u].label}
                  </option>
                ))}
              </select>
            </label>
            <SliderField label="Share of mix" value={Math.round(t.mixRatio * 100)} min={0} max={100} suffix="%" onChange={(v) => updateTypology(t.id, { mixRatio: v / 100 })} />
            <div className="grid grid-cols-2 gap-3">
              <LengthField system={unitSystem} label="Width" value={t.widthFt} min={12} max={600} onChange={(v) => updateTypology(t.id, { widthFt: v })} />
              <LengthField system={unitSystem} label="Depth" value={t.depthFt} min={12} max={600} onChange={(v) => updateTypology(t.id, { depthFt: v })} />
              <SliderField label="Stories" value={t.stories} min={1} max={80} onChange={(v) => updateTypology(t.id, { stories: v })} />
              {use === 'residential' ? (
                <SliderField label="Beds / home" value={t.beds ?? 1} min={0} max={6} onChange={(v) => updateTypology(t.id, { beds: v })} />
              ) : (
                <LengthField system={unitSystem} label="Floor height" value={t.storyHeightFt ?? USE_DEFAULTS[use].storyHeightFt} min={8} max={50} step={0.5} onChange={(v) => updateTypology(t.id, { storyHeightFt: v })} />
              )}
            </div>
            {use === 'residential' && (
              <>
                <SliderField
                  label="Homes per building"
                  value={t.unitsPerBuilding ?? 1}
                  min={1}
                  max={600}
                  onChange={(v) => updateTypology(t.id, { unitsPerBuilding: v })}
                  hint="1 for houses and townhomes, 2–4 for plexes, 12–400 for apartments and towers"
                />
                <div className="grid grid-cols-2 gap-3">
                  <SliderField label="Retail floors" value={t.retailFloors ?? 0} min={0} max={Math.min(3, Math.max(0, t.stories - 1))} onChange={(v) => updateTypology(t.id, { retailFloors: v })} />
                  <SliderField label="Garage / home" value={t.garageSpaces ?? 0} min={0} max={3} onChange={(v) => updateTypology(t.id, { garageSpaces: v })} />
                </div>
              </>
            )}
            {use === 'hotel' && (
              <SliderField label="Rooms (keys) per building" value={t.unitsPerBuilding ?? 100} min={10} max={1000} onChange={(v) => updateTypology(t.id, { unitsPerBuilding: v })} />
            )}
            {use !== 'residential' && use !== 'hotel' && (
              <SliderField
                label="Leasable share"
                value={t.efficiencyPct ?? USE_DEFAULTS[use].efficiencyPct}
                min={40}
                max={100}
                suffix="%"
                onChange={(v) => updateTypology(t.id, { efficiencyPct: v })}
                hint="Rentable ÷ gross floor area"
              />
            )}
            {lots && (
              <div className="grid grid-cols-2 gap-3">
                <LengthField system={unitSystem} label="Lot width" value={t.lotWidthFt ?? t.widthFt + 2 * t.minNeighborSetbackFt} min={16} max={300} onChange={(v) => updateTypology(t.id, { lotWidthFt: v })} />
                <LengthField system={unitSystem} label="Lot depth" value={t.lotDepthFt ?? 110} min={40} max={400} onChange={(v) => updateTypology(t.id, { lotDepthFt: v })} />
              </div>
            )}
            <LengthField system={unitSystem} label={lots ? 'Side yard (each side)' : 'Gap to neighbours'} value={t.minNeighborSetbackFt} min={0} max={200} onChange={(v) => updateTypology(t.id, { minNeighborSetbackFt: v })} />
            <p className="text-[10px] tabular-nums text-slate-400">
              {fmtArea(gfa, unitSystem)} floor area per building · {Math.round(buildingHeightFt(t))} ft tall
            </p>
          </div>
        );
      })}
    </Section>
  );
}

function ParkingTab() {
  const params = useEditorStore((s) => s.params);
  const metrics = useEditorStore((s) => s.metrics);
  const required = metrics.requiredStalls ?? Math.ceil(metrics.unitCount * params.parkingStallsPerUnit);
  const setParams = useEditorStore((s) => s.setParams);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const typologies = useEditorStore((s) => s.typologies);
  const mode = params.parkingMode ?? 'surface';
  const hasHomes = typologies.some((t) => useOf(t) === 'residential');
  // Ratios per 1,000 sf (or per room) for the non-residential uses in the plan; 'residential' here means ground-floor retail
  const usesPresent = Array.from(
    new Set(
      typologies.flatMap((t) => {
        const u = useOf(t);
        if (u !== 'residential') return [u];
        return (t.retailFloors ?? 0) > 0 && !typologies.some((x) => useOf(x) === 'retail') ? ['residential' as BuildingUse] : [];
      }),
    ),
  );
  return (
    <>
      <Section title="Where cars park">
        <Segmented
          value={mode}
          onChange={(v) => setParams({ parkingMode: v })}
          options={[
            { value: 'surface', label: 'Surface lot' },
            { value: 'garage', label: 'Garage', title: 'Above-grade parking structure' },
            { value: 'underground', label: 'Underground', title: 'Below-grade parking under the buildings' },
          ]}
        />
        {mode === 'garage' && (
          <SliderField label="Garage levels (max)" value={params.garageLevels ?? 4} min={1} max={12} onChange={(v) => setParams({ garageLevels: v })} hint="About 330 sf per stall including ramps and aisles" />
        )}
        {mode === 'underground' && (
          <SliderField label="Levels below grade (max)" value={params.undergroundLevels ?? 2} min={1} max={6} onChange={(v) => setParams({ undergroundLevels: v })} hint="Fills the buildable area, about 350 sf per stall" />
        )}
        <p className="text-[11px] leading-snug text-slate-500">
          {metrics.parkingStalls} provided of {required} required
          {(metrics.garageStalls ?? 0) > 0 && ` · ${metrics.garageStalls} in garage`}
          {(metrics.undergroundStalls ?? 0) > 0 && ` · ${metrics.undergroundStalls} below grade (${metrics.undergroundLevelsUsed} level${metrics.undergroundLevelsUsed === 1 ? '' : 's'})`}
          {(metrics.privateStalls ?? 0) > 0 && ` · ${metrics.privateStalls} in private garages/driveways`}
        </p>
      </Section>
      <Section title="Requirement">
        {hasHomes && (
          <SliderField label="Stalls per home" value={params.parkingStallsPerUnit} min={0} max={3} step={0.05} onChange={(v) => setParams({ parkingStallsPerUnit: v })} />
        )}
        {usesPresent.map((u) => (
          <SliderField
            key={u}
            label={u === 'hotel' ? 'Stalls per hotel room' : u === 'residential' ? 'Retail stalls per 1,000 sf' : `${USE_DEFAULTS[u].label} stalls per 1,000 sf`}
            value={params.parkingRatios?.[u === 'residential' ? 'retail' : u] ?? DEFAULT_PARKING_RATIOS[u === 'residential' ? 'retail' : u]}
            min={0}
            max={u === 'hotel' ? 2 : 10}
            step={0.05}
            onChange={(v) => setParams({ parkingRatios: { ...params.parkingRatios, [u === 'residential' ? 'retail' : u]: v } })}
          />
        ))}
      </Section>
      <Section title="Accessible stalls">
        <Segmented
          value={params.adaMode ?? 'table'}
          onChange={(v) => setParams({ adaMode: v })}
          options={[
            { value: 'table', label: 'ADA table', title: '2010 ADA Standards, table 208.2' },
            { value: 'percent', label: 'Percentage' },
          ]}
        />
        {(params.adaMode ?? 'table') === 'percent' ? (
          <SliderField label="Accessible stalls" value={params.adaStallPct} min={0} max={10} step={0.5} suffix="%" onChange={(v) => setParams({ adaStallPct: v })} />
        ) : (
          <p className="text-[11px] leading-relaxed text-slate-500">
            {required} required stalls → <b className="text-slate-700">{adaStallsNeeded(required, params)}</b> accessible, at least{' '}
            {Math.ceil(adaStallsNeeded(required, params) / 6)} van-accessible (2010 ADA Standards 208.2). Canadian and residential rules can differ.
          </p>
        )}
      </Section>
      <Section title="EV charging">
        <SliderField label="EV-ready stalls" value={params.evReadyPct ?? 0} min={0} max={100} step={1} suffix="%" onChange={(v) => setParams({ evReadyPct: v })} hint="Share of required stalls with a charger or conduit. Many US and Canadian codes now set 10–20%+." />
      </Section>
      <Section title="Stall geometry">
        <LengthField system={unitSystem} label="Stall width" value={params.parkingStallWidthFt ?? 9} min={7.5} max={11} step={0.5} onChange={(v) => setParams({ parkingStallWidthFt: v })} />
        <LengthField system={unitSystem} label="Stall depth" value={params.parkingStallDepthFt ?? 18} min={15} max={21} step={0.5} onChange={(v) => setParams({ parkingStallDepthFt: v })} />
        <LengthField system={unitSystem} label="Drive aisle" value={params.driveAisleWidthFt ?? 24} min={12} max={30} step={1} onChange={(v) => setParams({ driveAisleWidthFt: v })} hint="Two-way aisles are typically 22–26 ft (6.7–8 m)" />
      </Section>
    </>
  );
}

function ElementsTab() {
  const addElement = useEditorStore((s) => s.addElement);
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const hidden = useEditorStore((s) => s.hiddenCategories);
  const toggleCategory = useEditorStore((s) => s.toggleCategory);
  const unitSystem = useEditorStore((s) => s.unitSystem);

  const place = (item: (typeof PALETTE_DEFAULTS)[number]) => {
    const box = boundingBox(polygonToLocalFt(boundary, centroid));
    addElement({
      type: item.type,
      category: item.category,
      label: item.label,
      xFt: Math.round(((box.minX + box.maxX) / 2 - item.widthFt / 2) / 2) * 2,
      yFt: Math.round(((box.minY + box.maxY) / 2 - item.depthFt / 2) / 2) * 2,
      widthFt: item.widthFt,
      depthFt: item.depthFt,
      rotationDeg: 0,
      visible: true,
    });
  };

  return (
    <>
      <Section title="Add to plan">
        <p className="text-[11px] leading-snug text-slate-400">
          Click to drop at the site centre, then drag it into place. Adding elements pauses auto-plan.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PALETTE_DEFAULTS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => place(item)}
              className="rounded-md border border-slate-200 bg-white px-2 py-2 text-left hover:border-teal-500 hover:bg-teal-50"
            >
              <div className="text-xs font-semibold text-slate-800">{item.label}</div>
              <div className="text-[10px] text-slate-400">
                {fmtLength(item.widthFt, unitSystem)} × {fmtLength(item.depthFt, unitSystem)}
              </div>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Layers">
        <div className="space-y-1">
          {(Object.keys(CATEGORY_LABELS) as PlanElementCategory[]).map((c) => {
            const off = hidden.includes(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => toggleCategory(c)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-slate-100"
              >
                <span className={off ? 'text-slate-400' : 'text-slate-700'}>{CATEGORY_LABELS[c]}</span>
                {off ? <EyeOff size={14} className="text-slate-400" /> : <Eye size={14} className="text-teal-600" />}
              </button>
            );
          })}
        </div>
      </Section>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-md bg-slate-50 px-2 py-1.5">
      <div className="text-[10px] font-medium text-slate-400">{label}</div>
      <div className="text-sm font-semibold tabular-nums text-slate-800">{value}</div>
      {sub && <div className="text-[10px] tabular-nums text-slate-400">{sub}</div>}
    </div>
  );
}
