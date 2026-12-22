import { createFileRoute } from "@tanstack/react-router";
import { CategoryPage } from "@/components/category-page";
import { articles } from "@/data/news";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/national")({
  head: () =>
    buildPageHead({
      title: "राष्ट्रीय समाचार — अपनो राजस्थान",
      description: "भारत भर की ताज़ा हिंदी ख़बरें। देश की हर बड़ी ख़बर पर सबसे पहले।",
      path: "/national",
      image: articles.find((a) => a.category === "national")?.image,
    }),
  component: () => (
    <CategoryPage category="national" layout="grid" kicker="राष्ट्रीय" subtitle="भारत के कोने-कोने से ताज़ा अपडेट।" />
  ),
});
