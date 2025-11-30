// Standalone version - works with Dashboard deployment
// Inline CORS headers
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
// Inline MongoDB client
import { MongoClient } from "npm:mongodb@6.3";
let cachedClient = null;
async function getMongoClient() {
  if (cachedClient) {
    return cachedClient;
  }
  const mongoUri = Deno.env.get('MONGODB_URI');
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }
  cachedClient = new MongoClient(mongoUri);
  await cachedClient.connect();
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
    const payload = await req.json();
    console.log(`[sync-product-to-mongo] Received ${payload.operation} for product ID: ${payload.id}`);
    const db = await getDatabase("ecommerce");
    const collection = db.collection("product_search_index");
    if (payload.operation === "DELETE") {
      const deleteResult = await collection.deleteOne({
        product_id: payload.id
      });
      console.log(`[sync-product-to-mongo] Deleted product ${payload.id} from search index`);
      return new Response(JSON.stringify({
        success: true,
        message: "Product deleted from search index",
        deletedCount: deleteResult.deletedCount
      }), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        },
        status: 200
      });
    }
    const titleWords = (payload.title || "").toLowerCase().split(/\W+/).filter((w)=>w.length > 2);
    const descWords = (payload.description || "").toLowerCase().split(/\W+/).filter((w)=>w.length > 2);
    const allWords = [
      ...titleWords,
      ...descWords
    ];
    const keywords = Array.from(new Set(allWords)).filter((word)=>word.length > 2);
    const searchText = `${payload.title} ${payload.description || ""}`.toLowerCase();
    const searchDocument = {
      product_id: payload.id,
      title: payload.title,
      description: payload.description,
      price: Number(payload.price),
      stock: Number(payload.stock),
      image_url: payload.image_url,
      keywords: keywords,
      search_text: searchText,
      categories: payload.categories || [],
      created_at: new Date(payload.created_at),
      updated_at: new Date(),
      indexed_at: new Date()
    };
    const updateResult = await collection.updateOne({
      product_id: payload.id
    }, {
      $set: searchDocument
    }, {
      upsert: true
    });
    console.log(`[sync-product-to-mongo] Synced product ${payload.id}: ${payload.title}`);
    return new Response(JSON.stringify({
      success: true,
      message: `Product ${payload.operation === "INSERT" ? "created" : "updated"} in search index`,
      product_id: payload.id,
      matched: updateResult.matchedCount,
      modified: updateResult.modifiedCount,
      upserted: updateResult.upsertedCount
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 200
    });
  } catch (error) {
    console.error("[sync-product-to-mongo] Error:", error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 500
    });
  }
});