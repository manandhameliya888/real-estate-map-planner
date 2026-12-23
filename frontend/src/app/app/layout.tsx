'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth, useAuthReady } from '@/lib/auth';

/** Everything under /app requires a logged-in user. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const ready = useAuthReady();
  const token = useAuth((s) => s.token);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Keep the query (e.g. /app/new?template=garden) so it survives the trip through login
    if (ready && !token) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [ready, token, pathname, router]);

  if (!ready || !token) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-slate-400">
        <Loader2 size={16} className="mr-2 animate-spin" /> Loading…
      </div>
    );
  }
  return <>{children}</>;
}
