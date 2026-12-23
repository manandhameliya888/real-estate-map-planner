'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import { TOOLS, TOPICS, type Topic } from '@/content/site';
import { TOOL_ICONS } from './icons';

/** Searchable, filterable grid of free tools. Filters live in the URL (?q=&topic=) so they can be shared. */
export function ResourceLibrary() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [query, setQuery] = useState(params.get('q') ?? '');
  const initialTopic = params.get('topic');
  const [topic, setTopic] = useState<Topic | 'all'>(TOPICS.includes(initialTopic as Topic) ? (initialTopic as Topic) : 'all');

  // Mirror filters into the URL without adding history entries
  useEffect(() => {
    const sp = new URLSearchParams();
    if (query.trim()) sp.set('q', query.trim());
    if (topic !== 'all') sp.set('topic', topic);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [query, topic, pathname, router]);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return TOOLS.filter((t) => {
      if (topic !== 'all' && !t.topics.includes(topic)) return false;
      const hay = `${t.title} ${t.blurb} ${t.topics.join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [query, topic]);

  const counts = useMemo(() => Object.fromEntries(TOPICS.map((tp) => [tp, TOOLS.filter((t) => t.topics.includes(tp)).length])), []);
  const filtered = query.trim() !== '' || topic !== 'all';

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <label className="relative flex-1 md:max-w-sm">
          <span className="sr-only">Search tools</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools"
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
          <TopicChip active={topic === 'all'} onClick={() => setTopic('all')}>
            All <span className="opacity-60">{TOOLS.length}</span>
          </TopicChip>
          {TOPICS.map((tp) => (
            <TopicChip key={tp} active={topic === tp} onClick={() => setTopic(topic === tp ? 'all' : tp)}>
              {tp} <span className="opacity-60">{counts[tp]}</span>
            </TopicChip>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-slate-500">
        <p aria-live="polite">
          {results.length} {results.length === 1 ? 'tool' : 'tools'}
          {topic !== 'all' && (
            <>
              {' '}
              in <b className="text-slate-700">{topic}</b>
            </>
          )}
          {query.trim() && (
            <>
              {' '}
              matching <b className="text-slate-700">“{query.trim()}”</b>
            </>
          )}
        </p>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTopic('all');
            }}
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
          >
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      {results.length ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((t) => {
            const Icon = TOOL_ICONS[t.slug];
            return (
              <Link key={t.slug} href={`/resources/tools/${t.slug}`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-teal-300 hover:shadow-md">
                <div className="relative h-36 bg-slate-900 p-5">
                  <div className="absolute inset-x-5 bottom-0 top-5 rounded-t-lg bg-white/95 p-3 shadow-lg">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <Icon size={14} className="text-teal-600" />
                      <span className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-700">{t.title}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <span key={i} className={`h-4 rounded ${i === 5 ? 'bg-teal-500/80' : 'bg-slate-100'}`} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap gap-1.5">
                    {t.topics.map((tp) => (
                      <span key={tp} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {tp}
                      </span>
                    ))}
                  </div>
                  <h2 className="mt-3 text-lg font-bold group-hover:text-teal-700">Free {t.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{t.blurb}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
                    Open tool <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="font-semibold">No tools match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTopic('all');
            }}
            className="mt-3 text-sm font-semibold text-teal-700 hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}

function TopicChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
        active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  );
}
