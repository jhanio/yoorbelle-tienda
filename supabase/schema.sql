-- Yoorbelle: ejecutar completo en Supabase > SQL Editor
create table categories(slug text primary key,label text not null,sort int default 0);
create table products(id uuid primary key default gen_random_uuid(),name text not null,
  category text not null references categories(slug) on update cascade,
  price numeric(8,2) not null check(price>=0),detail text default '',image_url text,
  motif int default 0,active boolean default true,sort int default 0,created_at timestamptz default now());
create table settings(key text primary key,value text not null);
create table admins(user_id uuid primary key references auth.users on delete cascade);
create sequence order_seq;
create table orders(id uuid primary key default gen_random_uuid(),code text unique not null,customer text,note text,
  items jsonb not null,total numeric(10,2) not null,status text not null default 'nuevo',created_at timestamptz default now());

create function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from admins where user_id=auth.uid()) $$;

alter table categories enable row level security; alter table products enable row level security;
alter table settings enable row level security; alter table admins enable row level security; alter table orders enable row level security;
create policy "ver categorias" on categories for select using(true);
create policy "ver productos" on products for select using(active or is_admin());
create policy "ver ajustes" on settings for select using(true);
create policy "ver mi admin" on admins for select to authenticated using(user_id=auth.uid());
create policy "admin categorias" on categories for all to authenticated using(is_admin()) with check(is_admin());
create policy "admin productos" on products for all to authenticated using(is_admin()) with check(is_admin());
create policy "admin ajustes" on settings for all to authenticated using(is_admin()) with check(is_admin());
create policy "admin pedidos" on orders for all to authenticated using(is_admin()) with check(is_admin());

-- El cliente crea pedidos solo por esta función: recalcula precios en el servidor.
create function create_order(p_name text,p_note text,p_items jsonb) returns jsonb
language plpgsql security definer set search_path=public as $$
declare v_total numeric:=0; v_items jsonb:='[]'; it jsonb; pr products%rowtype; v_q int; v_code text;
begin
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 60 then raise exception 'pedido vacio'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_q:=(it->>'q')::int;
    select * into pr from products where id=(it->>'id')::uuid and active;
    if not found or v_q not between 1 and 99 then raise exception 'producto invalido'; end if;
    v_total:=v_total+pr.price*v_q;
    v_items:=v_items||jsonb_build_object('id',pr.id,'name',pr.name,'price',pr.price,'q',v_q);
  end loop;
  v_code:='YB-'||to_char(now() at time zone 'America/Lima','YYMMDD')||'-'||lpad(nextval('order_seq')::text,4,'0');
  insert into orders(code,customer,note,items,total) values(v_code,left(p_name,80),left(p_note,500),v_items,v_total);
  return jsonb_build_object('code',v_code,'total',v_total);
end $$;
grant execute on function create_order(text,text,jsonb) to anon,authenticated;

insert into storage.buckets(id,name,public) values('productos','productos',true) on conflict do nothing;
create policy "fotos publicas" on storage.objects for select using(bucket_id='productos');
create policy "admin sube fotos" on storage.objects for insert to authenticated with check(bucket_id='productos' and public.is_admin());
create policy "admin edita fotos" on storage.objects for update to authenticated using(bucket_id='productos' and public.is_admin());
create policy "admin borra fotos" on storage.objects for delete to authenticated using(bucket_id='productos' and public.is_admin());

insert into settings values('whatsapp','51933431802');
insert into categories values
('ar','Aretes',1),
('mi','Aretes pegados (mini)',2),
('im','Imanes y pines',3),
('ac','Accesorios',4),
('so','Souvenirs',5);
insert into products(name,category,price,detail,image_url,motif,sort) values
('Escudo Africano','ar',25,'Colgante, par','img/esc.jpg',0,1),
('Círculo navideño','ar',35,'Colgante, par','img/cir.jpg',0,2),
('Victoria Santacruz “Negra soy”','ar',45,'Exclusivo, 6 cm',null,4,3),
('Frida Kahlo, fondo rosa','ar',45,'Exclusivo, 6 cm',null,3,4),
('Círculo multicolor neón','ar',35,'Exclusivo, 6 cm',null,1,5),
('Frida Kahlo corazón','ar',33,'Exclusivo, 5 cm',null,3,6),
('Micaela Bastidas','ar',33,'Exclusivo, 6 cm',null,4,7),
('Racimo de algodón','ar',55,'Exclusivo, 7 cm',null,2,8),
('Diseño 3D','ar',55,'Exclusivo, 7 cm',null,0,9),
('Son de los diablos','ar',55,'Exclusivo, par',null,1,10),
('Abanico','ar',35,'Exclusivo, par',null,0,11),
('Caña de azúcar','ar',55,'Exclusivo, par',null,2,12),
('Picarones','ar',55,'Exclusivo, par',null,3,13),
('Nicomedes Santacruz','ar',45,'Exclusivo, par',null,4,14),
('Ybony Afro Queen','ar',25,'Colgante, par',null,4,15),
('Cajón Perú','ar',25,'Colgante, par',null,0,16),
('Mapa de Perú Afro','ar',25,'Colgante, par',null,3,17),
('Mapa de África','ar',25,'Colgante, par',null,2,18),
('Máscara africana','ar',20,'Colgante, par',null,1,19),
('Congas','ar',20,'Colgante, par',null,0,20),
('Catrina','ar',25,'Colgante, par',null,3,21),
('Girasol 4 cm','ar',25,'Colgante, par',null,2,22),
('Colibrí dorado','mi',20,'Pegado, par','img/col.jpg',0,23),
('Colibrí navideño','mi',20,'Pegado, par','img/coln.jpg',0,24),
('ByW effect','mi',20,'Pegado, par','img/byw.jpg',0,25),
('Bese saka, abundancia y prosperidad','mi',20,'Pegado, par','img/bes.jpg',0,26),
('Dwen, fuerza y humildad','mi',20,'Pegado, par','img/dwe.jpg',0,27),
('Manda navideñas','mi',20,'Pegado, par','img/man.jpg',0,28),
('Mapa de Perú mini','mi',15,'Pegado, par',null,3,29),
('Frida Kahlo mini','mi',15,'Pegado, par',null,4,30),
('Escarapelas mini','mi',15,'Pegado, par',null,1,31),
('Flor rosa mini','mi',15,'Pegado, par',null,2,32),
('Pin Árbol y raíces','im',15,'Prendedor de madera','img/pin.jpg',0,33),
('Imán mujer tocando cajón','im',15,'Imán de madera',null,0,34),
('Imán zapateador','im',15,'Imán de madera',null,4,35),
('Imán Valentina de oro','im',15,'Imán de madera',null,2,36),
('Imán Nicomedes, “De ser como soy me alegro”','im',15,'Imán de madera',null,3,37),
('Imán reina Afro','im',12,'Imán de madera',null,1,38),
('Imán Frida Kahlo','im',12,'Imán de madera',null,4,39),
('Imán Te amo Perú','im',12,'Imán de madera',null,0,40),
('Llavero afroperuano','im',12,'Llavero de madera',null,2,41),
('Gorra antifrizz','ac',49.9,'Protege tu cabello',null,5,42),
('Tote bag','ac',49.9,'Bolsa de tela',null,4,43),
('Collar o pulsera','ac',12,'Desde',null,1,44),
('Cuadro de Festejo','so',35,'Cuadro de colección, desde',null,3,45),
('Souvenir Paracas','so',20,'Madera pintada','img/par.jpg',0,46);

-- DESPUES de crear tu usuario en Authentication > Users, ejecuta con TU correo:
-- insert into admins select id from auth.users where email='tu-correo@ejemplo.com';
