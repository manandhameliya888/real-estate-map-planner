'use client';

import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Copy, Lock, RotateCw, Trash2, Unlock, XCircle } from 'lucide-react';
import { useEditorStore } from '@/lib/store';
import { fmtArea, fmtDensity, fmtLand, fmtMoney, fmtPct } from '@/lib/format';
import { computeFinance, useOf } from '@/lib/geo';
import { USE_DEFAULTS } from '@/lib/types';
import { planChecks } from '@/lib/checks';
import { LengthField, SliderField } from '@/components/ui/Fields';
import { TYPOLOGY_COLORS } from '@/components/plan/colors';

export function YieldPanel() {
  const m = useEditorStore((s) => s.metrics);
  const params = useEditorStore((s) => s.params);
  const typologies = useEditorStore((s) => s.typologies);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const selectedId = useEditorStore((s) => s.selectedId);
  const finance = useEditorStore((s) => s.finance);
  const setControlsTab = useEditorStore((s) => s.setControlsTab);
  const fin = useMemo(() => computeFinance(m, typologies, finance), [m, typologies, finance]);

  const v = m.setbackViolations;
  const required = m.requiredStalls ?? Math.ceil(m.unitCount * params.parkingStallsPerUnit);
  const checks = planChecks(m, params);
  const passing = checks.filter((c) => c.ok).length;
  const hasHomes = m.unitCount > 0 || !typologies.some((t) => useOf(t) !== 'residential');
  const keys = m.hotelKeys ?? 0;
  const commercial = m.commercialSqFt ?? 0;
  const hotelSf = m.sqftByUse?.hotel ?? 0;
  const buildings = Object.values(m.buildingMix ?? {}).reduce((a, b) => a + b, 0);
  const leasable = typologies.reduce((sum, t) => {
    const u = useOf(t);
    return u === 'residential' || u === 'hotel' ? sum : sum + (m.gfaMix?.[t.id] ?? 0) * ((t.efficiencyPct ?? USE_DEFAULTS[u].efficiencyPct) / 100);
  }, 0);

  return (
    <div className="h-full space-y-5 overflow-y-auto p-4">
      {selectedId && <Inspector />}

      <section>
        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Yield</h3>
        <div className="grid grid-cols-2 gap-2" data-testid="yield-kpis">
          {hasHomes ? (
            <>
              <Kpi label="Units" value={m.unitCount.toLocaleString()} accent />
              {(m.lotCount ?? 0) > 0 ? <Kpi label="Lots" value={(m.lotCount ?? 0).toLocaleString()} /> : <Kpi label="Bedrooms" value={(m.bedCount ?? 0).toLocaleString()} />}
              <Kpi label="Density" value={fmtDensity(m.densityUnitsPerAcre ?? 0, unitSystem)} />
              <Kpi label="Floor area" value={fmtArea(m.gfaSqFt, unitSystem)} />
            </>
          ) : (
            <>
              <Kpi label="Floor area" value={fmtArea(m.gfaSqFt, unitSystem)} accent />
              <Kpi label="Buildings" value={buildings.toLocaleString()} />
              {keys > 0 ? <Kpi label="Hotel keys" value={keys.toLocaleString()} /> : <Kpi label="Leasable area" value={fmtArea(leasable, unitSystem)} />}
              <Kpi label="FAR" value={m.far.toFixed(2)} />
            </>
          )}
        </div>
        {hasHomes && (commercial > 0 || keys > 0) && (
          <div className="mt-2 space-y-1.5">
            {commercial - hotelSf > 0 && <Row label="Commercial floor area" value={fmtArea(commercial - hotelSf, unitSystem)} />}
            {keys > 0 && <Row label="Hotel keys" value={keys.toLocaleString()} />}
          </div>
        )}
        {(m.lotCount ?? 0) > 0 && <div className="mt-2"><Row label="Average lot" value={fmtArea(m.avgLotSqFt ?? 0, unitSystem)} /></div>}
      </section>

      <section data-testid="returns">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Costs &amp; returns</h3>
          <button
            type="button"
            onClick={() => setControlsTab('finance')}
            className="flex items-center gap-0.5 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            Edit assumptions <ArrowRight size={11} />
          </button>
        </div>
        {m.gfaSqFt === 0 ? (
          <p className="rounded-md bg-slate-50 p-2 text-[11px] text-slate-500">Add buildings to see costs and returns.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Kpi label="Yield on cost" value={fmtPct(fin.yieldOnCost, 2)} accent />
              <Kpi label="Total cost" value={fmtMoney(fin.totalCost)} />
            </div>
            <div className="mt-2.5 space-y-1.5">
              {hasHomes ? (
                <Row label="Cost per home" value={fmtMoney(fin.costPerUnit)} />
              ) : keys > 0 ? (
                <Row label="Cost per key" value={fmtMoney(fin.costPerUnit)} />
              ) : null}
              <Row label="Cost per gross sf" value={fmtMoney(fin.costPerSf ?? 0)} />
              <Row label="Net operating income / yr" value={fmtMoney(fin.noi)} />
              <Row label={`Value at ${finance.capRatePct}% cap`} value={fmtMoney(fin.value)} />
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Profit · margin</span>
                <span className={`text-right font-semibold tabular-nums ${fin.profit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {fmtMoney(fin.profit)} · {fmtPct(fin.margin)}
                </span>
              </div>
              <Row label="Spread over cap rate" value={`${fin.spreadBps >= 0 ? '+' : ''}${Math.round(fin.spreadBps)} bps`} />
            </div>
          </>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Program mix</h3>
        <div className="space-y-1.5">
          {typologies.map((t, i) => {
            const use = useOf(t);
            const gfa = m.gfaMix?.[t.id] ?? 0;
            const pct = m.gfaSqFt ? (gfa / m.gfaSqFt) * 100 : 0;
            const nb = m.buildingMix?.[t.id] ?? 0;
            const count =
              use === 'residential'
                ? `${(m.unitMix[t.id] ?? 0).toLocaleString()} home${m.unitMix[t.id] === 1 ? '' : 's'}`
                : use === 'hotel'
                  ? `${(nb * (t.unitsPerBuilding ?? 0)).toLocaleString()} keys`
                  : fmtArea(gfa, unitSystem);
            return (
              <div key={t.id} className="text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] }} />
                    {t.name}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    <b className="text-slate-800">{count}</b> · {pct.toFixed(0)}% of area
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded bg-slate-100">
                  <div className="h-full" style={{ width: `${pct}%`, background: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Site</h3>
        <Row label="Land area" value={`${fmtLand(m.siteAreaSqFt, unitSystem)} · ${fmtArea(m.siteAreaSqFt, unitSystem)}`} />
        <Row label="Buildable envelope" value={fmtArea(m.buildableAreaSqFt, unitSystem)} />
        <Meter label="Lot coverage" value={m.lotCoveragePct} max={params.maxLotCoveragePct} fmt={(x) => `${x.toFixed(1)}%`} />
        <Meter label="FAR" value={m.far} max={params.maxFar} fmt={(x) => x.toFixed(2)} />
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Parking</h3>
        <Meter label="Stalls provided / required" value={m.parkingStalls} max={required} fmt={(x) => `${Math.round(x)}`} higherIsBetter />
        {hasHomes ? (
          <Row label="Ratio" value={`${m.parkingRatio.toFixed(2)} per unit`} />
        ) : (
          <Row label="Ratio" value={`${m.gfaSqFt ? ((m.parkingStalls / m.gfaSqFt) * 1000).toFixed(2) : '0'} per 1,000 sf`} />
        )}
        {(m.garageStalls ?? 0) > 0 && <Row label="In parking garage" value={String(m.garageStalls)} />}
        {(m.undergroundStalls ?? 0) > 0 && <Row label={`Below grade · ${m.undergroundLevelsUsed} level${m.undergroundLevelsUsed === 1 ? '' : 's'}`} value={String(m.undergroundStalls)} />}
        {(m.privateStalls ?? 0) > 0 && <Row label="Private garages & driveways" value={String(m.privateStalls)} />}
        <Row label="Accessible stalls" value={String(m.adaStalls)} />
        <Row label="EV-ready stalls" value={String(m.evStalls ?? 0)} />
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Zoning checks</h3>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${passing === checks.length ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {passing}/{checks.length} pass
          </span>
        </div>
        <ul className="space-y-1.5">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-xs">
              {c.ok ? <CheckCircle2 size={14} className="text-emerald-500" /> : <XCircle size={14} className="text-red-500" />}
              <span className={c.ok ? 'text-slate-600' : 'font-medium text-red-700'}>{c.label}</span>
            </li>
          ))}
        </ul>
        {v.length > 0 && (
          <ul className="mt-2 space-y-1 rounded-md bg-red-50 p-2 text-[11px] text-red-700">
            {v.map((x) => (
              <li key={x}>• {x}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Inspector() {
  const el = useEditorStore((s) => s.elements.find((e) => e.id === s.selectedId));
  const updateElement = useEditorStore((s) => s.updateElement);
  const removeElement = useEditorStore((s) => s.removeElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  if (!el) return null;

  return (
    <section className="space-y-3 rounded-lg border border-teal-200 bg-teal-50/50 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">Selected</div>
          <input
            className="w-full rounded border border-transparent bg-transparent text-sm font-semibold hover:border-slate-200 focus:border-teal-500 focus:bg-white focus:outline-none"
            value={el.label}
            onChange={(e) => updateElement(el.id, { label: e.target.value })}
            aria-label="Element label"
          />
        </div>
        <div className="flex gap-1">
          <IconBtn title="Rotate 90° (R)" onClick={() => updateElement(el.id, { rotationDeg: ((el.rotationDeg || 0) + 90) % 360 })}>
            <RotateCw size={14} />
          </IconBtn>
          <IconBtn title="Duplicate (Ctrl+D)" onClick={() => duplicateElement(el.id)}>
            <Copy size={14} />
          </IconBtn>
          <IconBtn title={el.locked ? 'Unlock' : 'Lock position'} onClick={() => updateElement(el.id, { locked: !el.locked })}>
            {el.locked ? <Lock size={14} /> : <Unlock size={14} />}
          </IconBtn>
          <IconBtn title="Delete (Del)" danger onClick={() => removeElement(el.id)}>
            <Trash2 size={14} />
          </IconBtn>
        </div>
      </div>
      {el.type !== 'unit' && (
        <div className="grid grid-cols-2 gap-3">
          <LengthField system={unitSystem} label="Width" value={el.widthFt} min={1} max={800} onChange={(v) => updateElement(el.id, { widthFt: v })} />
          <LengthField system={unitSystem} label="Depth" value={el.depthFt} min={1} max={800} onChange={(v) => updateElement(el.id, { depthFt: v })} />
        </div>
      )}
      {el.type === 'parking_garage' && (
        <SliderField label="Garage levels" value={el.levels ?? 1} min={1} max={12} onChange={(v) => updateElement(el.id, { levels: v })} hint="Capacity is recalculated at about 330 sf per stall" />
      )}
      <SliderField label="Rotation" value={el.rotationDeg || 0} min={0} max={359} suffix="°" onChange={(v) => updateElement(el.id, { rotationDeg: v })} />
    </section>
  );
}

function IconBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-md border border-slate-200 bg-white p-1.5 ${danger ? 'text-red-500 hover:bg-red-50' : 'text-slate-600 hover:bg-slate-50'}`}
    >
      {children}
    </button>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg px-3 py-2 ${accent ? 'bg-slate-900 text-white' : 'bg-slate-50'}`}>
      <div className={`text-[10px] font-medium ${accent ? 'text-teal-300' : 'text-slate-400'}`}>{label}</div>
      <div className="text-lg font-bold tabular-nums leading-tight">{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-semibold tabular-nums text-slate-800">{value}</span>
    </div>
  );
}

function Meter({
  label,
  value,
  max,
  fmt,
  higherIsBetter = false,
}: {
  label: string;
  value: number;
  max: number;
  fmt: (x: number) => string;
  higherIsBetter?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : value > 0 ? 100 : 0;
  const ok = higherIsBetter ? value >= max : value <= max;
  return (
    <div className="text-xs">
      <div className="flex justify-between">
        <span className="text-slate-500">{label}</span>
        <span className={`font-semibold tabular-nums ${ok ? 'text-slate-800' : 'text-red-600'}`}>
          {fmt(value)} <span className="font-normal text-slate-400">/ {fmt(max)}</span>
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-100">
        <div className={`h-full ${ok ? 'bg-teal-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
