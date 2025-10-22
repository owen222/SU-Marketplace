import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Trash2, Plus, Minus, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { useAuth } from "@/auth/AuthContext";

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  const { data: cartItems, isLoading } = useQuery({
    queryKey: ["cart", user!.id],
    queryFn: async () => {
      const { data: cart } = await supabase
        .from("cart")
        .select("id")
        .eq("user_id", user!.id)
        .single();

      if (!cart) return [];

      const { data } = await supabase
        .from("cart_item")
        .select("*, product(*)")
        .eq("cart_id", cart.id);

      return data || [];
    },
    enabled: !!user,
  });

  const updateQuantity = useMutation({
    // FIXED: Expect 'id: number' and 'qty: number' to match your schema
    mutationFn: async ({ id, qty }: { id: number; qty: number }) => {
      // FIXED: Your schema has 'qty > 0', so deleting at 0 is correct
      if (qty <= 0) {
        await supabase.from("cart_item").delete().eq("id", id);
      } else {
        // FIXED: Use the 'qty' variable, which matches your schema
        await supabase.from("cart_item").update({ qty }).eq("id", id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const removeItem = useMutation({
    // FIXED: Expect 'id: number'
    mutationFn: async (id: number) => {
      // FIXED: 'id' is already a number, no need for Number(id)
      await supabase.from("cart_item").delete().eq("id", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast({ title: "Item removed from cart" });
    },
  });

  // This total calculation was already correct and uses 'item.qty'
  const total =
    cartItems?.reduce((sum, item) => sum + item.product.price * item.qty, 0) ||
    0;

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Continue Shopping
        </Button>

        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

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
                      ${item.product.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      // FIXED: This call now matches the mutation definition
                      onClick={() =>
                        updateQuantity.mutate({ id: item.id, qty: item.qty - 1 })
                      }
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    {/* This was correct */}
                    <span className="w-12 text-center">{item.qty}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      // FIXED: Pass 'qty' to match the mutation, not 'quantity'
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
                    // FIXED: This call now matches the mutation definition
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