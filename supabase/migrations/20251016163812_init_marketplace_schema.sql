-- =========================================================
-- Extensions (bcrypt via pgcrypto)
-- =========================================================
create extension if not exists pgcrypto schema extensions;

-- =========================================================
-- Helper: force all emails to lowercase+trim on insert/update
-- =========================================================
create or replace function public.enforce_lower_email()
returns trigger
language plpgsql
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

-- =========================================================
-- USER (reserved word -> quoted)
-- =========================================================
create table if not exists public."user" (
  id             bigserial primary key,
  email          text not null unique,
  password_hash  text not null,
  role           text not null,
  created_at     timestamptz not null default now()
);

drop trigger if exists trg_user_lower_email on public."user";
create trigger trg_user_lower_email
before insert or update on public."user"
for each row execute function public.enforce_lower_email();

-- Case-insensitive unique index on email
create unique index if not exists user_email_unique_ci
  on public."user"(lower(email));

-- =========================================================
-- PROFILE (1:1 user<->profile)
-- =========================================================
create table if not exists public.profile (
  id          bigserial primary key,
  user_id     bigint not null unique
              references public."user"(id) on update cascade on delete cascade,
  full_name   text not null,
  university  text,
  faculty     text,
  year        int
);

create index if not exists idx_profile_user_id on public.profile(user_id);

-- =========================================================
-- ADDRESS (1:N user->address)
-- =========================================================
create table if not exists public.address (
  id           bigserial primary key,
  user_id      bigint not null
               references public."user"(id) on update cascade on delete cascade,
  label        text,
  line1        text not null,
  line2        text,
  city         text not null,
  state        text,
  postal_code  text not null,
  is_default   boolean not null default false
);

create index if not exists idx_address_user_id on public.address(user_id);
create index if not exists idx_address_is_default on public.address(user_id, is_default);

-- =========================================================
-- PRODUCT
-- =========================================================
create table if not exists public.product (
  id           bigserial primary key,
  title        text not null,
  description  text,
  price        numeric(12,2) not null check (price >= 0),
  stock        int not null default 0 check (stock >= 0),
  image_url    text,
  created_at   timestamptz not null default now()
);

-- =========================================================
-- CATEGORY (self-referencing; parent->children)
-- =========================================================
create table if not exists public.category (
  id         bigserial primary key,
  name       text not null unique,
  parent_id  bigint references public.category(id) on update cascade on delete set null
);

create index if not exists idx_category_parent_id on public.category(parent_id);

-- =========================================================
-- PRODUCT_CATEGORY (N:M product<->category)
-- =========================================================
create table if not exists public.product_category (
  product_id  bigint not null references public.product(id) on update cascade on delete cascade,
  category_id bigint not null references public.category(id) on update cascade on delete cascade,
  primary key (product_id, category_id)
);

-- =========================================================
-- CART (1:1 user<->cart)
-- =========================================================
create table if not exists public.cart (
  id          bigserial primary key,
  user_id     bigint not null unique
              references public."user"(id) on update cascade on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists idx_cart_user_id on public.cart(user_id);

-- =========================================================
-- CART_ITEM (1:N cart->items)
-- =========================================================
create table if not exists public.cart_item (
  id          bigserial primary key,
  cart_id     bigint not null references public.cart(id) on update cascade on delete cascade,
  product_id  bigint not null references public.product(id) on update cascade on delete restrict,
  qty         int not null check (qty > 0),
  unit_price  numeric(12,2) not null check (unit_price >= 0)
);

create index if not exists idx_cart_item_cart_id on public.cart_item(cart_id);
create index if not exists idx_cart_item_product_id on public.cart_item(product_id);

-- =========================================================
-- ORDER (reserved word -> quoted)
-- =========================================================
create table if not exists public."order" (
  id            bigserial primary key,
  user_id       bigint not null
                references public."user"(id) on update cascade on delete cascade,
  placed_at     timestamptz not null default now(),
  status        text not null default 'pending',
  total_amount  numeric(12,2) not null check (total_amount >= 0),
  address_id    bigint not null
                references public.address(id) on update cascade on delete restrict
);

create index if not exists idx_order_user_id on public."order"(user_id);
create index if not exists idx_order_address_id on public."order"(address_id);
create index if not exists idx_order_status on public."order"(status);

-- =========================================================
-- ORDER_ITEM (1:N order->items)
-- =========================================================
create table if not exists public.order_item (
  id          bigserial primary key,
  order_id    bigint not null references public."order"(id) on update cascade on delete cascade,
  product_id  bigint not null references public.product(id) on update cascade on delete restrict,
  qty         int not null check (qty > 0),
  unit_price  numeric(12,2) not null check (unit_price >= 0),
  line_total  numeric(12,2) generated always as (qty * unit_price) stored
);

create index if not exists idx_order_item_order_id on public.order_item(order_id);
create index if not exists idx_order_item_product_id on public.order_item(product_id);

-- =========================================================
-- PAYMENT (1:1 order<->payment)
-- =========================================================
create table if not exists public.payment (
  id         bigserial primary key,
  order_id   bigint not null unique
             references public."order"(id) on update cascade on delete cascade,
  amount     numeric(12,2) not null check (amount >= 0),
  status     text not null default 'unpaid',
  paid_at    timestamptz
);

create index if not exists idx_payment_status on public.payment(status);

-- =========================================================
-- SHIPMENT (1:1 order<->shipment)
-- =========================================================
create table if not exists public.shipment (
  id           bigserial primary key,
  order_id     bigint not null unique
               references public."order"(id) on update cascade on delete cascade,
  carrier      text,
  tracking_no  text unique,
  status       text not null default 'preparing',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_shipment_status on public.shipment(status);

-- Auto-update updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_shipment_touch on public.shipment;
create trigger trg_shipment_touch
before update on public.shipment
for each row execute function public.touch_updated_at();

-- =========================================================
-- Row Level Security (RLS)
--  • ENABLE on all tables EXCEPT: product, product_category, category
--    (those three remain without RLS so they are freely readable)
-- =========================================================

-- Enable RLS on user-scoped/operational tables
alter table public."user"      enable row level security;
alter table public.profile     enable row level security;
alter table public.address     enable row level security;
alter table public.cart        enable row level security;
alter table public.cart_item   enable row level security;
alter table public."order"     enable row level security;
alter table public.order_item  enable row level security;
alter table public.payment     enable row level security;
alter table public.shipment    enable row level security;

-- Keep RLS disabled on public catalog tables
alter table public.product           disable row level security;
alter table public.product_category  disable row level security;
alter table public.category          disable row level security;
