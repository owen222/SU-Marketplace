import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
Deno.serve(async (req)=>{
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*'
  };
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders
    });
  }
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabase = createClient(url, key);
    const { data, error } = await supabase.from("product").select("*").order("id");
    if (error) throw error;
    if (!data) throw new Error("No products");
    let ok = 0, fail = 0;
    for (const p of data){
      try {
        const r = await fetch(`${url}/functions/v1/sync-product-to-mongo`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${key}`
          },
          body: JSON.stringify({
            id: p.id,
            title: p.title,
            description: p.description,
            price: p.price,
            stock: p.stock,
            image_url: p.image_url,
            created_at: p.created_at,
            operation: "INSERT"
          })
        });
        if (r.ok) ok++;
        else fail++;
        await new Promise((r)=>setTimeout(r, 30));
      } catch  {
        fail++;
      }
    }
    return new Response(JSON.stringify({
      success: true,
      total: data.length,
      synced: ok,
      failed: fail
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  } catch (e) {
    return new Response(JSON.stringify({
      success: false,
      error: String(e)
    }), {
      headers: {
        "Content-Type": "application/json"
      },
      status: 500
    });
  }
});