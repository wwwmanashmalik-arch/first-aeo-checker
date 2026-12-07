import { NextRequest, NextResponse } from "next/server";
import { checkGoogleBusinessProfile } from "@/lib/checks/googleBusiness";
import { crawlPage } from "@/lib/crawler";

function extractBusinessName(page: any, url: string): string {
  // ১. প্রথমে Organization schema থেকে নাম খোঁজার চেষ্টা
  try {
    for (const jsonLdString of page.jsonLd) {
      const data = JSON.parse(jsonLdString);
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        if (
          (item["@type"] === "Organization" ||
            item["@type"] === "LocalBusiness" ||
            item["@type"] === "Corporation") &&
          item.name
        ) {
          return item.name;
        }
      }
    }
  } catch {
    // ignore
  }

  // ২. og:site_name মেটা ট্যাগ থেকে চেষ্টা
  const ogSiteName = page.$('meta[property="og:site_name"]').attr("content");
  if (ogSiteName) return ogSiteName;

  // ৩. টাইটেল ট্যাগ থেকে (সাধারণত "Business Name - Tagline" ফরম্যাটে থাকে)
  if (page.title) {
    const cleaned = page.title.split(/[-|–]/)[0].trim();
    if (cleaned) return cleaned;
  }

  // ৪. শেষ ভরসা হিসেবে ডোমেইন নাম থেকে
  try {
    const hostname = new URL(url).hostname.replace("www.", "");
    return hostname.split(".")[0];
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }

  try {
    const page = await crawlPage(url);
    const businessName = extractBusinessName(page, url);

    const result = await checkGoogleBusinessProfile(businessName, url);

    return NextResponse.json({ ...result, searchedName: businessName });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Google Business Profile চেক করা যায়নি।" },
      { status: 500 }
    );
  }
}