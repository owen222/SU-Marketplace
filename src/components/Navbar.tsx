// src/components/Navbar.tsx
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ShoppingCart, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/auth/AuthContext";

type NavbarProps = {
  /** New style (from your recent changes) */
  value?: string;                    // external committed value (keeps input in sync)
  onSearch?: (q: string) => void;    // debounced search callback

  /** Old style (from your previous app) */
  searchQuery?: string;              // controlled value from parent
  onSearchChange?: (q: string) => void;

  /** Common */
  showSearch?: boolean;              // optionally hide on detail pages
};

/**
 * Navbar Component
 * 
 * Main navigation bar with search functionality, user authentication controls.
 * Supports two prop styles for backward compatibility (value/onSearch OR searchQuery/onSearchChange).
 * Implements debounced search input (300ms delay) to reduce API calls.
 * 
 * Features:
 * - Debounced search input with local state management
 * - External value synchronization for "did you mean" suggestions
 * - User authentication controls (login/logout)
 * - Conditional search bar visibility
 */
export function Navbar({
  value,
  onSearch,
  searchQuery,
  onSearchChange,
  showSearch = true,
}: NavbarProps) {
  // unify props so either style works
  const externalValue = value ?? searchQuery ?? "";
  const externalOnSearch = onSearch ?? onSearchChange;

  const [text, setText] = useState(externalValue);
  const timerRef = useRef<number | null>(null);

  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut, role } = useAuth();

  // Keep local input synced when parent updates (e.g., picking a suggestion)
  useEffect(() => {
    if (externalValue !== text) setText(externalValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalValue]);

  // Debounce search callback to reduce API calls
  // Waits 300ms after user stops typing before triggering search
  useEffect(() => {
    if (!externalOnSearch) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => externalOnSearch(text), 300);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [text, externalOnSearch]);

  // Handle user logout: sign out, show toast, redirect to login
  const handleLogout = () => {
    signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur border-b">
      <div className="container mx-auto px-4 h-16 flex items-center gap-4">
        <h1
          className="text-xl font-semibold cursor-pointer select-none"
          onClick={() => navigate("/")}
        >
          SU Marketplace
        </h1>

        {showSearch && (
          <div className="flex-1 max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search for textbooks, calculators, electronics..."
                className="pl-9 pr-3 py-2"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Search products"
              />
            </div>
          </div>
        )}

        <nav className="flex items-center gap-3">
          {user ? (
            <>
              {role === "admin" && (
                <Button variant="outline" onClick={() => navigate("/admin")}>
                  Admin Panel
                </Button>
              )}

              {role !== "admin" && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Cart"
                    title="Cart"
                    onClick={() => navigate("/buyer/cart")}
                  >
                    <ShoppingCart className="h-5 w-5" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Account"
                    title="Account"
                    onClick={() => navigate("/buyer/profile")}
                  >
                    <User className="h-5 w-5" />
                  </Button>
                </>
              )}

              <Button
                variant="ghost"
                size="icon"
                aria-label="Logout"
                title="Logout"
                onClick={handleLogout}
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <Button onClick={() => navigate("/login")}>Sign In</Button>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;



