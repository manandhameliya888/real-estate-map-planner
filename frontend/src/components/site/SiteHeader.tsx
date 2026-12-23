'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { useAuth, useAuthReady } from '@/lib/auth';
import { PRODUCTS, ROLES, TOOLS, TYPOLOGIES } from '@/content/site';
import { PRODUCT_ICONS, ROLE_ICONS, TOOL_ICONS, TYPOLOGY_ICONS } from './icons';
import { StatusBadge } from './StatusBadge';

type MenuId = 'product' | 'solutions' | 'resources';

const MENUS: { id: MenuId; label: string }[] = [
  { id: 'product', label: 'Product' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'resources', label: 'Resources' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const token = useAuth((s) => s.token);
  const ready = useAuthReady();
  const loggedIn = ready && !!token;

  const [open, setOpen] = useState<MenuId | null>(null);
  const [mobile, setMobile] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();
  const headerRef = useRef<HTMLElement>(null);

  // Close everything on navigation
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const onClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  const hoverOpen = (id: MenuId) => {
    clearTimeout(closeTimer.current);
    setOpen(id);
  };
  const hoverClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  };

  const section = pathname.split('/')[1];
  const isActive = (id: MenuId) => section === id || open === id;

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-white/5 bg-slate-950/90 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-6">
        <Logo dark />
        <nav className="hidden h-full items-center gap-1 text-sm lg:flex" aria-label="Main">
          {MENUS.map((m) => (
            <div key={m.id} className="flex h-full items-center" onMouseEnter={() => hoverOpen(m.id)} onMouseLeave={hoverClose}>
              <button
                type="button"
                aria-expanded={open === m.id}
                aria-controls={`menu-${m.id}`}
                onClick={() => setOpen(open === m.id ? null : m.id)}
                className={`flex items-center gap-1 rounded-md px-3 py-2 font-semibold transition ${
                  isActive(m.id) ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <span className={isActive(m.id) ? 'border-b-2 border-teal-400 pb-0.5' : 'pb-0.5'}>{m.label}</span>
                <ChevronDown size={14} className={`transition ${open === m.id ? 'rotate-180' : ''}`} />
              </button>
            </div>
          ))}
          <Link
            href="/pricing"
            className={`rounded-md px-3 py-2 font-semibold ${section === 'pricing' ? 'text-white' : 'text-slate-300 hover:text-white'}`}
          >
            <span className={section === 'pricing' ? 'border-b-2 border-teal-400 pb-0.5' : 'pb-0.5'}>Pricing</span>
          </Link>
        </nav>

        <div className="ml-auto hidden items-center gap-3 lg:flex">
          {loggedIn ? (
            <Link href="/app" className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400">
              Open my plans
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-slate-300 hover:text-white">
                Log in
              </Link>
              <Link href="/signup" className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400">
                Start free
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="ml-auto rounded-md p-2 text-slate-300 hover:text-white lg:hidden"
          onClick={() => setMobile(!mobile)}
          aria-label={mobile ? 'Close menu' : 'Open menu'}
          aria-expanded={mobile}
        >
          {mobile ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Desktop mega menus */}
      {open && (
        <div
          id={`menu-${open}`}
          className="absolute inset-x-0 top-full hidden lg:block"
          onMouseEnter={() => clearTimeout(closeTimer.current)}
          onMouseLeave={hoverClose}
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="overflow-hidden rounded-b-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-black/5">
              {open === 'product' && <ProductMenu />}
              {open === 'solutions' && <SolutionsMenu />}
              {open === 'resources' && <ResourcesMenu />}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu */}
      {mobile && <MobileMenu loggedIn={loggedIn} />}
    </header>
  );
}

function ProductMenu() {
  const products = PRODUCTS.filter((p) => p.kind === 'product');
  const addOns = PRODUCTS.filter((p) => p.kind === 'add-on');
  return (
    <div>
      <div className="grid grid-cols-[1fr_1fr_300px]">
        {[
          { title: 'Products', items: products },
          { title: 'Add-ons', items: addOns },
        ].map((col) => (
          <div key={col.title} className="p-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">{col.title}</p>
            <ul className="space-y-1">
              {col.items.map((p) => {
                const Icon = PRODUCT_ICONS[p.slug];
                return (
                  <li key={p.slug}>
                    <Link href={`/product/${p.slug}`} className="group flex gap-3 rounded-xl p-3 hover:bg-slate-50">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-500 group-hover:text-white">
                        <Icon size={18} />
                      </span>
                      <span>
                        <span className="flex items-center gap-2 font-semibold">
                          {p.name} <StatusBadge status={p.status} />
                        </span>
                        <span className="mt-0.5 block text-sm text-slate-500">{p.menu}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div className="bg-slate-50 p-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">New</p>
          <Link href="/solutions/typologies/garden" className="group block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="flex h-28 items-end gap-1.5 bg-gradient-to-br from-slate-900 to-teal-900 p-4">
              {[40, 64, 52, 72, 46].map((h, i) => (
                <span key={i} className="w-8 rounded-t bg-teal-400/80" style={{ height: h }} />
              ))}
            </div>
            <div className="p-4">
              <p className="font-semibold group-hover:text-teal-700">Apartment templates are here</p>
              <p className="mt-1 text-sm text-slate-500">Garden and walk-up buildings with homes-per-building yield.</p>
            </div>
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-4 bg-slate-900 text-sm font-semibold text-white">
        {[
          { label: 'Compare products', href: '/product' },
          { label: 'AI layouts', href: '/product/ai-assistant' },
          { label: 'Typologies', href: '/solutions#typologies' },
          { label: 'Free tools', href: '/resources' },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="px-6 py-3.5 hover:bg-slate-800">
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function SolutionsMenu() {
  return (
    <div className="grid grid-cols-[280px_1fr]">
      <div className="border-r border-slate-100 p-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">By role</p>
        <ul>
          {ROLES.map((r) => (
            <li key={r.slug}>
              <Link href={`/solutions/roles/${r.slug}`} className="block rounded-lg px-3 py-1.5 text-sm font-semibold hover:bg-slate-50 hover:text-teal-700">
                For {r.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="p-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-600">Typologies</p>
        <ul className="grid grid-cols-2 gap-1">
          {TYPOLOGIES.map((t) => {
            const Icon = TYPOLOGY_ICONS[t.slug];
            return (
              <li key={t.slug}>
                <Link href={`/solutions/typologies/${t.slug}`} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
                  <Icon size={20} className="shrink-0 text-slate-700 group-hover:text-teal-600" />
                  <span className="font-semibold">{t.name}</span>
                  {t.status !== 'live' && <StatusBadge status={t.status} />}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/solutions" className="mt-4 inline-flex items-center gap-1 px-3 text-sm font-semibold text-teal-700 hover:underline">
          All solutions <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function ResourcesMenu() {
  return (
    <div className="grid grid-cols-[1fr_300px]">
      <div className="p-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Free calculators & tools</p>
        <ul className="grid grid-cols-2 gap-1">
          {TOOLS.map((t) => {
            const Icon = TOOL_ICONS[t.slug];
            return (
              <li key={t.slug}>
                <Link href={`/resources/tools/${t.slug}`} className="group flex gap-3 rounded-lg p-2.5 hover:bg-slate-50">
                  <Icon size={18} className="mt-0.5 shrink-0 text-teal-600" />
                  <span>
                    <span className="block text-sm font-semibold group-hover:text-teal-700">{t.title}</span>
                    <span className="block text-xs text-slate-500">{t.blurb}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="bg-slate-50 p-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Resource center</p>
        <p className="text-sm text-slate-600">Search and filter every free calculator by topic. No sign-up needed.</p>
        <Link href="/resources" className="mt-4 inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
          Browse all tools <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function MobileMenu({ loggedIn }: { loggedIn: boolean }) {
  const [section, setSection] = useState<MenuId | null>(null);
  const groups: Record<MenuId, { label: string; href: string }[]> = {
    product: [{ label: 'All products', href: '/product' }, ...PRODUCTS.map((p) => ({ label: p.name, href: `/product/${p.slug}` }))],
    solutions: [
      { label: 'All solutions', href: '/solutions' },
      ...ROLES.map((r) => ({ label: `For ${r.name}`, href: `/solutions/roles/${r.slug}` })),
      ...TYPOLOGIES.map((t) => ({ label: t.name, href: `/solutions/typologies/${t.slug}` })),
    ],
    resources: [{ label: 'All free tools', href: '/resources' }, ...TOOLS.map((t) => ({ label: t.title, href: `/resources/tools/${t.slug}` }))],
  };
  return (
    <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/10 bg-slate-950 px-6 pb-6 lg:hidden">
      {MENUS.map((m) => (
        <div key={m.id} className="border-b border-white/10">
          <button
            type="button"
            className="flex w-full items-center justify-between py-4 font-semibold"
            onClick={() => setSection(section === m.id ? null : m.id)}
            aria-expanded={section === m.id}
          >
            {m.label} <ChevronDown size={16} className={section === m.id ? 'rotate-180' : ''} />
          </button>
          {section === m.id && (
            <ul className="pb-3">
              {groups[m.id].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-1.5 text-sm text-slate-300 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <Link href="/pricing" className="block border-b border-white/10 py-4 font-semibold">
        Pricing
      </Link>
      <div className="mt-6 flex gap-3">
        {loggedIn ? (
          <Link href="/app" className="flex-1 rounded-lg bg-teal-500 py-2.5 text-center text-sm font-semibold">
            Open my plans
          </Link>
        ) : (
          <>
            <Link href="/login" className="flex-1 rounded-lg border border-white/20 py-2.5 text-center text-sm font-semibold">
              Log in
            </Link>
            <Link href="/signup" className="flex-1 rounded-lg bg-teal-500 py-2.5 text-center text-sm font-semibold">
              Start free
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
