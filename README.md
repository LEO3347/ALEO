# Aleo Huellitas

Primera entrega web para la comunidad de protección animal que inicia en Tapachula. Frontend React + TypeScript + Vite; API Node/Express; persistencia PostgreSQL.

## Desarrollo local

Requiere Node.js 22, pnpm y Docker Desktop. Genera `.env` y tus secretos con el script y después consérvalo privado, fuera de Git.

```powershell
./scripts/setup-env.ps1
pnpm install
pnpm db:up
pnpm dev
```

`pnpm dev` inicia Vite y el servidor API. Abre la página principal en la dirección indicada por Vite; el editor está en `/admin.html`. La API de campañas usa la base de datos del contenedor local. El script crea una contraseña administrativa y una clave de sesión aleatorias.

Para compilar y servir el contenedor completo:

```sh
pnpm build
docker compose up --build
```

## Lo que está conectado

- Página de administración para crear, editar, publicar y cancelar campañas con fecha, horario, ubicación general, cupo y tipo de actividad.
- PostgreSQL guarda esas campañas. Las rutas del editor requieren credenciales administrativas configuradas en el servidor y una sesión temporal Bearer.
- La página principal lee de la API las campañas próximas publicadas y muestra su fecha en el calendario.
- Si la API no está configurada/disponible, el panel informa que está en modo local y guarda los cambios sólo en el navegador.
- Catálogo de perritos ilustrativos, búsqueda/filtros y favoritos locales.
- Formularios visuales de reporte, adopción y donaciones en especie. Todavía no envían datos al servidor.
- No hay recaudación de dinero, pagos ni información bancaria.

La migración PostgreSQL inicial está en [api/schema.sql](api/schema.sql). [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) documenta límites y próximos módulos. No se han aprovisionado base remota, dominio, correo, mapas ni despliegue, por lo que no es un servicio público listo para datos personales.

## Despliegue gratuito en Netlify + Neon

La web está preparada para Netlify: el build produce el sitio y el panel `/admin.html`, y la API Express se ejecuta como una Netlify Function. PostgreSQL puede alojarse en Neon Free. Ambos planes tienen cuotas; revisa sus tableros de uso y exporta periódicamente los datos antes de usarlo con información importante.

1. Crea un proyecto PostgreSQL gratuito en Neon y copia su connection string con SSL.
2. Importa este repositorio desde GitHub en Netlify. Usa `pnpm build` como build command y `dist` como publish directory; Netlify puede leer estos valores de `netlify.toml`.
3. En Netlify configura `DATABASE_URL` con la cadena privada de Neon, `DATABASE_SSL=true`, `ADMIN_EMAIL`, una `ADMIN_PASSWORD` larga y `ADMIN_SESSION_SECRET` aleatoria de al menos 32 caracteres.
4. Despliega y revisa `/api/health` y `/admin.html`. No guardes las credenciales en Git ni las envíes por chat.

Netlify Free incluye 300 créditos al mes con límite duro. Neon Free incluye 100 CU-horas, 1 GB de PostgreSQL y 5 GB de transferencia mensual; el cómputo se duerme después de cinco minutos sin actividad. Si se alcanzan los límites, el servicio o la base de datos pueden dejar de responder hasta el siguiente ciclo. Esto sirve para comenzar gratis, pero no equivale a disponibilidad garantizada para una organización.

El plan de Render anterior no forma parte de este despliegue. No se ha creado ningún sitio público ni base de datos remota todavía.

## Marca

Nombre, símbolo, tipografía y paleta se editan en `src/App.tsx` y `src/styles.css`. Un editor de marca dentro del panel se implementará después.

