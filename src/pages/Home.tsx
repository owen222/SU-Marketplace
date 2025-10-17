import { useState } from "react";
import { ProductGrid } from "@/components/ProductGrid";
import { Navbar } from "@/components/Navbar";

const Home = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-background">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        showSearch
      />
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <ProductGrid searchQuery={searchQuery} />
      </main>
    </div>
  );
};

export default Home;
