import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL দেওয়া হয়নি" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("scans")
    .select("score, created_at")
    .eq("url", url)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("History fetch error:", error);
    return NextResponse.json({ error: "হিস্টোরি আনতে সমস্যা হয়েছে" }, { status: 500 });
  }

  return NextResponse.json({ history: data });
}