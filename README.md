# Yoorbelle: tienda con administrador

Sitio estático (HTML + JS) con Supabase como base de datos, login y fotos. No necesita compilar nada.

## Archivos
- `index.html`: la tienda. Lee productos y categorías de Supabase y registra cada pedido antes de abrir WhatsApp.
- `admin.html`: el panel (`/admin.html`). Productos, fotos, precios, pedidos, categorías y número de WhatsApp.
- `config.js`: tus claves de Supabase.
- `supabase/schema.sql`: tablas, seguridad, almacenamiento de fotos y los 46 productos iniciales.
- `img/`: fotos iniciales.

## Estado
El proyecto Supabase `yoorbelle` ya está creado, con tablas, seguridad, fotos y productos cargados, y `config.js` ya apunta a él. Solo faltan los pasos 2, 3, 5, 6 y 7.

## Puesta en marcha
1. **Supabase**: crea un proyecto en supabase.com. Abre *SQL Editor*, pega todo `supabase/schema.sql` y ejecuta.
2. **Usuario administrador**: en *Authentication > Users > Add user* crea tu correo y contraseña (marca "Auto confirm"). Luego, en el SQL Editor ejecuta:
   `insert into admins select id from auth.users where email='tu-correo@ejemplo.com';`
3. **Cierra registros públicos**: *Authentication > Sign In / Providers > desactiva "Allow new users to sign up"*.
4. **Claves**: en *Project Settings > API* copia "Project URL" y la clave `anon public` y pégalas en `config.js`.
5. **GitHub**: sube esta carpeta a un repositorio nuevo.
6. **Cloudflare Pages**: *Workers & Pages > Create > Pages > Connect to Git*, elige el repositorio. Framework: ninguno. Build command: vacío. Output directory: `/`. Cada `git push` publica solo.
7. **Dominio** (opcional): en el proyecto de Pages, *Custom domains*.
8. En Supabase, *Authentication > URL Configuration*, pon la URL de tu sitio en "Site URL".

## Uso diario (sin tocar código)
Entra a `tu-sitio/admin.html`: cambia precios escribiendo en la casilla, oculta o muestra productos, sube fotos con "Editar", agrega productos con "+ Nuevo" y revisa los pedidos en "Pedidos".
Los precios del pedido se recalculan en el servidor, así nadie puede alterarlos desde el navegador.
