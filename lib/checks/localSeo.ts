import * as cheerio from 'cheerio';

export interface LocalSEOResult {
  isLikelyLocalBusiness: boolean;
  hasPhoneNumber: boolean;
  phoneNumberFound: string;
  hasAddress: boolean;
  hasLocalBusinessSchema: boolean;
  hasGoogleMapsEmbed: boolean;
  hasLocationKeywordInTitle: boolean;
  locationKeywordFound: string;
  suggestions: string[];
}

// সাধারণ এলাকা/শহরের নাম যা টাইটেলে খোঁজা হবে (প্রয়োজনমতো আরও যোগ করা যাবে)
const COMMON_LOCATION_WORDS = [
  'dhaka', 'chittagong', 'chattogram', 'sylhet', 'khulna', 'rajshahi',
  'kolkata', 'mumbai', 'delhi', 'bangalore', 'chennai', 'hyderabad',
  'near me', 'kolkata', 'in ', 'at ',
];

export function checkLocalSEO(html: string): LocalSEOResult {
  const $ = cheerio.load(html);
  const bodyText = $('body').text();
  const titleText = $('title').text().toLowerCase();
  const suggestions: string[] = [];

  // ১. ফোন নাম্বার খোঁজা (সাধারণ প্যাটার্ন দিয়ে)
  const phoneRegex = /(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g;
  const phoneMatches = bodyText.match(phoneRegex) || [];
  const validPhones = phoneMatches.filter((p) => p.replace(/\D/g, '').length >= 7);
  const hasPhoneNumber = validPhones.length > 0;

  if (!hasPhoneNumber) {
    suggestions.push('পেজে কোনো ফোন নাম্বার পাওয়া যায়নি। লোকাল কাস্টমারদের জন্য ফোন নাম্বার দৃশ্যমান রাখুন।');
  }

  // ২. ঠিকানা-সূচক শব্দ খোঁজা
  const addressKeywords = ['address', 'ঠিকানা', 'street', 'road', 'floor', 'shop no', 'avenue'];
  const lowerBody = bodyText.toLowerCase();
  const hasAddress = addressKeywords.some((kw) => lowerBody.includes(kw));

  if (!hasAddress) {
    suggestions.push('পেজে স্পষ্ট ঠিকানা পাওয়া যায়নি। সম্পূর্ণ ঠিকানা উল্লেখ করুন।');
  }

  // ৩. LocalBusiness Schema খোঁজা
  const jsonLdScripts = $('script[type="application/ld+json"]')
    .map((_, el) => $(el).html())
    .get();

  let hasLocalBusinessSchema = false;
  jsonLdScripts.forEach((script) => {
    if (script && script.includes('LocalBusiness')) {
      hasLocalBusinessSchema = true;
    }
  });

  if (!hasLocalBusinessSchema) {
    suggestions.push('LocalBusiness Schema যোগ করুন, যাতে Google ম্যাপ/লোকাল সার্চে ভালো দেখায়।');
  }

  // ৪. Google Maps Embed খোঁজা
  const iframes = $('iframe');
  let hasGoogleMapsEmbed = false;
  iframes.each((_, el) => {
    const src = $(el).attr('src') || '';
    if (src.includes('google.com/maps')) {
      hasGoogleMapsEmbed = true;
    }
  });

  if (!hasGoogleMapsEmbed) {
    suggestions.push('পেজে Google Maps embed করুন, যাতে কাস্টমার সহজে লোকেশন খুঁজে পায়।');
  }

  // ৫. টাইটেলে এলাকার নাম আছে কিনা
  let locationKeywordFound = '';
  const hasLocationKeywordInTitle = COMMON_LOCATION_WORDS.some((loc) => {
    if (titleText.includes(loc)) {
      locationKeywordFound = loc.trim();
      return true;
    }
    return false;
  });

  if (!hasLocationKeywordInTitle) {
    suggestions.push('টাইটেলে এলাকা/শহরের নাম যোগ করুন (যেমন: "ঢাকায় সেরা XYZ সার্ভিস")।');
  }

  // এই সাইটটা লোকাল বিজনেস কিনা, তার একটা অনুমান
  const isLikelyLocalBusiness =
    hasPhoneNumber || hasAddress || hasLocalBusinessSchema || hasGoogleMapsEmbed;

  return {
    isLikelyLocalBusiness,
    hasPhoneNumber,
    phoneNumberFound: validPhones[0] || '',
    hasAddress,
    hasLocalBusinessSchema,
    hasGoogleMapsEmbed,
    hasLocationKeywordInTitle,
    locationKeywordFound,
    suggestions,
  };
}