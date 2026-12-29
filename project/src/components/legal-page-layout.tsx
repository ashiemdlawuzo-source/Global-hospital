import type { ReactNode } from 'react';

export const LEGAL_CONTACT_EMAIL = 'globalhospital.pi@gmail.com';
export const LEGAL_LAST_UPDATED = 'October 31, 2026';

interface LegalPageLayoutProps {
  title: string;
  children: ReactNode;
}

export function LegalPageLayout({ title, children }: LegalPageLayoutProps) {
  return (
    <div className="bg-slate-50">
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: {LEGAL_LAST_UPDATED}</p>
        <div className="mt-10 space-y-10 leading-relaxed text-slate-700">{children}</div>
      </article>
    </div>
  );
}

interface LegalSectionProps {
  title: string;
  children: ReactNode;
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

export function LegalContactLink() {
  return (
    <a
      href={`mailto:${LEGAL_CONTACT_EMAIL}`}
      className="font-semibold text-sky-700 underline-offset-2 hover:underline"
    >
      {LEGAL_CONTACT_EMAIL}
    </a>
  );
}
