export function checkContentStructure(data: {
  firstParagraph: string;
  headings: { h2: string[]; h3: string[] };
}) {
  const wordCount = data.firstParagraph.split(/\s+/).filter(Boolean).length;
  const isConcise = wordCount > 0 && wordCount <= 60;

  const questionHeadings = [...data.headings.h2, ...data.headings.h3].filter((h) =>
    /^(what|how|why|when|where|is|are|can|does|কি|কেন|কিভাবে)/i.test(h.trim())
  );

  return {
    directAnswerWordCount: wordCount,
    isConcise,
    questionStyleHeadings: questionHeadings.length,
    score: (isConcise ? 50 : 0) + Math.min(questionHeadings.length * 10, 50),
  };
}