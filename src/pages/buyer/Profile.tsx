import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Trash2, Plus, Pencil, Star, Package } from "lucide-react"; // Icon added
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/auth/AuthContext";

type Address = {
  id: number;
  user_id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  is_default: boolean;
};

const normalizePhone = (raw: string) => {
  const s = (raw || "").replace(/[^\d+]/g, "");
  if (/^\d{8}$/.test(s)) return `+65${s}`;
  return s;
};
const isValidPhone = (s: string) => {
  if (!s) return true;
  return /^(\+?65?\d{8})$/.test(s);
};

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [showEditAddress, setShowEditAddress] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  // --- Profile fetch ---
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile")
        .select("full_name, phone")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });

  // --- Addresses fetch (owner-only) ---
  const { data: addresses = [] } = useQuery<Address[]>({
    queryKey: ["addresses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("address")
        .select("id, user_id, label, line1, line2, city, state, postal_code, is_default")
        .eq("user_id", user!.id)
        .order("is_default", { ascending: false })
        .order("id", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Address[];
    },
  });

  const [profileData, setProfileData] = useState({
    full_name: "",
    phone: "",
  });

  // Add Address form state
  const initialAddr = {
    label: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    is_default: false,
  };
  const [newAddress, setNewAddress] = useState({ ...initialAddr });

  // Edit Address form state
  const [editAddress, setEditAddress] = useState<Address | null>(null);

  useEffect(() => {
    if (profile) {
      setProfileData({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
      });
    }
  }, [profile]);

  // --- Update profile (create if missing) ---
  const updateProfile = useMutation({
    mutationFn: async () => {
      const normalized = normalizePhone(profileData.phone);
      if (!isValidPhone(normalized)) {
        throw new Error("Please enter a valid Singapore number (8 digits, optionally with +65).");
      }
      const payload = {
        user_id: user!.id,
        full_name: profileData.full_name,
        phone: normalized || null,
      };
      const { error } = await supabase.from("profile").upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: "Profile updated successfully" });
    },
    onError: (e: any) => {
      toast({ title: "Failed to update profile", description: e?.message ?? "Unknown error", variant: "destructive" });
    },
  });

  // --- Address helpers ---
  const validateAddress = (a: typeof newAddress) => {
    if (!a.label.trim()) return "Please provide a label (e.g., Home, Office).";
    if (!a.line1.trim()) return "Address Line 1 is required.";
    if (a.postal_code && !/^\d{5,6}$/.test(a.postal_code)) return "Postal code should be 5–6 digits.";
    return null;
  };

  // Create
  const addAddress = useMutation({
    mutationFn: async () => {
      const msg = validateAddress(newAddress);
      if (msg) throw new Error(msg);

      // If setting as default, first clear any other default for this user
      if (newAddress.is_default) {
        const { error: clearErr } = await supabase
          .from("address")
          .update({ is_default: false })
          .eq("user_id", user!.id);
        if (clearErr) throw clearErr;
      }

      const { error } = await supabase.from("address").insert({
        user_id: user!.id,
        label: newAddress.label,
        line1: newAddress.line1,
        line2: newAddress.line2 || null,
        city: newAddress.city || null,
        state: newAddress.state || null,
        postal_code: newAddress.postal_code || null,
        is_default: !!newAddress.is_default,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      setShowAddAddress(false);
      setNewAddress({ ...initialAddr });
      toast({ title: "Address added successfully" });
    },
    onError: (e: any) => {
      toast({ title: "Failed to add address", description: e?.message ?? "Unknown error", variant: "destructive" });
    },
  });

  // Update
  const updateAddress = useMutation({
    mutationFn: async (addr: Address) => {
      const msg = validateAddress(addr as any);
      if (msg) throw new Error(msg);

      if (addr.is_default) {
        const { error: clearErr } = await supabase
          .from("address")
          .update({ is_default: false })
          .eq("user_id", user!.id);
        if (clearErr) throw clearErr;
      }

      const { error } = await supabase
        .from("address")
        .update({
          label: addr.label,
          line1: addr.line1,
          line2: addr.line2 || null,
          city: addr.city || null,
          state: addr.state || null,
          postal_code: addr.postal_code || null,
          is_default: !!addr.is_default,
        })
        .eq("id", addr.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      setShowEditAddress(false);
      setEditAddress(null);
      toast({ title: "Address updated" });
    },
    onError: (e: any) => {
      toast({ title: "Failed to update address", description: e?.message ?? "Unknown error", variant: "destructive" });
    },
  });

  // Delete
  const deleteAddress = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("address").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      toast({ title: "Address deleted" });
    },
    onError: (e: any) => {
      toast({ title: "Failed to delete address", description: e?.message ?? "Unknown error", variant: "destructive" });
    },
  });

  // Set default
  const setDefaultAddress = useMutation({
    mutationFn: async (id: number) => {
      const { error: clearErr } = await supabase
        .from("address")
        .update({ is_default: false })
        .eq("user_id", user!.id);
      if (clearErr) throw clearErr;

      const { error } = await supabase.from("address").update({ is_default: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      toast({ title: "Default address set" });
    },
    onError: (e: any) => {
      toast({ title: "Failed to set default", description: e?.message ?? "Unknown error", variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container mx-auto max-w-4xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        <h1 className="text-3xl font-bold mb-8">My Profile</h1>

        <div className="space-y-6">
          {/* === ADDED THIS BUTTON === */}
          <Button
            variant="outline"
            className="w-full justify-start p-6 text-base"
            onClick={() => navigate("/buyer/orders")}
          >
            <Package className="mr-3 h-5 w-5" />
            My Orders
          </Button>
          {/* ======================= */}

          {/* Profile */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Email</Label>
                <Input value={user?.email ?? ""} disabled />
              </div>
              <div>
                <Label>Full Name</Label>
                <Input
                  value={profileData.full_name}
                  onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="+65 9XXXXXXX"
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                />
              </div>
              <Button onClick={() => updateProfile.mutate()}>Save Changes</Button>
            </CardContent>
          </Card>

          {/* Addresses */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Saved Addresses</CardTitle>
                <Dialog open={showAddAddress} onOpenChange={setShowAddAddress}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Address
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Address</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Label</Label>
                        <Input
                          placeholder="Home, Office, etc."
                          value={newAddress.label}
                          onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Address Line 1</Label>
                        <Input
                          value={newAddress.line1}
                          onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Address Line 2 (optional)</Label>
                        <Input
                          value={newAddress.line2 || ""}
                          onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>City</Label>
                          <Input
                            value={newAddress.city || ""}
                            onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input
                            value={newAddress.state || ""}
                            onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Postal Code</Label>
                          <Input
                            value={newAddress.postal_code || ""}
                            onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="inline-flex items-center space-x-2 text-sm cursor-pointer">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              checked={newAddress.is_default}
                              onChange={(e) =>
                                setNewAddress({ ...newAddress, is_default: e.target.checked })
                              }
                            />
                            <span>Set as default</span>
                          </label>
                        </div>
                      </div>
                      <Button onClick={() => addAddress.mutate()} className="w-full">
                        Add Address
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {addresses.length > 0 ? (
                addresses.map((a) => (
                  <div key={a.id} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{a.label}</p>
                          {a.is_default && (
                            <span className="text-xs inline-flex items-center">
                              <Star className="h-3 w-3 mr-1" />
                              Default
                            </span>
                          )}
                        </div>
                        <p>{a.line1}</p>
                        {a.line2 && <p>{a.line2}</p>}
                        <p>
                          {[a.city, a.state].filter(Boolean).join(", ")}{" "}
                          {a.postal_code}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {!a.is_default && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDefaultAddress.mutate(a.id)}
                          >
                            Set default
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditAddress(a);
                            setShowEditAddress(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteAddress.mutate(a.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No addresses saved
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Address dialog */}
      <Dialog open={showEditAddress} onOpenChange={setShowEditAddress}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Address</DialogTitle>
          </DialogHeader>
          {editAddress && (
            <div className="space-y-4">
              <div>
                <Label>Label</Label>
                <Input
                  value={editAddress.label}
                  onChange={(e) =>
                    setEditAddress({ ...editAddress, label: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Address Line 1</Label>
                <Input
                  value={editAddress.line1}
                  onChange={(e) =>
                    setEditAddress({ ...editAddress, line1: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Address Line 2 (optional)</Label>
                <Input
                  value={editAddress.line2 || ""}
                  onChange={(e) =>
                    setEditAddress({ ...editAddress, line2: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>City</Label>
                  <Input
                    value={editAddress.city || ""}
                    onChange={(e) =>
                      setEditAddress({ ...editAddress, city: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    value={editAddress.state || ""}
                    onChange={(e) =>
                      setEditAddress({ ...editAddress, state: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Postal Code</Label>
                  <Input
                    value={editAddress.postal_code || ""}
                    onChange={(e) =>
                      setEditAddress({ ...editAddress, postal_code: e.target.value })
                    }
                  />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center space-x-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={!!editAddress.is_default}
                      onChange={(e) =>
                        setEditAddress({ ...editAddress, is_default: e.target.checked })
                      }
                    />
                    <span>Set as default</span>
                  </label>
                </div>
              </div>

              <Button
                className="w-full"
                onClick={() => updateAddress.mutate(editAddress)}
              >
                Save
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;