export function checkSchema(jsonLdArray: string[]) {
  const foundTypes: string[] = [];
  jsonLdArray.forEach((raw) => {
    try {
      const parsed = JSON.parse(raw || "{}");
      const type = parsed["@type"];
      if (type) foundTypes.push(Array.isArray(type) ? type.join(",") : type);
    } catch {}
  });

  const importantTypes = ["FAQPage", "HowTo", "Article", "Organization", "Person"];
  const matched = importantTypes.filter((t) => foundTypes.some((f) => f.includes(t)));

  return { foundTypes, matched, score: (matched.length / importantTypes.length) * 100 };
}