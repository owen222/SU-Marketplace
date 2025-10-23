// src/components/SortDropdown.tsx
import React from "react";

export type SortOption =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "title_asc"
  | "title_desc"
  | "stock_desc";

const labels: Record<SortOption, string> = {
  newest: "Newest",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  title_asc: "Title: A → Z",
  title_desc: "Title: Z → A",
  stock_desc: "Stock: High to Low",
};

export function SortDropdown({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (v: SortOption) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Sort by</span>
      <select
        className="rounded-md border px-3 py-2 text-sm bg-background"
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
        aria-label="Sort products"
      >
        {Object.entries(labels).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
