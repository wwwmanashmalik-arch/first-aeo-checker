import { NextRequest, NextResponse } from "next/server";
import { runFullAnalysis } from "@/lib/scoring";

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }

  try {
    const result = await runFullAnalysis(url);
    return NextResponse.json(result);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Analysis failed. URL সঠিক কিনা চেক করুন।" }, { status: 500 });
  }
}