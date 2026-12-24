import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { CtaBand, PageHero } from '@/components/site/blocks';

export const metadata: Metadata = { title: 'Pricing — PlotPlanner' };

type Cell = boolean | string;
const PLANS = ['Free', 'Pro', 'Team'] as const;

const ROWS: { group: string; rows: { label: string; cells: [Cell, Cell, Cell] }[] }[] = [
  {
    group: 'Planning',
    rows: [
      { label: 'Plans', cells: ['Unlimited', 'Unlimited', 'Unlimited'] },
      { label: 'Satellite map sizing & address search', cells: [true, true, true] },
      { label: 'Generative layouts with live re-planning', cells: [true, true, true] },
      { label: '17 building types: single-family lots, plexes, townhomes, apartments, senior, manufactured', cells: [true, true, true] },
      { label: 'Mixed-use podium, high-rise towers, office, medical, retail, hotel', cells: [true, true, true] },
      { label: 'Industrial / warehouse, self-storage & data center', cells: [true, true, true] },
      { label: 'Lots & streets subdivision layout with community park', cells: [true, true, true] },
      { label: 'Surface, garage & underground parking with per-use ratios', cells: [true, true, true] },
      { label: '2D editor, 3D massing & sun preview', cells: [true, true, true] },
      { label: 'Live zoning & parking checks', cells: [true, true, true] },
      { label: 'Generated options with sort & filter', cells: [true, true, true] },
      { label: 'Saved schemes compared side by side (12 per plan)', cells: [true, true, true] },
      { label: 'ADA-table accessible stalls & EV-ready stalls', cells: [true, true, true] },
      { label: 'Exports: PDF, DXF (CAD), glTF 3D, CSV', cells: [true, true, true] },
      { label: 'Deal status & map of all plans', cells: [true, true, true] },
    ],
  },
  {
    group: 'Data & analysis',
    rows: [
      { label: 'Free calculators', cells: [true, true, true] },
      { label: 'Pro forma linked to the site plan', cells: [true, true, true] },
      { label: 'Wetlands, hillshade & topographic map layers', cells: [true, true, true] },
      { label: 'Official parcels, flood zones & soils', cells: [false, 'Planned', 'Planned'] },
      { label: 'Dock doors, drive-through stacking & data center MW sizing', cells: [false, 'Planned', 'Planned'] },
      { label: 'Revit add-in & native SketchUp files', cells: [false, 'Planned', 'Planned'] },
    ],
  },
  {
    group: 'Collaboration',
    rows: [
      { label: 'Shared team workspace', cells: [false, false, 'Planned'] },
      { label: 'Comments and review', cells: [false, false, 'Planned'] },
      { label: 'Your branding on PDFs', cells: [false, false, 'Planned'] },
    ],
  },
];

const FAQ = [
  { q: 'Is it really free?', a: 'Yes. While PlotPlanner is in beta every feature that exists today is free, with unlimited plans. No credit card is needed.' },
  { q: 'What happens to my plans when paid plans launch?', a: 'They stay yours. The free plan will continue, and everything it includes today stays included.' },
  { q: 'Does it work in Canada and outside North America?', a: 'Yes. The map and address search cover the world, and you can switch between feet and metres, acres and hectares.' },
  { q: 'Can I rely on the results for permits?', a: 'No — PlotPlanner is for early feasibility. Always confirm zoning, parking and building rules with the jurisdiction and qualified professionals.' },
];

function CellView({ v }: { v: Cell }) {
  if (v === true) return <Check size={18} className="mx-auto text-teal-600" aria-label="Included" />;
  if (v === false) return <Minus size={18} className="mx-auto text-slate-300" aria-label="Not included" />;
  return <span className={v === 'Planned' ? 'text-xs font-semibold text-slate-400' : 'text-sm font-semibold'}>{v}</span>;
}

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Free while we’re in beta" intro="Every feature that exists today is free, with unlimited plans. Paid plans will add data, analysis and team features — and the free plan stays." />

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col rounded-2xl border-2 border-teal-500 p-8 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Free</h2>
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">Available now</span>
            </div>
            <p className="mt-4 font-display text-4xl font-bold">
              $0<span className="text-base font-medium text-slate-500"> / month</span>
            </p>
            <p className="mt-2 text-sm text-slate-500">For anyone testing sites.</p>
            <Link href="/signup" className="mt-8 flex items-center justify-center gap-2 rounded-lg bg-teal-500 py-3 text-sm font-semibold text-white hover:bg-teal-400">
              Create free account <ArrowRight size={16} />
            </Link>
          </div>
          {[
            { name: 'Pro', who: 'For developers, brokers and architects who need site data and financials.' },
            { name: 'Team', who: 'For firms that plan together and share results with clients.' },
          ].map((p) => (
            <div key={p.name} className="flex flex-col rounded-2xl border border-slate-200 p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{p.name}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500">Coming soon</span>
              </div>
              <p className="mt-4 font-display text-2xl font-bold text-slate-400">Pricing to be announced</p>
              <p className="mt-2 text-sm text-slate-500">{p.who}</p>
              <span className="mt-8 flex items-center justify-center rounded-lg border border-slate-200 py-3 text-sm font-semibold text-slate-400">Not yet available</span>
            </div>
          ))}
        </div>
      </section>

      <section id="compare" className="mx-auto max-w-7xl scroll-mt-20 px-6 pb-16">
        <h2 className="font-display text-2xl font-bold tracking-tight">Compare plans</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs uppercase tracking-wider text-slate-500">Feature</th>
                {PLANS.map((p) => (
                  <th key={p} className="w-36 px-5 py-3 text-center font-bold">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            {ROWS.map((g) => (
              <tbody key={g.group} className="divide-y divide-slate-100">
                <tr>
                  <td colSpan={4} className="bg-slate-50/60 px-5 py-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                    {g.group}
                  </td>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.label}>
                    <td className="px-5 py-3 text-slate-700">{r.label}</td>
                    {r.cells.map((c, i) => (
                      <td key={i} className="px-5 py-3 text-center">
                        <CellView v={c} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight">Questions</h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">
                  <span className="flex items-center justify-between">
                    {f.q} <span className="text-teal-600 transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
