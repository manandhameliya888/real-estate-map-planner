'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Box, Loader2, Square } from 'lucide-react';
import { useEditorStore } from '@/lib/store';
import { fmtDensity } from '@/lib/format';
import { SliderField, Segmented } from '@/components/ui/Fields';

const Plan2D = dynamic(() => import('@/components/plan/Plan2D').then((m) => m.Plan2D), {
  ssr: false,
  loading: () => <Loading />,
});
const Plan3D = dynamic(() => import('@/components/plan/Plan3D').then((m) => m.Plan3D), {
  ssr: false,
  loading: () => <Loading />,
});

function Loading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      <Loader2 size={16} className="mr-2 animate-spin" /> Loading…
    </div>
  );
}

/** Interactive product demo on the landing page — real planner, demo parcel, no login. */
export function LiveDemo() {
  const [mode, setMode] = useState<'2d' | '3d'>('3d');
  const loadDemo = useEditorStore((s) => s.loadDemo);
  const params = useEditorStore((s) => s.params);
  const setParams = useEditorStore((s) => s.setParams);
  const typologies = useEditorStore((s) => s.typologies);
  const updateTypology = useEditorStore((s) => s.updateTypology);
  const m = useEditorStore((s) => s.metrics);

  useEffect(() => loadDemo(), [loadDemo]);

  const th = typologies[0];
  const flat = typologies[1];
  const thShare = th && flat ? Math.round((th.mixRatio / (th.mixRatio + flat.mixRatio)) * 100) : 60;
  const checksOk = m.setbackViolations.length === 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 shadow-2xl shadow-teal-900/30">
      {/* window chrome */}
      <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
        <span className="ml-3 text-xs text-slate-400">Demo parcel · 2.15 ac · Austin, TX</span>
        <div className="ml-auto">
          <Segmented
            dark
            value={mode}
            onChange={setMode}
            options={[
              { value: '2d', label: <><Square size={13} /> 2D</> },
              { value: '3d', label: <><Box size={13} /> 3D</> },
            ]}
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr]">
        <div className="space-y-4 border-b border-slate-800 bg-white p-4 lg:border-b-0 lg:border-r">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Try it — drag a slider</p>
          <SliderField label="Front setback" value={params.frontSetbackFt} min={0} max={70} suffix="ft" onChange={(v) => setParams({ frontSetbackFt: v })} />
          <SliderField label="Parking per unit" value={params.parkingStallsPerUnit} min={0.5} max={2.5} step={0.05} onChange={(v) => setParams({ parkingStallsPerUnit: v })} />
          {th && flat && (
            <SliderField
              label="Townhome share"
              value={thShare}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => {
                updateTypology(th.id, { mixRatio: Math.max(0.0001, v / 100) });
                updateTypology(flat.id, { mixRatio: Math.max(0.0001, 1 - v / 100) });
              }}
            />
          )}
          {th && (
            <SliderField label="Townhome stories" value={th.stories} min={1} max={4} onChange={(v) => updateTypology(th.id, { stories: v })} />
          )}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Mini label="Units" value={String(m.unitCount)} />
            <Mini label="Beds" value={String(m.bedCount ?? 0)} />
            <Mini label="Density" value={fmtDensity(m.densityUnitsPerAcre ?? 0, 'imperial')} />
            <Mini label="Parking" value={`${m.parkingStalls}/${m.requiredStalls ?? 0}`} />
          </div>
          <div className={`rounded-md px-2 py-1.5 text-[11px] font-semibold ${checksOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {checksOk ? '✓ Passes setbacks, coverage, FAR & parking' : `⚠ ${m.setbackViolations[0]}`}
          </div>
        </div>
        <div className="h-[420px] bg-slate-100 lg:h-[520px]">
          {mode === '2d' ? <Plan2D interactive={false} /> : <Plan3D interactive={false} />}
        </div>
      </div>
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
