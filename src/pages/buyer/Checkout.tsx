import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/auth/AuthContext";
// Import the Tables type from your schema file
import { Tables } from "@/integrations/supabase/types";

// Define the correct type for a cart item with its product
type CartItemWithProduct = Tables<"cart_item"> & {
  product: Tables<"product">;
};

const Checkout = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<"address" | "review">("address");
  // Address ID is a number, but RadioGroup value is a string
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showAddAddress, setShowAddAddress] = useState(false);

  // Corrected newAddress state to match schema (line1, line2, etc.)
  const [newAddress, setNewAddress] = useState({
    line1: "",
    line2: "",
    city: "Singapore", // Default city
    state: "Singapore", // Default state
    postal_code: "",
    label: "Home", // Add a label, or make it an input
    is_default: false,
  });

  const { user } = useAuth();

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  // --- REMOVED: unpaidOrder query is now in Cart.tsx ---

  // Query key must match the one used for invalidation
  const { data: addresses } = useQuery({
    queryKey: ["address", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("address")
        .select("*")
        .eq("user_id", user!.id);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: cartItems } = useQuery({
    queryKey: ["cart", user?.id],
    queryFn: async () => {
      const { data: cart } = await supabase
        .from("cart")
        .select("id")
        .eq("user_id", user!.id)
        .single();

      if (!cart) return [];

      const { data } = await supabase
        .from("cart_item")
        .select("*, product(*)") // Fetches cart_item and the related product
        .eq("cart_id", cart.id);

      // Ensure data is correctly typed
      return (data as CartItemWithProduct[]) || [];
    },
    enabled: !!user,
  });

  // --- ADD ADDRESS MUTATION ---
  const addAddress = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("User not logged in");
      await supabase.from("address").insert({
        user_id: user.id,
        ...newAddress,
        // Handle empty line2 as null
        line2: newAddress.line2 || null,
      });
    },
    onSuccess: () => {
      // Invalidate the correct query key
      queryClient.invalidateQueries({ queryKey: ["address", user?.id] });
      setShowAddAddress(false);
      setNewAddress({
        line1: "",
        line2: "",
        city: "Singapore",
        state: "Singapore",
        postal_code: "",
        label: "Home",
        is_default: false,
      }); // Reset form
      toast({ title: "Address added successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding address",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // --- PLACE ORDER MUTATION ---
  const placeOrder = useMutation({
    mutationFn: async () => {
      if (!selectedAddressId) throw new Error("No address selected");

      // Call the new database function
      const { data, error } = await supabase.rpc("place_full_order", {
        p_address_id: parseInt(selectedAddressId, 10),
      });

      if (error) {
        // Handle specific errors from the RPC
        if (error.message.includes("Not enough stock")) {
          toast({
            title: "Order Failed",
            description: "Not enough stock for one or more items.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error placing order",
            description: error.message,
            variant: "destructive",
          });
        }
        throw error;
      }

      // The RPC returns the new order ID
      return { id: data };
    },
    onSuccess: (order) => {
      // Invalidate cart (it's now empty)
      queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
      // Invalidate products queries if you show stock elsewhere
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: "Order placed successfully!" });
      navigate(`/buyer/orders/${order.id}`);
    },
    onError: (error: Error) => {
      // This catches errors not already handled in mutationFn
      if (!error.message.includes("Not enough stock")) {
        toast({
          title: "An unexpected error occurred",
          description: "Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  // Corrected total calculation
  const total =
    cartItems?.reduce((sum, item) => sum + item.product.price * item.qty, 0) ||
    0;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate("/buyer/cart")}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Cart
        </Button>

        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        {/* --- REMOVED: Unpaid order component was here --- */}

        {/* --- ADDRESS STEP UI --- */}
        {step === "address" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Select Delivery Address</CardTitle>
                  <Dialog
                    open={showAddAddress}
                    onOpenChange={setShowAddAddress}
                  >
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Address
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Address</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Address Line 1</Label>
                          <Input
                            value={newAddress.line1}
                            onChange={(e) =>
                              setNewAddress({
                                ...newAddress,
                                line1: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label>Address Line 2 (Optional)</Label>
                          <Input
                            value={newAddress.line2}
                            onChange={(e) =>
                              setNewAddress({
                                ...newAddress,
                                line2: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>City</Label>
                            <Input
                              value={newAddress.city}
                              onChange={(e) =>
                                setNewAddress({
                                  ...newAddress,
                                  city: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <Label>State</Label>
                            <Input
                              value={newAddress.state}
                              onChange={(e) =>
                                setNewAddress({
                                  ...newAddress,
                                  state: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Postal Code</Label>
                          <Input
                            value={newAddress.postal_code}
                            onChange={(e) =>
                              setNewAddress({
                                ...newAddress,
                                postal_code: e.target.value,
                              })
                            }
                          />
                        </div>
                        <Button
                          onClick={() => addAddress.mutate()}
                          className="w-full"
                          disabled={addAddress.isPending}
                        >
                          {addAddress.isPending
                            ? "Adding..."
                            : "Add Address"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedAddressId}
                  onValueChange={setSelectedAddressId}
                >
                  {addresses?.map((address) => (
                    <div
                      key={address.id}
                      className="flex items-center space-x-2 p-4 border rounded-lg"
                    >
                      {/* RadioGroupItem value must be a string */}
                      <RadioGroupItem
                        value={address.id.toString()}
                        id={address.id.toString()}
                      />
                      <Label
                        htmlFor={address.id.toString()}
                        className="flex-1 cursor-pointer"
                      >
                        <div>
                          <p className="font-semibold">{address.label}</p>
                          <p>{address.line1}</p>
                          {address.line2 && <p>{address.line2}</p>}
                          <p>
                            {address.city}, {address.state}{" "}
                            {address.postal_code}
                          </p>
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>

            <Button
              className="w-full"
              size="lg"
              onClick={() => setStep("review")}
              disabled={!selectedAddressId}
            >
              Continue to Review
            </Button>
          </div>
        )}

        {/* --- REVIEW STEP UI --- */}
        {step === "review" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartItems?.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {/* Corrected: item.product.title and item.qty */}
                      {item.product.title} x {item.qty}
                    </span>
                    <span>
                      ${(item.product.price * item.qty).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="border-t pt-4">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => setStep("address")}
                className="flex-1"
                disabled={placeOrder.isPending}
              >
                Back
              </Button>
              <Button
                onClick={() => placeOrder.mutate()}
                className="flex-1"
                size="lg"
                disabled={placeOrder.isPending}
              >
                {placeOrder.isPending ? "Placing Order..." : "Place Order"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Checkout;