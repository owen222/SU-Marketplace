import { getDatabase } from "../_shared/mongoClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { ObjectId } from "npm:mongodb@6.3";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    console.log("Delete operation started");
    const { collection, query } = await req.json();
    
    if (!collection || !query) {
      console.error("Missing collection or query");
      return new Response(
        JSON.stringify({ error: "Missing collection or query" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    // Convert _id string to ObjectId if present
    if (query._id && typeof query._id === 'string') {
      query._id = new ObjectId(query._id);
    }
    
    console.log("Connecting to database...");
    const db = await getDatabase();
    console.log("Connected! Database:", db.databaseName);
    
    console.log("Deleting documents from collection:", collection);
    console.log("Query:", query);
    
    const result = await db.collection(collection).deleteMany(query);
    console.log("Deleted", result.deletedCount, "documents");
    
    return new Response(
      JSON.stringify({ 
        success: true,
        deletedCount: result.deletedCount
      }),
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
