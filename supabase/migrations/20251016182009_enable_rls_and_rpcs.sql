-- =========================================================
-- Add product.image_url
-- =========================================================
ALTER TABLE public.product
  ADD COLUMN IF NOT EXISTS image_url text;  -- store public URL or storage path

-- =========================================================
-- RLS settings:
--  - ENABLE on everything except: product, product_category, category
-- =========================================================

-- Enable RLS
ALTER TABLE public."user"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.address     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_item   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."order"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment    ENABLE ROW LEVEL SECURITY;

-- Keep RLS OFF (disabled) for catalog tables
ALTER TABLE public.product           DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_category  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.category          DISABLE ROW LEVEL SECURITY;
