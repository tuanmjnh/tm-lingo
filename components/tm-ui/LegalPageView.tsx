'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import {
  applyAppearanceToDocument,
  loadAppearanceSettings,
  saveAppearanceSettings,
  type AppAppearanceSettings,
} from '@/lib/appAppearance';
import {
  LEGAL_DOCUMENTS,
  LEGAL_UI_COPY,
  type LegalDocType,
} from '@/lib/i18n/legalContent';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { BentoCard, BentoGrid } from '@/components/tm-ui/BentoCard';

interface LegalPageViewProps {
  doc: LegalDocType;
}

export function LegalPageView({ doc }: LegalPageViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  const [fromAdmin, setFromAdmin] = useState(false);
  const [appearance, setAppearance] = useState<AppAppearanceSettings | null>(
    null
  );

  useEffect(() => {
    const initial = loadAppearanceSettings();
    setAppearance(initial);
    applyAppearanceToDocument(initial);
    setLocale(initial.guestLocale?.startsWith('en') ? 'en' : 'vi');

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get('from');
      if (fromParam === 'admin') {
        setFromAdmin(true);
      }
      const langParam = params.get('lang');
      if (langParam === 'en' || langParam === 'vi') {
        setLocale(langParam);
      }

      if (initial.themeMode === 'system') {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => applyAppearanceToDocument(initial);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
      }
    }
    return undefined;
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const handleLocaleChange = (next: 'vi' | 'en') => {
    setLocale(next);
    if (appearance) {
      const updated: AppAppearanceSettings = {
        ...appearance,
        guestLocale: next,
      };
      setAppearance(updated);
      saveAppearanceSettings(updated);
    }
  };

  const content = LEGAL_DOCUMENTS[locale][doc];
  const ui = LEGAL_UI_COPY[locale];
  const suffix = fromAdmin ? '?from=admin' : '';
  const backHref = fromAdmin ? '/admin' : '/';
  const companionDoc: LegalDocType = doc === 'privacy' ? 'terms' : 'privacy';
  const companionHref = `/${companionDoc}${suffix}`;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const DocIcon = doc === 'privacy' ? ShieldCheck : FileText;

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden">
      {/* Sticky Flat-Glass Header */}
      <header className="glass-header shrink-0 z-30">
        <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href={backHref}
              className="shrink-0 inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 rounded-md"
              aria-label="TM-Lingo"
            >
              <BrandLogo size="sm" />
            </Link>
            <span
              className="hidden sm:inline-block h-4 w-px bg-[var(--hairline-strong)] shrink-0"
              aria-hidden="true"
            />
            <Link
              href={backHref}
              className="btn-ghost h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-xs text-muted hover:text-strong truncate"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {fromAdmin ? ui.backToAdmin : ui.backToApp}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Privacy / Terms Document Switcher */}
            <nav
              aria-label={locale === 'vi' ? 'Tài liệu pháp lý' : 'Legal documents'}
              className="hidden md:inline-flex items-center rounded-md border border-hairline surface-muted p-0.5 gap-0.5"
            >
              <Link
                href={`/privacy${suffix}`}
                className={`h-6 px-2.5 rounded inline-flex items-center gap-1.5 text-[11.5px] transition-colors ${
                  doc === 'privacy'
                    ? 'glass text-strong font-medium'
                    : 'text-muted hover:text-strong'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>{ui.privacyTab}</span>
              </Link>
              <Link
                href={`/terms${suffix}`}
                className={`h-6 px-2.5 rounded inline-flex items-center gap-1.5 text-[11.5px] transition-colors ${
                  doc === 'terms'
                    ? 'glass text-strong font-medium'
                    : 'text-muted hover:text-strong'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>{ui.termsTab}</span>
              </Link>
            </nav>

            {/* VI / EN Switcher */}
            <div
              role="group"
              aria-label={ui.languageLabel}
              className="inline-flex items-center rounded-md border border-hairline surface-muted p-0.5 gap-0.5"
            >
              <Globe
                className="w-3.5 h-3.5 text-subtle ml-1.5 mr-0.5 hidden sm:block"
                aria-hidden="true"
              />
              {(['vi', 'en'] as const).map((code) => {
                const active = locale === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLocaleChange(code)}
                    aria-pressed={active}
                    className={`h-6 px-2 rounded text-[11px] uppercase transition-colors cursor-pointer ${
                      active
                        ? 'glass text-strong font-medium'
                        : 'text-muted hover:text-strong'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Page Content */}
      <div
        id="tm-app-scroll"
        ref={scrollRef}
        data-scroll-behavior="smooth"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip overscroll-y-contain"
      >
        <main className="max-w-[1200px] w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-9 space-y-5 sm:space-y-6">
          {/* Mobile Document Switcher */}
          <div className="md:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-hairline surface-muted">
            <Link
              href={`/privacy${suffix}`}
              className={`h-8 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs transition-colors ${
                doc === 'privacy'
                  ? 'glass text-strong font-medium'
                  : 'text-muted hover:text-strong'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>{ui.privacyTab}</span>
            </Link>
            <Link
              href={`/terms${suffix}`}
              className={`h-8 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs transition-colors ${
                doc === 'terms'
                  ? 'glass text-strong font-medium'
                  : 'text-muted hover:text-strong'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>{ui.termsTab}</span>
            </Link>
          </div>

          {/* Bento Hero Overview */}
          <BentoGrid>
            <BentoCard className="bento-span-8 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent">
                  <DocIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{content.badge}</span>
                </div>
                <h1 className="font-display text-lg sm:text-2xl font-medium text-strong">
                  {content.title}
                </h1>
                <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
                  {content.subtitle}
                </p>
              </div>

              <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-subtle">{content.appliesToLabel}:</span>
                  {content.appliesToTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-hairline surface-muted px-2 py-0.5 text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="text-subtle tabular-nums">
                  {content.effectiveDateLabel}:{' '}
                  <strong className="font-medium text-strong">
                    {content.effectiveDateValue}
                  </strong>
                </span>
              </div>
            </BentoCard>

            <BentoCard className="bento-span-4 flex flex-col justify-between gap-3">
              <h2 className="text-xs sm:text-sm font-medium text-strong">
                {content.highlightsHeading}
              </h2>
              <ul className="space-y-2.5">
                {content.highlights.map((item) => (
                  <li key={item.title} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-medium text-strong leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </BentoCard>
          </BentoGrid>

          {/* Table of Contents + Full Legal Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full min-w-0">
            <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-5 space-y-4">
              <nav
                aria-label={content.tocTitle}
                className="glass rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <h2 className="text-xs font-medium uppercase tracking-wider text-subtle">
                  {content.tocTitle}
                </h2>
                <ol className="space-y-1">
                  {content.sections.map((section) => (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className="w-full text-left flex items-baseline gap-2.5 rounded-lg px-2.5 py-1.5 text-xs text-muted hover:text-strong hover:bg-surface transition-colors cursor-pointer"
                      >
                        <span className="text-[11px] text-accent tabular-nums shrink-0">
                          {section.number}
                        </span>
                        <span className="leading-snug">{section.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>

              <div className="glass rounded-2xl p-4 sm:p-5 space-y-3">
                <p className="text-xs text-muted leading-relaxed">
                  {content.companionPrompt}
                </p>
                <Link
                  href={companionHref}
                  className="btn-glass h-8 px-3 rounded-md inline-flex items-center justify-between gap-2 w-full text-xs text-strong"
                >
                  <span>{content.companionCta}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </aside>

            <article className="lg:col-span-8 min-w-0 w-full space-y-4">
              {content.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="glass rounded-2xl p-4 sm:p-6 space-y-3 scroll-mt-6"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-medium text-accent tabular-nums shrink-0">
                      {section.number}
                    </span>
                    <h2 className="font-display text-sm sm:text-base font-medium text-strong">
                      {section.title}
                    </h2>
                  </div>

                  <div className="space-y-2.5 text-xs sm:text-[13.5px] text-muted leading-relaxed">
                    {section.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {section.bullets.map((bullet, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-[13.5px] text-muted leading-relaxed"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-accent-solid shrink-0 mt-2"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.callout && (
                    <div
                      className={`notice mt-2 space-y-1 text-xs ${
                        section.callout.tone === 'success'
                          ? 'notice-success'
                          : section.callout.tone === 'warning'
                            ? 'notice-warning'
                            : ''
                      }`}
                    >
                      <p className="font-medium">{section.callout.title}</p>
                      <p className="leading-relaxed opacity-90">
                        {section.callout.body}
                      </p>
                    </div>
                  )}
                </section>
              ))}
            </article>
          </div>
        </main>

        {/* Clean Page Footer */}
        <footer className="border-t border-hairline surface-base mt-10 transition-colors">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-subtle">
            <span className="inline-flex items-center gap-2">
              <BrandLogo size="sm" showWordmark={false} />
              <span>{ui.footerTagline}</span>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/"
                className="text-muted hover:text-accent transition-colors"
              >
                {ui.homeLink}
              </Link>
              <Link
                href={`/privacy${suffix}`}
                className={`transition-colors ${
                  doc === 'privacy'
                    ? 'text-accent font-medium'
                    : 'text-muted hover:text-accent'
                }`}
              >
                {ui.privacyTab}
              </Link>
              <Link
                href={`/terms${suffix}`}
                className={`transition-colors ${
                  doc === 'terms'
                    ? 'text-accent font-medium'
                    : 'text-muted hover:text-accent'
                }`}
              >
                {ui.termsTab}
              </Link>
              {fromAdmin && (
                <Link
                  href="/admin"
                  className="text-muted hover:text-accent transition-colors"
                >
                  {ui.adminLink}
                </Link>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
