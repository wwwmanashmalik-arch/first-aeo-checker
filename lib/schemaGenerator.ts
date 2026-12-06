interface SchemaInput {
  url: string;
  pageTitle: string;
  missingSchemas: string[];
}

export function generateSchemaCode(input: SchemaInput): Record<string, string> {
  const { url, pageTitle } = input;
  const generatedCode: Record<string, string> = {};

  const domain = (() => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return "yourwebsite.com";
    }
  })();

  // FAQPage Schema টেমপ্লেট
  generatedCode["FAQPage"] = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "এখানে আপনার প্রশ্ন লিখুন?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "এখানে ৫০ শব্দের মধ্যে সরাসরি উত্তর লিখুন। AI ইঞ্জিন সংক্ষিপ্ত, স্পষ্ট উত্তর পছন্দ করে।"
      }
    }
  ]
}
</script>`;

  // Article Schema টেমপ্লেট
  generatedCode["Article"] = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "${pageTitle || "আপনার আর্টিকেলের শিরোনাম"}",
  "author": {
    "@type": "Person",
    "name": "লেখকের নাম এখানে দিন"
  },
  "datePublished": "2026-01-01",
  "dateModified": "2026-01-01",
  "publisher": {
    "@type": "Organization",
    "name": "${domain}",
    "logo": {
      "@type": "ImageObject",
      "url": "https://${domain}/logo.png"
    }
  }
}
</script>`;

  // Organization Schema টেমপ্লেট
  generatedCode["Organization"] = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "${domain}",
  "url": "${url}",
  "logo": "https://${domain}/logo.png",
  "sameAs": [
    "https://facebook.com/yourpage",
    "https://twitter.com/yourpage",
    "https://linkedin.com/company/yourpage"
  ]
}
</script>`;

  // HowTo Schema টেমপ্লেট
  generatedCode["HowTo"] = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": "কীভাবে করবেন তার শিরোনাম",
  "step": [
    {
      "@type": "HowToStep",
      "name": "ধাপ ১",
      "text": "প্রথম ধাপের বিবরণ এখানে লিখুন।"
    },
    {
      "@type": "HowToStep",
      "name": "ধাপ ২",
      "text": "দ্বিতীয় ধাপের বিবরণ এখানে লিখুন।"
    }
  ]
}
</script>`;

  return generatedCode;
}