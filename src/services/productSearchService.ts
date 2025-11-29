// MongoDB Product Search Service
import { supabase } from "@/integrations/supabase/client";

export interface ProductSearchResult {
  id: number;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  relevance_score?: number;
}

export interface SearchResponse {
  products: ProductSearchResult[];
  count: number;
  searchTerm: string;
}

/**
 * Search products using MongoDB text search (via Edge Function)
 * @param searchTerm - The search query
 * @param limit - Maximum number of results to return
 * @param skip - Number of results to skip (for pagination)
 * @returns Search results with relevance scores
 */
export async function searchProducts(
  searchTerm: string,
  limit: number = 20,
  skip: number = 0
): Promise<SearchResponse> {
  try {
    console.log('[productSearchService] Searching for:', searchTerm);

    const { data, error } = await supabase.functions.invoke('search-products', {
      body: {
        searchTerm,
        limit,
        skip
      }
    });

    if (error) {
      console.error('[productSearchService] Error:', error);
      throw error;
    }

    console.log('[productSearchService] Results:', data.count, 'products');
    return data as SearchResponse;
  } catch (error) {
    console.error('[productSearchService] Failed to search products:', error);
    throw error;
  }
}
