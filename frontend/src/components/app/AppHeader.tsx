import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { UserMenu } from './UserMenu';

export function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
        <Logo href="/app" />
        <nav className="text-sm">
          <Link href="/app" className="font-semibold text-slate-700 hover:text-slate-900">
            My plans
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {children}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
