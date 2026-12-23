'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { LayoutGrid, Loader2, Map as MapIcon, MapPin, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtLand } from '@/lib/format';
import { DEAL_STATUSES, type DealStatus, type ProjectDocument } from '@/lib/types';
import { STATUS_META } from '@/lib/checks';
import { Segmented } from '@/components/ui/Fields';
import { AppHeader } from '@/components/app/AppHeader';
import { PlanThumbnail } from '@/components/plan/PlanThumbnail';

const DealsMap = dynamic(() => import('@/components/map/DealsMap').then((m) => m.DealsMap), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading map…</div>,
});

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  const [projects, setProjects] = useState<ProjectDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<DealStatus | 'all'>('all');
  const [layout, setLayout] = useState<'grid' | 'map'>('grid');

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: projects?.length ?? 0 };
    for (const p of projects ?? []) c[p.status || 'active'] = (c[p.status || 'active'] || 0) + 1;
    return c;
  }, [projects]);
  const shown = useMemo(
    () => (projects ?? []).filter((p) => filter === 'all' || (p.status || 'active') === filter),
    [projects, filter],
  );

  const changeStatus = async (p: ProjectDocument, status: DealStatus) => {
    const prev = p.status;
    setProjects((list) => list?.map((x) => (x.id === p.id ? { ...x, status } : x)) ?? null);
    try {
      await api.updateProject(p.id, { status });
    } catch (e) {
      setProjects((list) => list?.map((x) => (x.id === p.id ? { ...x, status: prev } : x)) ?? null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  useEffect(() => {
    api.listProjects().then(setProjects).catch((e) => setError(String(e.message || e)));
  }, []);

  const remove = async (p: ProjectDocument) => {
    if (!window.confirm(`Delete “${p.name}”? This cannot be undone.`)) return;
    try {
      await api.deleteProject(p.id);
      setProjects((list) => list?.filter((x) => x.id !== p.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader>
        <Link href="/app/new" className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-500">
          <Plus size={16} /> New plan
        </Link>
      </AppHeader>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {user ? `Hi ${user.name.split(' ')[0]} — your site plans` : 'Your site plans'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Open a plan to keep editing, or size a new plot on the map.</p>

        {error && <p className="mt-6 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {!projects && !error && (
          <div className="mt-16 flex justify-center text-sm text-slate-400">
            <Loader2 className="mr-2 animate-spin" size={16} /> Loading plans…
          </div>
        )}

        {projects && projects.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(['all', ...DEAL_STATUSES] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                aria-pressed={filter === k}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  filter === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                }`}
              >
                {k !== 'all' && <span className="h-2 w-2 rounded-full" style={{ background: STATUS_META[k].dot }} />}
                {k === 'all' ? 'All plans' : STATUS_META[k].label}
                <span className={filter === k ? 'text-slate-300' : 'text-slate-400'}>{counts[k] || 0}</span>
              </button>
            ))}
            <div className="ml-auto">
              <Segmented
                value={layout}
                onChange={setLayout}
                options={[
                  { value: 'grid', label: <><LayoutGrid size={14} /> Grid</>, title: 'Cards' },
                  { value: 'map', label: <><MapIcon size={14} /> Map</>, title: 'All plans on a map' },
                ]}
              />
            </div>
          </div>
        )}

        {projects && layout === 'map' && projects.length > 0 && (
          <div className="mt-5 h-[560px] overflow-hidden rounded-xl border border-slate-200 bg-white">
            <DealsMap projects={shown} className="h-full w-full" />
          </div>
        )}

        {projects && filter !== 'all' && shown.length === 0 && layout === 'grid' && (
          <p className="mt-8 text-sm text-slate-500">No plans are marked “{STATUS_META[filter].label}”.</p>
        )}

        {projects && layout === 'grid' && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <Link
              href="/app/new"
              className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-500 transition hover:border-teal-500 hover:text-teal-700"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                <Plus size={24} />
              </span>
              <span className="font-semibold">New plan</span>
              <span className="text-xs">Find a plot on the map</span>
            </Link>
            {shown.map((p) => (
              <div key={p.id} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md">
                <Link href={`/app/project/${p.id}`} className="block">
                  <div className="h-40 bg-slate-100 p-3">
                    <PlanThumbnail className="h-full w-full" boundary={p.boundary} centroid={p.centroid} elements={p.elements} typologies={p.typologies} />
                  </div>
                  <div className="p-4">
                    <div className="truncate font-semibold">{p.name}</div>
                    {p.address && (
                      <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                        <MapPin size={12} /> {p.address}
                      </div>
                    )}
                    <div className="mt-3 flex gap-3 text-xs text-slate-600">
                      <span><b className="text-slate-900">{p.metrics.unitCount}</b> units</span>
                      <span><b className="text-slate-900">{fmtLand(p.metrics.siteAreaSqFt, 'imperial')}</b></span>
                      <span><b className="text-slate-900">{p.metrics.parkingStalls}</b> stalls</span>
                    </div>
                    <div className="mt-2 text-[11px] text-slate-400">Edited {new Date(p.updatedAt).toLocaleString()}</div>
                  </div>
                </Link>
                <div className="absolute left-2 top-2">
                  <select
                    value={p.status || 'active'}
                    onChange={(e) => changeStatus(p, e.target.value as DealStatus)}
                    className={`cursor-pointer rounded-full border-0 py-0.5 pl-2 pr-6 text-[11px] font-bold shadow-sm focus:ring-2 focus:ring-teal-500 ${STATUS_META[p.status || 'active'].cls}`}
                    aria-label={`Deal status for ${p.name}`}
                  >
                    {DEAL_STATUSES.map((d) => (
                      <option key={d} value={d}>
                        {STATUS_META[d].label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => remove(p)}
                  className="absolute right-2 top-2 rounded-md bg-white/90 p-1.5 text-slate-400 opacity-0 shadow-sm transition hover:text-red-600 group-hover:opacity-100"
                  title="Delete plan"
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
