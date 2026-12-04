'use client';

import Link from 'next/link';
import { useDict } from '@/i18n/context';
import { common } from '@/i18n/dictionaries/common';

export default function NotFound() {
  const t = useDict(common);

  return (
    <section
      className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center gap-4 px-4 py-12 text-center"
      aria-labelledby="not-found-title"
    >
      <span className="font-mono text-xs tracking-[0.2em] text-orange uppercase">404</span>
      <h1 id="not-found-title" className="font-display text-2xl sm:text-3xl uppercase text-card-text">
        {t['notFound.title']}
      </h1>
      <p className="font-mono text-sm text-card-muted max-w-md">
        {t['notFound.description']}
      </p>
      <Link
        href="/"
        title={t['notFound.backHome']}
        aria-label={t['notFound.backHome']}
        className="mt-2 border border-orange bg-card px-5 py-2.5 font-mono text-xs tracking-[0.12em] text-orange uppercase hover:bg-card-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange"
      >
        {t['notFound.backHome']}
      </Link>
    </section>
  );
}

