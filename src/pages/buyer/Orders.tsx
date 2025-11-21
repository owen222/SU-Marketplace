import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ArrowLeft, CreditCard } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import React, { useEffect } from "react";
import { useAuth } from "@/auth/AuthContext";
import { mongoService } from "@/integrations/mongo/mongoService";

// Types
type Product = {
  id: number;
  title: string;
  description?: string | null;
  price: number;
  stock: number;
  image_url?: string | null;
};

type Address = {
  id: number;
  user_id: string;
  label?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postal_code: string;
};

type Shipment = {
  id: number;
  order_id: number;
  carrier?: string | null;
  tracking_no?: string | null;
  status: string;
};

type OrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  qty: number;
  unit_price: number;
  line_total: number;
};

type Payment = {
  id: number;
  order_id: number;
  amount: number;
  status: string;
};

type Order = {
  id: number;
  user_id: string;
  status: string;
  total_amount: number;
  address_id: number;
  placed_at: string;
};

type NestedOrder = Order & {
  payment?: Payment;
  shipment?: Shipment;
  address?: Address;
  order_item?: (OrderItem & {
    product?: Product
  })[];
};

// Helpers
const statusBadge = (value?: string) => {
  const v = (value || "unknown").toLowerCase();
  const base = "capitalize";

  if (["paid", "succeeded", "completed", "delivered", "shipped"].includes(v)) {
    return <Badge className={base}>{value}</Badge>;
  }
  if (["pending", "processing", "in transit"].includes(v)) {
    return <Badge variant="secondary" className={base}>{value}</Badge>;
  }
  if (["failed", "refunded", "cancelled", "returned"].includes(v)) {
    return <Badge variant="destructive" className={base}>{value}</Badge>;
  }
  return <Badge variant="outline" className={base}>{value || "Unknown"}</Badge>;
};

const mergeMongoStatus = (order: NestedOrder, mongoMap?: Record<number, any>): NestedOrder => {
  if (!mongoMap) return order;

  const event = mongoMap[order.id];
  if (!event) return order;

  // build a safe shipment object (satisfies Shipment type)
  const baseShipment: Shipment = {
    id: order.shipment?.id ?? -1, // placeholder id if none
    order_id: order.shipment?.order_id ?? order.id,
    carrier: order.shipment?.carrier ?? (event.carrier ?? null),
    tracking_no: order.shipment?.tracking_no ?? (event.tracking_no ?? null),
    status: String(event.status ?? "unknown"),
  };

  return {
    ...order,
    shipment: baseShipment,
  };
};

// Drawer
const OrderDrawer = ({ order }: { order: NestedOrder }) => {
  const navigate = useNavigate();
  const isPending = order.payment?.status?.toLowerCase() === "pending";

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          View
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Order #{order.id}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-3">
              <div className="text-sm font-medium mb-1">Payment</div>
              <div className="text-sm">Status: {order.payment?.status ?? "Pending"}</div>
              <div className="text-xs text-muted-foreground mb-3">
                Amount: ${Number(order.payment?.amount ?? 0).toFixed(2)}
              </div>
              {isPending && (
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => navigate(`/buyer/orders/${order.id}`)}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Pay Now
                </Button>
              )}
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-sm font-medium mb-1">Shipment</div>
              <div className="text-sm">Status: {order.shipment?.status ?? "Pending"}</div>
              <div className="text-xs text-muted-foreground">
                {order.shipment?.carrier
                  ? `Carrier: ${order.shipment.carrier}`
                  : "—"}
                {order.shipment?.tracking_no
                  ? ` · TN: ${order.shipment.tracking_no}`
                  : ""}
              </div>
            </div>
          </div>

        {order.address && (
          <div className="rounded-lg border p-3">
            <div className="text-sm font-medium mb-1">Shipping Address</div>
            <div className="text-sm">
              {order.address.line1}
              {order.address.line2 && `, ${order.address.line2}`} <br />
              {order.address.city}, {order.address.state} {order.address.postal_code}
            </div>
          </div>
        )}

        <div>
          <div className="text-sm font-medium mb-2">Items</div>
          <div className="space-y-2">
            {order.order_item?.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-md border p-2">
                <div className="flex items-center gap-3">
                  {it.product?.image_url && (
                    <img
                      src={it.product.image_url}
                      alt={it.product.title}
                      className="h-10 w-10 rounded object-cover"
                    />
                  )}
                  <div>
                    <div className="text-sm">{it.product?.title ?? "Product"}</div>
                    <div className="text-xs text-muted-foreground">Qty: {it.qty}</div>
                  </div>
                </div>
                <div className="text-sm">
                  ${Number(it.unit_price ?? 0).toFixed(2)} × {it.qty} ={" "}
                  <span className="font-medium">
                    ${Number(it.line_total ?? it.qty * it.unit_price).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 text-right text-sm">
            <span className="mr-2 text-muted-foreground">Order Total:</span>
            <span className="font-semibold">
              ${Number(order.total_amount ?? 0).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </SheetContent>
  </Sheet>
  );
};

// Main User Orders Page
const Orders: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  const { data: userOrders, isLoading, isError, error } = useQuery<NestedOrder[]>({
    queryKey: ["user-orders", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("order")
        .select(`
          id,
          user_id,
          status,
          total_amount,
          address_id,
          placed_at, 
          address (
            id, user_id, label, line1, line2, city, state, postal_code
          ),
          payment (
            id, order_id, amount, status
          ),
          shipment (
            id, order_id, carrier, tracking_no, status
          ),
          order_item (
            id, order_id, product_id, qty, unit_price, line_total,
            product (
              id, title, description, price, stock, image_url
            )
          )
        `)
        .eq("user_id", user.id)
        .order("placed_at", { ascending: false });

      if (error) throw error;
      return data as NestedOrder[];
    },
    enabled: !!user && !!user.id,
  });

  const { data: mongoShipments } = useQuery({
    queryKey: ["mongo-shipment-status", user?.id],
    queryFn: async () => {
      const results = await mongoService.read(
        "shipments",
        { user_id: user.id },
        500
      );

      const map: Record<number, any> = {};

      results.forEach((event: any) => {
        const oid = Number(event.order_id);
        if (!map[oid] || new Date(event.timestamp) > new Date(map[oid].timestamp)) {
          map[oid] = event;
        }
      });

      return map;
    },
    enabled: !!userOrders,
  });

  const mergedOrders = userOrders?.map(order =>
    mergeMongoStatus(order, mongoShipments)
  ) ?? [];

  // Separate unpaid and paid orders
  const unpaidOrders = mergedOrders?.filter(o => 
    o.payment?.status?.toLowerCase() === "pending"
  ) ?? [];
  
  const paidOrders = mergedOrders?.filter(o => 
    o.payment?.status?.toLowerCase() !== "pending"
  ) ?? [];

  const renderOrderRow = (order: NestedOrder, showPayButton: boolean = false) => {
    const itemCount = order.order_item?.reduce((sum, i) => sum + (i.qty ?? 0), 0) ?? 0;
    const preview = (order.order_item ?? [])
      .slice(0, 2)
      .map((i) => i.product?.title || "Item")
      .join(", ");
    const more = Math.max((order.order_item?.length ?? 0) - 2, 0);
    const paymentStatus = order.payment?.status ?? "Pending";
    const shipmentStatus = order.shipment?.status ?? "Pending";

    return (
      <TableRow key={order.id} className="hover:bg-muted/40 transition-colors">
        <TableCell className="font-mono text-sm">
          #{String(order.id).slice(0, 8)}
        </TableCell>
        
        <TableCell>
          <div className="text-sm font-medium">
            {itemCount} item{itemCount !== 1 ? "s" : ""}
          </div>
          <div className="text-xs text-muted-foreground truncate max-w-[180px]">
            {preview}
            {more > 0 ? ` +${more} more` : ""}
          </div>
        </TableCell>
        
        <TableCell className="font-medium">
          ${Number(order.total_amount).toFixed(2)}
        </TableCell>
        
        <TableCell>{statusBadge(paymentStatus)}</TableCell>
        
        <TableCell>{statusBadge(shipmentStatus)}</TableCell>
        
        <TableCell className="text-sm text-muted-foreground">
          {new Date(order.placed_at).toLocaleDateString()}
        </TableCell>
        
        <TableCell className="text-right">
          <div className="flex items-center justify-end gap-2">
            <OrderDrawer order={order} />
            {showPayButton && (
              <Button
                size="sm"
                onClick={() => navigate(`/buyer/orders/${order.id}`)}
                className="bg-primary hover:bg-primary/90"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Pay Now
              </Button>
            )}
          </div>
        </TableCell>
      </TableRow>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading your orders...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        Error loading orders: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/buyer/profile")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Profile
        </Button>

        <h1 className="text-3xl font-bold mb-8">My Orders</h1>

        {/* Unpaid Orders Table */}
        {unpaidOrders.length > 0 && (
          <Card className="shadow-sm border mb-6">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div>
                <CardTitle className="text-xl font-semibold">Unpaid Orders</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Complete payment for these orders
                </p>
              </div>
            </CardHeader>

            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b">
                    <TableHead className="w-[120px]">Order ID</TableHead>
                    <TableHead className="min-w-[180px]">Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Shipment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {unpaidOrders.map((order) => renderOrderRow(order, true))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Order History Table */}
        <Card className="shadow-sm border">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-xl font-semibold">Order History</CardTitle>
              <p className="text-sm text-muted-foreground">
                View your past orders and their status
              </p>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b">
                  <TableHead className="w-[120px]">Order ID</TableHead>
                  <TableHead className="min-w-[180px]">Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Shipment</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {mergedOrders && mergedOrders.length > 0 ? (
                  mergedOrders.map((order) => {
                    const isPending = order.payment?.status?.toLowerCase() === "pending";
                    return renderOrderRow(order, isPending);
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      You haven't placed any orders yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Orders;