import Link from 'next/link';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import { findTool } from '@/content/site';
import { TOOL_ICONS } from './icons';

export function PageHero({
  eyebrow,
  title,
  intro,
  back,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: string;
  intro?: string;
  back?: { label: string; href: string };
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-slate-950 text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}
      />
      <div className="relative mx-auto max-w-7xl px-6 py-16 sm:py-20">
        {back && (
          <Link href={back.href} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-teal-300 hover:text-teal-200">
            <ChevronLeft size={16} /> {back.label}
          </Link>
        )}
        {eyebrow && <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-teal-300">{eyebrow}</div>}
        <h1 className="max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function PrimaryButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-400">
      {children} <ArrowRight size={16} />
    </Link>
  );
}

export function SecondaryButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
      {children}
    </Link>
  );
}

export function RelatedTools({ slugs, title = 'Free tools for this' }: { slugs: string[]; title?: string }) {
  const tools = slugs.map(findTool).filter((t): t is NonNullable<typeof t> => !!t);
  if (!tools.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => {
          const Icon = TOOL_ICONS[t.slug];
          return (
            <Link key={t.slug} href={`/resources/tools/${t.slug}`} className="group flex gap-3 rounded-xl border border-slate-200 p-5 hover:border-teal-300 hover:shadow-sm">
              <Icon size={20} className="mt-0.5 shrink-0 text-teal-600" />
              <span>
                <span className="block font-semibold group-hover:text-teal-700">{t.title}</span>
                <span className="mt-1 block text-sm text-slate-500">{t.blurb}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function CtaBand({ title = 'What could you build on your plot?', body = 'Find out in the next five minutes — free.' }: { title?: string; body?: string }) {
  return (
    <section className="bg-slate-950 py-16 text-white">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight">{title}</h2>
        <p className="mt-3 text-slate-300">{body}</p>
        <div className="mt-8">
          <PrimaryButton href="/signup">Start planning free</PrimaryButton>
        </div>
      </div>
    </section>
  );
}
