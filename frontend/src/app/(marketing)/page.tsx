import Link from 'next/link';
import {
  ArrowRight,
  Box,
  Building2,
  Banknote,
  Car,
  Check,
  FileDown,
  Globe2,
  Layers,
  LandPlot,
  Map as MapIcon,
  MousePointerClick,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Undo2,
} from 'lucide-react';
import { HeroVisual } from '@/components/landing/HeroVisual';
import { DemoShowcase } from '@/components/landing/DemoShowcase';
import { PRODUCTS, TOOLS, TYPOLOGIES } from '@/content/site';
import { PRODUCT_ICONS, TOOL_ICONS, TYPOLOGY_ICONS } from '@/components/site/icons';
import { StatusBadge } from '@/components/site/StatusBadge';

const FEATURES = [
  {
    icon: MapIcon,
    title: 'Size any plot on a free satellite map',
    body: 'Search an address anywhere in the world, then draw or drag the parcel outline. Area, perimeter and every side length update as you move a corner.',
  },
  {
    icon: Sparkles,
    title: 'Instant generative site plans',
    body: 'One click packs your unit types, a parking field and open space inside the setbacks — and stops before lot coverage or FAR limits are exceeded.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Dynamic adjustment',
    body: 'Drag a setback, change the unit mix or the parking ratio and the whole plan re-flows in milliseconds. No waiting, no re-drawing.',
  },
  {
    icon: ShieldCheck,
    title: 'Live zoning checks',
    body: 'Setbacks, parcel line, height, lot coverage, FAR and parking requirements are checked on every change, with problem buildings outlined in red.',
  },
  {
    icon: Building2,
    title: 'Your own unit types',
    body: 'Townhomes, flats, duplexes, cottages — set width, depth, stories, bedrooms and target mix. Yield shows units, beds, density and floor area.',
  },
  {
    icon: Car,
    title: 'Parking that adds up',
    body: 'Double-loaded parking with ADA-table accessible stalls (incl. van spaces), EV-ready stalls, configurable stall size and a provided-vs-required count.',
  },
  {
    icon: Banknote,
    title: 'Live costs and returns',
    body: 'Land, hard, parking, sitework, soft and financing costs plus rents per unit type give total cost, NOI, yield on cost and profit for every layout.',
  },
  {
    icon: Layers,
    title: 'Options and schemes',
    body: 'Generate ranked alternatives (sort by yield, profit, homes or beds; filter to compliant ones) and save up to 12 schemes to compare side by side.',
  },
  {
    icon: Globe2,
    title: 'Feet or metres, anywhere',
    body: 'Switch between imperial and metric in one click — acres or hectares, du/ac or du/ha. Built for the US and Canada, usable worldwide.',
  },
  {
    icon: FileDown,
    title: 'Export to CAD, 3D, PDF and Excel',
    body: 'DXF for AutoCAD and Revit, a glTF 3D model, a CSV of yield and pro forma, and a PDF with a true-scale site plan for partners and lenders.',
  },
];

export default function LandingPage() {
  return (
    <div className="bg-white text-slate-900">

      {/* HERO */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'linear-gradient(#2dd4bf 1px, transparent 1px), linear-gradient(90deg, #2dd4bf 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-16 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-300">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-300" /> Free during beta — no credit card
            </span>
            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Turn any plot into a <span className="text-teal-400">buildable plan</span> in minutes
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
              Outline a parcel on a free satellite map, set the zoning, and PlotPlanner packs units, parking and
              open space for you. Adjust anything and watch yield, density and compliance update live — in 2D and 3D.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-500/20 hover:bg-teal-400">
                Start planning free <ArrowRight size={16} />
              </Link>
              <a href="#demo" className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-slate-500">
                See it in action
              </a>
            </div>
          </div>

          <div className="mx-auto mt-14 max-w-6xl">
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* SEE IT IN ACTION */}
      <section id="demo" className="scroll-mt-16 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-600">See it in action</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Not a video — the real planner, right here</h2>
            <p className="mt-4 text-slate-600">
              Follow the four steps or jump in. Everything below runs in your browser on a demo parcel: drag, slide and download.
            </p>
          </div>
          <div className="mt-12">
            <DemoShowcase />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="scroll-mt-16 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-600">Everything for a first-pass feasibility</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              From parcel outline to deal sheet, without a CAD seat
            </h2>
            <p className="mt-4 text-slate-600">
              Developers, brokers and landowners lose days waiting on test fits. PlotPlanner gives you a credible,
              true-scale answer to “how much can I build here?” before you spend on design.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-slate-200 p-5 transition hover:border-teal-300 hover:shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                  <f.icon size={20} />
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2D / 3D */}
      <section id="views" className="scroll-mt-16 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-600">Three views, one plan</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Map, 2D precision and 3D clarity</h2>
            <p className="mt-4 text-slate-600">Switch views with one click (or keys 1, 2, 3). Edits in one appear instantly in the others.</p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <ViewCard
              icon={MapIcon}
              title="Map"
              points={[
                'Free satellite, streets and topographic base maps',
                'Terrain hillshade and US wetlands (USFWS) overlays',
                'Draw polygons or rectangles; drag corners to resize',
                'Live side-length labels for sizing',
                'Your plan drawn on top of the real site',
              ]}
            />
            <ViewCard
              icon={Square}
              title="2D plan"
              points={[
                'True-scale, north-up drawing with scale bar',
                'Drag, rotate, duplicate, lock and delete elements',
                '2 ft snapping, zoom & pan, dimensioned parcel sides',
                'Setback envelope and red flags on problem units',
              ]}
            />
            <ViewCard
              icon={Box}
              title="3D massing"
              points={[
                'Buildings extruded by story count',
                'Parking striping, landscaping and trees',
                'Time-of-day sun with live shadows',
                'Orbit, zoom and click a building to select',
              ]}
            />
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <Tiny icon={Undo2} text="Unlimited undo / redo" />
            <Tiny icon={Sun} text="Approximate sun & shadow study" />
            <Tiny icon={MousePointerClick} text="Autosave — never lose a plan" />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="scroll-mt-16 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-teal-600">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Three steps to a test fit</h2>
          </div>
          <ol className="mt-12 grid gap-6 lg:grid-cols-3">
            {[
              { n: 1, icon: LandPlot, t: 'Outline your plot', b: 'Search the address, then draw the parcel on the satellite map. See its exact area and side lengths as you go.' },
              { n: 2, icon: SlidersHorizontal, t: 'Set the rules', b: 'Pick a zoning preset or enter setbacks, height, coverage, FAR and parking. Choose your unit types and mix.' },
              { n: 3, icon: Sparkles, t: 'Plan, tweak, export', b: 'PlotPlanner packs the site instantly. Fine-tune in 2D or 3D, check yield and returns, then export to PDF, CAD or 3D.' },
            ].map((s) => (
              <li key={s.n} className="relative rounded-xl border border-slate-200 p-6">
                <span className="absolute right-5 top-5 font-display text-5xl font-bold text-slate-100">{s.n}</span>
                <s.icon className="text-teal-600" size={24} />
                <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.b}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 grid gap-4 rounded-2xl bg-slate-900 p-8 text-white sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Developers', 'Screen sites before you pay for design.', 'developers'],
              ['Brokers', 'Show sellers and buyers what a site can hold.', 'brokers'],
              ['Architects', 'Start schematic design from a real test fit.', 'architects'],
              ['Municipalities', 'Find the housing capacity in public land.', 'municipalities'],
            ].map(([who, what, slug]) => (
              <Link key={who} href={`/solutions/roles/${slug}`} className="group">
                <div className="flex items-center gap-1 font-semibold text-teal-300">
                  {who} <ArrowRight size={14} className="opacity-0 transition group-hover:opacity-100" />
                </div>
                <div className="mt-1 text-sm text-slate-300">{what}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* EXPLORE: products, typologies, free tools, pricing */}
      <section id="pricing" className="scroll-mt-16 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-wider text-teal-600">Product</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">One account, the whole toolkit</h2>
            </div>
            <Link href="/product" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
              Compare products <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((p) => {
              const Icon = PRODUCT_ICONS[p.slug];
              return (
                <Link key={p.slug} href={`/product/${p.slug}`} className="group flex gap-4 rounded-xl bg-white p-5 ring-1 ring-slate-200 hover:ring-teal-300">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="flex items-center gap-2 font-semibold group-hover:text-teal-700">
                      {p.name} <StatusBadge status={p.status} />
                    </span>
                    <span className="mt-1 block text-sm text-slate-500">{p.menu}</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-16 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="font-display text-xl font-bold">Start from your building type</h3>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TYPOLOGIES.map((t) => {
                  const Icon = TYPOLOGY_ICONS[t.slug];
                  return (
                    <Link key={t.slug} href={`/solutions/typologies/${t.slug}`} className="group flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold ring-1 ring-slate-200 hover:ring-teal-300">
                      <Icon size={16} className="shrink-0 text-slate-600 group-hover:text-teal-600" />
                      <span className="truncate">{t.name}</span>
                      {t.status === 'roadmap' && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" title="On the roadmap" />}
                    </Link>
                  );
                })}
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold">Free calculators, no sign-up</h3>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {TOOLS.slice(0, 6).map((t) => {
                  const Icon = TOOL_ICONS[t.slug];
                  return (
                    <Link key={t.slug} href={`/resources/tools/${t.slug}`} className="group flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold ring-1 ring-slate-200 hover:ring-teal-300">
                      <Icon size={16} className="shrink-0 text-teal-600" />
                      <span className="truncate group-hover:text-teal-700">{t.title.replace(/ Calculator$/, '')}</span>
                    </Link>
                  );
                })}
              </div>
              <Link href="/resources" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
                All free tools <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border-2 border-teal-500 bg-white p-8 md:flex-row md:items-center">
            <div>
              <h3 className="font-display text-2xl font-bold">Free while we’re in beta</h3>
              <p className="mt-2 text-slate-600">Every feature that exists today, unlimited plans, no credit card.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-400">
                Create free account <ArrowRight size={16} />
              </Link>
              <Link href="/pricing" className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold hover:bg-slate-50">
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </section>


      {/* CTA */}
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">What could you build on your plot?</h2>
          <p className="mt-4 text-slate-300">Find out in the next five minutes — free.</p>
          <Link href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-teal-500 px-6 py-3 text-sm font-semibold hover:bg-teal-400">
            Start planning free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

    </div>
  );
}

function ViewCard({ icon: Icon, title, points }: { icon: typeof MapIcon; title: string; points: string[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-teal-300">
          <Icon size={20} />
        </div>
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <Check size={16} className="mt-0.5 shrink-0 text-teal-600" /> {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tiny({ icon: Icon, text }: { icon: typeof MapIcon; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm">
      <Icon size={18} className="text-teal-600" /> {text}
    </div>
  );
}
