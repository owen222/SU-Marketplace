import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { useTrackClick } from "@/lib/Recommendation";
import { Button } from "@/components/ui/button";

export type ProductCardModel = {
  id: number;
  title: string;
  price: number;
  stock: number;
  image_url?: string | null;
  description?: string | null;
  category_id?: number; // Added category_id
};

export function ProductCard({ product }: { product: ProductCardModel }) {
  const available = Number(product.stock ?? 0);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mutateAsync: useTrack } = useTrackClick();

  const handleViewDetails = () => {
    if (user?.id && product.category_id) {
      useTrack({
        userId: user.id,
        categoryId: product.category_id,
      });
    }
    navigate(`/product/${product.id}`);
  };

  return (
    <div
      className="hover:shadow-lg transition-shadow cursor-pointer rounded-2xl border flex flex-col h-full"
      onClick={handleViewDetails}
    >
      <div className="aspect-square bg-muted rounded-t-2xl overflow-hidden flex items-center justify-center">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.title}
            className="object-cover w-full h-full"
          />
        ) : (
          <span className="text-muted-foreground">No image</span>
        )}
      </div>

      <div className="p-4 space-y-2 flex flex-col flex-1">
        <div className="text-lg font-medium line-clamp-1">{product.title}</div>
        <div className="text-2xl font-bold">${product.price.toFixed(2)}</div>

        <div className="text-sm text-muted-foreground flex-1">
          {available > 10
            ? "In stock"
            : available > 0
              ? `${available} Left`
              : "Out of stock"}
        </div>

        <Button
          onClick={(e) => {
            e.stopPropagation(); // Prevent double navigation if parent div is clicked
            handleViewDetails();
          }}
          className="mt-2 w-full"
          aria-label={`View details for ${product.title}`}
        >
          View Details
        </Button>
      </div>
    </div>
  );
}
