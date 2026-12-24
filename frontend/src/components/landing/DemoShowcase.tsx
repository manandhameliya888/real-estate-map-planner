'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, Box, FileSpreadsheet, FileText, Loader2, Pause, Play, RefreshCw, Shapes, Square } from 'lucide-react';
import { useEditorStore } from '@/lib/store';
import { computeFinance } from '@/lib/geo';
import { isCompliant } from '@/lib/checks';
import { fmtMoney, fmtPct } from '@/lib/format';
import { generateOptions, type PlanOption } from '@/lib/options';
import { PLAN_TEMPLATES, TEMPLATE_GROUPS } from '@/lib/templates';
import { SliderField, Segmented } from '@/components/ui/Fields';
import { PlanThumbnail } from '@/components/plan/PlanThumbnail';
import { exportAs, currentExportPlan } from '@/components/editor/PlanTools';

const Plan2D = dynamic(() => import('@/components/plan/Plan2D').then((m) => m.Plan2D), { ssr: false, loading: () => <Loading /> });
const Plan3D = dynamic(() => import('@/components/plan/Plan3D').then((m) => m.Plan3D), { ssr: false, loading: () => <Loading /> });

function Loading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      <Loader2 size={16} className="mr-2 animate-spin" /> Loading…
    </div>
  );
}

const STEP_MS = 10_000;

const STEPS = [
  { key: 'generate', title: 'Generate site plans', body: 'Pick a building type. The planner packs buildings, parking and open space inside your setbacks — then offers ranked alternatives.' },
  { key: 'edit', title: 'Edit every detail', body: 'Drag buildings, change setbacks, parking ratio, height and unit mix. The plan and the zoning checks update on every move.' },
  { key: 'returns', title: 'See yield and returns live', body: 'Costs, rents and cap rate feed a live pro forma: total cost, NOI, yield on cost and profit for each layout.' },
  { key: 'export', title: 'Export and share', body: 'Download CAD (DXF), a 3D model (glTF) and a spreadsheet straight from the plan; PDF reports from your account.' },
] as const;

/**
 * “See it in action”: the real planner in four guided steps, in place of a product video.
 * Uses the shared editor store, so render only one per page.
 */
export function DemoShowcase() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [view, setView] = useState<'2d' | '3d'>('3d');
  const [templateId, setTemplateId] = useState('townhomes');
  const ref = useRef<HTMLDivElement>(null);
  const loadDemo = useEditorStore((s) => s.loadDemo);

  // Each building type loads on its own typical parcel (template.demoParcel)
  useEffect(() => loadDemo({ template: 'townhomes' }), [loadDemo]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-advance while visible, until the visitor takes over
  useEffect(() => {
    if (!playing || !inView) return;
    const id = setTimeout(() => go((step + 1) % STEPS.length, false), STEP_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, playing, inView]);

  function go(i: number, byUser = true) {
    if (byUser) setPlaying(false);
    setStep(i);
    setView(i === 1 || i === 3 ? '2d' : '3d');
  }

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    loadDemo({ template: id });
  };

  return (
    <div ref={ref} className="grid gap-8 lg:grid-cols-[320px_1fr]" data-testid="demo-showcase">
      {/* Step list */}
      <div className="flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => go(i)}
            aria-pressed={step === i}
            data-testid={`demo-step-${i + 1}`}
            className={`relative overflow-hidden rounded-xl border p-4 text-left transition ${
              step === i ? 'border-teal-500 bg-white shadow-md' : 'border-slate-200 bg-white/60 hover:border-slate-300 hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step === i ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {i + 1}
              </span>
              <span className={`font-semibold ${step === i ? 'text-slate-900' : 'text-slate-600'}`}>{s.title}</span>
            </div>
            {step === i && <p className="mt-2 pl-10 text-sm leading-relaxed text-slate-600">{s.body}</p>}
            {step === i && playing && inView && (
              <span key={`bar-${step}`} className="absolute bottom-0 left-0 h-0.5 bg-teal-500" style={{ animation: `pp-progress ${STEP_MS}ms linear forwards` }} />
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="mt-1 flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
        >
          {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause tour' : 'Play tour'}
        </button>
      </div>

      {/* Live window */}
      <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 shadow-2xl shadow-slate-900/20" onPointerDown={() => setPlaying(false)}>
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-3 truncate text-xs text-slate-400">PlotPlanner · demo parcel · 6.2 ac · Austin, TX</span>
          <div className="ml-auto">
            <Segmented
              dark
              value={view}
              onChange={setView}
              options={[
                { value: '2d', label: <><Square size={13} /> 2D</> },
                { value: '3d', label: <><Box size={13} /> 3D</> },
              ]}
            />
          </div>
        </div>
        <div className="grid lg:grid-cols-[270px_1fr]">
          <div className="max-h-[560px] overflow-y-auto border-b border-slate-800 bg-white p-4 lg:border-b-0 lg:border-r">
            {step === 0 && <GeneratePanel templateId={templateId} onPick={pickTemplate} />}
            {step === 1 && <EditPanel />}
            {step === 2 && <ReturnsPanel />}
            {step === 3 && <ExportPanel templateId={templateId} />}
          </div>
          <div className="relative h-[420px] bg-slate-100 lg:h-[560px]">
            {view === '2d' ? <Plan2D interactive={step === 1} /> : <Plan3D interactive={false} />}
            <StatusStrip />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusStrip() {
  const m = useEditorStore((s) => s.metrics);
  const params = useEditorStore((s) => s.params);
  const ok = isCompliant(m, params);
  return (
    <div className={`pointer-events-none absolute right-3 top-3 rounded-md px-2 py-1 text-[11px] font-semibold shadow-sm ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
      {ok ? '✓ All zoning & parking checks pass' : `⚠ ${m.setbackViolations[0] ?? 'Check FAR, coverage or parking'}`}
    </div>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{children}</p>;
}

/* Step 1 ----------------------------------------------------------------- */

function GeneratePanel({ templateId, onPick }: { templateId: string; onPick: (id: string) => void }) {
  const m = useEditorStore((s) => s.metrics);
  const applyOption = useEditorStore((s) => s.applyOption);
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const [options, setOptions] = useState<PlanOption[] | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => setOptions(null), [templateId]);

  const run = async () => {
    setRunning(true);
    const s = useEditorStore.getState();
    const list = await generateOptions({ boundary: s.boundary, centroid: s.centroid, params: s.params, typologies: s.typologies, finance: s.finance });
    setOptions(list.filter((o) => o.compliant).sort((a, b) => b.finance.yieldOnCost - a.finance.yieldOnCost).slice(0, 4));
    setRunning(false);
  };

  return (
    <div>
      <PanelTitle>1 · Choose a building type</PanelTitle>
      <div className="space-y-2">
        {TEMPLATE_GROUPS.map((g) => (
          <div key={g}>
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g}</div>
            <div className="flex flex-wrap gap-1.5">
              {PLAN_TEMPLATES.filter((t) => t.group === g).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onPick(t.id)}
                  title={t.summary}
                  className={`rounded-md border px-2 py-1 text-left text-[11px] font-semibold transition ${templateId === t.id ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {m.unitCount > 0 ? (
          <>
            <Mini label="Homes" value={m.unitCount.toLocaleString()} />
            <Mini label={(m.lotCount ?? 0) > 0 ? 'Lots' : 'Beds'} value={((m.lotCount ?? 0) > 0 ? m.lotCount! : m.bedCount ?? 0).toLocaleString()} />
          </>
        ) : (
          <>
            <Mini label="Floor area" value={`${Math.round(m.gfaSqFt / 1000).toLocaleString()}k sf`} />
            <Mini label={(m.hotelKeys ?? 0) > 0 ? 'Keys' : 'Buildings'} value={((m.hotelKeys ?? 0) > 0 ? m.hotelKeys! : Object.values(m.buildingMix ?? {}).reduce((a, b) => a + b, 0)).toLocaleString()} />
          </>
        )}
        <Mini label="Stalls" value={String(m.parkingStalls)} />
      </div>

      <div className="mt-5">
        <PanelTitle>2 · Generate alternatives</PanelTitle>
        <button
          type="button"
          onClick={run}
          disabled={running}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          data-testid="demo-generate"
        >
          {running ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} {running ? 'Planning options…' : 'Generate options'}
        </button>
        {options && options.length === 0 && <p className="mt-2 text-[11px] text-slate-500">No compliant alternative beats this layout.</p>}
        {options && options.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2" data-testid="demo-options">
            {options.map((o, i) => (
              <button
                key={o.id}
                type="button"
                onClick={() => applyOption({ params: o.params, typologies: o.typologies })}
                className="overflow-hidden rounded-lg border border-slate-200 text-left transition hover:border-teal-500"
                title={`Use “${o.name}”`}
              >
                <PlanThumbnail boundary={boundary} centroid={centroid} elements={o.elements} typologies={o.typologies} className="h-16 w-full bg-slate-50" />
                <div className="px-1.5 py-1 text-[10px] leading-tight">
                  <div className="truncate font-semibold text-slate-700">{i === 0 ? '★ ' : ''}{o.name}</div>
                  <div className="text-slate-500">
                    {o.metrics.unitCount > 0 ? `${o.metrics.unitCount} homes` : `${Math.round(o.metrics.gfaSqFt / 1000)}k sf`} · {fmtPct(o.finance.yieldOnCost, 1)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* Step 2 ----------------------------------------------------------------- */

function EditPanel() {
  const params = useEditorStore((s) => s.params);
  const setParams = useEditorStore((s) => s.setParams);
  const typologies = useEditorStore((s) => s.typologies);
  const updateTypology = useEditorStore((s) => s.updateTypology);
  const autoPlan = useEditorStore((s) => s.autoPlan);
  const replan = useEditorStore((s) => s.replan);
  const m = useEditorStore((s) => s.metrics);
  const [a, b] = typologies;
  const share = a && b ? Math.round((a.mixRatio / (a.mixRatio + b.mixRatio)) * 100) : 100;

  return (
    <div className="space-y-4">
      <PanelTitle>Drag a building or a slider</PanelTitle>
      {!autoPlan && (
        <div className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-800">
          You moved a building by hand, so sliders keep your layout.{' '}
          <button type="button" onClick={replan} className="font-semibold underline">
            Re-plan
          </button>
        </div>
      )}
      <SliderField label="Front setback" value={params.frontSetbackFt} min={0} max={80} suffix="ft" onChange={(v) => setParams({ frontSetbackFt: v })} />
      <SliderField label="Side setbacks" value={params.sideSetbackFt} min={0} max={60} suffix="ft" onChange={(v) => setParams({ sideSetbackFt: v })} />
      <SliderField label="Parking per home" value={params.parkingStallsPerUnit} min={0} max={2.5} step={0.05} onChange={(v) => setParams({ parkingStallsPerUnit: v })} />
      {a && <SliderField label={`${a.name} stories`} value={a.stories} min={1} max={params.maxStories} onChange={(v) => updateTypology(a.id, { stories: v })} />}
      {a && b && (
        <SliderField
          label={`${a.name} share`}
          value={share}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => {
            updateTypology(a.id, { mixRatio: Math.max(0.0001, v / 100) });
            updateTypology(b.id, { mixRatio: Math.max(0.0001, 1 - v / 100) });
          }}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        {m.unitCount > 0 ? <Mini label="Homes" value={m.unitCount.toLocaleString()} /> : <Mini label="Floor area" value={`${Math.round(m.gfaSqFt / 1000).toLocaleString()}k sf`} />}
        <Mini label="Parking" value={`${m.parkingStalls}/${m.requiredStalls ?? 0}`} />
        <Mini label="Coverage" value={`${m.lotCoveragePct.toFixed(1)}%`} />
        <Mini label="FAR" value={m.far.toFixed(2)} />
      </div>
    </div>
  );
}

/* Step 3 ----------------------------------------------------------------- */

function ReturnsPanel() {
  const m = useEditorStore((s) => s.metrics);
  const typologies = useEditorStore((s) => s.typologies);
  const finance = useEditorStore((s) => s.finance);
  const setFinance = useEditorStore((s) => s.setFinance);
  const updateTypology = useEditorStore((s) => s.updateTypology);
  const f = computeFinance(m, typologies, finance);
  const a = typologies[0];

  return (
    <div className="space-y-4" data-testid="demo-returns">
      <div className="rounded-lg bg-slate-900 p-3 text-white">
        <div className="text-[10px] font-medium text-teal-300">Yield on cost</div>
        <div className="font-display text-3xl font-bold tabular-nums">{fmtPct(f.yieldOnCost, 2)}</div>
        <div className={`text-[11px] ${f.spreadBps >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
          {f.spreadBps >= 0 ? '+' : ''}
          {Math.round(f.spreadBps)} bps over a {finance.capRatePct}% cap rate
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Mini label="Total cost" value={fmtMoney(f.totalCost)} />
        <Mini label="Cost / home" value={fmtMoney(f.costPerUnit)} />
        <Mini label="NOI / yr" value={fmtMoney(f.noi)} />
        <Mini label="Profit" value={fmtMoney(f.profit)} />
      </div>
      <SliderField label="Land cost ($M)" value={finance.landCost / 1e6} min={0} max={10} step={0.1} onChange={(v) => setFinance({ landCost: Math.round(v * 1e6) })} />
      <SliderField label="Hard cost ($/sf)" value={finance.hardCostPerSf} min={100} max={400} step={5} onChange={(v) => setFinance({ hardCostPerSf: v })} />
      {a && (
        <SliderField label={`${a.name} rent ($/mo)`} value={a.rentMonthly ?? finance.defaultRentMonthly} min={800} max={5000} step={25} onChange={(v) => updateTypology(a.id, { rentMonthly: v })} />
      )}
      <SliderField label="Exit cap rate" value={finance.capRatePct} min={3} max={9} step={0.25} suffix="%" onChange={(v) => setFinance({ capRatePct: v })} />
      <p className="text-[10px] leading-snug text-slate-400">Illustrative assumptions — set your own costs and rents per typology in the planner.</p>
    </div>
  );
}

/* Step 4 ----------------------------------------------------------------- */

function ExportPanel({ templateId }: { templateId: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = async (kind: 'dxf' | 'glb' | 'csv') => {
    setBusy(kind);
    try {
      await exportAs(kind, { ...currentExportPlan(), name: 'plotplanner-demo' });
      setDone(kind);
    } finally {
      setBusy(null);
    }
  };
  const items = [
    { kind: 'dxf' as const, icon: <Shapes size={16} />, label: 'CAD drawing (.dxf)', hint: 'Layered: parcel, setback, buildings, parking, EV, ADA' },
    { kind: 'glb' as const, icon: <Box size={16} />, label: '3D massing (.glb)', hint: 'Opens in Blender, Rhino, Windows 3D Viewer' },
    { kind: 'csv' as const, icon: <FileSpreadsheet size={16} />, label: 'Spreadsheet (.csv)', hint: 'Yield, unit mix, pro forma, every element' },
  ];
  return (
    <div className="space-y-2">
      <PanelTitle>Download this plan</PanelTitle>
      {items.map((it) => (
        <button
          key={it.kind}
          type="button"
          onClick={() => run(it.kind)}
          disabled={!!busy}
          data-testid={`demo-export-${it.kind}`}
          className="flex w-full items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 text-left transition hover:border-teal-500 disabled:opacity-60"
        >
          <span className="mt-0.5 text-teal-700">{busy === it.kind ? <Loader2 size={16} className="animate-spin" /> : it.icon}</span>
          <span>
            <span className="block text-xs font-semibold text-slate-800">
              {it.label} {done === it.kind && <span className="text-emerald-600">✓</span>}
            </span>
            <span className="block text-[11px] text-slate-500">{it.hint}</span>
          </span>
        </button>
      ))}
      <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-slate-200 p-2.5">
        <FileText size={16} className="mt-0.5 text-slate-400" />
        <span className="text-[11px] text-slate-500">
          <b className="text-slate-700">PDF report</b> with a true-scale site plan, yield, costs and checks — in the free planner.
        </span>
      </div>
      <Link
        href={`/app/new?template=${templateId}`}
        className="mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 py-2 text-xs font-semibold text-white hover:bg-teal-500"
      >
        Plan your own parcel <ArrowRight size={13} />
      </Link>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 px-2 py-1.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="text-sm font-bold tabular-nums text-slate-900">{value}</div>
    </div>
  );
}
