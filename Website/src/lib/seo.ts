export const SITE_URL = "https://aapnorajasthannews.com";
export const SITE_NAME = "अपनो राजस्थान";
export const SITE_NAME_EN = "Aapno Rajasthan News";
export const SITE_LOGO_URL = `${SITE_URL}/aapno-rajasthan-logo.png`;
export const SITE_FAVICON_URL = `${SITE_URL}/aapno-rajasthan-favicon.png`;

export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/Apnorajasthan01/?rdid=QjEEc3IwYdwkXZSm",
  x: "https://x.com/apnorajdigi_2",
  youtube: "https://www.youtube.com/@aapnoRajasthanDigitalNews",
  instagram: "https://www.instagram.com/aapno.rajasthan12/",
} as const;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function canonicalUrl(path: string): string {
  if (!path || path === "/") return `${SITE_URL}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, "")}`;
}

export function canonicalLink(path: string) {
  return { rel: "canonical", href: canonicalUrl(path) };
}

export function jsonLdScript(schema: Record<string, unknown>) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(schema).replace(/</g, "\\u003c"),
  };
}

export const organizationSchema: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": ["NewsMediaOrganization", "Organization"],
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  alternateName: SITE_NAME_EN,
  url: `${SITE_URL}/`,
  logo: {
    "@type": "ImageObject",
    url: SITE_LOGO_URL,
  },
  sameAs: [
    SOCIAL_LINKS.x,
    SOCIAL_LINKS.youtube,
    SOCIAL_LINKS.facebook,
    SOCIAL_LINKS.instagram,
  ],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "editorial",
    email: "news@apnorajasthan.in",
    availableLanguage: ["Hindi", "English"],
  },
};

export const websiteSchema: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: SITE_NAME,
  alternateName: SITE_NAME_EN,
  url: `${SITE_URL}/`,
  inLanguage: "hi-IN",
  publisher: {
    "@id": ORGANIZATION_ID,
  },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export function buildNewsArticleSchema(params: {
  url: string;
  title: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified?: string;
  authorName: string;
  section?: string;
  keywords?: string[];
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": params.url,
    },
    headline: params.title,
    description: params.description,
    image: [params.image],
    datePublished: params.datePublished,
    dateModified: params.dateModified || params.datePublished,
    inLanguage: "hi-IN",
    ...(params.section ? { articleSection: params.section } : {}),
    ...(params.keywords && params.keywords.length > 0 ? { keywords: params.keywords.join(", ") } : {}),
    author: {
      "@type": "Person",
      name: params.authorName || "अपनो राजस्थान टीम",
    },
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: SITE_LOGO_URL,
      },
    },
  };
}

export function buildPageHead(options: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  robots?: string;
  extraMeta?: Array<Record<string, string | undefined>>;
  schemas?: Record<string, unknown>[];
}) {
  const url = canonicalUrl(options.path);
  const image = options.image || SITE_LOGO_URL;
  const type = options.type || "website";
  const robots =
    options.robots ||
    "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const meta: Array<Record<string, string | undefined>> = [
    { title: options.title },
    { name: "description", content: options.description },
    { name: "robots", content: robots },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "hi_IN" },
    { property: "og:type", content: type },
    { property: "og:title", content: options.title },
    { property: "og:description", content: options.description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:site", content: "@apnorajdigi_2" },
    { name: "twitter:title", content: options.title },
    { name: "twitter:description", content: options.description },
    { name: "twitter:image", content: image },
    ...(options.extraMeta || []),
  ];

  return {
    meta,
    links: [canonicalLink(options.path)],
    ...(options.schemas && options.schemas.length > 0
      ? { scripts: options.schemas.map(jsonLdScript) }
      : {}),
  };
}
