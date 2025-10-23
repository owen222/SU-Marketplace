import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/auth/AuthContext";
import { Navbar } from "@/components/Navbar";

type ProductRow = {
  id: number;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  image_url?: string | null; // optional to avoid strict type error if types are stale
};

const ProductDetail = () => {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: product, isLoading } = useQuery<ProductRow | null>({
    queryKey: ["product", productId],
    queryFn: async () => {
      // Use * until your generated TS types include all columns (esp. image_url)
      const { data, error } = await supabase
        .from("product")
        .select("*")
        .eq("id", productId)
        .single();

      if (error) throw error;
      // Narrow to our shape
      const row = data as any;
      return {
        id: row.id,
        title: row.title,
        description: row.description ?? null,
        price: Number(row.price),
        stock: Number(row.stock),
        image_url: row.image_url ?? null,
      } as ProductRow;
    },
    enabled: Number.isFinite(productId),
  });

  const handleAddToCart = async () => {
    if (!user) {
      toast({ title: "Please sign in to add items to cart", variant: "destructive" });
      navigate("/login");
      return;
    }

    // 1) find cart
    const { data: cart, error: cartErr } = await supabase
      .from("cart")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (cartErr || !cart) {
      toast({ title: "Could not find your cart", variant: "destructive" });
      return;
    }

    // 2) existing line?
    const { data: existing } = await supabase
      .from("cart_item")
      .select("id, qty, unit_price")
      .eq("cart_id", cart.id)
      .eq("product_id", productId)
      .maybeSingle();

    // 3) upsert using correct column names (qty, unit_price)
    if (existing) {
      await supabase
        .from("cart_item")
        .update({ qty: (existing.qty ?? 0) + 1 })
        .eq("id", existing.id);
    } else {
      await supabase.from("cart_item").insert({
        cart_id: cart.id,
        product_id: productId,
        qty: 1,
        unit_price: product?.price ?? 0,
      });
    }

    toast({ title: "Added to cart!" });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="container mx-auto max-w-6xl">
          <Skeleton className="h-10 w-32 mb-8" />
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="h-96 w-full" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/4" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="p-8">Product not found</div>;

  const available = product.stock; // correct field

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-6xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Products
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.title}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-muted-foreground">No image available</span>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">{product.title}</h1>
            </div>

            <div>
              <p className="text-4xl font-bold">${product.price.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground mt-2">
                {available > 10
                  ? "In stock"
                  : available > 0
                  ? `Stock: ${available}`
                  : "Out of stock"}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold mb-2">Description</h2>
              <p className="text-muted-foreground">{product.description}</p>
            </div>

            <Button size="lg" className="w-full" onClick={handleAddToCart} disabled={available === 0}>
              <ShoppingCart className="mr-2 h-5 w-5" />
              Add to Cart
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
