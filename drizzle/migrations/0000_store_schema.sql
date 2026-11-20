-- Roles
create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
grant execute on function public.admin_exists() to anon, authenticated;

-- First signed-in user becomes admin only while no admin exists yet.
create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  perform pg_advisory_xact_lock(424242);
  if exists (select 1 from public.user_roles where role = 'admin') then
    return public.has_role(auth.uid(), 'admin');
  end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), 'admin');
  return true;
end;
$$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

-- Shared updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Products
create sequence public.product_code_combo_seq;
create sequence public.product_code_jeans_seq;
create sequence public.product_code_tops_seq;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 150),
  description text not null default '' check (char_length(description) <= 4000),
  price numeric(10,2) not null check (price >= 0),
  category text not null check (category in ('combo','jeans','tops')),
  model_name text not null default '' check (char_length(model_name) <= 100),
  model_number text not null default '' check (char_length(model_number) <= 60),
  model_details text not null default '' check (char_length(model_details) <= 1000),
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.assign_product_code()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  prefix text;
  n bigint;
begin
  if new.code is null or btrim(new.code) = '' then
    if new.category = 'combo' then prefix := 'CB'; n := nextval('public.product_code_combo_seq');
    elsif new.category = 'jeans' then prefix := 'JN'; n := nextval('public.product_code_jeans_seq');
    else prefix := 'TP'; n := nextval('public.product_code_tops_seq');
    end if;
    new.code := prefix || lpad(n::text, 3, '0');
  end if;
  return new;
end;
$$;

create trigger products_assign_code before insert on public.products
  for each row execute function public.assign_product_code();
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone can view active products" on public.products
  for select to anon, authenticated using (active or public.has_role(auth.uid(), 'admin'));
create policy "Admins can add products" on public.products
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can edit products" on public.products
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete products" on public.products
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Product images
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  storage_path text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images(product_id, position);
grant select on public.product_images to anon;
grant select, insert, update, delete on public.product_images to authenticated;
grant all on public.product_images to service_role;
alter table public.product_images enable row level security;
create policy "Anyone can view images of visible products" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and (p.active or public.has_role(auth.uid(), 'admin')))
  );
create policy "Admins manage product images" on public.product_images
  for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Product sizes & stock
create table public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null check (char_length(size) between 1 and 20),
  stock int not null default 0 check (stock >= 0),
  position int not null default 0,
  unique (product_id, size)
);
create index product_sizes_product_idx on public.product_sizes(product_id, position);
grant select on public.product_sizes to anon;
grant select, insert, update, delete on public.product_sizes to authenticated;
grant all on public.product_sizes to service_role;
alter table public.product_sizes enable row level security;
create policy "Anyone can view sizes of visible products" on public.product_sizes
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and (p.active or public.has_role(auth.uid(), 'admin')))
  );
create policy "Admins manage product sizes" on public.product_sizes
  for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Website settings (single row)
create table public.website_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger website_settings_touch before update on public.website_settings
  for each row execute function public.touch_updated_at();
grant select on public.website_settings to anon;
grant select, insert, update on public.website_settings to authenticated;
grant all on public.website_settings to service_role;
alter table public.website_settings enable row level security;
create policy "Anyone can read website settings" on public.website_settings
  for select to anon, authenticated using (true);
create policy "Admins can create website settings" on public.website_settings
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update website settings" on public.website_settings
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.website_settings (id, data) values (1, '{}'::jsonb);

-- Stock log
create table public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_code text not null,
  size text not null,
  change int not null,
  stock_after int not null,
  reason text not null default 'order' check (reason in ('order','manual')),
  note text not null default '' check (char_length(note) <= 300),
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select on public.stock_adjustments to authenticated;
grant all on public.stock_adjustments to service_role;
alter table public.stock_adjustments enable row level security;
create policy "Admins can view the stock log" on public.stock_adjustments
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Deduct stock for a confirmed WhatsApp order (admin only, never below zero)
create or replace function public.record_confirmed_order(_size_id uuid, _quantity int, _note text default '')
returns int language plpgsql security definer set search_path = public as $$
declare
  s record;
  new_stock int;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only admins can update stock';
  end if;
  if _quantity is null or _quantity < 1 then
    raise exception 'Quantity must be at least 1';
  end if;
  select ps.id, ps.size, ps.stock, p.id as product_id, p.name, p.code into s
    from public.product_sizes ps join public.products p on p.id = ps.product_id
    where ps.id = _size_id for update of ps;
  if not found then
    raise exception 'Size not found';
  end if;
  if s.stock < _quantity then
    raise exception 'Only % in stock for size %', s.stock, s.size;
  end if;
  update public.product_sizes set stock = stock - _quantity where id = _size_id returning stock into new_stock;
  insert into public.stock_adjustments (product_id, product_name, product_code, size, change, stock_after, reason, note, created_by)
    values (s.product_id, s.name, s.code, s.size, -_quantity, new_stock, 'order', left(coalesce(_note, ''), 300), auth.uid());
  return new_stock;
end;
$$;
revoke execute on function public.record_confirmed_order(uuid, int, text) from public, anon;
grant execute on function public.record_confirmed_order(uuid, int, text) to authenticated;