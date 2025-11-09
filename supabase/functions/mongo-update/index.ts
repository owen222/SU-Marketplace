import { getDatabase } from "../_shared/mongoClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { ObjectId } from "npm:mongodb@6.3";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    console.log("Update operation started");
    const { collection, query, update } = await req.json();
    
    if (!collection || !query || !update) {
      console.error("Missing collection, query, or update data");
      return new Response(
        JSON.stringify({ error: "Missing collection, query, or update data" }),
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
    
    console.log("Updating documents in collection:", collection);
    console.log("Query:", query, "Update:", update);
    
    // Use $set to update fields
    const result = await db.collection(collection).updateMany(
      query,
      { $set: update }
    );
    
    console.log("Updated", result.modifiedCount, "documents");
    
    return new Response(
      JSON.stringify({ 
        success: true,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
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
