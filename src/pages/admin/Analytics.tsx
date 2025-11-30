import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, DollarSign, Package, ShoppingCart, Users, ListOrdered } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/auth/AuthContext";
import { Navbar } from "@/components/Navbar";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip,
  CartesianGrid, ResponsiveContainer,
  PieChart, Pie, Legend, Cell, BarChart, Bar,
} from "recharts";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { useQuery } from "@tanstack/react-query";

type OrderRow = {
  id: number;
  total_amount: number | string;
  status: string | null;
  placed_at: string; // from Supabase timestamp
};

type ProfileRow = {
  university: string | null;
  faculty: string | null;
};


const hashToHue = (str: string) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h) % 360;
};

const colorForCategory = (name: string) =>
  `hsl(${hashToHue(name)} 50% 50%)`; // tweak saturation/lightness to taste

const initialStats = {
  orders: [] as OrderRow[],
  stats: {
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    uncompletedOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
  },
};

const Analytics = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [overview_expanded, setOverviewExpanded] = useState(false);
  const [order_expanded, setOrderExpanded] = useState(false);
  const [user_expanded, setUserExpanded] = useState(false);
  const { user, role } = useAuth();
  const [categoryRevenue, setCategoryRevenue] = useState<{ name: string; value: number }[]>([]);
  const [universityDemographics, setUniversityDemographics] = useState<{ name: string; value: number }[]>([]);
  const [facultyDemographics, setFacultyDemographics] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    checkAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAdmin = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    if (role !== "admin") {
      navigate("/");
      toast({
        title: "Access Denied",
        description: "Admin access required",
        variant: "destructive",
      });
      return;
    }

    console.log("Loading: ", isLoading ? "yes" : "no");
  };

  const {data: total_stats = initialStats, isLoading, isError, error } = useQuery({
    queryKey: ["fetch_stats"],
    queryFn: async () => {

      let allOrders: OrderRow[] = [];
      let from = 0;
      const pageSize = 1000;

      while (true) {
        const { data, error } = await supabase
          .from("order")
          .select("id, total_amount, status, placed_at")
          .range(from, from + pageSize - 1);

        if (error) {
          console.error("Error fetching orders:", error);
          break;
        }

        if (!data || data.length === 0) break;

        allOrders = [...allOrders, ...data];

        if (data.length < pageSize) break;

        from += pageSize;
      }

      // const name = await supabase.from("profile").select("full_name")
      // console.log("Name: ", name);

      const [productsRes, profilesRes, payments] = await Promise.all([
        supabase.from("product").select("id", { count: "exact", head: true }),
        supabase.from("profile").select("university, faculty", { count: "exact"}),
        supabase.from("payment").select("amount")
      ]);
      const orderRows: OrderRow[] = allOrders;
      console.log("OrderRow: ", orderRows);
      // console.log("revenue:", payments.data);
      const totalRevenue = payments.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
      // const totalRevenue = payments.data;
      // const totalRevenue = orderRows.reduce(
      //   (sum, o) => sum + (isNaN(Number(o.total_amount)) ? 0 : Number(o.total_amount)),
      //   0
      // );

      const uncompletedOrders = orderRows.filter(
        (o) => o.status === "pending" || o.status === "processing" || o.status === "shipped"
      ).length;

      const completedOrders = orderRows.filter((o) => o.status === "delivered").length;
      const cancelledOrders = orderRows.filter((o) => o.status === "cancelled").length;

      const totalOrders = orderRows.length;
      const totalProducts = productsRes.count ?? 0;
      const totalUsers = profilesRes.count ?? 0;

      let categoryRevenue: { name: string; value: number }[] = [];

      if (orderRows.length > 0) {
        const orderIds = orderRows.map((o) => o.id);

        const { data: items, error: itemsErr } = await supabase
          .from("order_item")
          .select("order_id, product_id, line_total")
          .in("order_id", orderIds);

        if (!itemsErr && items && items.length) {
          const productIds = Array.from(new Set(items.map((i) => i.product_id)));

          const { data: prodCats } = await supabase
            .from("product_category")
            .select("product_id, category_id")
            .in("product_id", productIds);

          const catIds = prodCats?.length
            ? Array.from(new Set(prodCats.map((p) => p.category_id)))
            : [];

          const { data: cats } = catIds.length
            ? await supabase.from("category").select("id, name").in("id", catIds)
            : { data: [] as { id: number; name: string }[] };

          // Build lookup maps
          const productToCats = new Map<number, number[]>();
          prodCats?.forEach((pc) => {
            const arr = productToCats.get(pc.product_id) || [];
            arr.push(pc.category_id);
            productToCats.set(pc.product_id, arr);
          });

          const catName = new Map<number, string>();
          cats?.forEach((c) => catName.set(c.id, c.name));

          // Accumulate revenue per category
          const totals = new Map<string, number>();
          const add = (name: string, val: number) =>
            totals.set(name, (totals.get(name) || 0) + val);

          for (const it of items) {
            const amount = Number(it.line_total) || 0;
            const catsForProduct = productToCats.get(it.product_id) || [];
            if (catsForProduct.length === 0) {
              add("Uncategorized", amount);
              continue;
            }
            const share = amount / catsForProduct.length;
            for (const cid of catsForProduct) {
              add(catName.get(cid) || `Category ${cid}`, share);
            }
          }

          categoryRevenue = Array.from(totals.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

            setCategoryRevenue(categoryRevenue);
        }
        // --- User demographics: separate charts for university and faculty ---
        if (profilesRes.data && profilesRes.data.length) {
          const uniTotals = new Map<string, number>();
          const facTotals = new Map<string, number>();

          for (const profile of profilesRes.data as ProfileRow[]) {
            const uni = profile.university?.trim() || "Unknown University";
            const fac = profile.faculty?.trim() || "Unknown Faculty";

            uniTotals.set(uni, (uniTotals.get(uni) || 0) + 1);
            facTotals.set(fac, (facTotals.get(fac) || 0) + 1);
          }

          const uniDemo = Array.from(uniTotals.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

          const facDemo = Array.from(facTotals.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

          setUniversityDemographics(uniDemo);
          setFacultyDemographics(facDemo);
        }

      }

      // console.log("Total order: ", totalOrders);
      // console.log("Total users: ", totalUsers);
      // console.log("Total products: ", totalProducts);
      // console.log("Total products: ", totalProducts);

      return {
        orders: orderRows,
        stats: {
          totalRevenue,
          totalOrders,
          totalProducts,
          totalUsers,
          uncompletedOrders,
          completedOrders,
          cancelledOrders,
        },
      };
    }
  });

  // Build daily + cumulative revenue series
  const revenueSeries = useMemo(() => {
    if (!total_stats.orders.length) return [];

    // group by YYYY-MM-DD
    const daily: Record<string, number> = {};
    for (const o of total_stats.orders) {
      const d = new Date(o.placed_at);
      if (Number.isNaN(d.getTime())) continue;
      const key = d.toISOString().slice(0, 10);
      const amt = isNaN(Number(o.total_amount)) ? 0 : Number(o.total_amount);
      daily[key] = (daily[key] || 0) + amt;
    }

    const dates = Object.keys(daily).sort((a, b) => (a < b ? -1 : 1));
    let running = 0;
    return dates.map((date) => {
      running += daily[date];
      return { date, daily: daily[date], cumulative: running };
    });
  }, [total_stats.orders]);

  const avgOrderValue = useMemo(() => {
    return total_stats.stats.totalOrders ? total_stats.stats.totalRevenue / total_stats.stats.totalOrders : 0;
  }, [total_stats.stats.totalOrders, total_stats.stats.totalRevenue]);

  // Orders per month for the last 12 months (including current month)
  const ordersByMonth = useMemo(() => {
    // Build month buckets for last 12 months, newest last
    const buckets: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    // Start from 11 months ago
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    for (let i = 0; i < 12; i++) {
      const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString(undefined, { month: "short", year: "numeric" }); // e.g. "Nov 2025"
      buckets.push({ key, label, count: 0 });
    }

    // Tally orders into buckets by YYYY-MM
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const o of total_stats.orders) {
      const dt = new Date(o.placed_at);
      if (isNaN(dt.getTime())) continue;
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
      const b = map.get(key);
      if (b) b.count += 1;
    }
    return buckets;
  }, [total_stats.orders]);

  return (
    
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 max-w-7xl mx-auto">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <div />
        </div>

        {isLoading ? (
          <div>Loading...</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Total Revenue */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${total_stats.stats.totalRevenue.toFixed(2)}
                </div>
              </CardContent>
            </Card>

            {/* Total Orders */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total_stats.stats.totalOrders}</div>
                <p className="text-xs text-muted-foreground">
                  {total_stats.stats.uncompletedOrders} pending, {total_stats.stats.completedOrders} completed, {total_stats.stats.cancelledOrders} cancelled
                </p>
              </CardContent>
            </Card>

            {/* Total Products */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total_stats.stats.totalProducts}</div>
              </CardContent>
            </Card>

            {/* Total Users */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total_stats.stats.totalUsers}</div>
              </CardContent>
            </Card>

            {/* ===== Revenue Overview: hover summary + click to expand chart ===== */}
            <HoverCard openDelay={10} closeDelay={100}>
              <HoverCardTrigger asChild>
                <Card
                  className="col-span-1 md:col-span-2 lg:col-span-4 cursor-pointer select-none"
                  onClick={() => setOverviewExpanded((e) => !e)}
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Revenue Overview
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>

                  <CardContent>
                    <div className="flex flex-wrap items-end gap-4">
                      <div className="text-2xl font-bold">
                        ${total_stats.stats.totalRevenue.toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Click to {overview_expanded ? "collapse" : "expand"} chart
                      </div>
                    </div>

                    {/* Animated dropdown container */}
                    <motion.div
                      initial={false}
                      animate={{
                        height: overview_expanded ? "auto" : 0,
                        opacity: overview_expanded ? 1 : 0,
                        marginTop: overview_expanded ? 16 : 0,
                      }}
                      transition={{ duration: 0.35, ease: "easeInOut" }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className="h-[300px] w-full">
                        {revenueSeries.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={revenueSeries} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                              <defs>
                                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="currentColor" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="currentColor" stopOpacity={0.05} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                              <YAxis tickFormatter={(v) => `$${v}`} width={70} tick={{ fontSize: 12 }} />
                              <RechartsTooltip formatter={(v: any) => [`$${Number(v).toFixed(2)}`, "Revenue"]} />
                              <Area
                                type="monotone"
                                dataKey="cumulative"
                                stroke="currentColor"
                                fill="url(#revFill)"
                                dot={false}
                                strokeWidth={2}
                                isAnimationActive
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="text-sm text-muted-foreground">No revenue data yet.</div>
                        )}
                      </div>
                    </motion.div>

                    {/* --- Category revenue pie (same expanded panel) --- */}
                    <motion.div
                      initial={false}
                      animate={{
                        height: overview_expanded ? "auto" : 0,
                        opacity: overview_expanded ? 1 : 0,
                        marginTop: overview_expanded ? 16 : 0,
                      }}
                      transition={{ duration: 0.35, ease: "easeInOut" }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className="h-[320px] w-full">
                        {categoryRevenue.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={categoryRevenue}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius="80%"
                                isAnimationActive
                              >
                                {categoryRevenue.map((entry, idx) => (
                                  <Cell key={`cell-${idx}`} 
                                  fill={colorForCategory(entry.name)}
                                  stroke="none"
                                  />
                                ))}
                              </Pie>
                              <Legend verticalAlign="bottom" height={24} />
                              <RechartsTooltip
                                formatter={(v: any, _n, p) => [`$${Number(v).toFixed(2)}`, p?.payload?.name ?? "Category"]}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="text-sm text-muted-foreground">No category revenue yet.</div>
                        )}
                      </div>
                    </motion.div>
                  </CardContent>
                </Card>
              </HoverCardTrigger>

              {/* Hover summary */}
              <HoverCardContent align="start" className="w-80">
                <div className="space-y-2">
                  <div className="text-sm font-medium">Revenue Snapshot</div>
                  <div className="text-sm">
                    <div>Total Revenue: <span className="font-medium">${total_stats.stats.totalRevenue.toFixed(2)}</span></div>
                    <div>Total Orders: <span className="font-medium">{total_stats.stats.totalOrders}</span></div>
                    <div>Avg. Order Value: <span className="font-medium">${avgOrderValue.toFixed(2)}</span></div>
                    <div>Pending / Completed:{" "}
                      <span className="font-medium">
                        {total_stats.stats.uncompletedOrders} / {total_stats.stats.completedOrders}
                      </span>
                    </div>
                    <div>Cancelled: {" "}
                      <span className="font-medium">
                        {total_stats.stats.cancelledOrders}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Tip: Click the card to {overview_expanded ? "collapse" : "see"} the cumulative revenue chart.
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>

            <HoverCard openDelay={100} closeDelay={100}>
              <HoverCardTrigger asChild>
                <Card className="col-span-1 md:col-span-2 lg:col-span-4 cursor-pointer select-none"
                    onClick={() => setOrderExpanded((e) => !e)}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Orders Overview
                    </CardTitle>
                    <ListOrdered className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>

                  <CardContent>
                    <div className="flex flex-wrap items-end gap-4">
                      <div className="text-2xl font-bold">
                        {total_stats.stats.totalOrders}
                      </div>
                      <div className="text-xs text-muted-background">
                        Click to {order_expanded ? "collapse" : "expand"} chart
                      </div>
                    </div>

                    <motion.div
                    initial={false}
                      animate={{
                        height: order_expanded ? "auto" : 0,
                        opacity: order_expanded ? 1: 0,
                        marginTop: order_expanded ? 16 : 0,
                      }}
                      transition={{ duration: 0.35, ease: "easeInOut"}}
                      style={{ overflow: "hidden"}}
                    >
                      <div className="h-[300px] w-full">
                        {ordersByMonth.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={ordersByMonth} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                            <RechartsTooltip
                              formatter={(v: any) => [String(v), "Orders"]}
                              labelFormatter={(label) => label}
                            />
                            <Bar
                              dataKey="count"
                              isAnimationActive
                              fill="hsla(224, 66%, 72%, 1.00)"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-sm text-muted-foreground">No monthly order data yet.</div>
                      )}
                      </div>
                      
                    </motion.div>

                  </CardContent>
                </Card>
             </HoverCardTrigger>
            </HoverCard>

            <Card
              className="col-span-1 md:col-span-2 lg:col-span-4 cursor-pointer select-none"
              onClick={() => setUserExpanded((e) => !e)}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Users Demographic
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>

              <CardContent>
                <div className="flex flex-wrap items-end gap-4">
                  <div className="text-2xl font-bold">
                    {total_stats.stats.totalUsers}
                  </div>
                  <div className="text-xs text-muted-background">
                    Click to {user_expanded ? "collapse" : "expand"} charts
                  </div>
                </div>

                <motion.div
                  initial={false}
                  animate={{
                    height: user_expanded ? "auto" : 0,
                    opacity: user_expanded ? 1 : 0,
                    marginTop: user_expanded ? 16 : 0,
                  }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                  style={{ overflow: "hidden" }}
                >
                  {(universityDemographics.length || facultyDemographics.length) ? (
                    <div className="grid gap-6 md:grid-cols-2 mt-4">
                      {/* By University */}
                      <div className="h-[320px]">
                        <p className="text-sm font-medium mb-2">By University</p>
                        {universityDemographics.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={universityDemographics}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius="80%"
                                isAnimationActive
                              >
                                {universityDemographics.map((entry, idx) => (
                                  <Cell
                                    key={`uni-demo-cell-${idx}`}
                                    fill={colorForCategory(entry.name)}
                                    stroke="none"
                                  />
                                ))}
                              </Pie>
                              <Legend verticalAlign="bottom" height={24} />
                              <RechartsTooltip
                                formatter={(v: any, _n, p) => [
                                  String(v),
                                  p?.payload?.name ?? "University",
                                ]}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="text-sm text-muted-foreground">
                            No university data yet.
                          </div>
                        )}
                      </div>

                      {/* By Faculty */}
                      <div className="h-[320px]">
                        <p className="text-sm font-medium mb-2">By Faculty</p>
                        {facultyDemographics.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={facultyDemographics}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius="80%"
                                isAnimationActive
                              >
                                {facultyDemographics.map((entry, idx) => (
                                  <Cell
                                    key={`fac-demo-cell-${idx}`}
                                    fill={colorForCategory(entry.name)}
                                    stroke="none"
                                  />
                                ))}
                              </Pie>
                              <Legend verticalAlign="bottom" height={24} />
                              <RechartsTooltip
                                formatter={(v: any, _n, p) => [
                                  String(v),
                                  p?.payload?.name ?? "Faculty",
                                ]}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="text-sm text-muted-foreground">
                            No faculty data yet.
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground mt-4">
                      No demographic data yet.
                    </div>
                  )}
                </motion.div>
              </CardContent>
            </Card>

          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
