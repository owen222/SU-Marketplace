import { Link } from "react-router-dom";

export type ProductCardModel = {
  id: number;
  title: string;
  price: number;
  stock: number;
  image_url?: string | null;
  description?: string | null;
};

export function ProductCard({ product }: { product: ProductCardModel }) {
  const available = Number(product.stock ?? 0);

  return (
    <div className="hover:shadow-lg transition-shadow cursor-pointer rounded-2xl border">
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

      <div className="p-4 space-y-2">
        <div className="text-lg font-medium line-clamp-1">{product.title}</div>
        <div className="text-2xl font-bold">${product.price.toFixed(2)}</div>

        <div className="text-sm text-muted-foreground">
          {available > 10
            ? "In stock"
            : available > 0
            ? `Stock: ${available}`
            : "Out of stock"}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2 text-primary-foreground"
          aria-label={`View details for ${product.title}`}
        >
          View Details
        </Link>
      </div>
    </div>
  );
}
