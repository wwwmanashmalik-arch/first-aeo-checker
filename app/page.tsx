"use client";
import { useState } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAnalyze() {
    if (!url) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError("কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    }
    setLoading(false);
  }

  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-2">🔍 AEO Score Checker</h1>
      <p className="text-gray-600 mb-6">
        আপনার ওয়েবসাইট AI answer engine (ChatGPT, Perplexity, Gemini) এ cite হবে কিনা চেক করুন।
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

      {error && <p className="text-red-600 mt-4">{error}</p>}

      {result && (
        <div className="mt-6 border p-4 rounded">
          <h2 className="text-xl font-semibold">
            AEO Score: {result.finalScore}/100
          </h2>

          <h3 className="mt-4 font-semibold">📋 সাজেশন:</h3>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            {result.recommendations.length === 0 ? (
              <li>দারুণ! কোনো সমস্যা পাওয়া যায়নি।</li>
            ) : (
              result.recommendations.map((r: string, i: number) => (
                <li key={i}>{r}</li>
              ))
            )}
          </ul>
        </div>
      )}
    </main>
  );
}