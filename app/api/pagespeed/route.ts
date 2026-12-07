import { NextRequest, NextResponse } from "next/server";
import { checkPageSpeed } from "@/lib/checks/pagespeed";

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }

  try {
    const result = await checkPageSpeed(url);
    return NextResponse.json(result);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Page Speed চেক করা যায়নি।" },
      { status: 500 }
    );
  }
}