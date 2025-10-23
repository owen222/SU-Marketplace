-- =========================================================
-- INIT SCHEMA (Supabase auth.users integrated; original attributes kept)
-- =========================================================

-- Drop all tables (clean reset)
DROP TABLE IF EXISTS
  public.cart_item,
  public.cart,
  public.order_item,
  public."order",
  public.payment,
  public.shipment,
  public.address,
  public.product_category,
  public.category,
  public.product,
  public.profile,
  public."user"
CASCADE;

-- Extensions (as in original)
create extension if not exists pgcrypto schema extensions;

-- ---------------------------------------------------------
-- Helper: force all emails to lowercase+trim (original)
-- ---------------------------------------------------------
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
-- USER (keep original attributes; change id -> UUID referencing auth.users)
-- =========================================================
create table if not exists public."user" (
  id             uuid primary key references auth.users(id) on delete cascade,
  role           text not null,
  created_at     timestamptz not null default now()
);

-- Original trigger & CI unique index on email
drop trigger if exists trg_user_lower_email on public."user";
create trigger trg_user_lower_email
before insert or update on public."user"
for each row execute function public.enforce_lower_email();

-- =========================================================
-- PROFILE (keep original attributes; only user_id -> UUID)
-- =========================================================
create table if not exists public.profile (
  id          bigserial primary key,
  user_id     uuid not null unique
               references public."user"(id) on update cascade on delete cascade,
  full_name   text not null,
  university  text,
  faculty     text,
  year        int
);

create index if not exists idx_profile_user_id on public.profile(user_id);

-- =========================================================
-- ADDRESS (keep original attributes; only user_id -> UUID)
-- =========================================================
create table if not exists public.address (
  id           bigserial primary key,
  user_id      uuid not null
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
-- PRODUCT (original)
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
-- CATEGORY (original)
-- =========================================================
create table if not exists public.category (
  id         bigserial primary key,
  name       text not null unique,
  parent_id  bigint references public.category(id) on update cascade on delete set null
);

create index if not exists idx_category_parent_id on public.category(parent_id);

-- =========================================================
-- PRODUCT_CATEGORY (original)
-- =========================================================
create table if not exists public.product_category (
  product_id  bigint not null references public.product(id) on update cascade on delete cascade,
  category_id bigint not null references public.category(id) on update cascade on delete cascade,
  primary key (product_id, category_id)
);

-- =========================================================
-- CART (keep original attributes; only user_id -> UUID)
-- =========================================================
create table if not exists public.cart (
  id          bigserial primary key,
  user_id     uuid not null unique
               references public."user"(id) on update cascade on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists idx_cart_user_id on public.cart(user_id);

-- =========================================================
-- CART_ITEM (original)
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
-- ORDER (keep original attributes; only user_id -> UUID)
-- =========================================================
create table if not exists public."order" (
  id            bigserial primary key,
  user_id       uuid not null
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
-- ORDER_ITEM (original)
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
-- PAYMENT (original)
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
-- SHIPMENT (original)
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

-- Auto-update updated_at (original helper + trigger)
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
-- RLS (same set/tables as your original)
-- =========================================================
alter table public."user"      enable row level security;
alter table public.profile     enable row level security;
alter table public.address     enable row level security;
alter table public.cart        enable row level security;
alter table public.cart_item   enable row level security;
alter table public."order"     enable row level security;
alter table public.order_item  enable row level security;
alter table public.payment     enable row level security;
alter table public.shipment    enable row level security;

alter table public.product           disable row level security;
alter table public.product_category  disable row level security;
alter table public.category          disable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Insert a new row into public.profile
  -- It copies the id, email, and metadata from the auth.users 'new' record
  insert into public.profile (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name', -- Gets 'full_name' from sign-up data
    new.raw_user_meta_data->>'role'       -- Gets 'role' from sign-up data
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
