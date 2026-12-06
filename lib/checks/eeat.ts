import type { CheerioAPI } from "cheerio";

export function checkEEAT($: CheerioAPI) {
  const hasAuthorByline = $('[rel="author"], .author, [itemprop="author"]').length > 0;
  const hasAboutLink = $('a[href*="about"]').length > 0;
  const hasExternalCitations = $("a[href^='http']").length;
  const hasDateMarkup = $('time, [itemprop="datePublished"]').length > 0;

  let score = 0;
  if (hasAuthorByline) score += 30;
  if (hasAboutLink) score += 20;
  if (hasExternalCitations > 2) score += 30;
  if (hasDateMarkup) score += 20;

  return { hasAuthorByline, hasAboutLink, hasExternalCitations, hasDateMarkup, score };
}