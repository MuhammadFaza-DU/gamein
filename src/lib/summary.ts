import type { SummaryBundle, SummaryLang, SummaryMap } from './catalog';

export interface ResolvedSummary {
  bundle: SummaryBundle;
  /** Language actually shown, which may differ from the page language. */
  lang: SummaryLang;
  /** True when the page language had no article and another language is shown. */
  fallback: boolean;
}

/**
 * Pick the summary to render for a page language.
 *
 * The site never machine-translates quoted text, so an Indonesian page falls
 * back to the English article rather than to a fabricated translation.  The
 * caller is expected to disclose that fallback instead of presenting English
 * prose as Indonesian.
 */
export function resolveSummary(
  summaries: SummaryMap | undefined,
  lang: SummaryLang,
): ResolvedSummary | null {
  if (!summaries) return null;

  const own = summaries[lang];
  if (own && own.text.trim()) return { bundle: own, lang, fallback: false };

  const other: SummaryLang = lang === 'id' ? 'en' : 'id';
  const alternative = summaries[other];
  if (alternative && alternative.text.trim()) {
    return { bundle: alternative, lang: other, fallback: true };
  }

  return null;
}
