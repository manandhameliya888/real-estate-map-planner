'use client';

import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { useAuth, useAuthReady } from '@/lib/auth';

export function NavBar() {
  const token = useAuth((s) => s.token);
  const ready = useAuthReady();
  const loggedIn = ready && !!token;

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-6">
        <Logo dark />
        <nav className="hidden gap-6 text-sm text-slate-300 md:flex">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#views" className="hover:text-white">2D & 3D</a>
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#pricing" className="hover:text-white">Pricing</a>
        </nav>
        <div className="ml-auto flex items-center gap-3">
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
      </div>
    </header>
  );
}
