"use client";
import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";


export default function Home() {
  const [url, setUrl] = useState("");
  const [competitorUrl, setCompetitorUrl] = useState("");
  const [showCompetitorInput, setShowCompetitorInput] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);


  const [pageSpeed, setPageSpeed] = useState<any>(null);
  const [pageSpeedLoading, setPageSpeedLoading] = useState(false);
  const [competitorPageSpeed, setCompetitorPageSpeed] = useState<any>(null);
  const [competitorPageSpeedLoading, setCompetitorPageSpeedLoading] = useState(false);


  const [businessProfile, setBusinessProfile] = useState<any>(null);
  const [businessProfileLoading, setBusinessProfileLoading] = useState(false);


  async function handleAnalyze() {
    if (!url) return;
    setLoading(true);
    setError("");
    setResult(null);
    setUnlocked(false);
    setHistory([]);
    setPageSpeed(null);
    setCompetitorPageSpeed(null);
    setBusinessProfile(null);


    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          competitorUrl: showCompetitorInput && competitorUrl ? competitorUrl : undefined,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
        fetchHistory(url);
        fetchPageSpeed(url, false);
        if (showCompetitorInput && competitorUrl) {
          fetchPageSpeed(competitorUrl, true);
        }
        fetchBusinessProfile(url);
      }
    } catch (err) {
      setError("কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    }
    setLoading(false);
  }


  async function fetchBusinessProfile(targetUrl: string) {
    setBusinessProfileLoading(true);
    try {
      const res = await fetch("/api/google-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      setBusinessProfile(data);
    } catch (err) {
      console.error("Business profile fetch failed", err);
    }
    setBusinessProfileLoading(false);
  }


  async function fetchPageSpeed(targetUrl: string, isCompetitor: boolean) {
    if (isCompetitor) {
      setCompetitorPageSpeedLoading(true);
    } else {
      setPageSpeedLoading(true);
    }


    try {
      const res = await fetch("/api/pagespeed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();


      if (isCompetitor) {
        setCompetitorPageSpeed(data);
      } else {
        setPageSpeed(data);
      }
    } catch (err) {
      console.error("Page speed fetch failed", err);
    }


    if (isCompetitor) {
      setCompetitorPageSpeedLoading(false);
    } else {
      setPageSpeedLoading(false);
    }
  }


  async function fetchHistory(scannedUrl: string) {
    try {
      const res = await fetch(`/api/history?url=${encodeURIComponent(scannedUrl)}`);
      const data = await res.json();
      if (data.history) {
        const formatted = data.history.map((h: any, i: number) => ({
          name: new Date(h.created_at).toLocaleDateString("bn-BD", {
            day: "numeric",
            month: "short",
          }),
          score: h.score,
        }));
        setHistory(formatted);
      }
    } catch (err) {
      console.error("History fetch failed", err);
    }
  }


  function handleCopy(key: string, code: string) {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }


  function getScoreColor(score: number) {
    if (score >= 70) return "text-green-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  }


  function getScoreBg(score: number) {
    if (score >= 70) return "bg-green-50 border-green-200";
    if (score >= 40) return "bg-yellow-50 border-yellow-200";
    return "bg-red-50 border-red-200";
  }


  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-2">🔍 AEO + SEO Score Checker</h1>
      <p className="text-gray-600 mb-6">
        আপনার ওয়েবসাইট AI answer engine (ChatGPT, Perplexity, Gemini) এ cite হবে কিনা এবং Google সার্চে র‍্যাংক করার মতো যোগ্য কিনা চেক করুন।
      </p>


      <div className="flex gap-2">
        <input
          className="border p-2 flex-1 rounded"
          placeholder="https://yourwebsite.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="bg-black text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? "চেক হচ্ছে..." : "Analyze"}
        </button>
      </div>


      <div className="mt-3">
        {!showCompetitorInput ? (
          <button
            onClick={() => setShowCompetitorInput(true)}
            className="text-sm text-blue-600 hover:underline"
          >
            ⚔️ প্রতিদ্বন্দ্বীর সাথে তুলনা করুন (ঐচ্ছিক)
          </button>
        ) : (
          <div className="flex gap-2 items-center">
            <input
              className="border p-2 flex-1 rounded text-sm"
              placeholder="https://competitor-website.com"
              value={competitorUrl}
              onChange={(e) => setCompetitorUrl(e.target.value)}
            />
            <button
              onClick={() => {
                setShowCompetitorInput(false);
                setCompetitorUrl("");
              }}
              className="text-sm text-gray-500 hover:underline"
            >
              বাতিল
            </button>
          </div>
        )}
      </div>


      {error && <p className="text-red-600 mt-4">{error}</p>}


      {result && (
        <div className="mt-6 space-y-4">
          {result.competitorError && (
            <p className="text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded p-3">
              ⚠️ {result.competitorError}
            </p>
          )}


          {result.competitor && (
            <div className="border-2 border-purple-300 rounded-lg p-4 bg-purple-50">
              <h3 className="font-semibold mb-3">⚔️ কম্পিটিটর তুলনা</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">আপনার সাইট (AEO)</p>
                  <p className={`text-3xl font-bold ${getScoreColor(result.finalScore)}`}>
                    {result.finalScore}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">প্রতিদ্বন্দ্বী (AEO)</p>
                  <p className={`text-3xl font-bold ${getScoreColor(result.competitor.finalScore)}`}>
                    {result.competitor.finalScore}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-purple-200">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">আপনার সাইট (SEO)</p>
                  <p className={`text-2xl font-bold ${getScoreColor(result.seoScore)}`}>
                    {result.seoScore}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">প্রতিদ্বন্দ্বী (SEO)</p>
                  <p className={`text-2xl font-bold ${getScoreColor(result.competitor.seoScore)}`}>
                    {result.competitor.seoScore}
                  </p>
                </div>
              </div>


              <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-purple-200">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">আপনার সাইট (স্পিড)</p>
                  {pageSpeedLoading ? (
                    <p className="text-sm text-gray-400">⏳ লোড হচ্ছে...</p>
                  ) : pageSpeed && !pageSpeed.error ? (
                    <p className={`text-2xl font-bold ${getScoreColor(pageSpeed.score)}`}>
                      {pageSpeed.score}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">N/A</p>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1 truncate">প্রতিদ্বন্দ্বী (স্পিড)</p>
                  {competitorPageSpeedLoading ? (
                    <p className="text-sm text-gray-400">⏳ লোড হচ্ছে...</p>
                  ) : competitorPageSpeed && !competitorPageSpeed.error ? (
                    <p className={`text-2xl font-bold ${getScoreColor(competitorPageSpeed.score)}`}>
                      {competitorPageSpeed.score}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400">N/A</p>
                  )}
                </div>
              </div>


              <div className="mt-3 text-center text-sm">
                {result.finalScore > result.competitor.finalScore ? (
                  <p className="text-green-700 font-medium">
                    🎉 AEO-তে আপনি এগিয়ে আছেন! ব্যবধান: {result.finalScore - result.competitor.finalScore} পয়েন্ট
                  </p>
                ) : result.finalScore < result.competitor.finalScore ? (
                  <p className="text-red-700 font-medium">
                    ⚠️ AEO-তে প্রতিদ্বন্দ্বী এগিয়ে আছে। ব্যবধান: {result.competitor.finalScore - result.finalScore} পয়েন্ট
                  </p>
                ) : (
                  <p className="text-gray-700 font-medium">AEO-তে সমান স্কোর!</p>
                )}
              </div>
            </div>
          )}


          <div className="grid grid-cols-3 gap-3">
            <div className={`border rounded-lg p-3 text-center ${getScoreBg(result.finalScore)}`}>
              <p className="text-xs text-gray-500 mb-1">
                AEO {result.pagesScanned > 1 ? `(গড়)` : ""}
              </p>
              <h2 className={`text-3xl font-bold ${getScoreColor(result.finalScore)}`}>
                {result.finalScore}
              </h2>
            </div>
            <div className={`border rounded-lg p-3 text-center ${getScoreBg(result.seoScore)}`}>
              <p className="text-xs text-gray-500 mb-1">
                SEO {result.pagesScanned > 1 ? `(গড়)` : ""}
              </p>
              <h2 className={`text-3xl font-bold ${getScoreColor(result.seoScore)}`}>
                {result.seoScore}
              </h2>
            </div>
            <div
              className={`border rounded-lg p-3 text-center ${
                pageSpeed && !pageSpeed.error ? getScoreBg(pageSpeed.score) : "bg-gray-50 border-gray-200"
              }`}
            >
              <p className="text-xs text-gray-500 mb-1">⚡ স্পিড (মোবাইল)</p>
              {pageSpeedLoading ? (
                <p className="text-sm text-gray-500 mt-2">⏳ লোড হচ্ছে...</p>
              ) : pageSpeed && !pageSpeed.error ? (
                <h2 className={`text-3xl font-bold ${getScoreColor(pageSpeed.score)}`}>
                  {pageSpeed.score}
                </h2>
              ) : (
                <p className="text-sm text-gray-400 mt-2">N/A</p>
              )}
            </div>
          </div>


          <div className="border rounded-lg p-4 bg-sky-50 border-sky-200">
            <h3 className="font-semibold mb-3">⚡ Page Speed ও Core Web Vitals</h3>


            {pageSpeedLoading && (
              <p className="text-sm text-gray-600">
                ⏳ স্পিড টেস্ট চলছে, এতে ৩০-৯০ সেকেন্ড পর্যন্ত সময় লাগতে পারে...
              </p>
            )}


            {!pageSpeedLoading && pageSpeed && pageSpeed.error && (
              <p className="text-sm text-red-600">
                স্পিড টেস্ট সম্পন্ন করা যায়নি। কারণ: {pageSpeed.error}
              </p>
            )}


            {!pageSpeedLoading && pageSpeed && !pageSpeed.error && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs mb-3">
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">LCP</p>
                    <p className="font-bold">{pageSpeed.metrics.lcp}</p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">FCP</p>
                    <p className="font-bold">{pageSpeed.metrics.fcp}</p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">CLS</p>
                    <p className="font-bold">{pageSpeed.metrics.cls}</p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">TBT</p>
                    <p className="font-bold">{pageSpeed.metrics.tbt}</p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">Speed Index</p>
                    <p className="font-bold">{pageSpeed.metrics.speedIndex}</p>
                  </div>
                </div>


                {pageSpeed.opportunities.length > 0 && (
                  <ul className="space-y-1 text-sm border-t border-sky-200 pt-3">
                    <li className="flex items-start gap-2">
                      <span>✅</span>
                      <span>{pageSpeed.opportunities[0]}</span>
                    </li>
                    {pageSpeed.opportunities.slice(1).map((s: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <span>{unlocked ? "✅" : "🔒"}</span>
                        <span className={unlocked ? "" : "blur-sm select-none"}>{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>


          <div className="border rounded-lg p-4 bg-teal-50 border-teal-200">
            <h3 className="font-semibold mb-3">📍 Google Business Profile</h3>


            {businessProfileLoading && (
              <p className="text-sm text-gray-600">
                ⏳ Google Maps-এ আপনার ব্যবসা খোঁজা হচ্ছে...
              </p>
            )}


            {!businessProfileLoading && businessProfile && !businessProfile.found && (
              <p className="text-sm text-red-600">
                {businessProfile.suggestions?.[0] ||
                  "Google Business Profile খুঁজে পাওয়া যায়নি।"}
              </p>
            )}


            {!businessProfileLoading && businessProfile && businessProfile.found && (
              <>
                <div className="flex items-center gap-4 mb-3">
                  <div
                    className={`text-3xl font-bold ${getScoreColor(businessProfile.score)}`}
                  >
                    {businessProfile.score}
                  </div>
                  <div className="text-sm">
                    <p className="font-medium">{businessProfile.name}</p>
                    <p className="text-gray-500 text-xs">
                      {businessProfile.address || "ঠিকানা পাওয়া যায়নি"}
                    </p>
                  </div>
                </div>


                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs mb-3">
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">রেটিং</p>
                    <p className="font-bold">
                      {businessProfile.rating ? `⭐ ${businessProfile.rating}` : "N/A"}
                    </p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">রিভিউ</p>
                    <p className="font-bold">{businessProfile.reviewCount ?? 0}</p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">ফটো</p>
                    <p className="font-bold">
                      {businessProfile.photoCount === null ? "N/A" : businessProfile.photoCount}
                    </p>
                  </div>
                  <div className="bg-white rounded p-2 border">
                    <p className="text-gray-500">স্ট্যাটাস</p>
                    <p className="font-bold text-xs">
                      {businessProfile.businessStatus === "OPERATIONAL" ? "✅ সচল" : "⚠️"}
                    </p>
                  </div>
                </div>


                {businessProfile.suggestions?.length > 0 && (
                  <ul className="space-y-1 text-sm border-t border-teal-200 pt-3">
                    <li className="flex items-start gap-2">
                      <span>✅</span>
                      <span>{businessProfile.suggestions[0]}</span>
                    </li>
                    {businessProfile.suggestions.slice(1).map((s: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <span>{unlocked ? "✅" : "🔒"}</span>
                        <span className={unlocked ? "" : "blur-sm select-none"}>{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>


          {result.aiVisibility && result.aiVisibility.length > 0 && (
            <div className="border rounded-lg p-4 bg-indigo-50 border-indigo-200">
              <h3 className="font-semibold mb-3">🤖 AI Brand Visibility</h3>
              <p className="text-xs text-gray-500 mb-3">
                AI (Gemini)-কে সরাসরি প্রশ্ন করে দেখা হয়েছে আপনার ব্র্যান্ডের নাম উত্তরে আসে কিনা।
              </p>


              {result.aiVisibility[0]?.error ? (
                <p className="text-sm text-red-600">
                  AI চেক করা যায়নি। কারণ: {result.aiVisibility[0].error}
                </p>
              ) : (
                <div className="space-y-3">
                  {result.aiVisibility.map((item: any, i: number) => {
                    const isLockedItem = i > 0 && !unlocked;
                    return (
                      <div key={i} className="bg-white rounded p-3 border text-sm">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-medium text-xs text-gray-500">
                            প্রশ্ন: {item.question}
                          </p>
                          <span className="text-xs font-bold whitespace-nowrap">
                            {item.mentioned ? "✅ উল্লেখ আছে" : "❌ উল্লেখ নেই"}
                          </span>
                        </div>
                        <p
                          className={`text-xs text-gray-700 ${
                            isLockedItem ? "blur-sm select-none" : ""
                          }`}
                        >
                          {isLockedItem ? "🔒 আনলক করে উত্তর দেখুন" : item.aiAnswer}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}


          {result.pageBreakdown && result.pageBreakdown.length > 1 && (
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-3">
                📄 পেজ-ভিত্তিক স্কোর ({result.pageBreakdown.length}টি পেজ স্ক্যান করা হয়েছে)
              </h3>
              <div className="space-y-2">
                {result.pageBreakdown.map((p: any, i: number) => (
                  <div
                    key={i}
                    className="flex justify-between items-center border-b pb-2 text-sm"
                  >
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate font-medium">{p.title || "শিরোনাম পাওয়া যায়নি"}</p>
                      <p className="truncate text-gray-400 text-xs">{p.url}</p>
                    </div>
                    <div className="flex gap-2 ml-3 text-xs">
                      <span className={`font-bold ${getScoreColor(p.score)}`}>
                        AEO {p.score}
                      </span>
                      <span className={`font-bold ${getScoreColor(p.seoScore)}`}>
                        SEO {p.seoScore}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}


          {history.length > 1 && (
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-3">📈 স্কোর ট্রেন্ড (সময়ের সাথে)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis domain={[0, 100]} fontSize={12} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}


          {history.length === 1 && (
            <div className="border rounded-lg p-4 bg-gray-50 text-center text-sm text-gray-600">
              📈 এটা এই URL-এর প্রথম স্ক্যান। আবার কয়েকদিন পর স্ক্যান করলে এখানে ট্রেন্ড গ্রাফ দেখা যাবে।
            </div>
          )}


          <div className="border rounded-lg p-4">
            <h3 className="font-semibold mb-3">📊 বিভাগভিত্তিক স্কোর (হোমপেজ)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex justify-between border-b pb-1">
                <span>E-E-A-T</span>
                <span className={`font-bold ${getScoreColor(result.breakdown.eeat.score)}`}>
                  {result.breakdown.eeat.score}/100
                </span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span>Schema</span>
                <span className={`font-bold ${getScoreColor(result.breakdown.schema.score)}`}>
                  {result.breakdown.schema.score}/100
                </span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span>Content Structure</span>
                <span className={`font-bold ${getScoreColor(result.breakdown.structure.score)}`}>
                  {result.breakdown.structure.score}/100
                </span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span>Freshness</span>
                <span className={`font-bold ${getScoreColor(result.breakdown.freshnessScore)}`}>
                  {result.breakdown.freshnessScore}/100
                </span>
              </div>
            </div>
          </div>


          <div className="border rounded-lg p-4">
            <h3 className="font-semibold mb-3">📋 AEO সাজেশন</h3>


            {result.recommendations.length === 0 ? (
              <p>দারুণ! কোনো সমস্যা পাওয়া যায়নি।</p>
            ) : (
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span>✅</span>
                  <span>{result.recommendations[0]}</span>
                </li>


                {result.recommendations.slice(1).map((r: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span>{unlocked ? "✅" : "🔒"}</span>
                    <span className={unlocked ? "" : "blur-sm select-none"}>
                      {r}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>


          {result.seoRecommendations && result.seoRecommendations.length > 0 && (
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-3">🔎 SEO সাজেশন</h3>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span>✅</span>
                  <span>{result.seoRecommendations[0]}</span>
                </li>


                {result.seoRecommendations.slice(1).map((r: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span>{unlocked ? "✅" : "🔒"}</span>
                    <span className={unlocked ? "" : "blur-sm select-none"}>
                      {r}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}


          {result.localSeo && result.localSeo.isLikelyLocalBusiness && (
            <div className="border rounded-lg p-4 bg-orange-50 border-orange-200">
              <h3 className="font-semibold mb-3">📍 Local SEO (লোকাল বিজনেসের জন্য)</h3>
              <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                <div className="flex items-center gap-2">
                  <span>{result.localSeo.hasPhoneNumber ? "✅" : "❌"}</span>
                  <span>ফোন নাম্বার</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>{result.localSeo.hasAddress ? "✅" : "❌"}</span>
                  <span>ঠিকানা</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>{result.localSeo.hasLocalBusinessSchema ? "✅" : "❌"}</span>
                  <span>LocalBusiness Schema</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>{result.localSeo.hasGoogleMapsEmbed ? "✅" : "❌"}</span>
                  <span>Google Maps</span>
                </div>
                <div className="flex items-center gap-2 col-span-2">
                  <span>{result.localSeo.hasLocationKeywordInTitle ? "✅" : "❌"}</span>
                  <span>টাইটেলে এলাকার নাম</span>
                </div>
              </div>


              {result.localSeo.suggestions.length > 0 && (
                <ul className="space-y-1 text-sm border-t border-orange-200 pt-3">
                  <li className="flex items-start gap-2">
                    <span>✅</span>
                    <span>{result.localSeo.suggestions[0]}</span>
                  </li>
                  {result.localSeo.suggestions.slice(1).map((s: string, i: number) => (
                    <li key={i} className="flex items-start gap-2">
                      <span>{unlocked ? "✅" : "🔒"}</span>
                      <span className={unlocked ? "" : "blur-sm select-none"}>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}


          {!unlocked && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-700 mb-3">
                🔒 বাকি সব AEO + SEO + Speed + Local SEO + Google Business + AI Visibility সাজেশন এবং রেডি Schema কোড লক করা আছে
              </p>
              <button
                onClick={() => setUnlocked(true)}
                className="bg-blue-600 text-white px-6 py-2 rounded font-semibold hover:bg-blue-700"
              >
                🔓 সম্পূর্ণ রিপোর্ট আনলক করুন
              </button>
            </div>
          )}


          {unlocked && result.generatedSchemaCode && (
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">
                🛠️ আপনার সাইটের জন্য রেডি Schema কোড
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                নিচের কোডগুলো কপি করে আপনার ওয়েবসাইটের {"<head>"} ট্যাগের ভেতরে পেস্ট করুন।
              </p>


              <div className="space-y-4">
                {Object.entries(result.generatedSchemaCode).map(
                  ([schemaType, code]: [string, any]) => (
                    <div key={schemaType} className="border rounded p-3 bg-gray-50">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-sm">{schemaType} Schema</span>
                        <button
                          onClick={() => handleCopy(schemaType, code)}
                          className="text-xs bg-black text-white px-3 py-1 rounded hover:bg-gray-800"
                        >
                          {copiedKey === schemaType ? "✓ কপি হয়েছে!" : "📋 কপি করুন"}
                        </button>
                      </div>
                      <pre className="text-xs bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                        {code}
                      </pre>
                    </div>
                  )
                )}
              </div>
            </div>
          )}


          {unlocked && (
            <div className="text-center">
              <button
                onClick={() => window.print()}
                className="bg-gray-800 text-white px-6 py-2 rounded font-semibold hover:bg-gray-900"
              >
                📄 PDF ডাউনলোড করুন
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}