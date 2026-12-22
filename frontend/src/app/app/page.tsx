'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtLand } from '@/lib/format';
import type { ProjectDocument } from '@/lib/types';
import { AppHeader } from '@/components/app/AppHeader';
import { PlanThumbnail } from '@/components/plan/PlanThumbnail';

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  const [projects, setProjects] = useState<ProjectDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);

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

        {projects && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            {projects.map((p) => (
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
