import { createFileRoute } from "@tanstack/react-router";
import { API_BASE_URL } from "@/lib/api";
import { SITE_URL } from "@/lib/seo";

const STATIC_ROUTES: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: "/", changefreq: "hourly", priority: "1.0" },
  { path: "/politics", changefreq: "hourly", priority: "0.9" },
  { path: "/rajasthan", changefreq: "hourly", priority: "0.9" },
  { path: "/national", changefreq: "hourly", priority: "0.9" },
  { path: "/international", changefreq: "hourly", priority: "0.9" },
  { path: "/sports", changefreq: "hourly", priority: "0.9" },
  { path: "/entertainment", changefreq: "hourly", priority: "0.9" },
  { path: "/technology", changefreq: "hourly", priority: "0.9" },
  { path: "/jobs", changefreq: "hourly", priority: "0.9" },
  { path: "/videos", changefreq: "daily", priority: "0.8" },
  { path: "/live-tv", changefreq: "daily", priority: "0.8" },
  { path: "/about", changefreq: "monthly", priority: "0.5" },
  { path: "/contact", changefreq: "monthly", priority: "0.5" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDate(value?: string): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls: Array<{ loc: string; lastmod?: string; changefreq: string; priority: string }> =
          STATIC_ROUTES.map((route) => ({
            loc: `${SITE_URL}${route.path}`,
            changefreq: route.changefreq,
            priority: route.priority,
          }));

        try {
          const response = await fetch(`${API_BASE_URL}/api/news/all`, {
            signal: AbortSignal.timeout(4500),
          });
          if (response.ok) {
            const articles = (await response.json()) as Array<{
              id?: number | string;
              urlSlug?: string;
              createdAt?: string;
              updatedAt?: string;
              status?: string;
            }>;
            if (Array.isArray(articles)) {
              const seen = new Set<string>();
              for (const article of articles) {
                if (article.status && article.status !== "Published") continue;
                const slug = article.urlSlug?.trim() || (article.id != null ? String(article.id) : "");
                if (!slug) continue;
                const loc = `${SITE_URL}/article/${encodeURIComponent(slug)}`;
                if (seen.has(loc)) continue;
                seen.add(loc);
                urls.push({
                  loc,
                  lastmod: toIsoDate(article.updatedAt || article.createdAt),
                  changefreq: "weekly",
                  priority: "0.8",
                });
              }
            }
          }
        } catch {
          // Serve static routes even if backend API is temporarily unreachable
        }

        const xmlBody = urls
          .map((entry) => {
            const lastmodTag = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
            return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmodTag}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
          })
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;

        return new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=300",
          },
        });
      },
    },
  },
});
