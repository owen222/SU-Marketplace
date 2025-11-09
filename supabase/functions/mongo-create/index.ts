import { getDatabase } from "../_shared/mongoClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    console.log("Create operation started");
    const { collection, data } = await req.json();
    
    if (!collection || !data) {
      console.error("Missing collection or data");
      return new Response(
        JSON.stringify({ error: "Missing collection or data" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    console.log("Connecting to database...");
    const db = await getDatabase();
    console.log("Connected! Database:", db.databaseName);
    
    console.log("Inserting document into collection:", collection);
    const result = await db.collection(collection).insertOne(data);
    console.log("Document inserted, ID:", result.insertedId);
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        insertedId: result.insertedId 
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
