import { CatalogBrowser } from "@/components/catalog-browser";

export default function CatalogPage() {
  return (
    <section className="section">
      <p className="eyebrow">Catalog</p>
      <h1>Every lantern on the shelf</h1>
      <p className="muted">Filter by tag, sort the shelf, and open a game.</p>
      <div style={{ marginTop: 20 }}>
        <CatalogBrowser />
      </div>
    </section>
  );
}
