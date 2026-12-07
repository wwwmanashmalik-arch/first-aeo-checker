import { NextRequest, NextResponse } from "next/server";
import { runFullAnalysis } from "@/lib/scoring";
import { supabase } from "@/lib/supabase";


export async function POST(req: NextRequest) {
  const { url, competitorUrl } = await req.json();


  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }


  try {
    const result = await runFullAnalysis(url);


    // স্ক্যান রেজাল্ট Supabase ডাটাবেজে সেভ করা হচ্ছে
    const { error: dbError } = await supabase.from("scans").insert({
      url: url,
      score: result.finalScore,
      results: result,
    });


    if (dbError) {
      console.error("Database save error:", dbError);
    }


    // যদি কম্পিটিটর URL দেওয়া থাকে, সেটাও স্ক্যান করা হচ্ছে
    let competitorResult = null;
    let competitorError: string | null = null;


    if (competitorUrl) {
      try {
        competitorResult = await runFullAnalysis(competitorUrl);


        const { error: compDbError } = await supabase.from("scans").insert({
          url: competitorUrl,
          score: competitorResult.finalScore,
          results: competitorResult,
        });


        if (compDbError) {
          console.error("Competitor database save error:", compDbError);
        }
      } catch (compErr: any) {
        console.error("Competitor analysis failed:", compErr);
        // কম্পিটিটর স্ক্যান ব্যর্থ হলেও মূল রেজাল্ট দেখাতে কোনো বাধা নেই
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