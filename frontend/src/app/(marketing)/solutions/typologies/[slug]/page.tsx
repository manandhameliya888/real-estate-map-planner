import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, SlidersHorizontal, Table2 } from 'lucide-react';
import { TYPOLOGIES, findTypology } from '@/content/site';
import { findTemplate } from '@/lib/templates';
import { useOf } from '@/lib/geo';
import { USE_DEFAULTS, type UnitTypology } from '@/lib/types';
import { TYPOLOGY_ICONS } from '@/components/site/icons';
import { StatusBadge } from '@/components/site/StatusBadge';
import { CtaBand, PageHero, PrimaryButton, RelatedTools, SecondaryButton } from '@/components/site/blocks';

export function generateStaticParams() {
  return TYPOLOGIES.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const t = findTypology(params.slug);
  return { title: t ? `${t.headline} — PlotPlanner` : 'PlotPlanner', description: t?.intro };
}

export default function TypologyPage({ params }: { params: { slug: string } }) {
  const t = findTypology(params.slug);
  if (!t) notFound();
  const Icon = TYPOLOGY_ICONS[t.slug];
  const template = findTemplate(t.template);
  const startHref = template ? `/app/new?template=${template.id}` : '/app/new';

  return (
    <>
      <PageHero
        back={{ label: 'All typologies', href: '/solutions#typologies' }}
        eyebrow={
          <>
            <Icon size={16} /> {t.name} <StatusBadge status={t.status} className="ml-1" />
          </>
        }
        title={t.headline}
        intro={t.intro}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          {t.status === 'roadmap' ? (
            <>
              <PrimaryButton href="/resources">Use the free calculators</PrimaryButton>
              <SecondaryButton href="/solutions#typologies">See live typologies</SecondaryButton>
            </>
          ) : (
            <>
              <PrimaryButton href={startHref}>{template ? `Start a ${t.name.toLowerCase()} plan` : 'Start a plan'}</PrimaryButton>
              <SecondaryButton href="/#demo">Try the live demo</SecondaryButton>
            </>
          )}
        </div>
        {t.status === 'roadmap' && (
          <p className="mt-4 text-sm text-slate-400">This building type isn’t in the planner yet. The pages and calculators below help in the meantime.</p>
        )}
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-16 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <SlidersHorizontal size={18} className="text-teal-600" /> {t.status === 'roadmap' ? 'Planned inputs' : 'What you control'}
          </h2>
          <ul className="mt-5 space-y-2 text-slate-700">
            {t.inputs.map((x) => (
              <li key={x}>• {x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Table2 size={18} className="text-teal-600" /> {t.status === 'roadmap' ? 'Planned outputs' : 'What you get, live'}
          </h2>
          <ul className="mt-5 space-y-2 text-slate-700">
            {t.outputs.map((x) => (
              <li key={x}>• {x}</li>
            ))}
          </ul>
        </div>
      </section>

      {template && (
        <section className="mx-auto max-w-7xl px-6 pb-16">
          <h2 className="font-display text-2xl font-bold tracking-tight">Starting building types</h2>
          <p className="mt-2 text-sm text-slate-500">{template.summary} Every value can be changed in the editor.</p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Building type</th>
                  <th className="px-5 py-3">Footprint</th>
                  <th className="px-5 py-3">Stories</th>
                  <th className="px-5 py-3">Use</th>
                  <th className="px-5 py-3">Per building</th>
                  <th className="px-5 py-3">Share of mix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {template.typologies.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-semibold">{u.name}</td>
                    <td className="px-5 py-3">
                      {u.widthFt} × {u.depthFt} ft
                    </td>
                    <td className="px-5 py-3">{u.stories}</td>
                    <td className="px-5 py-3">{USE_DEFAULTS[useOf(u)].label}</td>
                    <td className="px-5 py-3">{perBuilding(u)}</td>
                    <td className="px-5 py-3">{Math.round(u.mixRatio * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href={startHref} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
            Size a parcel with these defaults <ArrowRight size={14} />
          </Link>
        </section>
      )}

      <div className="bg-slate-50">
        <RelatedTools slugs={t.tools} />
      </div>
      <CtaBand />
    </>
  );
}

function perBuilding(u: UnitTypology): string {
  const use = useOf(u);
  if (use === 'residential') {
    const n = u.unitsPerBuilding ?? 1;
    return `${n} home${n === 1 ? '' : 's'}${u.beds ? ` · ${u.beds} bed` : ''}${u.retailFloors ? ' · retail base' : ''}`;
  }
  if (use === 'hotel') return `${u.unitsPerBuilding ?? 0} keys`;
  return `${(u.widthFt * u.depthFt * u.stories).toLocaleString()} sf`;
}
