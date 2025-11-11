import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Navbar } from "@/components/Navbar";

// Define a proper type for the category
interface Category {
  id: number;
  name: string;
  description?: string | null;
  parent_id?: number | null;
}

const AdminCategories = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDialog, setShowDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryData, setCategoryData] = useState({ name: "", description: "" });

  // Fetch categories
  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("category").select("*");
      if (error) {
        console.error("Error fetching categories:", error);
        toast({ title: "Failed to fetch categories", variant: "destructive" });
      }
      return data || [];
    },
  });

  // Create or Update category
  const saveCategory = useMutation({
    mutationFn: async () => {
      if (editingCategory) {
        const { error } = await supabase
          .from("category")
          .update(categoryData)
          .eq("id", editingCategory.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("category").insert(categoryData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setShowDialog(false);
      setEditingCategory(null);
      setCategoryData({ name: "", description: "" }); // Reset input fields
      toast({
        title: editingCategory ? "Category updated" : "Category created",
      });
    },
    onError: (error) => {
      console.error("Error saving category:", error);
      toast({ title: "Error saving category", variant: "destructive" });
    },
  });

  // Delete category
  const deleteCategory = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("category").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast({ title: "Category deleted" });
    },
    onError: (error) => {
      console.error("Error deleting category:", error);
      toast({ title: "Error deleting category", variant: "destructive" });
    },
  });

  const RelatedProducts = ({ categoryId }: { categoryId: number }) => {
    const { data: products } = useQuery({
      queryKey: ["products-by-category", categoryId],
      queryFn: async () => {
        const { data, error } = await supabase
          .from("product_category")
          .select("product_id, product(title)")
          .eq("category_id", categoryId);

        if (error) {
          console.error("Error fetching related products:", error);
          return [];
        }
        return data || [];
      },
    });

    if (!products || products.length === 0) {
      return <p className="text-sm text-muted-foreground">~ No products in this category ~</p>;
    }

    return (
      <ul className="list-disc list-inside text-sm text-muted-foreground">
        {products.map((p) => (
          <li key={p.product_id}>{p.product?.title}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Categories</h1>
          <Dialog
            open={showDialog}
            onOpenChange={(open) => {
              setShowDialog(open);
              if (!open) {
                // Reset form when closing dialog
                setEditingCategory(null);
                setCategoryData({ name: "", description: "" });
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingCategory ? "Edit Category" : "Add New Category"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={categoryData.name}
                    onChange={(e) =>
                      setCategoryData({ ...categoryData, name: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input
                    value={categoryData.description}
                    onChange={(e) =>
                      setCategoryData({
                        ...categoryData,
                        description: e.target.value,
                      })
                    }
                  />
                </div>
                <Button
                  onClick={() => saveCategory.mutate()}
                  className="w-full"
                  disabled={!categoryData.name.trim()}
                >
                  {editingCategory ? "Update Category" : "Add Category"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {categories?.map((category) => (
            <Card key={category.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-row items-center justify-between">
                  <CardTitle>{category.name}</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingCategory(category);
                        setCategoryData({
                          name: category.name,
                          description: category.description || "",
                        });
                        setShowDialog(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteCategory.mutate(category.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {category.description && (
                  <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
                )}
              </CardHeader>
              <CardContent className="pt-2">
                <RelatedProducts categoryId={category.id} />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminCategories;
