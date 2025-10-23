import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
  image_url?: string | null;
};

const ProductDetail = () => {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useQuery<ProductRow | null>({
    // ... (queryKey and queryFn are correct, no changes here) ...
    queryKey: ["product", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product")
        .select("*")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!productId && !isNaN(productId),
  });

  // --- UPDATED useMutation ---
  const addToCartMutation = useMutation({
    mutationFn: async () => {
      // --- ADD THIS LINE FOR DEBUGGING ---
      const { data: { session } } = await supabase.auth.getSession();
      console.log("Current Supabase session:", session);
      // -------------------------------------
      if (!user) {
        toast({
          title: "Please sign in to add items to cart",
          variant: "destructive",
        });
        navigate("/login");
        throw new Error("User not logged in");
      }

      if (!product) {
        throw new Error("Product data not available");
      }

      // --- START: "Get or Create Cart" Logic ---
      let cartId: number;

      // 1) Try to find cart
      const { data: existingCart, error: cartErr } = await supabase
        .from("cart")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle(); // Use maybeSingle to get one or null

      if (cartErr) {
        throw new Error(`Error finding cart: ${cartErr.message}`);
      }

      if (existingCart) {
        // Cart exists, use its ID
        cartId = existingCart.id;
      } else {
        // 2) Cart does NOT exist, create one
        const { data: newCart, error: createCartErr } = await supabase
          .from("cart")
          .insert({ user_id: user.id }) // Create cart for the user
          .select("id") // Ask for the new ID back
          .single(); // We know this will be a single row

        if (createCartErr || !newCart) {
          throw new Error(
            `Could not create a new cart: ${createCartErr?.message || "Unknown error"}`
          );
        }
        // Use the new cart's ID
        cartId = newCart.id;
      }
      // --- END: "Get or Create Cart" Logic ---

      // Now we are GUARANTEED to have a valid cartId

      // 3) Find existing cart item
      const { data: existingItem } = await supabase
        .from("cart_item")
        .select("id, qty")
        .eq("cart_id", cartId) // Use the guaranteed cartId
        .eq("product_id", productId)
        .maybeSingle();

      // 4) Upsert (Update or Insert) cart item
      if (existingItem) {
        // Update
        const { error } = await supabase
          .from("cart_item")
          .update({ qty: (existingItem.qty ?? 0) + 1 })
          .eq("id", existingItem.id);
        if (error) throw error;
      } else {
        // Insert
        const { error } = await supabase.from("cart_item").insert({
          cart_id: cartId, // Use the guaranteed cartId
          product_id: productId,
          qty: 1,
          unit_price: product.price,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({ title: "Added to cart!" });
      queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to cart",
        description: error.message, // This will now show "Could not create a new cart" if that fails
        variant: "destructive",
      });
    },
  });
  // --- END of useMutation ---

  if (isLoading) {
    // ... (no change to loading skeleton) ...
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

  const available = product.stock;

  return (
    // ... (no change to the JSX return) ...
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

            <Button
              size="lg"
              className="w-full"
              onClick={() => addToCartMutation.mutate()}
              disabled={available === 0 || addToCartMutation.isPending}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
