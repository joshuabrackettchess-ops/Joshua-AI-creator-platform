-- Store and company operations schema for Supabase Postgres.
-- Apply with the SQL editor or `supabase db push` after linking a project
-- that is meant for this app. Do not apply this to unrelated existing projects.

create table if not exists public.companies (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  name text not null,
  sku text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, sku)
);

create table if not exists public.customers (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  customer_id bigint references public.customers (id) on delete set null,
  status text not null default 'completed' check (status in ('completed', 'cancelled')),
  total numeric(12, 2) not null default 0 check (total >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint not null references public.products (id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);

create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  order_id bigint not null unique references public.orders (id) on delete cascade,
  customer_id bigint references public.customers (id) on delete set null,
  invoice_number text not null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  amount numeric(12, 2) not null check (amount >= 0),
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (company_id, invoice_number)
);

create index if not exists products_company_id_idx on public.products (company_id);
create index if not exists customers_company_id_idx on public.customers (company_id);
create index if not exists orders_company_id_idx on public.orders (company_id);
create index if not exists orders_customer_id_idx on public.orders (customer_id);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists invoices_company_id_idx on public.invoices (company_id);
create index if not exists invoices_customer_id_idx on public.invoices (customer_id);
create index if not exists invoices_status_idx on public.invoices (company_id, status);

create or replace function public.create_sale(
  p_company_id bigint,
  p_customer_id bigint,
  p_items jsonb
) returns bigint
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_order_id bigint;
  v_total numeric(12, 2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_invoice_number text;
  v_seq integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Sale must include at least one item';
  end if;

  if p_customer_id is not null then
    if not exists (
      select 1 from public.customers
      where id = p_customer_id and company_id = p_company_id
    ) then
      raise exception 'Customer not found';
    end if;
  end if;

  insert into public.orders (company_id, customer_id, status, total)
  values (p_company_id, p_customer_id, 'completed', 0)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantity must be greater than zero';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::bigint
      and company_id = p_company_id
    for update;

    if not found then
      raise exception 'Product not found';
    end if;

    if v_product.stock_qty < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    insert into public.order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_product.id, v_qty, v_product.unit_price);

    update public.products
    set stock_qty = stock_qty - v_qty,
        updated_at = now()
    where id = v_product.id;

    v_total := v_total + (v_product.unit_price * v_qty);
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  select coalesce(max(nullif(regexp_replace(invoice_number, '\D', '', 'g'), '')::integer), 0) + 1
    into v_seq
  from public.invoices
  where company_id = p_company_id;

  v_invoice_number := 'INV-' || lpad(v_seq::text, 4, '0');

  insert into public.invoices (
    company_id, order_id, customer_id, invoice_number, status, amount
  ) values (
    p_company_id, v_order_id, p_customer_id, v_invoice_number, 'unpaid', v_total
  );

  return v_order_id;
end;
$$;

alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.invoices enable row level security;

-- First version uses the server-side service role key, which bypasses RLS.
-- These grants keep the Data API reachable after the 2026 default-grant change.
-- Tighten policies before exposing the publishable key to browsers for writes.

grant select, insert, update, delete on public.companies to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.customers to service_role;
grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update, delete on public.invoices to service_role;

grant usage, select on all sequences in schema public to service_role;
grant execute on function public.create_sale(bigint, bigint, jsonb) to service_role;

revoke all on public.companies from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.customers from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
revoke all on public.invoices from anon, authenticated;
