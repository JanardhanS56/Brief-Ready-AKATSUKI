import type { ProjectType } from "@/contracts";

type Rule = { pattern: RegExp; weight: number };

function unicodeRule(pattern: string, weight: number): Rule {
  return {
    pattern: new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_])`, "giu"),
    weight,
  };
}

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
      unicodeRule(
        "boutique\\s+en\\s+ligne|site\\s+marchand|tienda\\s+online|tienda\\s+virtual|comercio\\s+electr[oó]nico|carrito(?:\\s+de\\s+compras)?|online\\s+dukaan|dukaan\\s+(?:store|online|website)",
        3,
      ),
      unicodeRule(
        "catalogue\\s+produit|cat[aá]logo(?:\\s+de\\s+productos)?|paiement\\s+en\\s+ligne|pasarela\\s+de\\s+pago|panier|venta\\s+online|vendre\\s+en\\s+ligne",
        2,
      ),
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
      unicodeRule(
        "sitio\\s+web\\s+de\\s+una\\s+p[aá]gina|site\\s+web\\s+(?:d['’]une\\s+page|one-?\\s*page)|ek\\s+page\\s+k[ai]\\s+website",
        4,
      ),
      unicodeRule(
        "page\\s+d['’]atterrissage|page\\s+de\\s+destination|page\\s+de\\s+vente|page\\s+de\\s+capture|p[aá]gina\\s+de\\s+aterrizaje|p[aá]gina\\s+de\\s+destino|p[aá]gina\\s+de\\s+ventas?|sitio\\s+de\\s+una\\s+p[aá]gina|site\\s+d['’]une\\s+page|ek\\s+page\\s+k[ai]\\s+site",
        3,
      ),
      unicodeRule("p[aá]gina\\s+[uú]nica|page\\s+unique|ek\\s+page\\s+(?:chahiye|banana)", 2),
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
      unicodeRule(
        "application\\s+mobile|appli\\s+mobile|aplicaci[oó]n\\s+m[oó]vil|app\\s+m[oó]vil|appstore|playstore",
        3,
      ),
      unicodeRule("appli|aplicaci[oó]n\\s+(?:ios|android)|phone\\s+app", 2),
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
      unicodeRule(
        "identit[eé]\\s+(?:visuelle|de\\s+marque)|charte\\s+graphique|cr[eé]ation\\s+de\\s+logo|refonte\\s+de\\s+marque|identidad\\s+(?:visual|de\\s+marca)|manual\\s+de\\s+marca|gu[ií]a\\s+de\\s+estilo|dise[nñ]o\\s+de\\s+log(?:o|otipo)",
        3,
      ),
      unicodeRule(
        "logotipo|palette\\s+de\\s+couleurs|paleta\\s+de\\s+colores|tipograf[ií]a|typographie|logo\\s+(?:banana|banwana)",
        2,
      ),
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
      unicodeRule(
        "r[eé]daction\\s+web|contenu\\s+[eé]ditorial|articles?\\s+de\\s+blog|redacci[oó]n\\s+(?:web|de\\s+contenido)|creaci[oó]n\\s+de\\s+contenido|art[ií]culos?\\s+de\\s+blog|content\\s+likhna|blog\\s+likhna",
        3,
      ),
      unicodeRule(
        "r[eé]daction|redacci[oó]n|fiches?\\s+produits?|descripci[oó]n(?:es)?\\s+de\\s+productos?|infolettre|bolet[ií]n|script\\s+likhna",
        2,
      ),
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
      unicodeRule(
        "site\\s+web|site\\s+internet|site\\s+vitrine|application\\s+web|sitio\\s+web|p[aá]gina\\s+web|aplicaci[oó]n\\s+web|web\\s+portal|portal\\s+web",
        2,
      ),
      unicodeRule("page\\s+d['’]accueil|p[aá]gina\\s+de\\s+inicio|portafolio\\s+web", 1),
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
