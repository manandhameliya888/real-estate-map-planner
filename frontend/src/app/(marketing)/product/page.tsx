import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { PRODUCTS } from '@/content/site';
import { PRODUCT_ICONS } from '@/components/site/icons';
import { StatusBadge } from '@/components/site/StatusBadge';
import { CtaBand, PageHero, PrimaryButton } from '@/components/site/blocks';

export const metadata: Metadata = { title: 'Products — PlotPlanner' };

export default function ProductIndexPage() {
  return (
    <>
      <PageHero
        eyebrow="Product"
        title="Everything you need for a first-pass feasibility study"
        intro="Three planning tools and three add-ons, all in one free account while we’re in beta. Each card tells you plainly what works today and what is coming."
      >
        <div className="mt-8">
          <PrimaryButton href="/signup">Start free</PrimaryButton>
        </div>
      </PageHero>

      {(['product', 'add-on'] as const).map((kind) => (
        <section key={kind} className="mx-auto max-w-7xl px-6 pt-16">
          <h2 className="font-display text-2xl font-bold tracking-tight">{kind === 'product' ? 'Products' : 'Add-ons'}</h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {PRODUCTS.filter((p) => p.kind === kind).map((p) => {
              const Icon = PRODUCT_ICONS[p.slug];
              return (
                <Link key={p.slug} href={`/product/${p.slug}`} className="group flex flex-col rounded-2xl border border-slate-200 p-6 hover:border-teal-300 hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                      <Icon size={20} />
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <h3 className="mt-4 text-lg font-bold group-hover:text-teal-700">{p.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{p.menu}</p>
                  <ul className="mt-4 flex-1 space-y-1.5 text-sm text-slate-700">
                    {p.today.slice(0, 3).map((x) => (
                      <li key={x} className="flex gap-2">
                        <Check size={15} className="mt-0.5 shrink-0 text-teal-600" /> {x}
                      </li>
                    ))}
                    {p.next.slice(0, 1).map((x) => (
                      <li key={x} className="flex gap-2 text-slate-400">
                        <Clock size={15} className="mt-0.5 shrink-0" /> {x}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
                    Learn more <ArrowRight size={14} />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="font-display text-2xl font-bold tracking-tight">At a glance</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Works today</th>
                <th className="px-5 py-3">Next</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PRODUCTS.map((p) => (
                <tr key={p.slug} className="align-top">
                  <td className="px-5 py-4 font-semibold">
                    <Link href={`/product/${p.slug}`} className="hover:text-teal-700">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-4 text-slate-600">{p.today[0]}</td>
                  <td className="px-5 py-4 text-slate-400">{p.next[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
