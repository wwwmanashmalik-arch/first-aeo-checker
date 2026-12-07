import { GoogleGenerativeAI } from "@google/generative-ai";

interface AIVisibilityResult {
  engine: string;
  question: string;
  mentioned: boolean;
  aiAnswer: string;
  error?: string;
}

function extractBusinessName(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace("www.", "").split(".")[0];
  } catch {
    return "";
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("সময় শেষ হয়ে গেছে (timeout), AI অনেক দেরি করছে"));
    }, ms);

    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Google সার্ভার ব্যস্ত (503) থাকলে কয়েকবার আবার চেষ্টা করার ফাংশন
async function generateWithRetry(
  model: any,
  question: string,
  maxRetries: number = 2
): Promise<string> {
  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await withTimeout(
        model.generateContent(question),
        50000
      );
      return result.response.text();
    } catch (err: any) {
      lastError = err;
      const isBusy =
        err?.message?.includes("503") ||
        err?.message?.includes("overloaded") ||
        err?.message?.includes("high demand");

      // যদি এটা "সার্ভার ব্যস্ত" এরর হয় এবং এখনো চেষ্টা বাকি থাকে, তাহলে একটু অপেক্ষা করে আবার চেষ্টা করবে
      if (isBusy && attempt < maxRetries) {
        await delay(3000); // ৩ সেকেন্ড অপেক্ষা
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}

export async function checkAIVisibility(
  url: string,
  businessName?: string
): Promise<AIVisibilityResult[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return [
      {
        engine: "Gemini",
        question: "",
        mentioned: false,
        aiAnswer: "",
        error: "GEMINI_API_KEY সেট করা নেই",
      },
    ];
  }

  const name = businessName || extractBusinessName(url);

  if (!name) {
    return [
      {
        engine: "Gemini",
        question: "",
        mentioned: false,
        aiAnswer: "",
        error: "বিজনেসের নাম খুঁজে পাওয়া যায়নি",
      },
    ];
  }

  const questions = [
    `${name} সম্পর্কে তুমি কী জানো? সংক্ষেপে বলো।`,
    `এই ধরনের সার্ভিসের জন্য সেরা কিছু প্রতিষ্ঠানের নাম বলো যার মধ্যে ${name} থাকতে পারে।`,
  ];

  const genAI = new GoogleGenerativeAI(apiKey);
 const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

  const results = await Promise.all(
    questions.map(async (question): Promise<AIVisibilityResult> => {
      try {
        const aiAnswer = await generateWithRetry(model, question);
        const mentioned = aiAnswer.toLowerCase().includes(name.toLowerCase());

        return {
          engine: "Gemini",
          question,
          mentioned,
          aiAnswer,
        };
      } catch (err: any) {
        const isBusy =
          err?.message?.includes("503") ||
          err?.message?.includes("overloaded") ||
          err?.message?.includes("high demand");

        return {
          engine: "Gemini",
          question,
          mentioned: false,
          aiAnswer: "",
          error: isBusy
            ? "Google-এর AI সার্ভার এই মুহূর্তে খুব ব্যস্ত আছে। একটু পরে আবার চেষ্টা করুন।"
            : err?.message || "অজানা সমস্যা হয়েছে",
        };
      }
    })
  );

  return results;
}