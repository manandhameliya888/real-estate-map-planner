import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { TOOLS, findTool } from '@/content/site';
import { TOOL_ICONS } from '@/components/site/icons';
import { PageHero } from '@/components/site/blocks';
import { ToolRenderer } from '@/components/tools/Calculators';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const t = findTool(params.slug);
  return { title: t ? `Free ${t.title} — PlotPlanner` : 'PlotPlanner', description: t?.blurb };
}

export default function ToolPage({ params }: { params: { slug: string } }) {
  const t = findTool(params.slug);
  if (!t) notFound();
  const Icon = TOOL_ICONS[t.slug];
  const more = TOOLS.filter((x) => x.slug !== t.slug && x.topics.some((tp) => t.topics.includes(tp))).slice(0, 3);

  return (
    <>
      <PageHero
        back={{ label: 'Back to resources', href: '/resources' }}
        eyebrow={
          <>
            <Icon size={16} /> {t.topics.join(' · ')}
          </>
        }
        title={`Free ${t.title}`}
        intro={t.blurb}
      />
      <section className="mx-auto max-w-7xl px-6 py-12">
        <ToolRenderer slug={t.slug} />
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-md">
            <h2 className="font-display text-xl font-bold">Test it on a real parcel</h2>
            <p className="mt-2 text-sm text-slate-600">
              Calculators give you a number; the planner shows you what actually fits — buildings, parking and open space, checked against your
              rules.
            </p>
            <Link href="/signup" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-400">
              Start planning free <ArrowRight size={15} />
            </Link>
          </div>
          {more.length > 0 && (
            <div className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
              {more.map((m) => {
                const MIcon = TOOL_ICONS[m.slug];
                return (
                  <Link key={m.slug} href={`/resources/tools/${m.slug}`} className="group rounded-xl bg-white p-4 ring-1 ring-slate-200 hover:ring-teal-300">
                    <MIcon size={18} className="text-teal-600" />
                    <p className="mt-2 text-sm font-semibold group-hover:text-teal-700">{m.title}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
