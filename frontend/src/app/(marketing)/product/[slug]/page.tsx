import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Check, Clock } from 'lucide-react';
import { PRODUCTS, findProduct } from '@/content/site';
import { PRODUCT_ICONS } from '@/components/site/icons';
import { StatusBadge } from '@/components/site/StatusBadge';
import { CtaBand, PageHero, PrimaryButton, RelatedTools, SecondaryButton } from '@/components/site/blocks';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = findProduct(params.slug);
  return { title: p ? `${p.name} — PlotPlanner` : 'PlotPlanner', description: p?.intro };
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const p = findProduct(params.slug);
  if (!p) notFound();
  const Icon = PRODUCT_ICONS[p.slug];
  const others = PRODUCTS.filter((x) => x.slug !== p.slug);

  return (
    <>
      <PageHero
        back={{ label: 'All products', href: '/product' }}
        eyebrow={
          <>
            <Icon size={16} /> {p.name} <StatusBadge status={p.status} className="ml-1" />
          </>
        }
        title={p.headline}
        intro={p.intro}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryButton href={p.cta.href}>{p.cta.label}</PrimaryButton>
          <SecondaryButton href="/#demo">See the live demo</SecondaryButton>
        </div>
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-16 md:grid-cols-2">
        <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-8">
          <h2 className="font-display text-xl font-bold">What works today</h2>
          <ul className="mt-5 space-y-3 text-slate-700">
            {p.today.map((x) => (
              <li key={x} className="flex gap-3">
                <Check size={18} className="mt-0.5 shrink-0 text-teal-600" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 p-8">
          <h2 className="font-display text-xl font-bold">Coming next</h2>
          <ul className="mt-5 space-y-3 text-slate-500">
            {p.next.map((x) => (
              <li key={x} className="flex gap-3">
                <Clock size={18} className="mt-0.5 shrink-0" /> {x}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-slate-400">Roadmap items are plans, not promises — dates can change.</p>
        </div>
      </section>

      {p.tools && <RelatedTools slugs={p.tools} />}

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight">More from PlotPlanner</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {others.map((o) => {
              const OIcon = PRODUCT_ICONS[o.slug];
              return (
                <Link key={o.slug} href={`/product/${o.slug}`} className="group rounded-xl bg-white p-5 ring-1 ring-slate-200 hover:ring-teal-300">
                  <OIcon size={20} className="text-teal-600" />
                  <p className="mt-3 font-semibold group-hover:text-teal-700">{o.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{o.menu}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
