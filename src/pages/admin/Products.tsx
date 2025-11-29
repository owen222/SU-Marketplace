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
import { Navbar } from "@/components/Navbar";

const AdminProducts = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDialog, setShowDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);

  const [productData, setProductData] = useState({
    title: "",
    description: "",
    price: "",
    stock: "",
    category_ids: [] as number[],
    image_url: "",
  });

  const { user, role } = useAuth();

  // Redirect non-admin users
  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else if (role !== "admin") {
      navigate("/");
    }
  }, [user, navigate]);

  // Fetch products
  const { data: products } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product")
        .select("*, product_category(category_id)")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Error fetching products:", error);
        toast({ title: "Failed to fetch products", variant: "destructive" });
      }
      return data || [];
    },
    enabled: role === "admin",
  });

  // Fetch categories
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("category").select("*");
      if (error) console.error("Error fetching categories:", error);
      return data || [];
    },
  });

  // Add or update product
  const saveProduct = useMutation({
    mutationFn: async () => {
      const productValues = {
        title: productData.title.trim(),
        description: productData.description.trim(),
        price: parseFloat(productData.price) || 0,
        stock: parseInt(productData.stock) || 0,
        image_url: productData.image_url.trim(),
      };

      if (!productValues.title) {
        throw new Error("Product title is required");
      }

      let productId = editingProduct?.id;

      if (editingProduct) {
        // Update existing product
        const { error: updateError } = await supabase
          .from("product")
          .update(productValues)
          .eq("id", editingProduct.id);

        if (updateError) throw updateError;

        productId = editingProduct.id;

        // Clear old categories
        await supabase.from("product_category").delete().eq("product_id", productId);
      } else {
        // Insert new product
        const { data: insertedProduct, error } = await supabase
          .from("product")
          .insert(productValues)
          .select("id")
          .single();

        if (error) throw error;
        productId = insertedProduct.id;
      }

      // Insert new category links
      if (productData.category_ids.length > 0) {
        const insertData = productData.category_ids.map((cid) => ({
          product_id: productId,
          category_id: cid,
        }));
        const { error: catError } = await supabase
          .from("product_category")
          .insert(insertData);
        if (catError) throw catError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      handleClose();
      toast({ title: editingProduct ? "Product updated" : "Product created" });
    },
    onError: (error: any) => {
      console.error("Error saving product:", error);
      toast({
        title: "Error saving product",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  // Delete product
  const deleteProduct = useMutation({
    mutationFn: async (id: number) => {
      await supabase.from("product_category").delete().eq("product_id", id);
      const { error: prodError } = await supabase
        .from("product")
        .delete()
        .eq("id", id);
      if (prodError) throw prodError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product deleted" });
    },
    onError: (error: any) => {
      console.error("Error deleting product:", error);

      // Detect foreign key constraint error
      if (
        error.message?.includes("violates foreign key constraint") ||
        error.message?.includes("order_item_product_id_fkey")
      ) {
        toast({
          title: "Cannot delete product",
          description:
            "You cannot delete the product because this product has already been ordered by at least one customer.",
          variant: "destructive",
        });
        return;
      }

      // Default error
      toast({
        title: "Error deleting product",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setProductData({
      title: product.title,
      description: product.description || "",
      price: product.price?.toString() || "",
      stock: product.stock?.toString() || "",
      category_ids:
        product.product_category?.map((c: any) => c.category_id) || [],
      image_url: product.image_url || "",
    });
    setShowDialog(true);
  };

  const handleClose = () => {
    setShowDialog(false);
    setEditingProduct(null);
    setProductData({
      title: "",
      description: "",
      price: "",
      stock: "",
      category_ids: [],
      image_url: "",
    });
  };

  if (role !== "admin") {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button
          variant="ghost"
          onClick={() => navigate("/admin")}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Products Management</h1>
          <Dialog
            open={showDialog}
            onOpenChange={(open) => (open ? setShowDialog(true) : handleClose())}
          >
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingProduct(null);
                  setProductData({
                    title: "",
                    description: "",
                    price: "",
                    stock: "",
                    category_ids: [],
                    image_url: "",
                  });
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={productData.title}
                    onChange={(e) =>
                      setProductData({ ...productData, title: e.target.value })
                    }
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={productData.description}
                    onChange={(e) =>
                      setProductData({
                        ...productData,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Price</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={productData.price}
                      onChange={(e) =>
                        setProductData({
                          ...productData,
                          price: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Stock</Label>
                    <Input
                      type="number"
                      value={productData.stock}
                      onChange={(e) =>
                        setProductData({
                          ...productData,
                          stock: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <Label>Categories</Label>
                  <div className="border rounded-md p-2 flex flex-wrap gap-2">
                    {categories?.map((cat) => {
                      const selected = productData.category_ids.includes(cat.id);
                      return (
                        <Button
                          key={cat.id}
                          size="sm"
                          variant={selected ? "default" : "outline"}
                          onClick={() => {
                            setProductData((prev) => ({
                              ...prev,
                              category_ids: selected
                                ? prev.category_ids.filter((id) => id !== cat.id)
                                : [...prev.category_ids, cat.id],
                            }));
                          }}
                        >
                          {cat.name}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label>Image URL</Label>
                  <Input
                    value={productData.image_url}
                    onChange={(e) =>
                      setProductData({
                        ...productData,
                        image_url: e.target.value,
                      })
                    }
                  />
                </div>

                <Button
                  onClick={() => saveProduct.mutate()}
                  className="w-full"
                  disabled={!productData.title.trim()}
                >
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
                  <TableHead>Title</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products?.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">
                      {product.title}
                    </TableCell>
                    <TableCell>${product.price}</TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell>
                      {product.product_category
                        ?.map(
                          (pc: any) =>
                            categories?.find((c) => c.id === pc.category_id)?.name
                        )
                        .join(", ") || "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(product)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteProduct.mutate(product.id)}
                        >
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
