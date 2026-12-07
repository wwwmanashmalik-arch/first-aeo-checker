import { checkRobotsTxt } from "./checks/robots";
import { checkLlmsTxt } from "./checks/llmsTxt";
import { checkSchema } from "./checks/schema";
import { checkContentStructure } from "./checks/contentStructure";
import { checkEEAT } from "./checks/eeat";
import { checkSEO } from "./checks/seo";
import { checkLocalSEO } from "./checks/localSeo";
import { checkPageSpeed } from "./checks/pagespeed";
import { crawlPage } from "./crawler";
import { generateSchemaCode } from "./schemaGenerator";
import { discoverPages } from "./sitemap";



const WEIGHTS = {
  extractability: 0.25,
  schema: 0.2,
  eeat: 0.2,
  aiCrawlerAccess: 0.15,
  llmsTxt: 0.1,
  freshness: 0.1,
};



async function analyzeSinglePage(
  pageUrl: string,
  robots: any,
  llms: any
) {
  const page = await crawlPage(pageUrl);
  const schema = checkSchema(page.jsonLd);
  const structure = checkContentStructure(page);
  const eeat = checkEEAT(page.$);
  const seo = checkSEO(page.html, pageUrl);
  const localSeo = checkLocalSEO(page.html);



  const botValues = Object.values(robots.botsAllowed);
  const aiCrawlerScore =
    botValues.length > 0
      ? (botValues.filter(Boolean).length / botValues.length) * 100
      : 100;



  const freshnessScore = page.lastModified ? 100 : 40;



  const pageScore =
    structure.score * WEIGHTS.extractability +
    schema.score * WEIGHTS.schema +
    eeat.score * WEIGHTS.eeat +
    aiCrawlerScore * WEIGHTS.aiCrawlerAccess +
    (llms.exists ? 100 : 0) * WEIGHTS.llmsTxt +
    freshnessScore * WEIGHTS.freshness;



  let pageTitle = "";
  try {
    pageTitle = page.$("title").text() || "";
  } catch {
    pageTitle = "";
  }



  return {
    pageUrl,
    pageTitle,
    score: Math.round(pageScore),
    seoScore: seo.score,
    breakdown: { structure, schema, eeat, freshnessScore, seo, localSeo },
  };
}



export async function runFullAnalysis(url: string) {
  const domain = new URL(url).origin;


  // PageSpeed চেক এখানেই শুরু করে দেওয়া হচ্ছে, কিন্তু await করা হচ্ছে না।
  // এটা ব্যাকগ্রাউন্ডে চলতে থাকবে, নিচের বাকি কাজগুলো এর জন্য অপেক্ষা করবে না।
  const pageSpeedPromise = checkPageSpeed(url);


  const [robots, llms, pagesToScan] = await Promise.all([
    checkRobotsTxt(domain),
    checkLlmsTxt(domain),
    discoverPages(domain),
  ]);



  const pageResults = await Promise.all(
    pagesToScan.map((pageUrl) =>
      analyzeSinglePage(pageUrl, robots, llms).catch(() => null)
    )
  );



  const validResults = pageResults.filter((r) => r !== null) as NonNullable<
    (typeof pageResults)[number]
  >[];



  if (validResults.length === 0) {
    throw new Error("কোনো পেজ স্ক্যান করা যায়নি");
  }



  const avgScore = Math.round(
    validResults.reduce((sum, r) => sum + r.score, 0) / validResults.length
  );



  const avgSeoScore = Math.round(
    validResults.reduce((sum, r) => sum + r.seoScore, 0) / validResults.length
  );



  const mainPage = validResults.find((r) => r.pageUrl === url || r.pageUrl === domain) || validResults[0];



  const allSchemaTypes = ["FAQPage", "Article", "Organization", "HowTo"];
  const missingSchemas = allSchemaTypes.filter(
    (type) => !mainPage.breakdown.schema.foundTypes?.includes(type)
  );



  const schemaCode = generateSchemaCode({
    url,
    pageTitle: mainPage.pageTitle,
    missingSchemas,
  });



  const generatedSchemaCode: Record<string, string> = {};
  missingSchemas.forEach((type) => {
    if (schemaCode[type]) {
      generatedSchemaCode[type] = schemaCode[type];
    }
  });


  // ততক্ষণে বাকি সব কাজ শেষ হয়ে গেছে, এখন PageSpeed শেষ হওয়ার অপেক্ষা করা হচ্ছে
  // (এতক্ষণে এটা হয়তো ব্যাকগ্রাউন্ডে অনেকটাই এগিয়ে গেছে)
  const pageSpeed = await pageSpeedPromise;



  return {
    url,
    finalScore: avgScore,
    seoScore: avgSeoScore,
    pageSpeedScore: pageSpeed.score,
    pagesScanned: validResults.length,
    pageBreakdown: validResults.map((r) => ({
      url: r.pageUrl,
      title: r.pageTitle,
      score: r.score,
      seoScore: r.seoScore,
    })),
    breakdown: {
      structure: mainPage.breakdown.structure,
      schema: mainPage.breakdown.schema,
      eeat: mainPage.breakdown.eeat,
      robots,
      llms,
      freshnessScore: mainPage.breakdown.freshnessScore,
      seo: mainPage.breakdown.seo,
    },
    localSeo: mainPage.breakdown.localSeo,
    pageSpeed: pageSpeed,
    recommendations: generateRecommendations({
      structure: mainPage.breakdown.structure,
      schema: mainPage.breakdown.schema,
      eeat: mainPage.breakdown.eeat,
      robots,
      llms,
    }),
    seoRecommendations: mainPage.breakdown.seo.issues,
    generatedSchemaCode,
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