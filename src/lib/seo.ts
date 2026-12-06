export const SITE_ORIGIN = "https://www.rense.se";
export const SITE_URL = `${SITE_ORIGIN}/`;
export const SITE_NAME = "RENSÉ";
export const LEGAL_NAME = "Rensé Advisory";
export const PRODUCT_NAME = "Guided Healing Journal";
export const PRODUCT_PRICE = 249;
export const PRODUCT_CURRENCY = "SEK";
export const PRODUCT_IMAGE = `${SITE_ORIGIN}/images/journal-real.jpg`;
export const SHARE_IMAGE = `${SITE_ORIGIN}/og.jpg`;
export const CONTACT_EMAIL = "hello@rense.se";

export const SEO_TITLE = "Guided Healing Journal | RENSÉ";
export const SEO_DESCRIPTION =
  "The Guided Healing Journal by RENSÉ helps you break limiting beliefs and live a better life. Order the 249 kr journal. Ships from Sweden to Europe.";

export function absoluteUrl(path = "/"): string {
  if (path.startsWith("http")) return path;
  if (path === "/") return SITE_URL;
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export const organizationJsonLd = {
  "@type": "Organization",
  "@id": `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  legalName: LEGAL_NAME,
  url: SITE_URL,
  email: CONTACT_EMAIL,
  image: SHARE_IMAGE,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Brommavägen 7",
    addressLocality: "Kramfors",
    addressCountry: "SE",
  },
} as const;

export const websiteJsonLd = {
  "@type": "WebSite",
  "@id": `${SITE_ORIGIN}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "en",
  publisher: { "@id": `${SITE_ORIGIN}/#organization` },
} as const;

export const productJsonLd = {
  "@type": "Product",
  "@id": `${SITE_ORIGIN}/#product`,
  name: PRODUCT_NAME,
  description: SEO_DESCRIPTION,
  image: [PRODUCT_IMAGE, SHARE_IMAGE],
  url: SITE_URL,
  brand: {
    "@type": "Brand",
    name: SITE_NAME,
  },
  offers: {
    "@type": "Offer",
    url: SITE_URL,
    priceCurrency: PRODUCT_CURRENCY,
    price: PRODUCT_PRICE,
    availability: "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": `${SITE_ORIGIN}/#organization` },
  },
} as const;

export const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [organizationJsonLd, websiteJsonLd, productJsonLd],
} as const;

export function pageTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

export function canonicalLink(path = "/"): { rel: "canonical"; href: string } {
  return { rel: "canonical", href: absoluteUrl(path) };
}
