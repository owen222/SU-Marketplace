// MongoDB Product Search Edge Function - Fixed Version
import { MongoClient } from "npm:mongodb@6.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { searchTerm, limit = 20, skip = 0 } = await req.json();

    // Validate search term
    if (!searchTerm || searchTerm.trim() === '') {
      return new Response(
        JSON.stringify({ error: 'Search term is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log(`[search-products] Searching for: "${searchTerm}"`);

    // FIXED: Use MONGO_URI instead of MONGODB_URI
    const MONGO_URI = Deno.env.get('MONGO_URI');
    if (!MONGO_URI) {
      throw new Error('MONGO_URI environment variable not set');
    }

    // Connect to MongoDB
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    console.log('[search-products] Connected to MongoDB');

    try {
      const db = client.db('ecommerce');
      const collection = db.collection('product_search_index');

      // Perform text search with relevance scoring
      const results = await collection
        .find(
          { $text: { $search: searchTerm } },
          { 
            projection: {
              product_id: 1,
              title: 1,
              description: 1,
              price: 1,
              stock: 1,
              image_url: 1,
              score: { $meta: "textScore" }
            }
          }
        )
        .sort({ score: { $meta: "textScore" } })
        .skip(skip)
        .limit(limit)
        .toArray();

      console.log(`[search-products] Found ${results.length} results`);

      // Transform MongoDB results to match frontend format
      const products = results.map(doc => ({
        id: doc.product_id,
        title: doc.title,
        description: doc.description,
        price: doc.price,
        stock: doc.stock,
        image_url: doc.image_url,
        relevance_score: doc.score
      }));

      return new Response(
        JSON.stringify({
          products,
          count: products.length,
          searchTerm
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } finally {
      await client.close();
      console.log('[search-products] MongoDB connection closed');
    }

  } catch (error) {
    console.error('[search-products] Error:', error);
    
    return new Response(
      JSON.stringify({
        error: 'Search failed',
        message: error instanceof Error ? error.message : String(error)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
