import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { articles } from "@/data/news";
import { ArticleCard, ArticleListItem, AdSlot, PageHero } from "@/components/news-ui";
import { Loader2 } from "lucide-react";

import { API_BASE_URL } from "@/lib/api";
import { buildPageHead } from "@/lib/seo";

function formatPoliticsNews(data: unknown) {
  if (!Array.isArray(data)) return [];
  return data
    .map((n: any) => ({
      slug: n.urlSlug && n.urlSlug.trim() !== "" ? n.urlSlug : n.id.toString(),
      title: n.title,
      excerpt: n.content ? n.content.replace(/<[^>]+>/g, "").substring(0, 120) + "..." : "",
      image: n.imageUrl || "https://picsum.photos/800/400",
      category: n.category ? n.category.trim().toLowerCase() : "",
      authorSlug: n.author || "admin",
      publishedAt: n.createdAt || new Date().toISOString(),
      tags: [n.category || "News"],
    }))
    .filter(
      (n) =>
        n.category === "politics" ||
        n.category === "rajniti" ||
        n.category === "राजनीति",
    );
}

export const Route = createFileRoute("/politics")({
  loader: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/news/all`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return { initialList: [] as any[], firstImage: null as string | null };
      const data = await res.json();
      const initialList = formatPoliticsNews(data);
      return {
        initialList,
        firstImage: initialList[0]?.image || null,
      };
    } catch {
      return { initialList: [] as any[], firstImage: null as string | null };
    }
  },
  head: ({ loaderData }) =>
    buildPageHead({
      title: "राजनीति समाचार — अपनो राजस्थान",
      description: "देश और राज्य की राजनीति की हर ताज़ा हिंदी ख़बर।",
      path: "/politics",
      image: loaderData?.firstImage || articles.find((a) => a.category === "politics")?.image,
    }),
  component: PoliticsPage,
});

function PoliticsPage() {
  const { initialList } = Route.useLoaderData();
  const [list, setList] = useState<any[]>(initialList);
  const [loading, setLoading] = useState(initialList.length === 0);

  useEffect(() => {
    if (initialList.length > 0) return;
    setLoading(true);
    fetch(`${API_BASE_URL}/api/news/all`)
      .then((res) => res.json())
      .then((data) => {
        setList(formatPoliticsNews(data));
      })
      .catch((err) => {
        console.error("Fetch fail:", err);
        setList([]);
      })
      .finally(() => setLoading(false));
  }, [initialList.length]);

  if (loading) {
    return (
      <div className="bg-surface min-h-[60vh]">
        <PageHero kicker="राजनीति" title="राजनीति" subtitle="संसद से सड़क तक — हर सियासी हलचल पर पैनी नज़र।" />
        <div className="min-h-[30vh] flex items-center justify-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="bg-surface min-h-[60vh]">
        <PageHero kicker="राजनीति" title="राजनीति" subtitle="संसद से सड़क तक — हर सियासी हलचल पर पैनी नज़र।" />
        <div className="container mx-auto px-4 py-16 text-center">
          <p className="text-xl text-muted-foreground font-semibold">इस केटेगरी में अभी कोई खबर नहीं है।</p>
        </div>
      </div>
    );
  }

  const lead = list[0];
  const restLeft = list.slice(1, 6);
  const relatedTop = list.slice(0, 5);
  const belowAd = list.slice(6, 12);

  return (
    <div className="bg-surface pb-12">
      <PageHero kicker="राजनीति" title="राजनीति" subtitle="संसद से सड़क तक — हर सियासी हलचल पर पैनी नज़र।" />

      <div className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COLUMN: Main Content */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="sr-only">मुख्य राजनीतिक ख़बरें</h2>
          <ArticleCard a={lead} size="lg" />

          {restLeft.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-2 flex flex-col gap-2 mt-4 shadow-sm">
              {restLeft.map((a) => <ArticleListItem key={a.slug} a={a} />)}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sidebar */}
        <aside className="space-y-6">

          <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
              <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              <h2 className="font-bold text-lg">संबंधित ख़बरें</h2>
            </div>
            <ul className="divide-y divide-border">
              {relatedTop.map((a, i) => (
                <li key={`rel-${a.slug}`} className="p-4 hover:bg-muted/40 flex gap-4 items-start transition-colors">
                  <span className="text-2xl font-bold text-destructive/80 leading-none">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <Link to="/article/$slug" params={{ slug: a.slug }} className="text-sm font-semibold line-clamp-2 hover:text-primary">
                      {a.title}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <AdSlot height="h-64" />

          {belowAd.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-3 flex flex-col gap-3 shadow-sm">
              <div className="bg-primary text-primary-foreground px-3 py-2 font-bold text-md rounded">
                <h2>और ख़बरें</h2>
              </div>
              {belowAd.map((a) => (
                <ArticleListItem key={`sidebox-${a.slug}`} a={a} />
              ))}
            </div>
          )}

        </aside>
      </div>
    </div>
  );
}
