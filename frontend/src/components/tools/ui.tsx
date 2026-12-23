'use client';

import { useState } from 'react';

/** Parse a user-typed number ("1,250", " 3.5 ") — NaN when empty or invalid. */
export function num(s: string): number {
  const v = Number(String(s).replace(/,/g, '').trim());
  return s.trim() === '' ? NaN : v;
}

export const fmt = (n: number, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits }) : '—';

export const money = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '—';

/** A string-backed numeric field so people can type freely (empty, "1.", "1,200"). */
export function useNum(initial: number | string) {
  return useState(String(initial));
}

export function NumField({
  label,
  value,
  onChange,
  suffix,
  hint,
  min = 0,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  hint?: string;
  min?: number;
}) {
  const v = num(value);
  const invalid = value.trim() !== '' && (!Number.isFinite(v) || v < min);
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span
        className={`mt-1 flex items-center rounded-lg border bg-white focus-within:ring-2 ${
          invalid ? 'border-red-300 focus-within:ring-red-200' : 'border-slate-300 focus-within:border-teal-500 focus-within:ring-teal-100'
        }`}
      >
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg bg-transparent px-3 py-2 text-sm text-slate-900 tabular-nums outline-none"
          aria-invalid={invalid}
        />
        {suffix && <span className="shrink-0 pr-3 text-xs text-slate-400">{suffix}</span>}
      </span>
      {invalid ? (
        <span className="mt-1 block text-xs text-red-600">Enter a number{min === 0 ? ' of 0 or more' : ''}.</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>
      )}
    </label>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ToolLayout({ inputs, results, notes }: { inputs: React.ReactNode; results: React.ReactNode; notes?: React.ReactNode }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">{inputs}</div>
      <div>
        <div className="sticky top-24 space-y-4">
          <div className="rounded-2xl bg-slate-950 p-6 text-white shadow-xl" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">Results</p>
            <div className="mt-4 space-y-3">{results}</div>
          </div>
          {notes && <div className="rounded-2xl border border-slate-200 p-5 text-xs leading-relaxed text-slate-500">{notes}</div>}
        </div>
      </div>
    </div>
  );
}

export function InputGroup({ title, children, cols = 2 }: { title: string; children: React.ReactNode; cols?: 1 | 2 | 3 }) {
  const grid = cols === 3 ? 'sm:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : '';
  return (
    <fieldset className="rounded-2xl border border-slate-200 p-6">
      <legend className="px-2 text-sm font-bold uppercase tracking-wider text-slate-500">{title}</legend>
      <div className={`grid gap-4 ${grid}`}>{children}</div>
    </fieldset>
  );
}

export function Result({ label, value, big, sub }: { label: string; value: string; big?: boolean; sub?: string }) {
  return (
    <div className={big ? 'border-b border-white/10 pb-4' : 'flex items-baseline justify-between gap-4'}>
      <span className={big ? 'text-sm text-slate-300' : 'text-sm text-slate-400'}>{label}</span>
      <span className={big ? 'mt-1 block font-display text-4xl font-bold tabular-nums text-white' : 'text-right font-semibold tabular-nums'}>
        {value}
        {sub && <span className="block text-xs font-normal text-slate-400">{sub}</span>}
      </span>
    </div>
  );
}

export function Callout({ tone = 'info', children }: { tone?: 'info' | 'good' | 'bad'; children: React.ReactNode }) {
  const styles = {
    info: 'bg-white/5 text-slate-300',
    good: 'bg-teal-500/15 text-teal-200',
    bad: 'bg-red-500/15 text-red-200',
  }[tone];
  return <div className={`rounded-lg px-3 py-2 text-sm ${styles}`}>{children}</div>;
}
