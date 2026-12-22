import { createFileRoute } from "@tanstack/react-router";
import { CategoryPage } from "@/components/category-page";
import { articles } from "@/data/news";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/entertainment")({
  head: () =>
    buildPageHead({
      title: "मनोरंजन समाचार — अपनो राजस्थान",
      description: "बॉलीवुड, OTT, टीवी और साउथ सिनेमा की ताज़ा ख़बरें, रिव्यू और अपडेट।",
      path: "/entertainment",
      image: articles.find((a) => a.category === "entertainment")?.image,
    }),
  component: () => (
    <CategoryPage category="entertainment" layout="posters" kicker="मनोरंजन" subtitle="सिनेमा से सेलिब्रिटी तक — सब कुछ यहाँ।" />
  ),
});
