import { checkRobotsTxt } from "./checks/robots";
import { checkLlmsTxt } from "./checks/llmsTxt";
import { checkSchema } from "./checks/schema";
import { checkContentStructure } from "./checks/contentStructure";
import { checkEEAT } from "./checks/eeat";
import { crawlPage } from "./crawler";

const WEIGHTS = {
  extractability: 0.25,
  schema: 0.2,
  eeat: 0.2,
  aiCrawlerAccess: 0.15,
  llmsTxt: 0.1,
  freshness: 0.1,
};

export async function runFullAnalysis(url: string) {
  const domain = new URL(url).origin;
  const page = await crawlPage(url);

  const [robots, llms] = await Promise.all([checkRobotsTxt(domain), checkLlmsTxt(domain)]);
  const schema = checkSchema(page.jsonLd);
  const structure = checkContentStructure(page);
  const eeat = checkEEAT(page.$);

  const botValues = Object.values(robots.botsAllowed);
  const aiCrawlerScore =
    botValues.length > 0
      ? (botValues.filter(Boolean).length / botValues.length) * 100
      : 100;

  const freshnessScore = page.lastModified ? 100 : 40;

  const finalScore =
    structure.score * WEIGHTS.extractability +
    schema.score * WEIGHTS.schema +
    eeat.score * WEIGHTS.eeat +
    aiCrawlerScore * WEIGHTS.aiCrawlerAccess +
    (llms.exists ? 100 : 0) * WEIGHTS.llmsTxt +
    freshnessScore * WEIGHTS.freshness;

  return {
    url,
    finalScore: Math.round(finalScore),
    breakdown: { structure, schema, eeat, robots, llms, freshnessScore },
    recommendations: generateRecommendations({ structure, schema, eeat, robots, llms }),
  };
}

function generateRecommendations(d: any) {
  const recs: string[] = [];
  if (!d.structure.isConcise) recs.push("প্রথম প্যারাগ্রাফে ৬০ শব্দের মধ্যে সরাসরি উত্তর দিন।");
  if (d.schema.matched.length === 0) recs.push("FAQPage/HowTo/Article schema যোগ করুন।");
  if (!d.eeat.hasAuthorByline) recs.push("আর্টিকেলে লেখকের নাম ও credential যোগ করুন।");
  if (!d.llms.exists) recs.push("রুটে একটি llms.txt ফাইল তৈরি করুন।");
  if (d.robots.botsAllowed["GPTBot"] === false)
    recs.push("robots.txt-এ GPTBot/PerplexityBot ব্লক করা আছে, allow করুন।");
  return recs;
}