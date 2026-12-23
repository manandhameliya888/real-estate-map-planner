'use client';

import { useEffect, useState } from 'react';
import { useEditorStore } from '@/lib/store';
import { DEFAULT_FINANCE, type FinanceInputs } from '@/lib/types';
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
  const set = (patch: Partial<FinanceInputs>) => setFinance(patch);

  return (
    <>
      <Block title="Land & construction">
        <MoneyField label="Land price" value={f.landCost} onChange={(v) => set({ landCost: v })} hint="Type 2.5m or 2,500,000" />
        <MoneyField label="Hard cost" suffix="per gross sf" value={f.hardCostPerSf} onChange={(v) => set({ hardCostPerSf: v })} />
        <MoneyField label="Parking" suffix="per stall" value={f.parkingCostPerStall} onChange={(v) => set({ parkingCostPerStall: v })} hint="Surface lots are often $3k–$8k a stall" />
        <MoneyField label="Site work" suffix="per sf of land" value={f.siteworkPerSf} onChange={(v) => set({ siteworkPerSf: v })} />
        <SliderField label="Soft costs" value={f.softCostPct} min={0} max={40} step={0.5} suffix="%" onChange={(v) => set({ softCostPct: v })} hint="Design, permits, fees, legal — % of hard + parking + site" />
        <SliderField label="Contingency" value={f.contingencyPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ contingencyPct: v })} />
        <SliderField label="Financing & carry" value={f.financingPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ financingPct: v })} />
      </Block>

      <Block title="Rents">
        {typologies.map((t) => (
          <MoneyField
            key={t.id}
            label={t.name}
            suffix="per home / month"
            value={t.rentMonthly ?? f.defaultRentMonthly}
            onChange={(v) => updateTypology(t.id, { rentMonthly: v })}
          />
        ))}
        <div className="flex flex-wrap gap-1">
          {typologies.map((t, i) => (
            <span key={t.id} className="h-1 flex-1 rounded" style={{ background: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] }} />
          ))}
        </div>
        <MoneyField label="Other income" suffix="per home / month" value={f.otherIncomeMonthly} onChange={(v) => set({ otherIncomeMonthly: v })} hint="Parking, storage, pet and utility fees" />
      </Block>

      <Block title="Operations & exit">
        <SliderField label="Vacancy & credit loss" value={f.vacancyPct} min={0} max={20} step={0.5} suffix="%" onChange={(v) => set({ vacancyPct: v })} />
        <MoneyField label="Operating expenses" suffix="per home / year" value={f.opexPerUnitYear} onChange={(v) => set({ opexPerUnitYear: v })} hint="Taxes, insurance, management, repairs" />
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
