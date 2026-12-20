-- Additive follow-up: invoice due dates and restock helper data stays on products.

alter table invoices add column if not exists due_at timestamptz;

update invoices
set due_at = issued_at + interval '14 days'
where due_at is null;

create index if not exists invoices_due_at_idx on invoices (company_id, due_at);

create or replace function create_sale(
  p_company_id bigint,
  p_customer_id bigint,
  p_items jsonb
) returns bigint
language plpgsql
as $$
declare
  v_order_id bigint;
  v_total numeric(12, 2) := 0;
  v_item jsonb;
  v_product products%rowtype;
  v_qty integer;
  v_invoice_number text;
  v_seq integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Sale must include at least one item';
  end if;

  if p_customer_id is not null then
    if not exists (
      select 1 from customers
      where id = p_customer_id and company_id = p_company_id
    ) then
      raise exception 'Customer not found';
    end if;
  end if;

  insert into orders (company_id, customer_id, status, total)
  values (p_company_id, p_customer_id, 'completed', 0)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantity must be greater than zero';
    end if;

    select * into v_product
    from products
    where id = (v_item->>'product_id')::bigint
      and company_id = p_company_id
    for update;

    if not found then
      raise exception 'Product not found';
    end if;

    if v_product.stock_qty < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    insert into order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_product.id, v_qty, v_product.unit_price);

    update products
    set stock_qty = stock_qty - v_qty,
        updated_at = now()
    where id = v_product.id;

    v_total := v_total + (v_product.unit_price * v_qty);
  end loop;

  update orders set total = v_total where id = v_order_id;

  select coalesce(max(nullif(regexp_replace(invoice_number, '\D', '', 'g'), '')::integer), 0) + 1
    into v_seq
  from invoices
  where company_id = p_company_id;

  v_invoice_number := 'INV-' || lpad(v_seq::text, 4, '0');

  insert into invoices (
    company_id, order_id, customer_id, invoice_number, status, amount, due_at
  ) values (
    p_company_id, v_order_id, p_customer_id, v_invoice_number, 'unpaid', v_total,
    now() + interval '14 days'
  );

  return v_order_id;
end;
$$;
