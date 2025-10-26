import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Trash2, Plus, Minus, ArrowLeft, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { useAuth } from "@/auth/AuthContext";

// As requested: Manually defined types
type ProductRow = {
  id: number;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  image_url?: string | null;
};

// As requested: A manual type for the joined cart item
type CartItemWithProduct = {
  id: number;
  cart_id: number; // This will be the ID from cart
  product_id: number;
  qty: number;
  unit_price: number;
  product: ProductRow; // Nested product
};

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  // --- NEW QUERY TO CHECK FOR UNPAID ORDER ---
  const { data: unpaidOrder } = useQuery({
    queryKey: ["unpaidOrder", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("order")
        .select("id, payment!inner(status)")
        .eq("user_id", user.id)
        .eq("payment.status", "pending")
        .order("placed_at", { ascending: false }) // Get most recent
        .limit(1)
        .maybeSingle(); // Get one or null
      // The result is an object with 'id' and 'payment' (which has 'status')
      return data as { id: number, payment: { status: string } } | null;
    },
    enabled: !!user,
  });

  // Use the new manual type here
  const { data: cartItems, isLoading } = useQuery<CartItemWithProduct[]>({
    queryKey: ["cart", user!.id], // CHANGED
    queryFn: async () => {
      const { data: cart } = await supabase
        .from("cart") // CHANGED
        .select("id")
        .eq("user_id", user!.id)
        .limit(1)
        .maybeSingle();

      if (!cart) return [];

      const { data, error } = await supabase
        .from("cart_item") // CHANGED
        .select("*, product(*)") // This join is correct
        .eq("cart_id", cart.id);

      if (error) throw error;

      return (data || []) as CartItemWithProduct[];
    },
    enabled: !!user,
  });

  const updateQuantity = useMutation({
    mutationFn: async ({ id, qty }: { id: number; qty: number }) => {
      if (qty <= 0) {
        await supabase.from("cart_item").delete().eq("id", id); // CHANGED
      } else {
        await supabase.from("cart_item").update({ qty }).eq("id", id); // CHANGED
      }
    },
    onSuccess: () => {
      // CHANGED: Match the new queryKey
      queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
    },
  });

  const removeItem = useMutation({
    mutationFn: async (id: number) => {
      await supabase.from("cart_item").delete().eq("id", id); // CHANGED
    },
    onSuccess: () => {
      // CHANGED: Match the new queryKey
      queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
      toast({ title: "Item removed from cart" });
    },
  });

  const total =
    cartItems?.reduce(
      (sum, item) => sum + (item.product.price || 0) * (item.qty || 0),
      0
    ) || 0;

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Continue Shopping
        </Button>

        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

        {/* --- UNPAID ORDER ALERT (MOVED FROM CHECKOUT) --- */}
        {unpaidOrder && (
          <Card className="mb-6 bg-yellow-50 border-yellow-300">
            <div className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-yellow-800 font-medium text-center sm:text-left">
                You have an unpaid order (Order #{unpaidOrder.id}).
              </p>
              <Button
                variant="default"
                className="bg-yellow-600 hover:bg-yellow-700 w-full sm:w-auto"
                onClick={() => navigate(`/buyer/orders/${unpaidOrder.id}`)}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Pay For Order
              </Button>
            </div>
          </Card>
        )}
        {/* --- END UNPAID ORDER ALERT --- */}

        {!cartItems || cartItems.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground mb-4">Your cart is empty</p>
            <Button onClick={() => navigate("/")}>Start Shopping</Button>
          </Card>
        ) : (
          <div className="space-y-4">
            {cartItems.map((item) => (
              <Card key={item.id} className="p-6">
                <div className="flex gap-4">
                  <div className="w-24 h-24 bg-muted rounded flex-shrink-0">
                    {item.product.image_url && (
                      <img
                        src={item.product.image_url}
                        alt={item.product.title}
                        className="w-full h-full object-cover rounded"
                      />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{item.product.title}</h3>
                    <p className="text-muted-foreground">
                      ${item.product.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        updateQuantity.mutate({ id: item.id, qty: item.qty - 1 })
                      }
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-12 text-center">{item.qty}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        updateQuantity.mutate({ id: item.id, qty: item.qty + 1 })
                      }
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem.mutate(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}

            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xl font-semibold">Total</span>
                <span className="text-2xl font-bold">${total.toFixed(2)}</span>
              </div>
              <Button
                className="w-full"
                size="lg"
                onClick={() => navigate("/buyer/checkout")}
              >
                Proceed to Checkout
              </Button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;