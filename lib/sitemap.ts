import axios from "axios";
import * as cheerio from "cheerio";

const MAX_PAGES = 5;

function normalizeUrl(u: string): string {
  return u.replace(/\/+$/, "").toLowerCase();
}

export async function discoverPages(domain: string): Promise<string[]> {
  const pages = new Map<string, string>();
  pages.set(normalizeUrl(domain), domain);

  // প্রথমে sitemap.xml থেকে পেজ খোঁজার চেষ্টা
  try {
    const sitemapRes = await axios.get(`${domain}/sitemap.xml`, {
      timeout: 5000,
      headers: { "User-Agent": "Mozilla/5.0 AEO-Checker-Bot" },
    });
    const $ = cheerio.load(sitemapRes.data, { xmlMode: true });
    $("url > loc").each((_, el) => {
      if (pages.size < MAX_PAGES) {
        const loc = $(el).text().trim();
        if (loc) {
          const key = normalizeUrl(loc);
          if (!pages.has(key)) pages.set(key, loc);
        }
      }
    });
  } catch {
    // sitemap.xml না পাওয়া গেলে, হোমপেজ থেকে ইন্টারনাল লিংক খোঁজা
    try {
      const homeRes = await axios.get(domain, {
        timeout: 5000,
        headers: { "User-Agent": "Mozilla/5.0 AEO-Checker-Bot" },
      });
      const $ = cheerio.load(homeRes.data);
      $("a[href]").each((_, el) => {
        if (pages.size >= MAX_PAGES) return;
        const href = $(el).attr("href");
        if (!href) return;
        try {
          const absoluteUrl = new URL(href, domain).href.split("#")[0];
          if (absoluteUrl.startsWith(domain)) {
            const key = normalizeUrl(absoluteUrl);
            if (!pages.has(key)) pages.set(key, absoluteUrl);
          }
        } catch {
          // অবৈধ লিংক হলে বাদ দেওয়া হচ্ছে
        }
      });
    } catch {
      // হোমপেজও ফেল করলে শুধু মূল URL-ই থাকবে
    }
  }

  return Array.from(pages.values()).slice(0, MAX_PAGES);
}