import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingCart, Star, Flag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/auth/AuthContext";
import { Navbar } from "@/components/Navbar";
import { mongoService } from "@/integrations/mongo/mongoService";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState } from "react";

type ProductRow = {
  id: number;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  image_url?: string | null;
};

type Review = {
  _id: string;
  productId: number;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

const ProductDetail = () => {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(5);
  const [reportStatus, setReportStatus] = useState<Record<string, { isReporting: boolean; isReported: boolean; reason: string }>>({});
  const reportReasons = ["Spam", "Abuse", "Inappropriate", "Other"]
  const [activeReportReviewId, setActiveReportReviewId] = useState<string | null>(null);

  const handleReport = async (reviewId: string) => {
    if (!user) {
      toast({
        title: "Please sign in to report",
        variant: "destructive",
      });
      return;
    }

    const reason = reportStatus[reviewId]?.reason;
    if (!reason) return;

    setReportStatus(prev => ({
      ...prev,
      [reviewId]: { ...prev[reviewId], isReporting: true },
    }));

    try {
      await mongoService.create("moderation_queue", {
        target: { type: "review", id: reviewId },
        status: "open",
        reports: [
          {
            user_id: user?.id || "anonymous",
            reason,
            timestamp: new Date().toISOString(),
          },
        ],
      });

      toast({ title: "Review reported. Thank you for your feedback." });
      
      setReportStatus(prev => ({
        ...prev,
        [reviewId]: { ...prev[reviewId], isReporting: false, isReported: true },
      }));
      setActiveReportReviewId(null);
    } catch (err) {
      toast({ title: "Failed to report review." });
      setReportStatus(prev => ({
        ...prev,
        [reviewId]: { ...prev[reviewId], isReporting: false },
      }));
    }
  };

  const { data: product, isLoading } = useQuery<ProductRow | null>({
    queryKey: ["product", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product")
        .select("*")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!productId && !isNaN(productId),
  });

  // Fetch reviews from MongoDB
  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      try {
        const result = await mongoService.read("reviews", { productId }, 100);
        console.log("MongoDB result:", result);
        
        // Handle different possible response structures
        if (Array.isArray(result)) {
          return result;
        }
        if (result?.documents && Array.isArray(result.documents)) {
          return result.documents;
        }
        if (result?.data && Array.isArray(result.data)) {
          return result.data;
        }
        return [];
      } catch (error) {
        console.error("Error fetching reviews:", error);
        return [];
      }
    },
    enabled: !!productId && !isNaN(productId),
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true,
  });

  // Fetch current profile names for reviewers to always show updated names
  const { data: profileNames = {} } = useQuery<Record<string, string>>({
    queryKey: ["reviewerProfiles", reviews.map(r => r.userId).join(",")],
    queryFn: async () => {
      if (reviews.length === 0) return {};
      
      const userIds = [...new Set(reviews.map(r => r.userId))];
      const { data: profiles } = await supabase
        .from("profile")
        .select("user_id, full_name")
        .in("user_id", userIds);
      
      const nameMap: Record<string, string> = {};
      profiles?.forEach(p => {
        nameMap[p.user_id] = p.full_name || "Anonymous";
      });
      
      return nameMap;
    },
    enabled: reviews.length > 0,
  });

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (!user) {
        toast({
          title: "Please sign in to add items to cart",
          variant: "destructive",
        });
        navigate("/login");
        throw new Error("User not logged in");
      }

      if (role !== 'buyer') {
        toast({
          title: "Only buyers can add items to cart",
          description: "Admin accounts cannot purchase items",
          variant: "destructive",
        });
        throw new Error("User is not a buyer");
      }

      if (!product) {
        throw new Error("Product data not available");
      }

      let cartId: number;

      const { data: existingCart, error: cartErr } = await supabase
        .from("cart")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cartErr) {
        throw new Error(`Error finding cart: ${cartErr.message}`);
      }

      if (existingCart) {
        cartId = existingCart.id;
      } else {
        const { data: newCart, error: createCartErr } = await supabase
          .from("cart")
          .insert({ user_id: user.id })
          .select("id")
          .single();

        if (createCartErr || !newCart) {
          throw new Error(
            `Could not create a new cart: ${createCartErr?.message || "Unknown error"}`
          );
        }
        cartId = newCart.id;
      }

      const { data: existingItem } = await supabase
        .from("cart_item")
        .select("id, qty")
        .eq("cart_id", cartId)
        .eq("product_id", productId)
        .maybeSingle();

      if (existingItem) {
        const { error } = await supabase
          .from("cart_item")
          .update({ qty: (existingItem.qty ?? 0) + 1 })
          .eq("id", existingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("cart_item").insert({
          cart_id: cartId,
          product_id: productId,
          qty: 1,
          unit_price: product.price,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({ title: "Added to cart!" });
      queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to cart",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add review mutation
  const addReviewMutation = useMutation({
    mutationFn: async () => {
      if (!user) {
        toast({
          title: "Please sign in to write a review",
          variant: "destructive",
        });
        navigate("/login");
        throw new Error("User not logged in");
      }

      if (!reviewText.trim()) {
        throw new Error("Review cannot be empty");
      }

      // Get user's profile name from the profile table (NOT from email)
      const { data: profileData } = await supabase
        .from("profile")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      
      const userName = profileData?.full_name || user.email?.split('@')[0] || "Anonymous";

      const reviewData = {
        productId,
        userId: user.id,
        userName,
        rating,
        comment: reviewText.trim(),
        createdAt: new Date().toISOString(),
      };

      console.log("Posting review:", reviewData);
      const result = await mongoService.create("reviews", reviewData);
      console.log("Review created:", result);
      
      return reviewData;
    },
    onSuccess: async () => {
      console.log("Review posted successfully, refetching...");
      toast({ title: "Review posted successfully!" });
      
      // Clear form
      setReviewText("");
      setRating(5);
      
      // Wait a moment for MongoDB to process
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Force refetch reviews
      await queryClient.invalidateQueries({ 
        queryKey: ["reviews", productId]
      });
      await queryClient.refetchQueries({ 
        queryKey: ["reviews", productId],
        type: 'active'
      });
    },
    onError: (error: Error) => {
      console.error("Error posting review:", error);
      toast({
        title: "Error posting review",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="container mx-auto max-w-6xl">
          <Skeleton className="h-10 w-32 mb-8" />
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="h-96 w-full" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/4" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="p-8">Product not found</div>;

  const available = product.stock;
  const averageRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-6xl">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Products
        </Button>

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          <div className="aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.title}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-muted-foreground">No image available</span>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">{product.title}</h1>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(Number(averageRating))
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  {averageRating} ({reviews.length} reviews)
                </span>
              </div>
            </div>

            <div>
              <p className="text-4xl font-bold">${product.price.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground mt-2">
                {available > 10
                  ? "In stock"
                  : available > 0
                    ? `${available} Left`
                    : "Out of stock"}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold mb-2">Description</h2>
              <p className="text-muted-foreground">{product.description}</p>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={() => addToCartMutation.mutate()}
              disabled={available === 0 || addToCartMutation.isPending || (user && role !== 'buyer')}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {addToCartMutation.isPending 
                ? "Adding..." 
                : !user 
                  ? "Add to Cart" 
                  : role !== 'buyer' 
                    ? "Not Available for Admins" 
                    : "Add to Cart"}
            </Button>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-12 space-y-8">
          <div>
            <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>

            {/* Write Review Section */}
            <Card className="mb-8">
              <CardHeader>
                <h3 className="text-lg font-semibold">Write a Review</h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="focus:outline-none transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-8 w-8 cursor-pointer ${
                            star <= rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Your Review</label>
                  <Textarea
                    placeholder="Share your thoughts about this product..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                </div>

                <Button
                  onClick={() => addReviewMutation.mutate()}
                  disabled={!reviewText.trim() || addReviewMutation.isPending}
                  className="w-full"
                >
                  {addReviewMutation.isPending ? "Posting..." : "Post Review"}
                </Button>
              </CardContent>
            </Card>

            {/* Reviews List */}
            <div className="space-y-4">
              {reviewsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <CardContent className="pt-6">
                        <Skeleton className="h-20 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : reviews.length > 0 ? (
                reviews
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((review) => {
                    // Use current profile name if available, otherwise fall back to stored userName
                    const displayName = profileNames[review.userId] || review.userName;
                    const status = reportStatus[review._id] ?? {isReporting: false, isReported: false, reason: reportReasons[0]};
                    
                    return (
                      <Card key={review._id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start gap-4">
                            <Avatar>
                              <AvatarFallback>
                                {displayName.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <div>
                                  <p className="font-semibold">{displayName}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {new Date(review.createdAt).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                  </p>
                                </div>
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < review.rating
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-gray-300"
                                      }`}
                                    />
                                  ))}
                                  <div className="relative">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={reportStatus[review._id]?.isReported}
                                      onClick={() => {
                                        if (!user) {
                                          toast({
                                            title: "Please sign in to report",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        setActiveReportReviewId(
                                          activeReportReviewId === review._id ? null : review._id
                                        );
                                      }}
                                      className="flex ml-3 items-center gap-1"
                                    >
                                      <Flag className="h-4 w-4" />
                                      {reportStatus[review._id]?.isReported ? "Reported" : "Report"}
                                    </Button>

                                    {/* Dropdown */}
                                    {activeReportReviewId === review._id && !reportStatus[review._id]?.isReported && (
                                      <div className="absolute right-0 mt-1 p-2 border rounded-md bg-gray-50 space-y-2 w-56 z-10">
                                        <label className="block text-sm font-medium text-gray-700">Select reason</label>
                                        <select
                                          value={reportStatus[review._id]?.reason || ""}
                                          onChange={(e) =>
                                            setReportStatus(prev => ({
                                              ...prev,
                                              [review._id]: { ...prev[review._id], reason: e.target.value },
                                            }))
                                          }
                                          className="w-full border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
                                        >
                                          <option value="">-- Choose reason --</option>
                                          {reportReasons.map(reason => (
                                            <option key={reason} value={reason.toLowerCase()}>
                                              {reason}
                                            </option>
                                          ))}
                                        </select>

                                        <Button
                                          size="sm"
                                          onClick={() => handleReport(review._id)}
                                          disabled={!reportStatus[review._id]?.reason || reportStatus[review._id]?.isReporting}
                                          className="w-full"
                                        >
                                          {reportStatus[review._id]?.isReporting ? "Reporting..." : "Submit"}
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <p className="text-muted-foreground">{review.comment}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
              ) : (
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">
                      No reviews yet. Be the first to review this product!
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;

