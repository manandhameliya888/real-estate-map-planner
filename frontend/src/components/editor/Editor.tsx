'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Box,
  ChevronLeft,
  Cloud,
  CloudOff,
  FileDown,
  Loader2,
  Map as MapIcon,
  Redo2,
  RefreshCw,
  Sparkles,
  Square,
  Sun,
  Undo2,
} from 'lucide-react';
import { useEditorStore } from '@/lib/store';
import { api } from '@/lib/api';
import { LogoMark } from '@/components/brand/Logo';
import { Segmented } from '@/components/ui/Fields';
import { UserMenu } from '@/components/app/UserMenu';
import { ControlsPanel } from './ControlsPanel';
import { YieldPanel } from './YieldPanel';

const Plan2D = dynamic(() => import('@/components/plan/Plan2D').then((m) => m.Plan2D), {
  ssr: false,
  loading: () => <CanvasLoading />,
});
const Plan3D = dynamic(() => import('@/components/plan/Plan3D').then((m) => m.Plan3D), {
  ssr: false,
  loading: () => <CanvasLoading />,
});
const ParcelMap = dynamic(() => import('@/components/map/ParcelMap').then((m) => m.ParcelMap), {
  ssr: false,
  loading: () => <CanvasLoading />,
});

function CanvasLoading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      <Loader2 className="mr-2 animate-spin" size={16} /> Loading view…
    </div>
  );
}

export function Editor() {
  const view = useEditorStore((s) => s.view);
  const setView = useEditorStore((s) => s.setView);
  useKeyboardShortcuts();
  useAutosave();

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <TopBar />
      <div className="grid min-h-0 flex-1 grid-cols-[300px_1fr_300px]">
        <aside className="min-h-0 border-r border-slate-200 bg-white">
          <ControlsPanel />
        </aside>
        <main className="relative min-h-0">
          <div className="absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-lg shadow-md">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'map', label: <><MapIcon size={14} /> Map</> },
                { value: '2d', label: <><Square size={14} /> 2D</> },
                { value: '3d', label: <><Box size={14} /> 3D</> },
              ]}
            />
          </div>
          {view === 'map' && <MapView />}
          {view === '2d' && <Plan2D />}
          {view === '3d' && <View3D />}
          <AutoPlanBanner />
        </main>
        <aside className="min-h-0 border-l border-slate-200 bg-white">
          <YieldPanel />
        </aside>
      </div>
    </div>
  );
}

function TopBar() {
  const projectId = useEditorStore((s) => s.projectId);
  const name = useEditorStore((s) => s.name);
  const setName = useEditorStore((s) => s.setName);
  const autoPlan = useEditorStore((s) => s.autoPlan);
  const setAutoPlan = useEditorStore((s) => s.setAutoPlan);
  const replan = useEditorStore((s) => s.replan);
  const generateAI = useEditorStore((s) => s.generateAI);
  const busy = useEditorStore((s) => s.busy);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const saveState = useEditorStore((s) => s.saveState);
  const save = useEditorStore((s) => s.save);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const setUnitSystem = useEditorStore((s) => s.setUnitSystem);
  const error = useEditorStore((s) => s.error);
  const clearError = useEditorStore((s) => s.clearError);
  const [exporting, setExporting] = useState(false);

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-3 bg-slate-900 px-3 text-white">
        <Link href="/app" className="flex items-center gap-1 text-slate-300 hover:text-white" title="Back to my plans">
          <ChevronLeft size={16} />
          <LogoMark size={24} />
        </Link>
        <input
          className="w-64 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold hover:border-slate-700 focus:border-teal-500 focus:bg-slate-800 focus:outline-none"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Plan name"
        />
        <SaveIndicator state={saveState} onRetry={save} />

        <div className="ml-auto flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800" title="Re-plan instantly whenever an input changes">
            <span className={`relative h-4 w-7 rounded-full transition ${autoPlan ? 'bg-teal-500' : 'bg-slate-600'}`}>
              <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition ${autoPlan ? 'left-3.5' : 'left-0.5'}`} />
            </span>
            <input type="checkbox" className="sr-only" checked={autoPlan} onChange={(e) => setAutoPlan(e.target.checked)} />
            Auto-plan
          </label>
          <button type="button" onClick={replan} className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800" title="Re-run the planner from the current inputs">
            <RefreshCw size={14} /> Re-plan
          </button>
          <button
            type="button"
            onClick={generateAI}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-md bg-teal-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-400 disabled:opacity-60"
            title="AI layout (uses Claude when the server has an Anthropic key, otherwise the built-in planner)"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} AI layout
          </button>
          <div className="mx-1 h-5 w-px bg-slate-700" />
          <button type="button" onClick={undo} disabled={!canUndo} className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" title="Undo (Ctrl+Z)">
            <Undo2 size={16} />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" title="Redo (Ctrl+Shift+Z)">
            <Redo2 size={16} />
          </button>
          <Segmented
            dark
            value={unitSystem}
            onChange={setUnitSystem}
            options={[
              { value: 'imperial', label: 'ft', title: 'Imperial (ft, acres)' },
              { value: 'metric', label: 'm', title: 'Metric (m, hectares)' },
            ]}
          />
          <button
            type="button"
            disabled={!projectId || exporting}
            onClick={async () => {
              if (!projectId) return;
              setExporting(true);
              try {
                await save();
                await api.downloadPdf(projectId, `${name.replace(/[^\w-]+/g, '_') || 'plan'}.pdf`);
              } catch (e) {
                useEditorStore.setState({ error: e instanceof Error ? e.message : String(e) });
              } finally {
                setExporting(false);
              }
            }}
            className="flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} PDF
          </button>
          <UserMenu dark />
        </div>
      </header>
      {error && (
        <div className="flex items-center justify-between bg-red-50 px-4 py-1.5 text-xs text-red-700">
          {error}
          <button type="button" className="font-semibold" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}

function SaveIndicator({ state, onRetry }: { state: string; onRetry: () => void }) {
  if (state === 'saving' || state === 'dirty')
    return (
      <span className="flex items-center gap-1 text-[11px] text-slate-400">
        <Loader2 size={12} className="animate-spin" /> Saving…
      </span>
    );
  if (state === 'error')
    return (
      <button type="button" onClick={onRetry} className="flex items-center gap-1 text-[11px] text-red-300 hover:text-red-200">
        <CloudOff size={12} /> Not saved — retry
      </button>
    );
  return (
    <span className="flex items-center gap-1 text-[11px] text-slate-400">
      <Cloud size={12} /> Saved
    </span>
  );
}

function MapView() {
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const elements = useEditorStore((s) => s.elements);
  const typologies = useEditorStore((s) => s.typologies);
  const setBoundary = useEditorStore((s) => s.setBoundary);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const overlay = useMemo(() => ({ elements, centroid, typologies }), [elements, centroid, typologies]);
  return (
    <div className="relative h-full">
      <ParcelMap
        className="h-full w-full"
        boundary={boundary}
        onBoundaryChange={setBoundary}
        overlay={overlay}
        initialCenter={centroid}
        initialZoom={18}
        unitSystem={unitSystem}
      />
      <div className="pointer-events-none absolute bottom-8 left-3 z-[500] max-w-xs rounded-md bg-white/95 px-3 py-2 text-[11px] text-slate-600 shadow">
        Drag the white corner handles to resize the parcel; click a side midpoint to add a corner.
        The plan updates live.
      </div>
    </div>
  );
}

function View3D() {
  const sunHour = useEditorStore((s) => s.sunHour);
  const setSunHour = useEditorStore((s) => s.setSunHour);
  const label = `${Math.floor(sunHour)}:${String(Math.round((sunHour % 1) * 60)).padStart(2, '0')}`;
  return (
    <div className="relative h-full">
      <Plan3D />
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg bg-white/95 px-3 py-2 text-xs shadow">
        <Sun size={15} className="text-amber-500" />
        <span className="font-semibold text-slate-600">Sun</span>
        <input type="range" className="pp-range w-48" min={6} max={20} step={0.25} value={sunHour} onChange={(e) => setSunHour(Number(e.target.value))} aria-label="Time of day" />
        <span className="w-10 tabular-nums text-slate-700">{label}</span>
        <span className="text-[10px] text-slate-400">approx. shadows</span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-white/90 px-2 py-1 text-[11px] text-slate-500 shadow-sm">
        Drag: orbit · Right-drag: pan · Scroll: zoom
      </div>
    </div>
  );
}

function AutoPlanBanner() {
  const autoPlan = useEditorStore((s) => s.autoPlan);
  const source = useEditorStore((s) => s.source);
  const setAutoPlan = useEditorStore((s) => s.setAutoPlan);
  const view = useEditorStore((s) => s.view);
  if (autoPlan || view === 'map') return null;
  return (
    <div className="absolute left-1/2 top-14 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 shadow">
      {source === 'claude' ? 'AI layout applied.' : source === 'heuristic' ? 'Planner layout applied.' : 'Manual edits kept.'}{' '}
      Input changes won’t re-plan.
      <button type="button" onClick={() => setAutoPlan(true)} className="font-semibold text-amber-900 underline">
        Turn auto-plan back on
      </button>
    </div>
  );
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return;
      const s = useEditorStore.getState();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        s.redo();
      } else if (mod && e.key.toLowerCase() === 'd' && s.selectedId) {
        e.preventDefault();
        s.duplicateElement(s.selectedId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedId) {
        e.preventDefault();
        s.removeElement(s.selectedId);
      } else if (e.key.toLowerCase() === 'r' && !mod && s.selectedId) {
        const el = s.elements.find((x) => x.id === s.selectedId);
        if (el) s.updateElement(el.id, { rotationDeg: ((el.rotationDeg || 0) + 90) % 360 });
      } else if (e.key === 'Escape') {
        s.setSelectedId(null);
      } else if (!mod && (e.key === '1' || e.key === '2' || e.key === '3')) {
        s.setView(e.key === '1' ? 'map' : e.key === '2' ? '2d' : '3d');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Save ~1s after the last change; warn before leaving with unsaved work. */
function useAutosave() {
  const revision = useEditorStore((s) => s.revision);
  const projectId = useEditorStore((s) => s.projectId);
  useEffect(() => {
    if (!projectId || revision === 0) return;
    const t = setTimeout(() => void useEditorStore.getState().save(), 1000);
    return () => clearTimeout(t);
  }, [revision, projectId]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      const st = useEditorStore.getState().saveState;
      if (st === 'dirty' || st === 'saving') e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
}
