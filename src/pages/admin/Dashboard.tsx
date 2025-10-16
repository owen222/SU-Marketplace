import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, ShoppingBag, CreditCard, Truck, BarChart3, FolderTree } from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "@/auth/AuthContext";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: userRole } = useQuery({
    queryKey: ["userRole", user!.id],
    queryFn: async () => {
      if (user!.id) return null;
      const { data } = await supabase
        .from("user")
        .select("role")
        .eq("id", user!.id)
        .single();
      return data?.role;
    },
    enabled: !!user!.id,
  });

  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else if (userRole && userRole !== "admin") {
      navigate("/");
    }
  }, [user, userRole, navigate]);

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [products, orders, payments, shipments] = await Promise.all([
        supabase.from("product").select("*", { count: "exact", head: true }),
        supabase.from("order").select("*", { count: "exact", head: true }),
        supabase.from("payment").select("amount"),
        supabase.from("shipment").select("*", { count: "exact", head: true }),
      ]);

      const totalRevenue = payments.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

      return {
        totalProducts: products.count || 0,
        totalOrders: orders.count || 0,
        totalRevenue,
        totalShipments: shipments.count || 0,
      };
    },
    enabled: userRole === "admin",
  });

  if (userRole !== "admin") {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-6xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalProducts || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalOrders || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats?.totalRevenue.toFixed(2) || "0.00"}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shipments</CardTitle>
              <Truck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalShipments || 0}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/admin/products")}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <Package className="h-8 w-8" />
                <div>
                  <CardTitle>Products Management</CardTitle>
                  <p className="text-sm text-muted-foreground">Add, edit, and manage products</p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/admin/categories")}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <FolderTree className="h-8 w-8" />
                <div>
                  <CardTitle>Categories</CardTitle>
                  <p className="text-sm text-muted-foreground">Manage product categories</p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/admin/orders")}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <ShoppingBag className="h-8 w-8" />
                <div>
                  <CardTitle>Orders</CardTitle>
                  <p className="text-sm text-muted-foreground">View and manage orders</p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/admin/payments")}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <CreditCard className="h-8 w-8" />
                <div>
                  <CardTitle>Payments & Shipments</CardTitle>
                  <p className="text-sm text-muted-foreground">Manage payments and shipments</p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/admin/analytics")}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <BarChart3 className="h-8 w-8" />
                <div>
                  <CardTitle>Analytics</CardTitle>
                  <p className="text-sm text-muted-foreground">View sales and performance data</p>
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;