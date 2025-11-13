import { getDatabase } from "../_shared/mongoClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    console.log("Read operation started");
    const { collection, query = {}, limit = 100 } = await req.json();
    
    if (!collection) {
      console.error("Missing collection name");
      return new Response(
        JSON.stringify({ error: "Missing collection name" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    console.log("Connecting to database...");
    const db = await getDatabase();
    console.log("Connected! Database:", db.databaseName);
    
    console.log("Querying collection:", collection, "Query:", query);
    const results = await db.collection(collection)
      .find(query)
      .limit(limit)
      .toArray();
    console.log("Found", results.length, "documents");
    
    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("ERROR:", error.message);
    console.error("Stack:", error.stack);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: error.toString()
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
