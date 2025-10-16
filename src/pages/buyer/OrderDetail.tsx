import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("order")
        .select("*, address(*)")
        .eq("id", id)
        .single();
      return data;
    },
  });

  const { data: orderItems } = useQuery({
    queryKey: ["order-items", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("order_item")
        .select("*, products(*)")
        .eq("order_id", id);
      return data || [];
    },
  });

  const { data: shipment } = useQuery({
    queryKey: ["shipment", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("shipment")
        .select("*")
        .eq("order_id", id)
        .maybeSingle();
      return data;
    },
  });

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!order) return <div className="p-8">Order not found</div>;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button variant="ghost" onClick={() => navigate("/buyer/orders")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Orders
        </Button>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Order #{order.id.slice(0, 8)}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Placed on {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={order.status === "delivered" ? "default" : "secondary"}>
                  {order.status}
                </Badge>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderItems?.map((item) => (
                <div key={item.id} className="flex justify-between items-center">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-muted rounded">
                      {item.products.image_url && (
                        <img src={item.products.image_url} alt={item.products.name} className="w-full h-full object-cover rounded" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{item.products.name}</p>
                      <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                    </div>
                  </div>
                  <p className="font-bold">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              ))}
              <div className="border-t pt-4">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>${order.total_amount}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Address</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{order.addresses.address_line1}</p>
              {order.addresses.address_line2 && <p>{order.addresses.address_line2}</p>}
              <p>{order.addresses.city}, {order.addresses.state} {order.addresses.postal_code}</p>
              <p>{order.addresses.country}</p>
            </CardContent>
          </Card>

          {shipment && (
            <Card>
              <CardHeader>
                <CardTitle>Shipment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge>{shipment.shipment_status}</Badge>
                </div>
                {shipment.tracking_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tracking Number</span>
                    <span className="font-mono">{shipment.tracking_number}</span>
                  </div>
                )}
                {shipment.carrier && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Carrier</span>
                    <span>{shipment.carrier}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;