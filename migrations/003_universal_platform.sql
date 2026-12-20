-- Universal business platform foundation.
-- Additive changes on top of the store operations schema.

alter table companies add column if not exists business_type text;
alter table companies add column if not exists industry text;
alter table companies add column if not exists address text;
alter table companies add column if not exists phone text;
alter table companies add column if not exists email text;
alter table companies add column if not exists logo_url text;
alter table companies add column if not exists employee_count integer not null default 1;
alter table companies add column if not exists location_count integer not null default 1;
alter table companies add column if not exists currency text not null default 'USD';
alter table companies add column if not exists tax_rate numeric(6, 3) not null default 0;
alter table companies add column if not exists tax_name text not null default 'Sales tax';
alter table companies add column if not exists hours text;
alter table companies add column if not exists setup_complete boolean not null default false;
alter table companies add column if not exists theme text not null default 'light';

alter table products add column if not exists barcode text;
alter table products add column if not exists description text;
alter table products add column if not exists category text;
alter table products add column if not exists brand text;
alter table products add column if not exists image_url text;
alter table products add column if not exists cost numeric(12, 2) not null default 0;
alter table products add column if not exists unit text not null default 'each';
alter table products add column if not exists item_kind text not null default 'product';
alter table products add column if not exists supplier_id bigint;
alter table products add column if not exists location_id bigint;
alter table products add column if not exists expires_on date;
alter table products add column if not exists lot_number text;
alter table products add column if not exists variation text;

alter table customers add column if not exists address text;
alter table customers add column if not exists preferences text;
alter table customers add column if not exists loyalty_points integer not null default 0;
alter table customers add column if not exists balance numeric(12, 2) not null default 0;

alter table orders add column if not exists location_id bigint;
alter table orders add column if not exists channel text not null default 'in_store';
alter table orders add column if not exists order_type text not null default 'sale';
alter table orders add column if not exists subtotal numeric(12, 2) not null default 0;
alter table orders add column if not exists discount_amount numeric(12, 2) not null default 0;
alter table orders add column if not exists tax_amount numeric(12, 2) not null default 0;
alter table orders add column if not exists notes text;

alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('new', 'processing', 'pending', 'ready', 'completed', 'delivered', 'cancelled', 'refunded'));

alter table invoices add column if not exists document_type text not null default 'invoice';

create table if not exists locations (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  name text not null,
  kind text not null default 'store' check (kind in ('store', 'warehouse', 'kitchen', 'office')),
  address text,
  created_at timestamptz not null default now()
);

create table if not exists storage_bins (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  location_id bigint not null references locations (id) on delete cascade,
  aisle text,
  shelf text,
  bin text,
  label text not null
);

create table if not exists company_modules (
  company_id bigint not null references companies (id) on delete cascade,
  module_key text not null,
  enabled boolean not null default true,
  primary key (company_id, module_key)
);

create table if not exists units (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  name text not null,
  unique (company_id, name)
);

create table if not exists users (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  name text not null,
  email text not null,
  password_hash text not null,
  role text not null default 'cashier',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, email)
);

create table if not exists sessions (
  id bigint generated always as identity primary key,
  user_id bigint not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists employees (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  user_id bigint references users (id) on delete set null,
  name text not null,
  role text not null,
  phone text,
  email text,
  hourly_rate numeric(12, 2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists time_entries (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  employee_id bigint not null references employees (id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz
);

create table if not exists suppliers (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  notes text,
  balance numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists purchase_orders (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  supplier_id bigint not null references suppliers (id),
  location_id bigint references locations (id),
  status text not null default 'draft' check (status in ('draft', 'ordered', 'received', 'cancelled')),
  expected_on date,
  total numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists purchase_order_items (
  id bigint generated always as identity primary key,
  purchase_order_id bigint not null references purchase_orders (id) on delete cascade,
  product_id bigint not null references products (id),
  quantity integer not null check (quantity > 0),
  unit_cost numeric(12, 2) not null default 0
);

create table if not exists payments (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  order_id bigint references orders (id) on delete set null,
  invoice_id bigint references invoices (id) on delete set null,
  method text not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table if not exists expenses (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  category text not null,
  vendor text,
  amount numeric(12, 2) not null check (amount >= 0),
  incurred_on date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists stock_movements (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  product_id bigint not null references products (id),
  location_id bigint references locations (id),
  quantity integer not null,
  reason text not null,
  reference text,
  created_at timestamptz not null default now()
);

create table if not exists recipes (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  product_id bigint not null references products (id) on delete cascade,
  name text not null,
  unique (company_id, product_id)
);

create table if not exists recipe_items (
  id bigint generated always as identity primary key,
  recipe_id bigint not null references recipes (id) on delete cascade,
  ingredient_id bigint not null references products (id),
  quantity integer not null check (quantity > 0)
);

create table if not exists dining_tables (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  name text not null,
  seats integer not null default 2,
  status text not null default 'open' check (status in ('open', 'seated', 'reserved'))
);

create table if not exists work_orders (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  title text not null,
  kind text not null default 'service' check (kind in ('service', 'manufacturing', 'delivery')),
  status text not null default 'new' check (status in ('new', 'processing', 'pending', 'ready', 'completed', 'cancelled')),
  customer_id bigint references customers (id) on delete set null,
  assignee text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists work_order_materials (
  id bigint generated always as identity primary key,
  work_order_id bigint not null references work_orders (id) on delete cascade,
  product_id bigint not null references products (id),
  quantity integer not null check (quantity > 0)
);

create table if not exists notifications (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id bigint generated always as identity primary key,
  company_id bigint references companies (id) on delete cascade,
  user_id bigint references users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id bigint,
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists custom_fields (
  id bigint generated always as identity primary key,
  company_id bigint not null references companies (id) on delete cascade,
  entity text not null,
  name text not null,
  field_type text not null default 'text',
  unique (company_id, entity, name)
);

create index if not exists locations_company_id_idx on locations (company_id);
create index if not exists users_company_id_idx on users (company_id);
create index if not exists employees_company_id_idx on employees (company_id);
create index if not exists suppliers_company_id_idx on suppliers (company_id);
create index if not exists purchase_orders_company_id_idx on purchase_orders (company_id);
create index if not exists payments_company_id_idx on payments (company_id);
create index if not exists expenses_company_id_idx on expenses (company_id);
create index if not exists stock_movements_company_id_idx on stock_movements (company_id);
create index if not exists notifications_company_id_idx on notifications (company_id);
create index if not exists audit_logs_company_id_idx on audit_logs (company_id);
create index if not exists products_barcode_idx on products (company_id, barcode);

insert into locations (company_id, name, kind)
select c.id, c.name || ' main', 'store'
from companies c
where not exists (
  select 1 from locations l where l.company_id = c.id
);

update companies
set industry = coalesce(industry, 'retail'),
    business_type = coalesce(business_type, 'store'),
    setup_complete = true
where setup_complete = false
  and exists (select 1 from products p where p.company_id = companies.id);
