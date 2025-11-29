import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import { Trash2, Plus, Minus, ArrowLeft, CreditCard,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import {mongoService} from "@/integrations/mongo/mongoService";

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

const initialRecommended = {
  _id: 0,
  user_id: 0,
  recommended_product_id: [],
  category_clicks: []
};

const initialRecID = {
  id: 0,
  title: "",
  price: 0,
  image_url: "",
}

type RecommendedStruct = {
  user_id: number;
  recommended_product_id: Array<number>;
  category_clicks: {number: number};
  // category_clicks: Array<Map<number, number>>;
}

type RecommendedDoc = {
  _id?: string;
  user_id: string;
  recommended_product_id: number[];
  category_clicks: Record<string, number>; // { "111": 10, "112": 21 }
};

type RecommendedDetails = {
  id: number;
  title: string;
  price: number;
  image_url: string;
}

// Placeholder recommended products
const recommendedProducts: {
  id: number;
  title: string;
  price: number;
  image_url: string;
}[] = [
  {
    id: 1,
    title: "Placeholder Product 1",
    price: 19.99,
    image_url: "https://via.placeholder.com/300x200?text=Product+1",
  },
  {
    id: 2,
    title: "Placeholder Product 2",
    price: 24.5,
    image_url: "https://via.placeholder.com/300x200?text=Product+2",
  },
  {
    id: 3,
    title: "Placeholder Product 3",
    price: 9.99,
    image_url: "https://via.placeholder.com/300x200?text=Product+3",
  },
  {
    id: 4,
    title: "Placeholder Product 4",
    price: 15.0,
    image_url: "https://via.placeholder.com/300x200?text=Product+4",
  },
  {
    id: 5,
    title: "Placeholder Product 5",
    price: 32.99,
    image_url: "https://via.placeholder.com/300x200?text=Product+5",
  },
  {
    id: 6,
    title: "Placeholder Product 6",
    price: 12.49,
    image_url: "https://via.placeholder.com/300x200?text=Product+6",
  },
];

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  // index for recommended product carousel
  const [startIndex, setStartIndex] = useState(0);
  const itemsPerPage = 4;

  //  const visibleRecommendations = Array.from({ length: itemsPerPage }, (_, idx) => {
  //   const actualIndex =
  //     recommendedProducts.length === 0
  //       ? 0
  //       : (startIndex + idx) % recommendedProducts.length;
  //   return recommendedProducts[actualIndex];
  // });

  // const handleNext = () => {
  //   if (recommendedProducts.length === 0) return;
  //   setStartIndex((prev) => (prev + itemsPerPage) % recommendedProducts.length);
  // };

  // const handlePrev = () => {
  //   if (recommendedProducts.length === 0) return;
  //   setStartIndex((prev) =>
  //     (prev - itemsPerPage + recommendedProducts.length) %
  //     recommendedProducts.length
  //   );
  // };

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);


  const {data: user_objects, 
    status: recommended_status, error: recommendError, 
    isLoading: recommendedLoading } = useQuery<RecommendedDoc[]>({
    queryKey: ["user_id", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const result = await mongoService.read("recommended_product", {user_id: user.id}, 1);
      // console.log("results:", result);
      return result ?? [];
    },
    initialData: [],
    enabled: !!user?.id,
  });
  if (recommendError) {
    console.error("Query Error: ", recommendError);
  }
  console.log("User Ids: ", user.id);
  console.log("Query Status: ", recommended_status); // <-- This will show "pending", then "success"
  console.log("User Objects: ", user_objects);

  const user_object = user_objects?.[0];
  console.log("user_object: ", user_object);

  const recommended_products_state = {
    recommended_product_ids: user_object?.recommended_product_id,
    category_clicks: user_object?.category_clicks,
  };
  const recommended_array: number[] = recommended_products_state.recommended_product_ids || [];
  console.log("Recommended IDs: ", recommended_array);
  console.log("category clicks: ", recommended_products_state.category_clicks);

  
  const {data: recommended_objects = [], isLoading: detailsLoading} = useQuery<RecommendedDetails[]>({
    queryKey: ["retrieve_recommended", recommended_array],
    queryFn: async () => {
      if (!recommended_array || recommended_array.length ===0) {
        return [];
      }

      const { data, error } = await supabase
      .from("product")
      .select("id, title, price, image_url")
      .in("id", recommended_array);
      if (error) {
      throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: recommended_array.length > 0,
    initialData: [],
  });
  console.log("recommend_details", recommended_objects);

  // const visibleRecommendations = recommended_objects && recommended_objects.length > 0 ? 
  // Array.from({ length: itemsPerPage }, (_, idx) => {
  //     const actualIndex = (startIndex + idx) % recommended_objects.length;
  //   return recommended_objects[actualIndex];
  // })
  // : [];

  const visibleRecommendations: RecommendedDetails[] =
    recommended_objects && recommended_objects.length > 0
      ? recommended_objects.length <= itemsPerPage
        // If we have 4 or fewer recommendations, just show all of them once
        ? recommended_objects
        // If more than 4, keep your carousel behaviour
        : Array.from({ length: itemsPerPage }, (_, idx) => {
            const actualIndex =
              (startIndex + idx) % recommended_objects.length;
            return recommended_objects[actualIndex];
          })
      : [];

  const handleNext = () => {
    if (recommended_objects?.length === 0) return;
    setStartIndex((prev) => (prev + itemsPerPage) % recommended_objects.length);
  };

  const handlePrev = () => {
    if (recommended_objects?.length === 0) return;
    setStartIndex((prev) =>
      (prev - itemsPerPage + recommended_objects.length) %
      recommended_objects?.length
    );
  };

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
    queryKey: ["cart", user?.id], // CHANGED
    queryFn: async () => {
      const { data: cart } = await supabase
        .from("cart") // CHANGED
        .select("id")
        .eq("user_id", user?.id)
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

  if (isLoading || recommendedLoading || detailsLoading) return <div className="p-8">Loading...</div>;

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

        {/* RECOMMENDED PRODUCTS CAROUSEL */}
        <Card className="p-4 mb-8">
          <div className="flex items-center gap-3">
            {/* Left cycle button */}
            <Button
              variant="outline"
              size="icon"
              className="hidden md:inline-flex"
              onClick={handlePrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex-1">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-0 pt-0 pb-4">
                <CardTitle className="text-lg font-bold">Recommended</CardTitle>
              </CardHeader>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {visibleRecommendations.map((product) => (
                  <Card key={product.id} className="overflow-hidden">
                    <div className="flex flex-col h-full">
                      <div className="h-32 w-full bg-muted flex items-center justify-center overflow-hidden">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <CardContent className="flex flex-col justify-between flex-1 p-3">
                        <div>
                          <h3 className="text-sm font-medium mb-1 truncate">
                            {product.title}
                          </h3>
                          <p className="text-sm font-semibold">
                            ${product.price.toFixed(2)}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3 w-full"
                          onClick={() => navigate(`/products/${product.id}`)}
                        >
                          View details
                        </Button>
                      </CardContent>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Right cycle button */}
            <Button
              variant="outline"
              size="icon"
              className="hidden md:inline-flex"
              onClick={handleNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Mobile-only navigation buttons under grid */}
          <div className="flex items-center justify-center gap-3 mt-4 md:hidden">
            <Button variant="outline" size="icon" onClick={handlePrev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
        {/* END RECOMMENDED PRODUCTS CAROUSEL */}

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