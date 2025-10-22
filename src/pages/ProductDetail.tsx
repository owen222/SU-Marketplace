import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/auth/AuthContext";
import { Navbar } from "@/components/Navbar";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product")
        .select("*") // Removed ", category(name)"
        .eq("id",  Number(id))
        .single();
      if (error) throw error;
      return data;
    },
  });

  const handleAddToCart = async () => {
    if (!user) {
      toast({ title: "Please sign in to add items to cart", variant: "destructive" });
      navigate("/login");
      return;
    }

    // FIX 1: Add this check.
    // Ensure product data is loaded before trying to access product.price
    if (!product) {
      toast({ title: "Product data not loaded", variant: "destructive" });
      return;
    }

    // FIX 2: Use .maybeSingle() to prevent the 406 error
    let { data: cart } = await supabase
      .from("cart")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    // FIX 3: If no cart exists, create one
    if (!cart) {
      const { data: newCart, error: newCartError } = await supabase
        .from("cart")
        .insert({ user_id: user.id })
        .select("id")
        .single(); // .single() is safe here because we just created it

      if (newCartError) {
        toast({ title: "Error creating cart", variant: "destructive" });
        return;
      }
      cart = newCart; // Assign the newly created cart
    }

    // The rest of your logic can now safely use cart.id
    const { data: existing } = await supabase
      .from("cart_item")
      .select("*")
      .eq("cart_id", cart.id)
      .eq("product_id", Number(id))
      .maybeSingle();

    if (existing) {
      await supabase
        .from("cart_item")
        .update({ qty: existing.qty + 1 })
        .eq("id", existing.id);
    } else {
      await supabase.from("cart_item").insert({
        cart_id: cart.id,
        product_id: Number(id),
        qty: 1,
        unit_price: product.price, // This is now safe because of FIX 1
      });
    }

    queryClient.invalidateQueries({ queryKey: ["cart"] });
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

  if (!product) return <div>Product not found</div>;

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-6xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Products
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-muted rounded-lg flex items-center justify-center">
            {product.image_url ? (
              <img src={product.image_url} alt={product.title} className="object-cover w-full h-full rounded-lg" />
            ) : (
              <span className="text-muted-foreground">No image available</span>
            )}
          </div>

          <div className="space-y-6">
            <div>
              {/* FIXED: Changed product.name to product.title */}
              <h1 className="text-3xl font-bold mb-2">{product.title}</h1>
              {/* REMOVED: product.categories?.name, as it's not in your schema */}
            </div>

            <div>
              <p className="text-4xl font-bold">${product.price}</p>
              <p className="text-sm text-muted-foreground mt-2">
                {/* FIXED: Changed product.stock_quantity to product.stock */}
                {product.stock > 0
                  ? `${product.stock} available`
                  : "Out of stock"}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold mb-2">Description</h2>
              <p className="text-muted-foreground">{product.description}</p>
            </div>

            {user?.role !== "admin" && (
              <Button
                size="lg"
                className="w-full"
                onClick={handleAddToCart}
                // FIXED: Changed product.stock_quantity to product.stock
                disabled={product.stock === 0}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;