import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { PRODUCTS, ROLES, TOOLS, TYPOLOGIES } from '@/content/site';

const COLUMNS = [
  { title: 'Product', links: PRODUCTS.map((p) => ({ label: p.name, href: `/product/${p.slug}` })) },
  { title: 'Roles', links: ROLES.slice(0, 6).map((r) => ({ label: r.name, href: `/solutions/roles/${r.slug}` })) },
  { title: 'Typologies', links: TYPOLOGIES.slice(0, 6).map((t) => ({ label: t.name, href: `/solutions/typologies/${t.slug}` })) },
  {
    title: 'Free tools',
    links: [...TOOLS.slice(0, 5).map((t) => ({ label: t.title.replace(/ Calculator$/, ''), href: `/resources/tools/${t.slug}` })), { label: 'All tools', href: '/resources' }],
  },
  {
    title: 'Company',
    links: [
      { label: 'Pricing', href: '/pricing' },
      { label: 'Log in', href: '/login' },
      { label: 'Start free', href: '/signup' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.2fr_repeat(5,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-slate-500">Site feasibility in minutes for the US, Canada and anywhere with a map.</p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-slate-600 hover:text-teal-700">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-xs text-slate-400 sm:flex-row sm:justify-between">
          <p className="max-w-3xl leading-relaxed">
            PlotPlanner produces preliminary test fits and estimates for feasibility only. Zoning presets and calculator defaults are
            examples — always verify requirements with the local jurisdiction and qualified professionals. Imagery © Esri and
            contributors; map data © OpenStreetMap contributors.
          </p>
          <p>© {new Date().getFullYear()} PlotPlanner</p>
        </div>
      </div>
    </footer>
  );
}
