import { describe, expect, it } from "vitest";
import { classifyProject } from "./classifier";

describe("classifyProject", () => {
  it("classifies websites including the reference case", () => {
    expect(classifyProject("Build a modern website quickly")).toBe("website");
    expect(classifyProject("Build a website for my bakery. We already have a logo.")).toBe(
      "website",
    );
  });

  it("prefers specialized ecommerce and landing_page over generic website", () => {
    expect(classifyProject("Build an e-commerce website with Shopify checkout")).toBe("ecommerce");
    expect(classifyProject("Create a landing page website for our product launch")).toBe(
      "landing_page",
    );
  });

  it("classifies mobile_app, branding, and content requests", () => {
    expect(classifyProject("Need an iOS and Android mobile app in Flutter")).toBe("mobile_app");
    expect(classifyProject("Design a logo and brand guidelines for our studio")).toBe("branding");
    expect(classifyProject("Looking for copywriting and 5 SEO blog posts")).toBe("content");
  });

  it("falls back to other when no project keywords match or text is empty", () => {
    expect(classifyProject("")).toBe("other");
    expect(classifyProject("   ")).toBe("other");
    expect(classifyProject("Can you help me organize my invoices by Friday?")).toBe("other");
  });

  it("classifies French, Spanish, and Hinglish code-mixed project cues cautiously", () => {
    expect(
      classifyProject("Je veux créer une boutique en ligne avec panier et paiement en ligne"),
    ).toBe("ecommerce");
    expect(
      classifyProject("Quiero una tienda online con catálogo de productos y pasarela de pago"),
    ).toBe("ecommerce");
    expect(classifyProject("Mujhe apni online dukaan banani hai Shopify pe")).toBe("ecommerce");

    expect(classifyProject("Un sitio web de una página para nuestro lanzamiento")).toBe(
      "landing_page",
    );
    expect(classifyProject("Hamein ek page ki website chahiye launch ke liye")).toBe(
      "landing_page",
    );
    expect(classifyProject("Nous voulons une page d'atterrissage pour l'événement")).toBe(
      "landing_page",
    );

    expect(classifyProject("Necesitamos una aplicación móvil para iOS y Android")).toBe(
      "mobile_app",
    );
    expect(classifyProject("On cherche une application mobile pour nos clients")).toBe(
      "mobile_app",
    );

    expect(
      classifyProject("Refonte d'identité visuelle, charte graphique et création de logo"),
    ).toBe("branding");
    expect(classifyProject("Diseño de logotipo, paleta de colores y manual de marca")).toBe(
      "branding",
    );

    expect(classifyProject("Necesitamos redacción web y artículos de blog semanales")).toBe(
      "content",
    );
    expect(classifyProject("Hamein product ke liye blog likhna aur content likhna hai")).toBe(
      "content",
    );

    expect(classifyProject("Créer un site vitrine avec une page d'accueil claire")).toBe("website");
    expect(classifyProject("Quiero una página web para mi restaurante")).toBe("website");

    expect(classifyProject("Pouvez-vous organiser mes factures avant vendredi ?")).toBe("other");
    expect(classifyProject("¿Puedes ayudarme a organizar mis facturas para el viernes?")).toBe(
      "other",
    );
    expect(classifyProject("Mujhe Friday tak apni invoices organize karni hain")).toBe("other");
  });
});
