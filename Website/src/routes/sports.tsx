import { createFileRoute } from "@tanstack/react-router";
import { CategoryPage } from "@/components/category-page";
import { articles } from "@/data/news";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/sports")({
  head: () =>
    buildPageHead({
      title: "खेल समाचार — अपनो राजस्थान",
      description: "क्रिकेट, फुटबॉल, हॉकी सहित हर खेल की ताज़ा हिंदी ख़बरें, स्कोर और विश्लेषण।",
      path: "/sports",
      image: articles.find((a) => a.category === "sports")?.image,
    }),
  component: () => (
    <CategoryPage category="sports" layout="scoreboard" kicker="खेल" subtitle="मैदान की हर हलचल हिंदी में।" />
  ),
});
