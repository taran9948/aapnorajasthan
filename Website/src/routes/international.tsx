import { createFileRoute } from "@tanstack/react-router";
import { CategoryPage } from "@/components/category-page";
import { articles } from "@/data/news";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/international")({
  head: () =>
    buildPageHead({
      title: "विदेश समाचार — अपनो राजस्थान",
      description: "दुनिया भर की ताज़ा अंतरराष्ट्रीय हिंदी ख़बरें।",
      path: "/international",
      image: articles.find((a) => a.category === "international")?.image,
    }),
  component: () => (
    <CategoryPage
      category="international"
      layout="grid"
      kicker="विदेश"
      subtitle="ग्लोब के हर कोने से ताज़ा रिपोर्ट।"
    />
  ),
});
