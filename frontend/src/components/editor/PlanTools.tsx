'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  PenLine,
  Shapes,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEditorStore, MAX_SCHEMES } from '@/lib/store';
import { api } from '@/lib/api';
import { computeFinance } from '@/lib/geo';
import { isCompliant, STATUS_META } from '@/lib/checks';
import { fmtMoney, fmtPct } from '@/lib/format';
import { buildCsv, buildDxf, buildGlb, download, safeFileName, type ExportPlan } from '@/lib/exporters';
import { generateOptions, SORTS, type OptionSort, type PlanOption } from '@/lib/options';
import { DEAL_STATUSES, type DealStatus, type ProjectMetrics, type SiteParams } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { PlanThumbnail } from '@/components/plan/PlanThumbnail';

const barBtn =
  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40';

/* ------------------------------------------------------------------ Options */

export function OptionsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={barBtn} onClick={() => setOpen(true)} title="Generate and compare design options">
        <Wand2 size={14} /> Options
      </button>
      {open && <OptionsDialog onClose={() => setOpen(false)} />}
    </>
  );
}

export function OptionsDialog({ onClose }: { onClose: () => void }) {
  const [options, setOptions] = useState<PlanOption[] | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [sort, setSort] = useState<OptionSort>('yield');
  const [minHomes, setMinHomes] = useState(0);
  const [minYield, setMinYield] = useState(0);
  const [compliantOnly, setCompliantOnly] = useState(true);
  const applyOption = useEditorStore((s) => s.applyOption);
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);

  useEffect(() => {
    let alive = true;
    const s = useEditorStore.getState();
    generateOptions(
      { boundary: s.boundary, centroid: s.centroid, params: s.params, typologies: s.typologies, finance: s.finance },
      (done, total) => alive && setProgress({ done, total }),
    ).then((list) => alive && setOptions(list));
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(() => {
    if (!options) return [];
    const get = SORTS.find((x) => x.value === sort)!.get;
    return options
      .filter((o) => o.metrics.unitCount >= minHomes && o.finance.yieldOnCost * 100 >= minYield && (!compliantOnly || o.compliant))
      .sort((a, b) => get(b) - get(a));
  }, [options, sort, minHomes, minYield, compliantOnly]);

  return (
    <Modal
      wide
      title="Design options"
      subtitle="Every option is packed by the planner on your parcel with your zoning, then priced with your cost and rent assumptions."
      onClose={onClose}
    >
      <div className="flex flex-wrap items-end gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs">
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-slate-500">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as OptionSort)} className="rounded-md border border-slate-300 bg-white px-2 py-1.5" aria-label="Sort options by">
            {SORTS.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-slate-500">Min homes</span>
          <input type="number" min={0} value={minHomes} onChange={(e) => setMinHomes(Math.max(0, Number(e.target.value) || 0))} className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5" aria-label="Minimum homes" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-slate-500">Min yield on cost (%)</span>
          <input type="number" min={0} step={0.25} value={minYield} onChange={(e) => setMinYield(Math.max(0, Number(e.target.value) || 0))} className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5" aria-label="Minimum yield on cost" />
        </label>
        <label className="flex items-center gap-2 pb-1.5">
          <input type="checkbox" checked={compliantOnly} onChange={(e) => setCompliantOnly(e.target.checked)} className="accent-teal-600" />
          <span className="font-semibold text-slate-600">Passes all checks</span>
        </label>
        <span className="ml-auto pb-1.5 text-slate-500" data-testid="options-count">
          {options ? `${shown.length} of ${options.length} options` : `Planning ${progress.done}/${progress.total}…`}
        </span>
      </div>

      {!options ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-slate-500">
          <Loader2 className="animate-spin text-teal-600" />
          Generating options…
          <div className="h-1.5 w-64 overflow-hidden rounded bg-slate-100">
            <div className="h-full bg-teal-500 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
        </div>
      ) : shown.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          No option matches these filters. Lower the minimums or untick “Passes all checks”.
        </div>
      ) : (
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((o, i) => (
            <div key={o.id} className={`flex flex-col overflow-hidden rounded-lg border ${i === 0 ? 'border-teal-500 ring-1 ring-teal-500' : 'border-slate-200'}`} data-testid="option-card">
              <div className="relative bg-slate-50">
                <PlanThumbnail boundary={boundary} centroid={centroid} elements={o.elements} typologies={o.typologies} className="h-40 w-full" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">Best by {SORTS.find((x) => x.value === sort)!.label.toLowerCase()}</span>}
                <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${o.compliant ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {o.compliant ? 'All checks pass' : 'Has issues'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-3">
                <div className="text-sm font-semibold">{o.name}</div>
                <dl className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1.5 text-[11px]">
                  {o.metrics.unitCount > 0 ? (
                    <>
                      <Stat k="Homes" v={o.metrics.unitCount.toLocaleString()} />
                      <Stat k="Beds" v={(o.metrics.bedCount ?? 0).toLocaleString()} />
                    </>
                  ) : (
                    <>
                      <Stat k="Floor area" v={`${Math.round(o.metrics.gfaSqFt / 1000).toLocaleString()}k sf`} />
                      <Stat k={(o.metrics.hotelKeys ?? 0) > 0 ? 'Keys' : 'Stalls'} v={((o.metrics.hotelKeys ?? 0) > 0 ? o.metrics.hotelKeys! : o.metrics.parkingStalls).toLocaleString()} />
                    </>
                  )}
                  <Stat k="FAR" v={o.metrics.far.toFixed(2)} />
                  <Stat k="Yield" v={fmtPct(o.finance.yieldOnCost, 2)} />
                  <Stat k="Profit" v={fmtMoney(o.finance.profit)} />
                  <Stat k="Parking" v={o.metrics.unitCount > 0 ? `${o.metrics.parkingRatio.toFixed(2)}/home` : `${o.metrics.gfaSqFt ? ((o.metrics.parkingStalls / o.metrics.gfaSqFt) * 1000).toFixed(1) : '0'}/1k sf`} />
                </dl>
                <button
                  type="button"
                  onClick={() => {
                    applyOption({ params: o.params, typologies: o.typologies });
                    onClose();
                  }}
                  className="mt-3 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  Use this option
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-slate-400">{k}</dt>
      <dd className="font-semibold tabular-nums text-slate-800">{v}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------ Schemes */

export function SchemesButton() {
  const [open, setOpen] = useState(false);
  const count = useEditorStore((s) => s.schemes.length);
  return (
    <>
      <button type="button" className={barBtn} onClick={() => setOpen(true)} title="Save and compare schemes">
        <Layers size={14} /> Schemes{count > 0 && <span className="rounded-full bg-slate-700 px-1.5 text-[10px]">{count}</span>}
      </button>
      {open && <SchemesDialog onClose={() => setOpen(false)} />}
    </>
  );
}

type Row = { id: string; name: string; current?: boolean; metrics: ProjectMetrics; params: SiteParams; yieldOnCost: number; profit: number; compliant: boolean };

const COLUMNS: { key: string; label: string; get: (r: Row) => number; fmt: (n: number) => string; best?: 'max' | 'min' }[] = [
  { key: 'homes', label: 'Homes', get: (r) => r.metrics.unitCount, fmt: (n) => n.toLocaleString(), best: 'max' },
  { key: 'beds', label: 'Beds', get: (r) => r.metrics.bedCount ?? 0, fmt: (n) => n.toLocaleString(), best: 'max' },
  { key: 'gfa', label: 'Floor area', get: (r) => r.metrics.gfaSqFt, fmt: (n) => `${Math.round(n).toLocaleString()} sf`, best: 'max' },
  { key: 'far', label: 'FAR', get: (r) => r.metrics.far, fmt: (n) => n.toFixed(2) },
  { key: 'cov', label: 'Coverage', get: (r) => r.metrics.lotCoveragePct, fmt: (n) => `${n.toFixed(1)}%` },
  { key: 'stalls', label: 'Stalls', get: (r) => r.metrics.parkingStalls, fmt: (n) => n.toLocaleString() },
  { key: 'yoc', label: 'Yield on cost', get: (r) => r.yieldOnCost, fmt: (n) => fmtPct(n, 2), best: 'max' },
  { key: 'profit', label: 'Profit', get: (r) => r.profit, fmt: fmtMoney, best: 'max' },
];

export function SchemesDialog({ onClose }: { onClose: () => void }) {
  const s = useEditorStore();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const rows: Row[] = useMemo(() => {
    const row = (id: string, nm: string, metrics: ProjectMetrics, params: SiteParams, typologies = s.typologies, finance = s.finance, current = false): Row => {
      const f = computeFinance(metrics, typologies, finance);
      return { id, name: nm, current, metrics, params, yieldOnCost: f.yieldOnCost, profit: f.profit, compliant: isCompliant(metrics, params) };
    };
    return [
      row('current', 'Current plan', s.metrics, s.params, s.typologies, s.finance, true),
      ...s.schemes.map((sc) => row(sc.id, sc.name, sc.metrics, sc.params, sc.typologies, { ...s.finance, ...(sc.finance || {}) })),
    ];
  }, [s.metrics, s.params, s.typologies, s.finance, s.schemes]);

  const best = useMemo(() => {
    const out: Record<string, number> = {};
    if (rows.length < 2) return out;
    for (const c of COLUMNS) {
      if (!c.best) continue;
      const vals = rows.map(c.get);
      // Highlight only when the rows differ, otherwise every cell would be "best"
      if (Math.max(...vals) !== Math.min(...vals)) out[c.key] = Math.max(...vals);
    }
    return out;
  }, [rows]);

  const full = s.schemes.length >= MAX_SCHEMES;

  return (
    <Modal wide title="Schemes" subtitle={`Save versions of this plan and compare them side by side. Up to ${MAX_SCHEMES} per plan; all share this parcel.`} onClose={onClose}>
      <form
        className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (s.saveScheme(name)) setName('');
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Scheme ${s.schemes.length + 1}`}
          className="w-64 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
          aria-label="Scheme name"
          disabled={full}
        />
        <button type="submit" disabled={full} className="rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50">
          Save current plan as scheme
        </button>
        {full && <span className="text-xs text-amber-700">Limit reached — delete a scheme first.</span>}
      </form>
      <div className="overflow-x-auto p-5">
        <table className="w-full text-xs" data-testid="schemes-table">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400">
              <th className="py-2 pr-3 font-semibold">Scheme</th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="px-2 py-2 text-right font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="px-2 py-2 text-center font-semibold">Checks</th>
              <th className="py-2 pl-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-b border-slate-100 ${r.current ? 'bg-teal-50/40' : ''}`}>
                <td className="py-2 pr-3">
                  {editing === r.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        s.renameScheme(r.id, draft);
                        setEditing(null);
                      }}
                    >
                      <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => setEditing(null)} className="w-40 rounded border border-teal-400 px-1.5 py-0.5" aria-label="New scheme name" />
                    </form>
                  ) : (
                    <span className={r.current ? 'font-semibold text-teal-800' : 'font-medium'}>{r.name}</span>
                  )}
                </td>
                {COLUMNS.map((c) => {
                  const v = c.get(r);
                  const top = c.best && best[c.key] !== undefined && v === best[c.key] && v !== 0;
                  return (
                    <td key={c.key} className={`px-2 py-2 text-right tabular-nums ${top ? 'font-bold text-emerald-700' : 'text-slate-700'}`}>
                      {c.fmt(v)}
                    </td>
                  );
                })}
                <td className="px-2 py-2 text-center">
                  {r.compliant ? <Check size={14} className="mx-auto text-emerald-600" /> : <span className="text-[10px] font-bold text-amber-700">Issues</span>}
                </td>
                <td className="whitespace-nowrap py-2 pl-2 text-right">
                  {!r.current && (
                    <span className="inline-flex gap-1">
                      <button type="button" onClick={() => { s.loadScheme(r.id); onClose(); }} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50" title="Load this scheme into the editor">
                        <Upload size={12} /> Load
                      </button>
                      <button type="button" onClick={() => { setEditing(r.id); setDraft(r.name); }} className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50" title="Rename" aria-label={`Rename ${r.name}`}>
                        <PenLine size={12} />
                      </button>
                      <button type="button" onClick={() => s.deleteScheme(r.id)} className="rounded border border-slate-200 p-1 text-red-500 hover:bg-red-50" title="Delete" aria-label={`Delete ${r.name}`}>
                        <Trash2 size={12} />
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 1 && <p className="mt-4 text-center text-xs text-slate-500">No schemes yet. Save the current plan, change some inputs, then save again to compare.</p>}
        {rows.length > 1 && <p className="mt-3 text-[11px] text-slate-400">Green = best in column. Loading a scheme turns auto-plan off so its layout is kept exactly; undo brings back what you had.</p>}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ Export */

/** The current editor plan in the shape the client-side exporters take. */
export function currentExportPlan(): ExportPlan {
  const s = useEditorStore.getState();
  return { name: s.name, boundary: s.boundary, centroid: s.centroid, params: s.params, typologies: s.typologies, elements: s.elements, metrics: s.metrics, finance: s.finance };
}

export async function exportAs(kind: 'dxf' | 'csv' | 'glb', plan: ExportPlan) {
  const base = safeFileName(plan.name);
  if (kind === 'dxf') download(`${base}.dxf`, buildDxf(plan), 'application/dxf');
  else if (kind === 'csv') download(`${base}.csv`, buildCsv(plan), 'text/csv');
  else download(`${base}.glb`, await buildGlb(plan), 'model/gltf-binary');
}

export function ExportMenu() {
  const projectId = useEditorStore((s) => s.projectId);
  const save = useEditorStore((s) => s.save);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
      setOpen(false);
    } catch (e) {
      useEditorStore.setState({ error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  const items = [
    {
      key: 'pdf',
      icon: <FileText size={15} />,
      label: 'PDF report',
      hint: 'Site plan to scale, yield, costs, checks',
      disabled: !projectId,
      fn: async () => {
        await save();
        await api.downloadPdf(projectId!, `${safeFileName(useEditorStore.getState().name)}.pdf`);
      },
    },
    { key: 'dxf', icon: <Shapes size={15} />, label: 'DXF (CAD)', hint: 'AutoCAD, Revit, Civil 3D — layered, in feet', fn: () => exportAs('dxf', currentExportPlan()) },
    { key: 'glb', icon: <Box size={15} />, label: '3D model (glTF .glb)', hint: 'Blender, SketchUp (via importer), Rhino, web viewers', fn: () => exportAs('glb', currentExportPlan()) },
    { key: 'csv', icon: <FileSpreadsheet size={15} />, label: 'Spreadsheet (CSV)', hint: 'Yield, unit mix, pro forma, element list', fn: () => exportAs('csv', currentExportPlan()) },
  ];

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800" aria-haspopup="menu" aria-expanded={open}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} Export <ChevronDown size={12} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-[1500] mt-1 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-slate-800 shadow-xl">
          {items.map((it) => (
            <button
              key={it.key}
              role="menuitem"
              type="button"
              disabled={it.disabled || !!busy}
              onClick={() => run(it.key, it.fn)}
              className="flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-40"
            >
              <span className="mt-0.5 text-teal-700">{busy === it.key ? <Loader2 size={15} className="animate-spin" /> : it.icon}</span>
              <span>
                <span className="block text-xs font-semibold">{it.label}</span>
                <span className="block text-[11px] text-slate-500">{it.disabled ? 'Save the plan first' : it.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Deal status */

export function StatusSelect() {
  const status = useEditorStore((s) => s.status);
  const setStatus = useEditorStore((s) => s.setStatus);
  const projectId = useEditorStore((s) => s.projectId);
  if (!projectId) return null;
  return (
    <label className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-slate-300 hover:bg-slate-800" title="Deal status (shown on your dashboard)">
      <span className="h-2 w-2 rounded-full" style={{ background: STATUS_META[status].dot }} />
      <select value={status} onChange={(e) => setStatus(e.target.value as DealStatus)} className="cursor-pointer bg-transparent font-semibold text-slate-200 focus:outline-none" aria-label="Deal status">
        {DEAL_STATUSES.map((d) => (
          <option key={d} value={d} className="text-slate-900">
            {STATUS_META[d].label}
          </option>
        ))}
      </select>
    </label>
  );
}
