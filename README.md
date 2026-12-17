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

## Despliegue futuro

Usa Docker Compose para desarrollo local. Para publicar después, provisiona PostgreSQL administrado, define secretos de producción independientes, configura HTTPS y el proxy confiable, y despliega el Dockerfile. Verifica el healthcheck y las rutas administrativas antes de anunciar disponibilidad.

## Marca

Nombre, símbolo, tipografía y paleta se editan en `src/App.tsx` y `src/styles.css`. Un editor de marca dentro del panel se implementará después.

