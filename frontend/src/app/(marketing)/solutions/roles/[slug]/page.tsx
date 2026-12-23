import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Check, X } from 'lucide-react';
import { ROLES, findRole } from '@/content/site';
import { ROLE_ICONS } from '@/components/site/icons';
import { CtaBand, PageHero, PrimaryButton, RelatedTools, SecondaryButton } from '@/components/site/blocks';

export function generateStaticParams() {
  return ROLES.map((r) => ({ slug: r.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const r = findRole(params.slug);
  return { title: r ? `PlotPlanner for ${r.name}` : 'PlotPlanner', description: r?.intro };
}

export default function RolePage({ params }: { params: { slug: string } }) {
  const r = findRole(params.slug);
  if (!r) notFound();
  const Icon = ROLE_ICONS[r.slug];

  return (
    <>
      <PageHero
        back={{ label: 'All solutions', href: '/solutions' }}
        eyebrow={
          <>
            <Icon size={16} /> For {r.name}
          </>
        }
        title={r.headline}
        intro={r.intro}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryButton href="/signup">Start free</PrimaryButton>
          <SecondaryButton href="/#demo">Try the live demo</SecondaryButton>
        </div>
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Sound familiar?</h2>
          <ul className="mt-6 space-y-4">
            {r.pains.map((x) => (
              <li key={x} className="flex gap-3 text-slate-700">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
                  <X size={14} />
                </span>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">How PlotPlanner helps</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {r.helps.map((h) => (
              <div key={h.title} className="rounded-xl border border-slate-200 p-5">
                <p className="flex items-center gap-2 font-semibold">
                  <Check size={16} className="text-teal-600" /> {h.title}
                </p>
                <p className="mt-2 text-sm text-slate-600">{h.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-slate-50">
        <RelatedTools slugs={r.tools} title={`Free tools for ${r.name.toLowerCase()}`} />
      </div>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-sm text-slate-500">
          Other roles:{' '}
          {ROLES.filter((x) => x.slug !== r.slug).map((x, i, arr) => (
            <span key={x.slug}>
              <Link href={`/solutions/roles/${x.slug}`} className="font-semibold text-slate-700 hover:text-teal-700">
                {x.name}
              </Link>
              {i < arr.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </p>
      </section>

      <CtaBand />
    </>
  );
}
