import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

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
};

type NestedOrder = Order & {
  payment?: Payment;
  shipment?: Shipment;
  address?: Address;
  order_item?: (OrderItem & {
    product?: Product;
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

const currency = (n: number | null | undefined) =>
  typeof n === "number" ? n.toFixed(2) : "0.00";

// Order Detail Drawer
const OrderDrawerTrigger = ({ orderId }: { orderId: number }) => (
  <Sheet>
    <SheetTrigger asChild>
      <Button size="sm" variant="outline">
        View
      </Button>
    </SheetTrigger>
    {/* <OrderSheet orderId={orderId} /> */}
  </Sheet>
);

// const OrderSheet = ({ orderId }: { orderId: number }) => {
//   const { data: order, isLoading } = useQuery<Order>({
//     queryKey: ["admin-order-detail", orderId],
//     queryFn: async () => {
//       const { data, error } = await supabase
//         .from("order")
//         .select(
//           `
//           *,
//           user:users(user_id)(email),
//           payment(*),
//           shipment(*),
//           address(*),
//           order_item(
//             qty,
//             unit_price,
//             line_total,
//             product:product(name, image_url)
//           )
//         `
//         )
//         .eq("id", orderId)
//         .maybeSingle();

//       if (error) throw error;
//       if (!data) return null;

//       return (order || []) as Order;
//     },
//   });

//   return (
//     <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
//       <SheetHeader>
//         <SheetTitle>Order #{orderId}</SheetTitle>
//       </SheetHeader>

//       {isLoading ? (
//         <div className="p-4">Loading...</div>
//       ) : (
//         <div className="p-4 space-y-6">
//           {/* Payment & Shipment */}
//           <div className="grid grid-cols-2 gap-4">
//             <div className="rounded-lg border p-3">
//               <div className="text-sm font-medium mb-1">Payment</div>
//               <div className="text-sm">
//                 Status: {order?.payment?.status ?? "Pending"}
//               </div>
//               <div className="text-xs text-muted-foreground">
//                 Amount: ${Number(order?.payment?.amount ?? 0).toFixed(2)}
//               </div>
//               {order?.payment?.paid_at && (
//                 <div className="text-xs text-muted-foreground">
//                   Paid At: {new Date(order.payment.paid_at).toLocaleString()}
//                 </div>
//               )}
//             </div>

//             <div className="rounded-lg border p-3">
//               <div className="text-sm font-medium mb-1">Shipment</div>
//               <div className="text-sm">
//                 Status: {order?.shipment?.status ?? "Pending"}
//               </div>
//               <div className="text-xs text-muted-foreground">
//                 {order?.shipment?.carrier
//                   ? `Carrier: ${order.shipment.carrier}`
//                   : "—"}
//                 {order?.shipment?.tracking_no
//                   ? ` · TN: ${order.shipment.tracking_no}`
//                   : ""}
//               </div>
//             </div>
//           </div>

//           {/* Shipping Address */}
//           {order?.address && (
//             <div className="rounded-lg border p-3 mb-4">
//               <div className="text-sm font-medium mb-1">Shipping Address</div>
//               <div className="text-sm">
//                 {order.address.line1} {order.address.line2 && `, ${order.address.line2}`} <br />
//                 {order.address.city}, {order.address.state} {order.address.zip} <br />
//                 {order.address.country}
//               </div>
//             </div>
//           )}

//           {/* Line Items */}
//           <div>
//             <div className="text-sm font-medium mb-2">Items</div>
//             <div className="space-y-2">
//               {order?.order_item?.map((it, idx) => (
//                 <div
//                   key={idx}
//                   className="flex items-center justify-between rounded-md border p-2"
//                 >
//                   <div className="flex items-center gap-3">
//                     {it.product?.image_url && (
//                       <img
//                         src={it.product.image_url}
//                         alt={it.product.name}
//                         className="h-10 w-10 rounded object-cover"
//                       />
//                     )}
//                     <div>
//                       <div className="text-sm">{it.product?.name ?? "Product"}</div>
//                       <div className="text-xs text-muted-foreground">
//                         Qty: {it.qty}
//                       </div>
//                     </div>
//                   </div>
//                   <div className="text-sm">
//                     ${Number(it.unit_price ?? 0).toFixed(2)} × {it.qty} ={" "}
//                     <span className="font-medium">
//                       ${Number(it.line_total ?? it.qty * it.unit_price).toFixed(2)}
//                     </span>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             <div className="mt-4 text-right text-sm">
//               <span className="mr-2 text-muted-foreground">Order Total:</span>
//               <span className="font-semibold">
//                 ${Number(order?.total_amount ?? 0).toFixed(2)}
//               </span>
//             </div>
//           </div>
//         </div>
//       )}
//     </SheetContent>
//   );
// };

// Main Orders Page
const AdminOrders = () => {
  const navigate = useNavigate();

  const { data: adminOrders } = useQuery<NestedOrder[]>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data: orders } = await supabase
        .from("order")
        .select("id, user_id, status, total_amount, address_id");
      
      if (!orders) return [];

      const result = await Promise.all(orders.map(async (order) => {
        const { data: address } = await supabase
          .from("address")
          .select("id, user_id, label, line1, line2, city, state, postal_code")
          .eq("id", order.address_id)
          .single();

        const { data: payment } = await supabase
          .from("payment")
          .select("id, order_id, amount, status")
          .eq("order_id", order.id)
          .single();
        
        const { data: shipment } = await supabase
          .from("shipment")
          .select("id, order_id, carrier, tracking_no, status")
          .eq("order_id", order.id)
          .single();

        const { data: orderItems } = await supabase
          .from("order_item")
          .select("id, order_id, product_id, qty, unit_price, line_total, product(id, title, description, price, stock, image_url)")
          .eq("order_id", order.id);

        return {
          ...order,
          address: address,
          payment: payment,
          shipment: shipment,
          order_item: orderItems?.map(item => ({
            ...item,
            product: item.product,
          })) || [],
        };
      }));

      return result;
    }
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-8">Orders Management</h1>

        <Card>
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Shipment</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.map((order) => {
                  const itemCount = order.order_item?.reduce((s, i) => s + (i.qty ?? 0), 0) ?? 0;
                  const preview = (order.order_item ?? [])
                    .slice(0, 2)
                    .map((i) => i.product?.name || "Item")
                    .join(", ");
                  const more = Math.max((order.order_item?.length ?? 0) - 2, 0);

                  const paymentStatus = order.payment?.status ?? "Pending";
                  const shipmentStatus = order.shipment?.status ?? "Pending";

                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono">
                        {String(order.id).slice(0, 8)}
                      </TableCell>
                      <TableCell>
                        <div>{order.user?.email ?? "N/A"}</div>
                        {order.address && (
                          <div className="text-xs text-muted-foreground">
                            {order.address.line1}, {order.address.city}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {itemCount} item{itemCount !== 1 ? "s" : ""}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {preview}
                          {more > 0 ? ` +${more} more` : ""}
                        </div>
                      </TableCell>
                      <TableCell>${currency(order.total_amount)}</TableCell>
                      <TableCell>{statusBadge(paymentStatus)}</TableCell>
                      <TableCell>{statusBadge(shipmentStatus)}</TableCell>
                      <TableCell>
                        {new Date(order.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <OrderDrawerTrigger orderId={order.id} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOrders;