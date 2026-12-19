-- Aplicada en el proyecto yoorbelle: descuentos con temporizador, agotados, carrusel de banners y alta automática del administrador.
alter table public.products
  add column if not exists discount_pct numeric not null default 0 check (discount_pct>=0 and discount_pct<=90),
  add column if not exists discount_ends timestamptz,
  add column if not exists soldout boolean not null default false;
create table if not exists public.banners(id uuid primary key default gen_random_uuid(),image_url text not null,title text,link text default '#tienda',sort int default 0,active boolean not null default true,starts_at timestamptz,ends_at timestamptz,created_at timestamptz default now());
-- settings nuevos: carousel_seconds, g_disc_pct, g_disc_ends, g_disc_label
-- función disc_pct(product) y create_order() recalculan el precio con descuento en el servidor.
-- tabla admin_emails + trigger auto_admin: quien se registre con un correo de esa lista queda como administrador.
-- Migración 3: orders.phone, attended, attended_at, quote_discount, quoted_at; settings.yape; create_order(p_name,p_note,p_items,p_phone) guarda el WhatsApp del cliente.
