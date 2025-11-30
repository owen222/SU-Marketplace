// MongoDB Product Search Service
// Provides client-side interface for MongoDB full-text search via Supabase Edge Functions
import { supabase } from "@/integrations/supabase/client";

/**
 * Individual product result from MongoDB search
 * Matches the structure returned by the search-products Edge Function
 */
export interface ProductSearchResult {
  id: number;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  relevance_score?: number;
}

/**
 * Complete search response wrapper
 * Includes metadata about the search operation
 */
export interface SearchResponse {
  products: ProductSearchResult[];
  count: number;
  searchTerm: string;
}

/**
 * Search products using MongoDB text search (via Edge Function)
 * Routes search queries to MongoDB Atlas for fast full-text search with relevance ranking.
 * Called by ProductGrid when performing text-only searches (no category filters).
 * Performance: 50-150ms (faster than Supabase ILIKE)
 * 
 * @param searchTerm - The search query string
 * @param limit - Maximum number of results to return (default: 20)
 * @param skip - Number of results to skip for pagination (default: 0)
 * @returns Promise resolving to SearchResponse with products sorted by relevance
 * @throws Error if Edge Function invocation fails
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
        searchTerm,    // Query string for MongoDB text index
        limit,         // Result pagination limit
        skip           // Result pagination offset
      }
    });

    if (error) {
      console.error('[productSearchService] Error:', error);
      throw error;
    }

    console.log('[productSearchService] Results:', data.count, 'products');
    return data as SearchResponse;
  } catch (error) {
    // Log and re-throw error for ProductGrid to handle fallback to Supabase
    console.error('[productSearchService] Failed to search products:', error);
    throw error;
  }
}
