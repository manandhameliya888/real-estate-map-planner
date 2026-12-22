'use client';

import { useEffect, useState } from 'react';
import { fromDisplayLength, lengthUnit, toDisplayLength, type UnitSystem } from '@/lib/format';

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: string;
  onChange: (v: number) => void;
};

/** Slider + editable number, updating live while dragging. */
export function SliderField({ label, value, min, max, step = 1, suffix, hint, onChange }: SliderProps) {
  const [text, setText] = useState(String(round(value, step)));
  useEffect(() => setText(String(round(value, step))), [value, step]);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-slate-600">{label}</label>
        <div className="flex items-center gap-1">
          <input
            className="w-16 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-right text-xs tabular-nums text-slate-800 focus:border-teal-500 focus:outline-none"
            value={text}
            inputMode="decimal"
            onChange={(e) => setText(e.target.value)}
            onBlur={() => commitText()}
            onKeyDown={(e) => e.key === 'Enter' && commitText()}
            aria-label={label}
          />
          {suffix && <span className="w-6 text-[11px] text-slate-400">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        className="pp-range w-full"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${label} slider`}
      />
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );

  function commitText() {
    const n = Number(text);
    if (Number.isFinite(n)) onChange(n);
    else setText(String(round(value, step)));
  }
}

/** A SliderField whose value is stored in feet but shown in ft or m. */
export function LengthField({
  system,
  value,
  min,
  max,
  step = 1,
  onChange,
  ...rest
}: SliderProps & { system: UnitSystem }) {
  const k = (v: number) => toDisplayLength(v, system);
  return (
    <SliderField
      {...rest}
      value={k(value)}
      min={k(min)}
      max={k(max)}
      step={system === 'metric' ? Math.max(0.1, round(step * 0.3048, 0.1)) : step}
      suffix={lengthUnit(system)}
      onChange={(v) => onChange(fromDisplayLength(v, system))}
    />
  );
}

function round(v: number, step: number) {
  const decimals = step >= 1 ? 0 : Math.min(3, String(step).split('.')[1]?.length ?? 2);
  return Number(v.toFixed(decimals));
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  dark = false,
}: {
  value: T;
  options: Array<{ value: T; label: React.ReactNode; title?: string }>;
  onChange: (v: T) => void;
  dark?: boolean;
}) {
  return (
    <div
      className={`inline-flex rounded-lg p-0.5 ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}
      role="tablist"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
              active
                ? dark
                  ? 'bg-teal-500 text-white shadow'
                  : 'bg-white text-slate-900 shadow'
                : dark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
