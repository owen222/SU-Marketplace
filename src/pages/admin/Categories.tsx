import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Navbar } from "@/components/Navbar";

const AdminCategories = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDialog, setShowDialog] = useState(false);
  const [categoryData, setCategoryData] = useState({ name: "", description: "" });

  const { data: categories } = useQuery({
    queryKey: ["category"],
    queryFn: async () => {
      const { data } = await supabase.from("category").select("*");
      return data || [];
    },
  });

  const saveCategory = useMutation({
    mutationFn: async () => {
      await supabase.from("category").insert(categoryData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setShowDialog(false);
      setCategoryData({ name: "", description: "" });
      toast({ title: "Category created" });
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("category").delete().eq("id", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast({ title: "Category deleted" });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false}/>
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Categories</h1>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" />Add Category</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Category</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input value={categoryData.name} onChange={(e) => setCategoryData({ ...categoryData, name: e.target.value })} />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input value={categoryData.description} onChange={(e) => setCategoryData({ ...categoryData, description: e.target.value })} />
                </div>
                <Button onClick={() => saveCategory.mutate()} className="w-full">Add Category</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {categories?.map((category) => (
            <Card key={category.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{category.name}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => deleteCategory.mutate(category.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              {category.description && <CardContent><p className="text-muted-foreground">{category.description}</p></CardContent>}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminCategories;