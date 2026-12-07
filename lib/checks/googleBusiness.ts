import axios from "axios";

export interface GoogleBusinessResult {
  found: boolean;
  name?: string;
  rating?: number;
  reviewCount?: number;
  address?: string;
  phone?: string;
  website?: string;
  businessStatus?: string;
  photoCount?: number | null;
  hasOpeningHours?: boolean;
  score: number;
  suggestions: string[];
  error?: string;
}

async function searchPlace(query: string, apiKey: string) {
  const response = await axios.post(
    "https://places.googleapis.com/v1/places:searchText",
    { textQuery: query },
    {
      timeout: 15000,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.websiteUri",
      },
    }
  );

  return response.data?.places?.[0] || null;
}

async function getPlaceDetails(placeId: string, apiKey: string) {
  const response = await axios.get(
    `https://places.googleapis.com/v1/places/${placeId}`,
    {
      timeout: 15000,
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "id,displayName,rating,userRatingCount,formattedAddress,internationalPhoneNumber,websiteUri,businessStatus,photos,regularOpeningHours",
      },
    }
  );

  // ডিবাগিং-এর জন্য: টার্মিনালে আসল photos ফিল্ড কী এসেছে তা দেখাবে
  console.log(
    "Google Places photos ফিল্ড (ডিবাগ):",
    JSON.stringify(response.data?.photos)
  );

  return response.data;
}

export async function checkGoogleBusinessProfile(
  businessName: string,
  websiteUrl: string
): Promise<GoogleBusinessResult> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return {
      found: false,
      score: 0,
      suggestions: ["GOOGLE_PLACES_API_KEY পাওয়া যায়নি। .env.local ফাইলে যুক্ত করুন।"],
      error: "Missing API Key",
    };
  }

  if (!businessName) {
    return {
      found: false,
      score: 0,
      suggestions: ["ব্যবসার নাম খুঁজে পাওয়া যায়নি, তাই Google Business Profile চেক করা যায়নি।"],
      error: "Missing business name",
    };
  }

  try {
    const place = await searchPlace(businessName, apiKey);

    if (!place || !place.id) {
      return {
        found: false,
        score: 0,
        suggestions: [
          "Google Maps-এ এই ব্যবসার কোনো প্রোফাইল খুঁজে পাওয়া যায়নি। Google Business Profile তৈরি করুন (business.google.com) — লোকাল সার্চ ও Google ম্যাপে দেখানোর জন্য এটা অত্যন্ত গুরুত্বপূর্ণ।",
        ],
      };
    }

    const details = await getPlaceDetails(place.id, apiKey);

    const rating = details.rating || 0;
    const reviewCount = details.userRatingCount || 0;

    // photos ফিল্ড একদমই অনুপস্থিত (undefined) হলে সেটাকে "তথ্য পাওয়া যায়নি" ধরা হবে,
    // আর ফিল্ড থাকলে কিন্তু খালি অ্যারে হলে সেটাকেই প্রকৃত "০টা ফটো" ধরা হবে।
    const photoCount: number | null =
      details.photos !== undefined ? details.photos.length : null;

    const hasOpeningHours = !!details.regularOpeningHours;
    const businessStatus = details.businessStatus || "UNKNOWN";

    let score = 40;
    const suggestions: string[] = [];

    if (rating >= 4) {
      score += 20;
    } else if (rating > 0) {
      score += 10;
      suggestions.push("রেটিং ৪.০-এর নিচে। ভালো সার্ভিস ও কাস্টমারদের রিভিউ দিতে উৎসাহিত করে রেটিং বাড়ান।");
    } else {
      suggestions.push("কোনো রেটিং নেই। কাস্টমারদের কাছে রিভিউ চেয়ে Google Business Profile-এ রেটিং আনুন।");
    }

    if (reviewCount >= 20) {
      score += 15;
    } else if (reviewCount > 0) {
      score += 7;
      suggestions.push(`মাত্র ${reviewCount}টি রিভিউ আছে। আরও রিভিউ সংগ্রহ করুন, এতে বিশ্বাসযোগ্যতা বাড়ে।`);
    } else {
      suggestions.push("কোনো রিভিউ নেই। কাস্টমারদের রিভিউ দিতে অনুরোধ করুন।");
    }

    if (photoCount === null) {
      // ফটো তথ্য Google থেকে পাওয়া যায়নি, তাই স্কোরে প্রভাব ফেলা হচ্ছে না এবং সাজেশনও দেওয়া হচ্ছে না
      score += 5;
    } else if (photoCount >= 5) {
      score += 10;
    } else {
      suggestions.push("প্রোফাইলে পর্যাপ্ত ফটো নেই। অন্তত ৫-১০টি ভালো মানের ছবি যোগ করুন।");
    }

    if (hasOpeningHours) {
      score += 10;
    } else {
      suggestions.push("ব্যবসার খোলা/বন্ধের সময়সূচি (Opening Hours) যোগ করা নেই। এটা যোগ করুন।");
    }

    if (details.websiteUri) {
      score += 5;
    } else {
      suggestions.push("Google Business Profile-এ ওয়েবসাইট লিংক যোগ করা নেই।");
    }

    if (businessStatus !== "OPERATIONAL") {
      suggestions.push("ব্যবসার স্ট্যাটাস 'OPERATIONAL' নয় — Google-এ চেক করে ঠিক করুন।");
    }

    if (suggestions.length === 0) {
      suggestions.push("দারুণ! আপনার Google Business Profile ভালোভাবে সেটআপ করা আছে।");
    }

    return {
      found: true,
      name: details.displayName?.text || businessName,
      rating,
      reviewCount,
      address: details.formattedAddress,
      phone: details.internationalPhoneNumber,
      website: details.websiteUri,
      businessStatus,
      photoCount,
      hasOpeningHours,
      score: Math.min(score, 100),
      suggestions,
    };
  } catch (err: any) {
    const errorMsg =
      err?.response?.data?.error?.message || err?.message || "Google Places API রিকোয়েস্ট ব্যর্থ হয়েছে";
    console.error("Google Business Profile চেক ত্রুটি:", errorMsg);

    return {
      found: false,
      score: 0,
      suggestions: ["Google Business Profile চেক করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।"],
      error: errorMsg,
    };
  }
}