'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useEditorStore } from '@/lib/store';
import { Editor } from '@/components/editor/Editor';

export default function ProjectPage({ params }: { params: { id: string } }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    api
      .getProject(params.id)
      .then((doc) => {
        if (cancelled) return;
        useEditorStore.getState().loadProject(doc);
        setState('ready');
      })
      .catch((e) => {
        if (cancelled) return;
        setMessage(e instanceof Error ? e.message : String(e));
        setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (state === 'loading')
    return (
      <div className="flex h-screen items-center justify-center text-sm text-slate-400">
        <Loader2 size={16} className="mr-2 animate-spin" /> Opening plan…
      </div>
    );
  if (state === 'error')
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm">
        <p className="text-red-600">{message || 'Could not open this plan.'}</p>
        <Link href="/app" className="font-semibold text-teal-700 hover:underline">
          Back to my plans
        </Link>
      </div>
    );
  return <Editor />;
}
