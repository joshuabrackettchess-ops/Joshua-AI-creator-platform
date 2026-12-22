import { catalogLabel, catalogSwatch } from "@/lib/catalog";

function kind(category?: string | null, name?: string) {
  const key = `${category ?? ""} ${name ?? ""}`.toLowerCase();
  if (key.includes("lamp") || key.includes("light")) return "lamp";
  if (key.includes("sofa") || key.includes("lounge")) return "sofa";
  if (key.includes("chair") || key.includes("seat")) return "seat";
  if (key.includes("bed")) return "bed";
  if (key.includes("shelf") || key.includes("sideboard") || key.includes("stor")) return "storage";
  if (key.includes("rug") || key.includes("textile")) return "rug";
  if (key.includes("table")) return "table";
  return "piece";
}

function Glyph({ shape }: { shape: string }) {
  if (shape === "lamp") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M38 28h44l10 28H28z" fill="currentColor" opacity="0.92" />
        <path d="M58 56h4v34h-4z" fill="currentColor" />
        <path d="M42 92h36v6H42z" fill="currentColor" />
      </svg>
    );
  }
  if (shape === "sofa") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M22 52c0-14 12-24 38-24s38 10 38 24v8H22z" fill="currentColor" opacity="0.92" />
        <path d="M16 60h88v18H16z" fill="currentColor" />
        <path d="M24 78h8v14h-8zm64 0h8v14h-8z" fill="currentColor" />
      </svg>
    );
  }
  if (shape === "seat") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M28 58c0-16 10-28 32-28s32 12 32 28v10H28z" fill="currentColor" opacity="0.92" />
        <path d="M24 68h72v14H24z" fill="currentColor" />
        <path d="M30 82h8v16h-8zm52 0h8v16h-8z" fill="currentColor" />
      </svg>
    );
  }
  if (shape === "bed") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M22 46h18v28H22z" fill="currentColor" />
        <path d="M40 58h58v16H40z" fill="currentColor" opacity="0.92" />
        <path d="M28 74h8v18h-8zm56 0h8v18h-8z" fill="currentColor" />
      </svg>
    );
  }
  if (shape === "storage") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M30 24h60v72H30z" fill="none" stroke="currentColor" strokeWidth="6" />
        <path d="M30 48h60M30 72h60" stroke="currentColor" strokeWidth="6" />
      </svg>
    );
  }
  if (shape === "rug") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <rect x="22" y="34" width="76" height="52" rx="4" fill="currentColor" opacity="0.9" />
        <rect x="32" y="44" width="56" height="32" rx="2" fill="none" stroke="#fbf7f1" strokeWidth="3" />
      </svg>
    );
  }
  if (shape === "table") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M20 46h80v10H20z" fill="currentColor" />
        <path d="M30 56h8v36h-8zm52 0h8v36h-8z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <rect x="32" y="32" width="56" height="56" rx="8" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

export function ProductMark({
  category,
  name,
  imageUrl,
  compact = false,
}: {
  category?: string | null;
  name: string;
  imageUrl?: string | null;
  compact?: boolean;
}) {
  return (
    <span className={`product-swatch ${catalogSwatch(category)}${compact ? " is-compact" : ""}`}>
      {imageUrl ? (
        // Arbitrary merchant image URLs are stored as-is.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" />
      ) : (
        <Glyph shape={kind(category, name)} />
      )}
      <span>{catalogLabel(category)}</span>
    </span>
  );
}
