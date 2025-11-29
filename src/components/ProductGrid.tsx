// src/components/ProductGrid.tsx
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard, ProductCardModel } from "@/components/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { SortOption } from "@/components/SortDropdown";
import { DidYouMeanSuggestions } from "@/components/DidYouMeanSuggestions";
import { searchProducts } from "@/services/productSearchService";

interface ProductGridProps {
  searchQuery?: string;
  categoryId?: string | number;
  sort?: SortOption;
  onSearchChange?: (q: string) => void; // ← NEW
}

export const ProductGrid = ({
  searchQuery = "",
  categoryId,
  sort = "newest",
  onSearchChange,
}: ProductGridProps) => {
  const { data: products, isLoading, error } = useQuery<ProductCardModel[]>({
    queryKey: ["products", searchQuery, categoryId, sort],
    queryFn: async () => {
      // let q = supabase.from("product").select("*, product_category(category_id)") as any;

      // const qstr = (searchQuery || "").trim();
      // if (qstr) q = q.or(`title.ilike.%${qstr}%,description.ilike.%${qstr}%`);

      // if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
      //   const value =
      //     typeof categoryId === "number" ? categoryId : Number.isNaN(Number(categoryId)) ? categoryId : Number(categoryId);
      //   q = q.eq("category_id", value);
      // }

      // switch (sort) {
      //   case "price_asc": q = q.order("price", { ascending: true }).order("created_at", { ascending: false }); break;
      //   case "price_desc": q = q.order("price", { ascending: false }).order("created_at", { ascending: false }); break;
      //   case "title_asc": q = q.order("title", { ascending: true }); break;
      //   case "title_desc": q = q.order("title", { ascending: false }); break;
      //   case "stock_desc": q = q.order("stock", { ascending: false }).order("created_at", { ascending: false }); break;
      //   case "newest":
      //   default: q = q.order("created_at", { ascending: false }); break;
      // }

      const qstr = (searchQuery || "").trim();

      // ==========================================
      // ENHANCED: Use MongoDB for text-only search
      // ==========================================
      if (qstr && !categoryId) {
        console.log('[ProductGrid] Using MongoDB search for:', qstr);
        
        try {
          const mongoResults = await searchProducts(qstr, 50);
          let products = mongoResults.products;
          
          // Apply sorting to MongoDB results
          switch (sort) {
            case "price_asc":
              products.sort((a, b) => a.price - b.price);
              break;
            case "price_desc":
              products.sort((a, b) => b.price - a.price);
              break;
            case "title_asc":
              products.sort((a, b) => a.title.localeCompare(b.title));
              break;
            case "title_desc":
              products.sort((a, b) => b.title.localeCompare(a.title));
              break;
            case "stock_desc":
              products.sort((a, b) => b.stock - a.stock);
              break;
            case "newest":
            default:
              // MongoDB returns by relevance by default
              break;
          }
          
          console.log('[ProductGrid] MongoDB search returned:', products.length, 'products');
          return products;
        } catch (mongoError) {
          console.error('[ProductGrid] MongoDB search failed, falling back to Supabase:', mongoError);
          // Fall through to Supabase search if MongoDB fails
        }
      }

      // ==========================================
      // FALLBACK: Supabase for everything else
      // ==========================================
      console.log('[ProductGrid] Using Supabase search');
      
      // let q = supabase.from("product").select("*") as any;
      let q = supabase.from("product").select("*, product_category(category_id)") as any;

      // Search query
      if (qstr) {
        q = q.or(`title.ilike.%${qstr}%,description.ilike.%${qstr}%`);
      }

      // Category filter
      if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
        const value =
          typeof categoryId === "number"
            ? categoryId
            : Number.isNaN(Number(categoryId))
            ? categoryId
            : Number(categoryId);
        q = q.eq("category_id", value);
      }

      // Sorting
      switch (sort) {
        case "price_asc":
          q = q.order("price", { ascending: true }).order("created_at", { ascending: false });
          break;
        case "price_desc":
          q = q.order("price", { ascending: false }).order("created_at", { ascending: false });
          break;
        case "title_asc":
          q = q.order("title", { ascending: true });
          break;
        case "title_desc":
          q = q.order("title", { ascending: false });
          break;
        case "stock_desc":
          q = q.order("stock", { ascending: false }).order("created_at", { ascending: false });
          break;
        case "newest":
        default:
          q = q.order("created_at", { ascending: false });
          break;
      }

      const { data, error } = await q;
      if (error) throw error;

      return (data ?? []).map((row: any) => ({
        id: row.id,
        title: row.title,
        description: row.description ?? null,
        price: Number(row.price),
        stock: Number(row.stock ?? 0),
        image_url: row.image_url ?? null,
        category_id: row.product_category?.[0]?.category_id, // Extract first category
      })) as ProductCardModel[];
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <div className="rounded-2xl border p-4" key={i}>
            <Skeleton className="h-48 w-full mb-4" />
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-6 w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (error) return <div className="text-red-500">Failed to load products.</div>;

  if (!products || products.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-muted-foreground mb-2">No products found.</p>
        <DidYouMeanSuggestions
          query={searchQuery || ""}
          onPick={(v) => onSearchChange?.(v)}
          className="justify-center"
        />
      </div>
    );
  }

  return (
    <>
      {/* optional: show suggestions even when results exist */}
      {/* <DidYouMeanSuggestions query={searchQuery || ""} onPick={(v) => onSearchChange?.(v)} /> */}

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
};


