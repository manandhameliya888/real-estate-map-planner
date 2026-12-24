'use client';

import { useEffect, useState } from 'react';
import { useEditorStore } from '@/lib/store';
import { DEFAULT_FINANCE, USE_DEFAULTS, type FinanceInputs } from '@/lib/types';
import { hardCostFor, useOf } from '@/lib/geo';
import { SliderField } from '@/components/ui/Fields';
import { TYPOLOGY_COLORS } from '@/components/plan/colors';

/** A dollar input that accepts "1,250,000" or "1.25m" and shows a formatted value when not focused. */
export function MoneyField({ label, value, onChange, hint, suffix }: { label: string; value: number; onChange: (v: number) => void; hint?: string; suffix?: string }) {
  const [text, setText] = useState(value.toLocaleString('en-US'));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(value.toLocaleString('en-US'));
  }, [value, focused]);
  const commit = () => {
    const raw = text.trim().toLowerCase().replace(/[$,\s]/g, '');
    const mult = raw.endsWith('m') ? 1e6 : raw.endsWith('k') ? 1e3 : 1;
    const n = Number(raw.replace(/[mk]$/, '')) * mult;
    if (Number.isFinite(n) && n >= 0) onChange(Math.round(n));
    else setText(value.toLocaleString('en-US'));
  };
  return (
    <label className="block">
      <span className="flex items-center justify-between text-xs font-medium text-slate-600">
        {label}
        {suffix && <span className="text-[10px] font-normal text-slate-400">{suffix}</span>}
      </span>
      <span className="mt-1 flex items-center rounded border border-slate-200 bg-white focus-within:border-teal-500">
        <span className="pl-2 text-xs text-slate-400">$</span>
        <input
          aria-label={label}
          value={text}
          inputMode="decimal"
          onFocus={() => setFocused(true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="w-full bg-transparent px-1.5 py-1 text-right text-xs tabular-nums text-slate-800 outline-none"
        />
      </span>
      {hint && <span className="mt-0.5 block text-[10px] text-slate-400">{hint}</span>}
    </label>
  );
}

export function FinanceTab() {
  const f = useEditorStore((s) => s.finance);
  const setFinance = useEditorStore((s) => s.setFinance);
  const typologies = useEditorStore((s) => s.typologies);
  const updateTypology = useEditorStore((s) => s.updateTypology);
  const params = useEditorStore((s) => s.params);
  const set = (patch: Partial<FinanceInputs>) => setFinance(patch);
  const hasHomes = typologies.some((t) => useOf(t) === 'residential');

  return (
    <>
      <Block title="Land & construction">
        <MoneyField label="Land price" value={f.landCost} onChange={(v) => set({ landCost: v })} hint="Type 2.5m or 2,500,000" />
        <MoneyField label="Default hard cost" suffix="per gross sf" value={f.hardCostPerSf} onChange={(v) => set({ hardCostPerSf: v })} hint="Used by homes without their own cost below" />
        <MoneyField label="Surface parking" suffix="per stall" value={f.parkingCostPerStall} onChange={(v) => set({ parkingCostPerStall: v })} hint="Surface lots are often $3k–$8k a stall" />
        {(params.parkingMode ?? 'surface') === 'garage' && (
          <MoneyField label="Garage parking" suffix="per stall" value={f.garageCostPerStall ?? 30_000} onChange={(v) => set({ garageCostPerStall: v })} hint="Above-grade structures are often $25k–$40k a stall" />
        )}
        {(params.parkingMode ?? 'surface') === 'underground' && (
          <MoneyField label="Underground parking" suffix="per stall" value={f.undergroundCostPerStall ?? 55_000} onChange={(v) => set({ undergroundCostPerStall: v })} hint="Below-grade is often $45k–$80k+ a stall" />
        )}
        <MoneyField label="Site work" suffix="per sf of land" value={f.siteworkPerSf} onChange={(v) => set({ siteworkPerSf: v })} />
        <SliderField label="Soft costs" value={f.softCostPct} min={0} max={40} step={0.5} suffix="%" onChange={(v) => set({ softCostPct: v })} hint="Design, permits, fees, legal — % of hard + parking + site" />
        <SliderField label="Contingency" value={f.contingencyPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ contingencyPct: v })} />
        <SliderField label="Financing & carry" value={f.financingPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ financingPct: v })} />
      </Block>

      <Block title="Income & cost by building type">
        {typologies.map((t, i) => {
          const use = useOf(t);
          const d = USE_DEFAULTS[use];
          return (
            <div key={t.id} className="space-y-2 rounded-md border border-slate-200 p-2" data-testid="finance-type">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] }} />
                {t.name}
                <span className="ml-auto text-[10px] font-normal text-slate-400">{d.label}</span>
              </div>
              {use === 'residential' && (
                <MoneyField label="Rent" suffix="per home / month" value={t.rentMonthly ?? f.defaultRentMonthly} onChange={(v) => updateTypology(t.id, { rentMonthly: v })} />
              )}
              {use === 'residential' && (t.retailFloors ?? 0) > 0 && (
                <MoneyField label="Ground-floor retail rent" suffix="per sf / year" value={t.rentPerSfYear ?? USE_DEFAULTS.retail.rentPerSfYear} onChange={(v) => updateTypology(t.id, { rentPerSfYear: v })} />
              )}
              {use === 'hotel' && (
                <MoneyField label="Room revenue" suffix="per key / month" value={t.rentMonthly ?? 3300} onChange={(v) => updateTypology(t.id, { rentMonthly: v })} hint="ADR × occupancy × 30, e.g. $150 × 73% × 30 ≈ $3,300" />
              )}
              {use !== 'residential' && use !== 'hotel' && (
                <MoneyField label="Rent" suffix="per leasable sf / year" value={t.rentPerSfYear ?? d.rentPerSfYear} onChange={(v) => updateTypology(t.id, { rentPerSfYear: v })} />
              )}
              <MoneyField label="Hard cost" suffix="per gross sf" value={hardCostFor(t, f)} onChange={(v) => updateTypology(t.id, { hardCostPerSf: v })} />
              {use !== 'residential' && (
                <SliderField label="Operating costs" value={t.opexPct ?? d.opexPct} min={0} max={90} step={1} suffix="%" onChange={(v) => updateTypology(t.id, { opexPct: v })} hint={use === 'hotel' ? 'Hotel departmental + undistributed costs, % of revenue' : 'Unrecovered expenses, % of rent'} />
              )}
            </div>
          );
        })}
        {hasHomes && (
          <MoneyField label="Other income" suffix="per home / month" value={f.otherIncomeMonthly} onChange={(v) => set({ otherIncomeMonthly: v })} hint="Parking, storage, pet and utility fees" />
        )}
      </Block>

      <Block title="Operations & exit">
        <SliderField label="Vacancy & credit loss" value={f.vacancyPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ vacancyPct: v })} />
        {hasHomes && (
          <MoneyField label="Operating expenses" suffix="per home / year" value={f.opexPerUnitYear} onChange={(v) => set({ opexPerUnitYear: v })} hint="Taxes, insurance, management, repairs" />
        )}
        <SliderField label="Exit cap rate" value={f.capRatePct} min={3} max={10} step={0.05} suffix="%" onChange={(v) => set({ capRatePct: v })} />
      </Block>

      <button
        type="button"
        onClick={() => setFinance({ ...DEFAULT_FINANCE })}
        className="w-full rounded-md border border-slate-200 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        Reset to example assumptions
      </button>
      <p className="text-[10px] leading-relaxed text-slate-400">
        Example values only — use local costs and rents. A back-of-the-envelope model: no lease-up, phasing or loan sizing.
      </p>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </section>
  );
}
