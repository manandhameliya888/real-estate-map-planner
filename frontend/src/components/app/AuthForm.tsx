'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Logo } from '@/components/brand/Logo';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const search = useSearchParams();
  const setSession = useAuth((s) => s.setSession);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only allow in-app redirects
  const nextRaw = search.get('next') || '/app';
  const next = nextRaw.startsWith('/app') ? nextRaw : '/app';
  const isSignup = mode === 'signup';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = isSignup
        ? await api.signup({ name, email, password })
        : await api.login({ email, password });
      setSession(session.token, session.user);
      router.push(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {isSignup ? 'Create your free account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {isSignup ? 'Plan unlimited sites — free during beta.' : 'Log in to open your site plans.'}
          </p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {isSignup && (
              <Field label="Full name">
                <input required minLength={2} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              </Field>
            )}
            <Field label="Email">
              <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Password" hint={isSignup ? 'At least 8 characters' : undefined}>
              <input
                required
                type="password"
                minLength={isSignup ? 8 : 1}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
              />
            </Field>
            {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-60"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              {isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isSignup ? 'Already have an account? ' : 'New to PlotPlanner? '}
            <Link
              href={`${isSignup ? '/login' : '/signup'}${next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`}
              className="font-semibold text-teal-700 hover:underline"
            >
              {isSignup ? 'Log in' : 'Create a free account'}
            </Link>
          </p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-slate-950 lg:block">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(#2dd4bf 1px, transparent 1px), linear-gradient(90deg, #2dd4bf 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative flex h-full flex-col justify-center px-16 text-white">
          <h2 className="font-display text-4xl font-bold leading-tight">
            Size the plot.<br />Plan the site.<br /><span className="text-teal-400">See it in 3D.</span>
          </h2>
          <ul className="mt-8 space-y-3 text-slate-300">
            {['Free satellite maps — no API keys', 'Instant layouts that respect zoning', 'Live yield as you adjust', 'Feet or metres, anywhere in the world'].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <Check size={18} className="text-teal-400" /> {x}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}
