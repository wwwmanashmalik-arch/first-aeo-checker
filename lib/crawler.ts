import axios from "axios";
import * as cheerio from "cheerio";

export async function crawlPage(url: string) {
  const { data: html, headers } = await axios.get(url, {
    headers: { "User-Agent": "Mozilla/5.0 (AEO-Checker-Bot)" },
    timeout: 10000,
  });
  const $ = cheerio.load(html);

  return {
    html,
    $,
    title: $("title").text(),
    metaDescription: $('meta[name="description"]').attr("content") || "",
    headings: {
      h1: $("h1").map((_, el) => $(el).text().trim()).get(),
      h2: $("h2").map((_, el) => $(el).text().trim()).get(),
      h3: $("h3").map((_, el) => $(el).text().trim()).get(),
    },
    firstParagraph: $("p").first().text().trim(),
    jsonLd: $('script[type="application/ld+json"]')
      .map((_, el) => $(el).html())
      .get(),
    lastModified: headers["last-modified"] || null,
  };
}