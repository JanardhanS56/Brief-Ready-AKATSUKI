import type { ProjectType } from "@/contracts";

type Rule = { pattern: RegExp; weight: number };

const RULES: Array<{ type: Exclude<ProjectType, "other">; rules: Rule[] }> = [
  {
    type: "ecommerce",
    rules: [
      { pattern: /\b(?:e-?commerce|online\s+store|online\s+shop|storefront)\b/gi, weight: 3 },
      {
        pattern:
          /\b(?:shopify|woocommerce|magento|checkout|shopping\s+cart|product\s+catalog|online\s+orders?)\b/gi,
        weight: 3,
      },
      { pattern: /\b(?:cart|catalog|sell\s+online|payment\s+gateway)\b/gi, weight: 2 },
    ],
  },
  {
    type: "landing_page",
    rules: [
      {
        pattern:
          /\b(?:landing\s*page|one-?\s*page\s+(?:site|website)|single-?\s*page|waitlist\s+page|sales\s+page)\b/gi,
        weight: 3,
      },
      { pattern: /\b(?:one\s+page|promo\s+page|squeeze\s+page)\b/gi, weight: 2 },
    ],
  },
  {
    type: "mobile_app",
    rules: [
      {
        pattern:
          /\b(?:mobile\s+app(?:lication)?|ios\s+app|android\s+app|react\s+native|flutter|app\s+store|play\s+store)\b/gi,
        weight: 3,
      },
      { pattern: /\b(?:ios|android|iphone|swift|kotlin)\b/gi, weight: 2 },
    ],
  },
  {
    type: "branding",
    rules: [
      {
        pattern:
          /\b(?:brand\s+identity|brand\s+guidelines|visual\s+identity|style\s+guide|logo\s+design|rebrand(?:ing)?)\b/gi,
        weight: 3,
      },
      {
        pattern:
          /\b(?:branding|color\s+palette|colour\s+palette|typography|wordmark|packaging\s+design)\b/gi,
        weight: 2,
      },
      { pattern: /\blogo\b/gi, weight: 1 },
    ],
  },
  {
    type: "content",
    rules: [
      {
        pattern:
          /\b(?:copywriting|content\s+writing|blog\s+posts?|seo\s+writing|case\s+stud(?:y|ies)|whitepaper|ghostwriting)\b/gi,
        weight: 3,
      },
      {
        pattern:
          /\b(?:articles?|newsletter|product\s+descriptions?|scriptwriting|social\s+media\s+posts?)\b/gi,
        weight: 2,
      },
    ],
  },
  {
    type: "website",
    rules: [
      { pattern: /\b(?:website|web\s*site|web\s+app(?:lication)?|webapp)\b/gi, weight: 2 },
      {
        pattern:
          /\b(?:homepage|portfolio\s+site|wordpress|webflow|squarespace|wix|next\.?js|site)\b/gi,
        weight: 1,
      },
    ],
  },
];

/** Stage 2. Keyword-scored project classifier with `other` fallback. */
export function classifyProject(text: string): ProjectType {
  if (!text.trim()) return "other";

  let bestType: ProjectType = "other";
  let bestScore = 0;

  for (const { type, rules } of RULES) {
    let score = 0;
    for (const { pattern, weight } of rules) {
      const matches = text.match(pattern);
      if (matches) score += matches.length * weight;
    }
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }

  return bestType;
}
