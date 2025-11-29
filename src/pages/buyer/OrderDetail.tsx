import { useParams, useNavigate } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { mongoService } from "@/integrations/mongo/mongoService";

// --- DEFINE FULL TYPES ---
type OrderItemWithProduct = Tables<"order_item"> & {
  product: Tables<"product">;
};

type OrderWithDetails = Tables<"order"> & {
  address: Tables<"address">;
};

const OrderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("order")
        .select("*, address!inner(*)")
        .eq("id", Number(id!))
        .single();
      return data as OrderWithDetails;
    },
    enabled: !!id,
  });

  const { data: orderItems } = useQuery({
    queryKey: ["order-items", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("order_item")
        .select("*, product!inner(*)")
        .eq("order_id", Number(id!));
      return data as OrderItemWithProduct[];
    },
    enabled: !!id,
  });

  // --- FETCH SHIPMENT FROM MONGO (LATEST EVENT) ---
  const { data: shipment } = useQuery({
    queryKey: ["shipment-mongo", id],
    queryFn: async () => {
      if (!id) return null;

    // read all shipments for this order (limit set reasonably)
    const results = await mongoService.read("shipments", { order_id: Number(id) }, 500);

    if (!results || results.length === 0) return null;

    // pick the latest by updated_at
    results.sort(
      (a: any, b: any) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );

      return results[0]; // return newest shipment
    },
    enabled: !!id,
  });

  // [!code --]
  // --- REMOVED SHIPMENT QUERY ---
  /*
  const { data: shipment } = useQuery({
    queryKey: ["shipment", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("shipment")
        .select("*")
        .eq("order_id", Number(id))
        .maybeSingle();
      return data;
    },
    enabled: !!id,
  });
  */
  // [!code --]

  // --- QUERY TO GET PAYMENT STATUS ---
  const { data: payment } = useQuery({
    queryKey: ["payment", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("payment")
        .select("*")
        .eq("order_id", Number(id!))
        .single();
      return data;
    },
    enabled: !!id,
  });

  // --- MUTATION TO UPDATE PAYMENT ---
  const updatePayment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("payment")
        .update({
          status: "paid",
          paid_at: new Date().toISOString(),
        })
        .eq("order_id", Number(id!));

      if (error) throw error;
    },
    // [!code focus:6]
    onSuccess: async () => {
      // Create Shipment in MongoDB
      await mongoService.create("shipments", {
        order_id: Number(id),
        status: "Pending",
        carrier: null,
        tracking_no: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      // Feedback
      toast({ title: "Payment Successful!" });

      // Invalidate queries in case user navigates back
      queryClient.invalidateQueries({ queryKey: ["payment", id] });
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["shipment-mongo", id] });

      // Navigate to home page
      navigate("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!order) return <div className="p-8">Order not found</div>;

  // --- CALCULATE TOTAL FROM FETCHED ITEMS ---
  const totalAmount =
    orderItems?.reduce(
      (sum, item) => sum + item.unit_price * item.qty,
      0,
    ) || 0;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate("/buyer/orders")}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Orders
        </Button>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Order #{order.id}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Placed on {new Date(order.placed_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge
                    variant={
                      payment?.status === "paid" ? "default" : "secondary"
                    }
                  >
                    Payment: {payment?.status}
                  </Badge>
                  {/* --- PAY NOW BUTTON --- */}
                  {payment && payment.status === "pending" && (
                    <Button
                      onClick={() => updatePayment.mutate()}
                      disabled={updatePayment.isPending}
                    >
                      {updatePayment.isPending ? "Processing..." : "Pay Now"}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderItems?.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center"
                >
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-muted rounded">
                      {item.product.image_url && (
                        <img
                          src={item.product.image_url}
                          alt={item.product.title}
                          className="w-full h-full object-cover rounded"
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{item.product.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Quantity: {item.qty}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold">
                    ${(item.unit_price * item.qty).toFixed(2)}
                  </p>
                </div>
              ))}
              <div className="border-t pt-4">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Address</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{order.address.line1}</p>
              {order.address.line2 && <p>{order.address.line2}</p>}
              <p>
                {order.address.city}, {order.address.state}{" "}
                {order.address.postal_code}
              </p>
            </CardContent>
          </Card>

          {/* [!code --] */}
          {/* --- REMOVED SHIPMENT CARD --- */}
          {/*
          {shipment && (
            <Card>
              <CardHeader>
                <CardTitle>Shipment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                ...
              </CardContent>
            </Card>
          )}
          */}
          {/* [!code --] */}
          {shipment && (
            <Card>
              <CardHeader>
                <CardTitle>Shipment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p><strong>Status:</strong> {shipment.status}</p>
                <p><strong>Carrier:</strong> {shipment.carrier || "Not assigned"}</p>
                <p><strong>Tracking No:</strong> {shipment.tracking_no || "Not available"}</p>
                <p className="text-sm text-muted-foreground">
                  Last Updated: {new Date(shipment.updated_at).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;