import { STATUS_LABEL, type Status } from '@/content/site';

const STYLES: Record<Status, string> = {
  live: 'bg-teal-50 text-teal-700 ring-teal-200',
  beta: 'bg-amber-50 text-amber-700 ring-amber-200',
  roadmap: 'bg-slate-100 text-slate-500 ring-slate-200',
};

export function StatusBadge({ status, className = '' }: { status: Status; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${STYLES[status]} ${className}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
