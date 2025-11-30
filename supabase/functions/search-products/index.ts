// MongoDB Product Search
import { MongoClient } from "npm:mongodb@6.3";
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};
function handleCors(req) {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders
    });
  }
}
// MongoDB client with caching (SAME as sync-product-to-mongo)
let cachedClient = null;
async function getMongoClient() {
  if (cachedClient) {
    return cachedClient;
  }
  const mongoUri = Deno.env.get('MONGODB_URI'); // SAME variable name
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }
  cachedClient = new MongoClient(mongoUri);
  await cachedClient.connect();
  console.log('[search-products] MongoDB client connected');
  return cachedClient;
}
async function getDatabase(dbName) {
  const name = dbName || Deno.env.get('MONGODB_DB_NAME') || 'myDatabase';
  const client = await getMongoClient();
  return client.db(name);
}
Deno.serve(async (req)=>{
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;
  try {
    const { searchTerm, limit = 20, skip = 0 } = await req.json();
    if (!searchTerm || searchTerm.trim() === '') {
      return new Response(JSON.stringify({
        error: 'Search term is required'
      }), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        },
        status: 400
      });
    }
    console.log(`[search-products] Searching for: "${searchTerm}"`);
    // Use SAME getDatabase pattern
    const db = await getDatabase("ecommerce");
    const collection = db.collection("product_search_index");
    console.log('[search-products] Performing text search...');
    // Perform text search
    const results = await collection.find({
      $text: {
        $search: searchTerm
      }
    }, {
      projection: {
        product_id: 1,
        title: 1,
        description: 1,
        price: 1,
        stock: 1,
        image_url: 1,
        score: {
          $meta: "textScore"
        }
      }
    }).sort({
      score: {
        $meta: "textScore"
      }
    }).skip(skip).limit(limit).toArray();
    console.log(`[search-products] Found ${results.length} results`);
    // Transform results
    const products = results.map((doc)=>({
        id: doc.product_id,
        title: doc.title,
        description: doc.description,
        price: doc.price,
        stock: doc.stock,
        image_url: doc.image_url,
        relevance_score: doc.score
      }));
    return new Response(JSON.stringify({
      products,
      count: products.length,
      searchTerm
    }), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('[search-products] Error:', error);
    return new Response(JSON.stringify({
      error: 'Search failed',
      message: error instanceof Error ? error.message : String(error)
    }), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      },
      status: 500
    });
  }
});
