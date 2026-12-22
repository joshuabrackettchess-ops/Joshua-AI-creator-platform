export function catalogSwatch(category?: string | null) {
  const key = (category ?? "").toLowerCase();
  if (key.includes("table")) return "swatch-tables";
  if (key.includes("seat")) return "swatch-seating";
  if (key.includes("stor")) return "swatch-storage";
  if (key.includes("light")) return "swatch-lighting";
  if (key.includes("bed")) return "swatch-bedroom";
  if (key.includes("textile") || key.includes("rug")) return "swatch-textiles";
  return "swatch-default";
}

export function catalogLabel(category?: string | null) {
  const value = category?.trim();
  return value ? value : "Catalog";
}
