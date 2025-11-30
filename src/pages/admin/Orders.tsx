// src/pages/admin/Orders.tsx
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
import { useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { ChevronDown, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react";
import { mongoService } from "@/integrations/mongo/mongoService";

/* -----------------------------------------------------
 * Type Definitions
 * These mirror the database structure for Supabase.
 * --------------------------------------------------- */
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

  // Add MongoDB shipment fields
  mongoStatus?: string;
  mongoCarrier?: string;
  mongoTracking?: string;
};

/* -----------------------------------------------------
 * Status Badge
 * Renders status badges with contextual styling.
 * --------------------------------------------------- */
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

/* -----------------------------------------------------
 * Order Details Drawer
 * Expands a single order information into a side sheet.
 * --------------------------------------------------- */
const OrderDrawer = ({ order }: { order: NestedOrder }) => (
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
            <div className="text-xs text-muted-foreground">
              Amount: ${Number(order.payment?.amount ?? 0).toFixed(2)}
            </div>
          </div>
          <div className="rounded-lg border p-3">
            <div className="text-sm font-medium mb-1">Shipment</div>
            <div className="text-sm">
              Status: {(order as any).mongoStatus ?? order.shipment?.status ?? "Pending"}
            </div>
            <div className="text-xs text-muted-foreground">
              {((order as any).mongoCarrier ?? order.shipment?.carrier) 
                ? `Carrier: ${(order as any).mongoCarrier ?? order.shipment?.carrier}` 
                : "—"}

              {((order as any).mongoTracking ?? order.shipment?.tracking_no) 
                ? ` · TN: ${(order as any).mongoTracking ?? order.shipment?.tracking_no}` 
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
                  ${Number(it.unit_price ?? 0).toFixed(2)} x {it.qty} ={" "}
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

/* -----------------------------------------------------
 * Main Admin Orders Page
 * Fetches + paginates Supabase order data
 * Merges MongoDB shipment events for real-time tracking
 * --------------------------------------------------- */
const AdminOrders = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [draftPage, setDraftPage] = useState(currentPage);
  const page = currentPage;
  const limit = rowsPerPage;
  
  useEffect(() => {
    setDraftPage(currentPage);
  }, [currentPage]);
  
  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else if (role !== "admin") {
      navigate("/");
    }
  }, [user, role, navigate]);

  /* -----------------------------------------------------
   * Supabase: Fetch paginated orders with joins
   * --------------------------------------------------- */
  const { data: adminOrders, isLoading, isError, error } = useQuery<{ data: NestedOrder[], count: number }>({
    queryKey: ["admin-orders", currentPage, rowsPerPage],
    queryFn: async (): Promise<{ data: NestedOrder[]; count: number; }> => {
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      const { data, error, count } = await supabase
        .from("order")
        .select(`
          id,
          user_id,
          status,
          total_amount,
          address_id,
          address (
            id, user_id, label, line1, line2, city, state, postal_code
          ),
          payment (
            id, order_id, amount, status
          ),
          order_item (
            id, order_id, product_id, qty, unit_price, line_total,
            product (
              id, title, description, price, stock, image_url
            )
          )
        `,
        { count: "exact" }
      )
      .range(from, to);
      if (error) throw error;
      return { data: data as NestedOrder[], count: count ?? 0 };
    },
    enabled: !!role && role === "admin",
  });

  /* -----------------------------------------------------
   * MongoDB: Latest shipment events
   * grouped by order_id → newest timestamp wins
   * --------------------------------------------------- */
  const { data: mongoShipments } = useQuery({
    queryKey: ["mongo-shipment-status"],
    queryFn: async () => {
      const results = await mongoService.read("shipments", {}, 500);

      // group by order_id → get latest timestamp
      const map: Record<number, any> = {};

      results.forEach((event: any) => {
        const oid = Number(event.order_id);
        if (!map[oid] || new Date(event.updated_at) > new Date(map[oid].updated_at)) {
          map[oid] = event;
        }
      });

      return map; // { orderId → latest event }
    },
  });

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        Error loading orders: {(error as Error).message}
      </div>
    );
  }

  const totalOrders = adminOrders?.count ?? 0;
  const totalPages = Math.ceil(totalOrders / rowsPerPage);

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-8">Orders</h1>

        <Card className="shadow-sm border">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-xl font-semibold">All Orders</CardTitle>
              <p className="text-sm text-muted-foreground">
                View customer orders, payments, and shipments
              </p>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b">
                  <TableHead className="w-[120px]">Order ID</TableHead>
                  <TableHead className="min-w-[160px]">Customer</TableHead>
                  <TableHead className="min-w-[180px]">Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Shipment</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      Loading orders...
                    </TableCell>
                  </TableRow>
                ) : adminOrders?.data?.length ? (
                  adminOrders.data.map((order) => {
                    const itemCount =
                      order.order_item?.reduce((sum, i) => sum + (i.qty ?? 0), 0) ?? 0;
                    const preview = (order.order_item ?? [])
                      .slice(0, 2)
                      .map((i) => i.product?.title || "Item")
                      .join(", ");
                    const more = Math.max((order.order_item?.length ?? 0) - 2, 0);
                    const paymentStatus = order.payment?.status ?? "Pending";

                    const mongoEvent = mongoShipments?.[order.id];
                    const shipmentStatus = mongoEvent
                      ? mongoEvent.status
                      : order.shipment?.status ?? "Pending";

                    return (
                      <TableRow key={order.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono text-sm">
                          #{String(order.id).slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{order.user_id ?? "N/A"}</div>
                          {order.address && (
                            <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                              {order.address.line1}, {order.address.city}
                            </div>
                          )}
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
                        <TableCell className="text-centered font-medium">
                          ${Number(order.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell>{statusBadge(paymentStatus)}</TableCell>
                        <TableCell>{statusBadge(shipmentStatus)}</TableCell>
                        <TableCell className="text-right">
                          <OrderDrawer 
                            order={{
                              ...order,
                              mongoStatus: mongoEvent?.status,
                              mongoCarrier: mongoEvent?.carrier,
                              mongoTracking: mongoEvent?.tracking_no,
                            }} 
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No orders found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between mt-4 text-sm">
              <div className="flex items-center gap-2">
                <label htmlFor="rowsPerPage" className="text-muted-foreground">
                  Rows per page:
                </label>
                <div className="relative inline-block">
                  <select
                    id="rowsPerPage"
                    className="border rounded px-2 py-1 pr-6 text-sm bg-white appearance-none"
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                  />
                </div>
                <span className="text-muted-foreground">
                  {totalOrders === 0
                    ? "0 of 0 items"
                    : `${(currentPage - 1) * rowsPerPage + 1}-${Math.min(
                        currentPage * rowsPerPage,
                        totalOrders
                      )} of ${totalOrders} rows`}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(1)}
                >
                  <ChevronsLeft size={18} />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                >
                  <ChevronLeft size={18} /> Previous
                </Button>

                <div className="flex items-center gap-1 mx-2">
                  <input
                  type="number"
                  min={1}
                  max={totalPages || 1}
                  value={draftPage}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val)) {
                      setDraftPage(val);
                    }
                  }}
                  onBlur={() => {
                    let page = draftPage;
                    if (page < 1) page = 1;
                    if (page > totalPages) page = totalPages;
                    setCurrentPage(page);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      let page = draftPage;
                      if (page < 1) page = 1;
                      if (page > totalPages) page = totalPages;
                      setCurrentPage(page);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  className="w-12 border rounded px-2 py-1 text-center 
                    [-moz-appearance:textfield] 
                    [&::-webkit-outer-spin-button]:appearance-none 
                    [&::-webkit-inner-spin-button]:appearance-none"
                />
                  <span className="text-muted-foreground">of {totalPages || 1}</span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                >
                  Next <ChevronRight size={18} />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage(totalPages)}
                >
                  <ChevronsRight size={18} />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOrders;