import { createFileRoute } from "@tanstack/react-router";
import { CategoryPage } from "@/components/category-page";
import { articles } from "@/data/news";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/jobs")({
  head: () =>
    buildPageHead({
      title: "सरकारी नौकरी — अपनो राजस्थान",
      description: "SSC, रेलवे, बैंक, RPSC, UPSC और राजस्थान की ताज़ा सरकारी भर्तियाँ।",
      path: "/jobs",
      image: articles.find((a) => a.category === "jobs")?.image,
    }),
  component: () => (
    <CategoryPage
      category="jobs"
      layout="grid"
      kicker="नौकरी"
      subtitle="सरकारी और प्राइवेट भर्तियों की ताज़ा ख़बरें।"
    />
  ),
});
