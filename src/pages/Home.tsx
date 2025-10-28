// src/pages/Home.tsx
import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { ProductGrid } from "@/components/ProductGrid";
import { SortDropdown, SortOption } from "@/components/SortDropdown";

export default function Home() {
  // If you already have searchQuery coming from Navbar, keep that.
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  return (
    <div className="min-h-screen bg-background">
      {/* If your Navbar emits search, pass setSearchQuery down or via context */}
      <Navbar onSearch={(q: string) => setSearchQuery(q)} value={searchQuery} />

      <div className="container mx-auto px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">SU Marketplace</h1>
          <SortDropdown value={sort} onChange={setSort} />
        </div>

        <ProductGrid searchQuery={searchQuery} sort={sort} onSearchChange={setSearchQuery} />
      </div>
    </div>
  );
}

