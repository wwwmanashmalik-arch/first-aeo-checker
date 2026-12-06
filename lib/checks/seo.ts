import * as cheerio from 'cheerio';

export interface SEOCheckResult {
  score: number;
  title: {
    exists: boolean;
    text: string;
    length: number;
    isGoodLength: boolean;
  };
  metaDescription: {
    exists: boolean;
    text: string;
    length: number;
    isGoodLength: boolean;
  };
  headings: {
    h1Count: number;
    hasExactlyOneH1: boolean;
  };
  images: {
    total: number;
    withAlt: number;
    withoutAlt: number;
    altTextPercentage: number;
  };
  canonical: {
    exists: boolean;
    url: string;
  };
  viewport: {
    exists: boolean;
  };
  https: {
    isSecure: boolean;
  };
  openGraph: {
    hasOgTitle: boolean;
    hasOgDescription: boolean;
    hasOgImage: boolean;
  };
  issues: string[];
}

export function checkSEO(html: string, pageUrl: string): SEOCheckResult {
  const $ = cheerio.load(html);
  const issues: string[] = [];
  let score = 0;

  // ১. Title Tag চেক (১৫ পয়েন্ট)
  const titleText = $('title').first().text().trim();
  const titleExists = titleText.length > 0;
  const titleLength = titleText.length;
  const titleGoodLength = titleLength >= 30 && titleLength <= 60;

  if (titleExists) {
    score += 10;
    if (titleGoodLength) {
      score += 5;
    } else {
      issues.push(`Title ট্যাগের দৈর্ঘ্য ${titleLength} অক্ষর (৩০-৬০ অক্ষর হওয়া ভালো)।`);
    }
  } else {
    issues.push('Title ট্যাগ পাওয়া যায়নি।');
  }

  // ২. Meta Description চেক (১৫ পয়েন্ট)
  const descText = $('meta[name="description"]').attr('content')?.trim() || '';
  const descExists = descText.length > 0;
  const descLength = descText.length;
  const descGoodLength = descLength >= 70 && descLength <= 160;

  if (descExists) {
    score += 10;
    if (descGoodLength) {
      score += 5;
    } else {
      issues.push(`Meta description এর দৈর্ঘ্য ${descLength} অক্ষর (৭০-১৬০ অক্ষর হওয়া ভালো)।`);
    }
  } else {
    issues.push('Meta description পাওয়া যায়নি।');
  }

  // ৩. H1 Heading চেক (১৫ পয়েন্ট)
  const h1Count = $('h1').length;
  const hasExactlyOneH1 = h1Count === 1;

  if (hasExactlyOneH1) {
    score += 15;
  } else if (h1Count === 0) {
    issues.push('পেজে কোনো H1 হেডিং পাওয়া যায়নি।');
  } else {
    issues.push(`পেজে ${h1Count}টি H1 হেডিং আছে (একটাই থাকা উচিত)।`);
  }

  // ৪. Image Alt Text চেক (১৫ পয়েন্ট)
  const images = $('img');
  const totalImages = images.length;
  let withAlt = 0;

  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (alt && alt.trim().length > 0) {
      withAlt++;
    }
  });

  const withoutAlt = totalImages - withAlt;
  const altPercentage = totalImages > 0 ? Math.round((withAlt / totalImages) * 100) : 100;

  if (totalImages === 0) {
    score += 15;
  } else {
    score += Math.round((altPercentage / 100) * 15);
    if (withoutAlt > 0) {
      issues.push(`${withoutAlt}টি ছবিতে alt text নেই।`);
    }
  }

  // ৫. Canonical Tag চেক (১০ পয়েন্ট)
  const canonicalUrl = $('link[rel="canonical"]').attr('href') || '';
  const canonicalExists = canonicalUrl.length > 0;

  if (canonicalExists) {
    score += 10;
  } else {
    issues.push('Canonical ট্যাগ পাওয়া যায়নি।');
  }

  // ৬. Viewport Meta Tag চেক (১০ পয়েন্ট)
  const viewportExists = $('meta[name="viewport"]').length > 0;

  if (viewportExists) {
    score += 10;
  } else {
    issues.push('Mobile viewport ট্যাগ পাওয়া যায়নি।');
  }

  // ৭. HTTPS চেক (১০ পয়েন্ট)
  const isSecure = pageUrl.startsWith('https://');

  if (isSecure) {
    score += 10;
  } else {
    issues.push('সাইটটি HTTPS ব্যবহার করছে না (নিরাপত্তার জন্য গুরুত্বপূর্ণ)।');
  }

  // ৮. Open Graph Tags চেক (১০ পয়েন্ট)
  const hasOgTitle = $('meta[property="og:title"]').length > 0;
  const hasOgDescription = $('meta[property="og:description"]').length > 0;
  const hasOgImage = $('meta[property="og:image"]').length > 0;
  const ogCount = [hasOgTitle, hasOgDescription, hasOgImage].filter(Boolean).length;

  score += Math.round((ogCount / 3) * 10);

  if (ogCount < 3) {
    issues.push('Open Graph ট্যাগ (সোশ্যাল মিডিয়া শেয়ারের জন্য) অসম্পূর্ণ।');
  }

  return {
    score: Math.min(100, score),
    title: {
      exists: titleExists,
      text: titleText,
      length: titleLength,
      isGoodLength: titleGoodLength,
    },
    metaDescription: {
      exists: descExists,
      text: descText,
      length: descLength,
      isGoodLength: descGoodLength,
    },
    headings: {
      h1Count,
      hasExactlyOneH1,
    },
    images: {
      total: totalImages,
      withAlt,
      withoutAlt,
      altTextPercentage: altPercentage,
    },
    canonical: {
      exists: canonicalExists,
      url: canonicalUrl,
    },
    viewport: {
      exists: viewportExists,
    },
    https: {
      isSecure,
    },
    openGraph: {
      hasOgTitle,
      hasOgDescription,
      hasOgImage,
    },
    issues,
  };
}