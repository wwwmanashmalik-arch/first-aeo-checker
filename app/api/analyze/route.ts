import { NextRequest, NextResponse } from "next/server";
import { runFullAnalysis } from "@/lib/scoring";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { url, competitorUrl } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }

  try {
    // মূল সাইট ও কম্পিটিটর সাইট একসাথে (parallel) এনালাইজ করা হচ্ছে, সময় বাঁচাতে
    const [mainSettled, competitorSettled] = await Promise.allSettled([
      runFullAnalysis(url),
      competitorUrl ? runFullAnalysis(competitorUrl) : Promise.resolve(null),
    ]);

    if (mainSettled.status === "rejected") {
      console.error(mainSettled.reason);
      return NextResponse.json(
        { error: "Analysis failed. URL সঠিক কিনা চেক করুন।" },
        { status: 500 }
      );
    }

    const result = mainSettled.value;

    const { error: dbError } = await supabase.from("scans").insert({
      url: url,
      score: result.finalScore,
      results: result,
    });

    if (dbError) {
      console.error("Database save error:", dbError);
    }

    let competitorResult = null;
    let competitorError: string | null = null;

    if (competitorUrl) {
      if (competitorSettled.status === "fulfilled" && competitorSettled.value) {
        competitorResult = competitorSettled.value;

        const { error: compDbError } = await supabase.from("scans").insert({
          url: competitorUrl,
          score: competitorResult.finalScore,
          results: competitorResult,
        });

        if (compDbError) {
          console.error("Competitor database save error:", compDbError);
        }
      } else {
        console.error(
          "Competitor analysis failed:",
          competitorSettled.status === "rejected" ? competitorSettled.reason : "unknown"
        );
        competitorError =
          "কম্পিটিটরের সাইট স্ক্যান করা যায়নি। URL সঠিক কিনা, বা সাইটটি খুব স্লো/বট-ব্লকড কিনা যাচাই করুন।";
      }
    }

    return NextResponse.json({
      ...result,
      competitor: competitorResult,
      competitorError,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Analysis failed. URL সঠিক কিনা চেক করুন।" }, { status: 500 });
  }
}