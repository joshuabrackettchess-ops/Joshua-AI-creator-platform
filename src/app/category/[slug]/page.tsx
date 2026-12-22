import { notFound } from "next/navigation";
import { CatalogBrowser } from "@/components/catalog-browser";
import { categories, gamesInCategory, getCategory } from "@/lib/catalog";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.id }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const list = gamesInCategory(category.id);

  return (
    <section className="section">
      <p className="eyebrow">Category</p>
      <h1>{category.title}</h1>
      <p className="muted">{category.blurb}</p>
      <div style={{ marginTop: 20 }}>
        <CatalogBrowser initial={list} />
      </div>
    </section>
  );
}
