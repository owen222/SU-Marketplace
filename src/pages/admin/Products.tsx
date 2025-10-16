import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/auth/AuthContext";

const AdminProducts = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDialog, setShowDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);

  const [productData, setProductData] = useState({
    name: "",
    description: "",
    price: "",
    stock_quantity: "",
    category_id: "",
    image_url: "",
  });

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
    enabled: user!.id,
  });

  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else if (userRole && userRole !== "admin") {
      navigate("/");
    }
  }, [user, userRole, navigate]);

  const { data: products } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data } = await supabase
        .from("product")
        .select("*, categories(name)")
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: userRole === "admin",
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase.from("category").select("*");
      return data || [];
    },
  });

  const saveProduct = useMutation({
    mutationFn: async () => {
      const data = {
        ...productData,
        price: parseFloat(productData.price),
        stock_quantity: parseInt(productData.stock_quantity),
      };

      if (editingProduct) {
        await supabase.from("product").update(data).eq("id", editingProduct.id);
      } else {
        await supabase.from("product").insert(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setShowDialog(false);
      setEditingProduct(null);
      setProductData({ name: "", description: "", price: "", stock_quantity: "", category_id: "", image_url: "" });
      toast({ title: editingProduct ? "Product updated" : "Product created" });
    },
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("product").delete().eq("id", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product deleted" });
    },
  });

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setProductData({
      name: product.name,
      description: product.description || "",
      price: product.price.toString(),
      stock_quantity: product.stock_quantity.toString(),
      category_id: product.category_id || "",
      image_url: product.image_url || "",
    });
    setShowDialog(true);
  };

  const handleClose = () => {
    setShowDialog(false);
    setEditingProduct(null);
    setProductData({ name: "", description: "", price: "", stock_quantity: "", category_id: "", image_url: "" });
  };

  if (userRole !== "admin") {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-6xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Products Management</h1>
          <Dialog open={showDialog} onOpenChange={handleClose}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingProduct ? "Edit Product" : "Add New Product"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input value={productData.name} onChange={(e) => setProductData({ ...productData, name: e.target.value })} />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={productData.description} onChange={(e) => setProductData({ ...productData, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Price</Label>
                    <Input type="number" step="0.01" value={productData.price} onChange={(e) => setProductData({ ...productData, price: e.target.value })} />
                  </div>
                  <div>
                    <Label>Stock Quantity</Label>
                    <Input type="number" value={productData.stock_quantity} onChange={(e) => setProductData({ ...productData, stock_quantity: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={productData.category_id} onValueChange={(value) => setProductData({ ...productData, category_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Image URL</Label>
                  <Input value={productData.image_url} onChange={(e) => setProductData({ ...productData, image_url: e.target.value })} />
                </div>
                <Button onClick={() => saveProduct.mutate()} className="w-full">
                  {editingProduct ? "Update Product" : "Add Product"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Products</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products?.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.categories?.name || "N/A"}</TableCell>
                    <TableCell>${product.price}</TableCell>
                    <TableCell>{product.stock_quantity}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteProduct.mutate(product.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminProducts;