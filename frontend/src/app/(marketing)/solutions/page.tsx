import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { ROLES, TYPOLOGIES } from '@/content/site';
import { ROLE_ICONS, TYPOLOGY_ICONS } from '@/components/site/icons';
import { StatusBadge } from '@/components/site/StatusBadge';
import { CtaBand, PageHero } from '@/components/site/blocks';

export const metadata: Metadata = { title: 'Solutions — PlotPlanner' };

export default function SolutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Built for everyone who asks “what fits on this site?”"
        intro="Pick your role to see how PlotPlanner fits your work, or pick a building type to start a plan with the right defaults."
      />

      <section id="roles" className="mx-auto max-w-7xl scroll-mt-20 px-6 pt-16">
        <h2 className="font-display text-2xl font-bold tracking-tight">By role</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ROLES.map((r) => {
            const Icon = ROLE_ICONS[r.slug];
            return (
              <Link key={r.slug} href={`/solutions/roles/${r.slug}`} className="group rounded-xl border border-slate-200 p-5 hover:border-teal-300 hover:shadow-sm">
                <Icon size={20} className="text-teal-600" />
                <p className="mt-3 font-semibold group-hover:text-teal-700">For {r.name}</p>
                <p className="mt-1 text-xs text-slate-500">{r.headline}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="typologies" className="mx-auto max-w-7xl scroll-mt-20 px-6 py-16">
        <h2 className="font-display text-2xl font-bold tracking-tight">By typology</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TYPOLOGIES.map((t) => {
            const Icon = TYPOLOGY_ICONS[t.slug];
            return (
              <Link key={t.slug} href={`/solutions/typologies/${t.slug}`} className="group flex flex-col rounded-xl border border-slate-200 p-5 hover:border-teal-300 hover:shadow-sm">
                <div className="flex items-center justify-between">
                  <Icon size={22} className="text-slate-800 group-hover:text-teal-600" />
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-3 font-semibold group-hover:text-teal-700">{t.name}</p>
                <p className="mt-1 flex-1 text-xs text-slate-500">{t.headline}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                  {t.template ? 'Start this plan' : 'Learn more'} <ArrowRight size={12} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
