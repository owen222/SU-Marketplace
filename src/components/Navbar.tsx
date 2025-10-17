import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ShoppingCart, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/auth/AuthContext";

type NavbarProps = {
  searchQuery?: string;                 // controlled value from parent
  onSearchChange?: (q: string) => void; // notify parent
  showSearch?: boolean;                 // optionally hide on detail pages
};

export const Navbar = ({ searchQuery, onSearchChange, showSearch = true }: NavbarProps) => {
  // local state only used if parent doesn't control it
  const [localQuery, setLocalQuery] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut } = useAuth();

  const handleLogout = () => {
    signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  const value = searchQuery ?? localQuery;
  const handleChange = (v: string) => {
    setLocalQuery(v);
    onSearchChange?.(v);
  };

  return (
    <header className="border-b sticky top-0 bg-background z-10">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold cursor-pointer" onClick={() => navigate("/")}>
            SU Marketplace
          </h1>

          {showSearch && (
            <div className="flex-1 max-w-2xl mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="search"
                  placeholder="Search for textbooks, calculators, electronics..."
                  className="pl-10"
                  value={value}
                  onChange={(e) => handleChange(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-4">
            {user ? (
              <>
                {user.role === "admin" && (
                  <Button variant="outline" onClick={() => navigate("/admin")}>Admin Panel</Button>
                )}
                {user.role !== "admin" && (
                  <>
                    <Button variant="ghost" size="icon" onClick={() => navigate("/buyer/cart")}>
                      <ShoppingCart className="h-5 w-5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => navigate("/buyer/profile")}>
                      <User className="h-5 w-5" />
                    </Button>
                  </>
                )}
                <Button variant="ghost" size="icon" onClick={handleLogout}>
                  <LogOut className="h-5 w-5" />
                </Button>
              </>
            ) : (
              <Button onClick={() => navigate("/login")}>Sign In</Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
