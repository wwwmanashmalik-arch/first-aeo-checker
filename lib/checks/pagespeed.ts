import axios from "axios";

export interface PageSpeedResult {
  score: number; // 0 to 100
  metrics: {
    lcp: string; // Largest Contentful Paint (মূল কন্টেন্ট আসতে কত সময় লাগে)
    tbt: string; // Total Blocking Time (পেজ রেসপন্স করতে কত সময় আটকে থাকে)
    cls: string; // Cumulative Layout Shift (পেজ লোড হতে গিয়ে নড়াচড়া করে কি না)
    fcp: string; // First Contentful Paint (প্রথম কিছু দেখা যেতে কত সময় লাগে)
    speedIndex: string;
  };
  opportunities: string[]; // স্পিড বাড়ানোর সরাসরি পরামর্শ
  error?: string;
}

async function callPageSpeedAPI(pageUrl: string, apiKey: string, timeoutMs: number) {
  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
    pageUrl
  )}&key=${apiKey}&strategy=mobile&category=PERFORMANCE`;

  const response = await axios.get(endpoint, { timeout: timeoutMs });
  return response.data?.lighthouseResult;
}

export async function checkPageSpeed(pageUrl: string): Promise<PageSpeedResult> {
  const apiKey = process.env.PAGESPEED_API_KEY;

  if (!apiKey) {
    return {
      score: 0,
      metrics: {
        lcp: "N/A",
        tbt: "N/A",
        cls: "N/A",
        fcp: "N/A",
        speedIndex: "N/A",
      },
      opportunities: ["PAGESPEED_API_KEY পাওয়া যায়নি। .env.local ফাইলে যুক্ত করুন।"],
      error: "Missing API Key",
    };
  }

  let lighthouse;

  try {
    // প্রথম চেষ্টা: ৪৫ সেকেন্ড পর্যন্ত অপেক্ষা
    lighthouse = await callPageSpeedAPI(pageUrl, apiKey, 45000);
  } catch (firstErr) {
    try {
      // প্রথমবার ব্যর্থ হলে, একবার আবার চেষ্টা করা হচ্ছে (ভারী/স্লো সাইটের জন্য)
      console.log("PageSpeed প্রথম চেষ্টা ব্যর্থ, আবার চেষ্টা করা হচ্ছে...");
      lighthouse = await callPageSpeedAPI(pageUrl, apiKey, 55000);
    } catch (secondErr: any) {
      const errorMsg =
        secondErr?.response?.data?.error?.message ||
        secondErr?.message ||
        "Google PageSpeed API রিকোয়েস্ট ব্যর্থ হয়েছে";
      console.error("PageSpeed API ত্রুটি (২ বার চেষ্টার পরও):", errorMsg);

      return {
        score: 0,
        metrics: {
          lcp: "N/A",
          tbt: "N/A",
          cls: "N/A",
          fcp: "N/A",
          speedIndex: "N/A",
        },
        opportunities: [
          "এই সাইটের স্পিড টেস্ট সম্পন্ন করা যায়নি। সাইটটি খুব স্লো/ভারী হওয়ায় Google-এর বিশ্লেষণ সময়মতো শেষ হয়নি।",
        ],
        error: errorMsg,
      };
    }
  }

  try {
    if (!lighthouse) {
      throw new Error("Lighthouse ডেটা পাওয়া যায়নি");
    }

    // পারফরম্যান্স স্কোর (০ থেকে ১ স্কেলে থাকে, ১০০-তে রূপান্তর)
    const rawScore = lighthouse.categories?.performance?.score;
    const score = typeof rawScore === "number" ? Math.round(rawScore * 100) : 0;

    // Core Web Vitals ও মূল স্পিড মেট্রিকস
    const audits = lighthouse.audits || {};
    const metrics = {
      fcp: audits["first-contentful-paint"]?.displayValue || "N/A",
      lcp: audits["largest-contentful-paint"]?.displayValue || "N/A",
      tbt: audits["total-blocking-time"]?.displayValue || "N/A",
      cls: audits["cumulative-layout-shift"]?.displayValue || "N/A",
      speedIndex: audits["speed-index"]?.displayValue || "N/A",
    };

    // কোন কোন কারণে পেজ স্লো হচ্ছে তার তালিকা
    const opportunities: string[] = [];

    // সাধারণ সমস্যার বাংলা অনুবাদ ও সমাধান
    const tipsMap: Record<string, string> = {
      "render-blocking-resources": "রেন্ডার-ব্লকিং জাভাস্ক্রিপ্ট এবং সিএসএস কমান (Eliminate render-blocking resources)",
      "modern-image-formats": "নতুন ফরম্যাটের ছবি (WebP বা AVIF) ব্যবহার করুন",
      "uses-optimized-images": "ছবির সাইজ কম্প্রেস বা অপ্টিমাইজ করুন",
      "offscreen-images": "নিচের ছবিগুলোর জন্য Lazy Loading চালু করুন",
      "unminified-css": "CSS ফাইল মিনিফাই (Minify) করুন",
      "unminified-javascript": "JavaScript ফাইল মিনিফাই করুন",
      "unused-css-rules": "অপ্রয়োজনীয় বা অব্যবহৃত CSS কোড সরিয়ে ফেলুন",
      "unused-javascript": "অপ্রয়োজনীয় JavaScript কোড সরিয়ে ফেলুন",
      "uses-text-compression": "Gzip বা Brotli টেক্সট কম্প্রেশন চালু করুন",
      "server-response-time": "হোস্টিং সার্ভারের রেসপন্স টাইম (TTFB) দ্রুত করুন",
      "redirects": "একাধিক রিডাইরেক্ট পরিহার করুন",
    };

    for (const [auditKey, tipBangla] of Object.entries(tipsMap)) {
      const audit = audits[auditKey];
      // যদি এই অডিটে কোনো সমস্যা থাকে (স্কোর ১-এর কম বা সময় সাপেক্ষ হয়)
      if (audit && typeof audit.score === "number" && audit.score < 0.8) {
        opportunities.push(tipBangla);
      }
    }

    if (opportunities.length === 0 && score >= 90) {
      opportunities.push("পেজের স্পিড চমৎকার! কোনো বড় অপ্টিমাইজেশন প্রয়োজন নেই।");
    }

    return {
      score,
      metrics,
      opportunities: opportunities.slice(0, 5), // শীর্ষ ৫টি প্রধান সমস্যা
    };
  } catch (err: any) {
    const errorMsg = err?.message || "Google PageSpeed ডেটা প্রসেস করা যায়নি";
    console.error("PageSpeed প্রসেসিং ত্রুটি:", errorMsg);

    return {
      score: 0,
      metrics: {
        lcp: "N/A",
        tbt: "N/A",
        cls: "N/A",
        fcp: "N/A",
        speedIndex: "N/A",
      },
      opportunities: [
        "স্পিড টেস্ট সম্পন্ন করা যায়নি (সাইট স্লো হতে পারে অথবা Google API লিমিট শেষ)।",
      ],
      error: errorMsg,
    };
  }
}