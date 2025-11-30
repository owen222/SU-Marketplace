import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Trash2, Plus, Pencil, Star, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/auth/AuthContext";

/**
 * Address type definition
 * Represents a delivery address stored in the database
 */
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

// Singapore university options for student profiles
const SINGAPORE_UNIVERSITIES = [
  "National University of Singapore (NUS)",
  "Nanyang Technological University (NTU)",
  "Singapore Management University (SMU)",
  "Singapore University of Technology and Design (SUTD)",
  "Singapore Institute of Technology (SIT)",
  "Singapore University of Social Sciences (SUSS)",
  "Singapore Institute of Management (SIM)",
  "James Cook University Singapore",
  "PSB Academy",
  "Kaplan Higher Education",
];

// Faculty/major options for student profiles
const FACULTY_OPTIONS = [
  "Software Engineering",
  "Computer Science",
  "Business Administration",
  "Hospitality",
  "Physiotherapy",
  "Engineering",
  "Arts & Social Sciences",
  "Medicine & Health Sciences",
  "Law",
  "Design & Media",
];

// Academic year options
const YEAR_OPTIONS = ["1", "2", "3", "4"];

/**
 * Normalize phone number to Singapore format (+65xxxxxxxx)
 * Automatically adds +65 prefix if user enters 8-digit number
 */
const normalizePhone = (raw: string) => {
  const s = (raw || "").replace(/[^\d+]/g, "");
  if (/^\d{8}$/.test(s)) return `+65${s}`;
  return s;
};

/**
 * Validate Singapore phone number format
 * Accepts: 12345678 or +6512345678
 */
const isValidPhone = (s: string) => {
  if (!s) return true;
  return /^(\+?65?\d{8})$/.test(s);
};

/**
 * Profile Component
 * 
 * Manages user profile information and delivery addresses.
 * Features:
 * - Profile editing (name, phone, university, faculty, year)
 * - Multiple delivery addresses with CRUD operations
 * - Default address management (only one can be default)
 * - Singapore phone number validation and normalization
 * - Protected route (redirects to login if not authenticated)
 */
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

  // Profile fetch
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile")
        .select("full_name, phone, university, faculty, year")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });

  // Addresses fetch (owner-only)
  const { data: addresses = [] } = useQuery({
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
    university: "",
    faculty: "",
    year: "",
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
        university: profile.university ?? "",
        faculty: profile.faculty ?? "",
        year: profile.year?.toString() ?? "",
      });
    }
  }, [profile]);

  // Profile Update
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
        university: profileData.university || null,
        faculty: profileData.faculty || null,
        year: profileData.year ? parseInt(profileData.year) : null,
      };

      const { error } = await supabase.from("profile").upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: "Profile updated successfully" });
    },
    onError: (e: any) => {
      toast({
        title: "Failed to update profile",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
    },
  });

  // Address Helpers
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
      toast({
        title: "Failed to add address",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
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
      toast({
        title: "Failed to update address",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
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
      toast({
        title: "Failed to delete address",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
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
      toast({
        title: "Failed to set default",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>

        <h1 className="text-3xl font-bold mb-8">My Profile</h1>

        {/* My Orders link */}
        <Card className="mb-6 cursor-pointer hover:bg-accent transition-colors" onClick={() => navigate("/buyer/orders")}>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Package className="mr-3 h-5 w-5" />
              <span className="font-medium">My Orders</span>
            </div>
          </CardContent>
        </Card>

        {/* Personal Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email ?? ""} disabled className="bg-muted" />
            </div>

            <div>
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                value={profileData.full_name}
                onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                placeholder="+6591234567"
              />
            </div>

            <div>
              <Label htmlFor="university">University</Label>
              <Select
                value={profileData.university}
                onValueChange={(value) => setProfileData({ ...profileData, university: value })}
              >
                <SelectTrigger id="university">
                  <SelectValue placeholder="Select your university" />
                </SelectTrigger>
                <SelectContent>
                  {SINGAPORE_UNIVERSITIES.map((uni) => (
                    <SelectItem key={uni} value={uni}>
                      {uni}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="faculty">Faculty</Label>
              <Select
                value={profileData.faculty}
                onValueChange={(value) => setProfileData({ ...profileData, faculty: value })}
              >
                <SelectTrigger id="faculty">
                  <SelectValue placeholder="Select your faculty" />
                </SelectTrigger>
                <SelectContent>
                  {FACULTY_OPTIONS.map((fac) => (
                    <SelectItem key={fac} value={fac}>
                      {fac}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="year">Year</Label>
              <Select
                value={profileData.year}
                onValueChange={(value) => setProfileData({ ...profileData, year: value })}
              >
                <SelectTrigger id="year">
                  <SelectValue placeholder="Select your year" />
                </SelectTrigger>
                <SelectContent>
                  {YEAR_OPTIONS.map((yr) => (
                    <SelectItem key={yr} value={yr}>
                      Year {yr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>

        {/* Saved Addresses */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Saved Addresses</CardTitle>
              <Button onClick={() => setShowAddAddress(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Address
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {addresses.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No addresses saved</p>
            ) : (
              addresses.map((a) => (
                <Card key={a.id}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold uppercase">{a.label}</span>
                          {a.is_default && (
                            <span className="flex items-center text-xs text-muted-foreground">
                              <Star className="h-3 w-3 mr-1 fill-current" />
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm">{a.line1}</p>
                        {a.line2 && <p className="text-sm">{a.line2}</p>}
                        <p className="text-sm">
                          {[a.city, a.state].filter(Boolean).join(", ")} {a.postal_code}
                        </p>
                      </div>
                      <div className="flex gap-2">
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
                        <Button variant="ghost" size="icon" onClick={() => deleteAddress.mutate(a.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Address Dialog */}
      <Dialog open={showAddAddress} onOpenChange={setShowAddAddress}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Address</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Label</Label>
              <Input
                value={newAddress.label}
                onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                placeholder="e.g., Home, Office"
              />
            </div>
            <div>
              <Label>Address Line 1</Label>
              <Input
                value={newAddress.line1}
                onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                placeholder="Street address"
              />
            </div>
            <div>
              <Label>Address Line 2</Label>
              <Input
                value={newAddress.line2}
                onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                placeholder="Apt, suite (optional)"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>City</Label>
                <Input
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  placeholder="City"
                />
              </div>
              <div>
                <Label>State</Label>
                <Input
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  placeholder="State (optional)"
                />
              </div>
            </div>
            <div>
              <Label>Postal Code</Label>
              <Input
                value={newAddress.postal_code}
                onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                placeholder="Postal code"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={newAddress.is_default}
                onChange={(e) => setNewAddress({ ...newAddress, is_default: e.target.checked })}
              />
              <Label htmlFor="isDefault">Set as default address</Label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddAddress(false)}>
                Cancel
              </Button>
              <Button onClick={() => addAddress.mutate()}>Add Address</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Address Dialog */}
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
                  onChange={(e) => setEditAddress({ ...editAddress, label: e.target.value })}
                  placeholder="e.g., Home, Office"
                />
              </div>
              <div>
                <Label>Address Line 1</Label>
                <Input
                  value={editAddress.line1}
                  onChange={(e) => setEditAddress({ ...editAddress, line1: e.target.value })}
                  placeholder="Street address"
                />
              </div>
              <div>
                <Label>Address Line 2</Label>
                <Input
                  value={editAddress.line2 ?? ""}
                  onChange={(e) => setEditAddress({ ...editAddress, line2: e.target.value })}
                  placeholder="Apt, suite (optional)"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>City</Label>
                  <Input
                    value={editAddress.city ?? ""}
                    onChange={(e) => setEditAddress({ ...editAddress, city: e.target.value })}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    value={editAddress.state ?? ""}
                    onChange={(e) => setEditAddress({ ...editAddress, state: e.target.value })}
                    placeholder="State (optional)"
                  />
                </div>
              </div>
              <div>
                <Label>Postal Code</Label>
                <Input
                  value={editAddress.postal_code ?? ""}
                  onChange={(e) => setEditAddress({ ...editAddress, postal_code: e.target.value })}
                  placeholder="Postal code"
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="editIsDefault"
                  checked={editAddress.is_default}
                  onChange={(e) => setEditAddress({ ...editAddress, is_default: e.target.checked })}
                />
                <Label htmlFor="editIsDefault">Set as default address</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowEditAddress(false)}>
                  Cancel
                </Button>
                <Button onClick={() => updateAddress.mutate(editAddress)}>Update Address</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
