import { Outlet, Link, createRootRoute, HeadContent, Scripts, useRouterState } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import {
  SITE_LOGO_URL,
  SITE_NAME,
  jsonLdScript,
  organizationSchema,
  websiteSchema,
} from "@/lib/seo";

const GTM_ID = "GTM-NRZBP4G2";
const GTM_HEAD_SCRIPT = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-8xl font-extrabold text-primary">404</h1>
        <h2 className="mt-4 text-2xl font-bold text-foreground">पेज नहीं मिला</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          आप जिस पेज की तलाश कर रहे हैं वह मौजूद नहीं है या हटा दिया गया है।
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            होम पर जाएँ
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-semibold hover:bg-muted"
          >
            संपर्क करें
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "google-site-verification",
        content: "fMZN7CQNF18ez2Q7w6PYLgoM2QwgLpqsi1ahahrcT5g",
      },
      { title: "अपनो राजस्थान — हिंदी न्यूज़ | राजस्थान, देश, दुनिया" },
      {
        name: "description",
        content:
          "Aapno Rajasthan News पर पढ़ें राजस्थान की ताज़ा खबरें, राजनीति, देश-दुनिया, शिक्षा, सरकारी नौकरी, योजनाएं, खेल, मनोरंजन और मौसम की हर अपडेट।",
      },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { name: "author", content: "Apno Rajasthan" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "hi_IN" },
      { property: "og:title", content: "अपनो राजस्थान — हिंदी न्यूज़" },
      {
        property: "og:description",
        content:
          "Aapno Rajasthan News पर पढ़ें राजस्थान की ताज़ा खबरें, राजनीति, देश-दुनिया, शिक्षा, सरकारी नौकरी, योजनाएं, खेल, मनोरंजन और मौसम की हर अपडेट।",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SITE_LOGO_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@apnorajdigi_2" },
      { name: "twitter:title", content: "अपनो राजस्थान — हिंदी न्यूज़" },
      {
        name: "twitter:description",
        content:
          "Aapno Rajasthan News पर पढ़ें राजस्थान की ताज़ा खबरें, राजनीति, देश-दुनिया, शिक्षा, सरकारी नौकरी, योजनाएं, खेल, मनोरंजन और मौसम की हर अपडेट।",
      },
      { name: "twitter:image", content: SITE_LOGO_URL },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/aapno-rajasthan-favicon.png" },
      { rel: "apple-touch-icon", href: "/aapno-rajasthan-favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800&display=swap",
      },
    ],
    scripts: [
      { children: GTM_HEAD_SCRIPT },
      jsonLdScript(organizationSchema),
      jsonLdScript(websiteSchema),
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi">
      <head>
        <HeadContent />
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Login/signup get a minimal chrome experience
  const minimal = pathname === "/login" || pathname === "/signup";

  if (minimal) {
    return (
      <div className="min-h-screen bg-surface">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
