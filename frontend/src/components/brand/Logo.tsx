import Link from 'next/link';

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#0d9488" />
      {/* plot outline */}
      <path d="M7 24 L9 8 L24 7 L25 23 Z" fill="none" stroke="#ccfbf1" strokeWidth="1.6" strokeLinejoin="round" />
      {/* buildings */}
      <rect x="11" y="10" width="4" height="6" rx="0.8" fill="#ffffff" />
      <rect x="16.5" y="10" width="4" height="6" rx="0.8" fill="#ffffff" />
      {/* parking row */}
      <path d="M11 19.5 H21" stroke="#99f6e4" strokeWidth="1.4" strokeDasharray="1.6 1" />
    </svg>
  );
}

export function Logo({
  href = '/',
  dark = false,
  size = 28,
}: {
  href?: string;
  dark?: boolean;
  size?: number;
}) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="PlotPlanner home">
      <LogoMark size={size} />
      <span
        className={`font-display text-lg font-semibold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}
      >
        Plot<span className="text-teal-500">Planner</span>
      </span>
    </Link>
  );
}
