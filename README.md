# Aleo Huellitas

Aplicación web React + TypeScript + Vite con API Express, Netlify Functions y PostgreSQL. El inicio del proyecto es Tapachula, Chiapas.

## Desarrollo local

Requiere Node.js 22, pnpm y Docker Desktop. Copia `.env.example` a `.env`, usa secretos locales y luego ejecuta:

```powershell
pnpm install
pnpm db:up
pnpm dev
```

El sitio abre en la dirección indicada por Vite; el panel de campañas está en `/admin.html` y el aviso de privacidad en `/privacidad.html`.

Para compilar:

```sh
pnpm build
```

## Funciones conectadas en el código

- PostgreSQL guarda campañas y cuentas comunitarias.
- El panel administrativo permite editar fechas y actividades.
- El registro pide nombre, fecha de nacimiento, teléfono, correo y contraseña; acepta únicamente personas mayores de 18 años y activa la cuenta tras confirmar el correo. La contraseña se guarda con hash y nunca se incluye en notificaciones.
- Los registros verificados y formularios actuales (reportes, solicitudes de adopción, ofertas en especie y suscripción) envían sus datos por correo a `ADMIN_NOTIFICATION_EMAIL` mediante Google Apps Script. El backend también contempla inscripciones a campañas y otros formularios que se conecten a `/api/submissions`.
- No se muestran perros de muestra. Se mostrarán fichas cuando existan publicaciones reales aprobadas.

## Límites antes de publicar

- El envío por correo necesita `GOOGLE_APPS_SCRIPT_URL`, `GOOGLE_APPS_SCRIPT_TOKEN` y `ADMIN_NOTIFICATION_EMAIL` en Netlify. Sin esas variables, las inscripciones y formularios no se guardan ni se notifican.
- Una cuenta Gmail personal tiene una cuota de 100 destinatarios al día para Apps Script; si se alcanza, los avisos fallan hasta que se renueve la cuota.
- Los avisos por SMS están preparados de forma opcional con Twilio. Para activarlos hay que configurar `ADMIN_NOTIFICATION_PHONE=+529621454525`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` y `TWILIO_FROM_NUMBER` en Netlify. El SMS lleva la categoría y hasta 1,300 caracteres del aviso; el correo conserva el contenido completo. **El SMS no está activo mientras falten credenciales y autorización de gasto.** Twilio cobra por mensaje enviado y sus tarifas a México pueden cambiar; consulta [precios oficiales de SMS de Twilio para México](https://www.twilio.com/es-mx/sms/pricing/mx). No se envía por WhatsApp.
- La carga de fotos está deshabilitada hasta conectar almacenamiento seguro. Las inscripciones a campañas y el sistema completo de publicaciones/moderación aún no existen.
- El aviso de privacidad es inicial: falta confirmar el domicilio postal del responsable y el procedimiento de conservación/eliminación de datos. No se debe abrir el registro público hasta completar esa información.
- La app no es todavía la plataforma completa descrita en la arquitectura del proyecto; adopciones, reportes y donaciones generan avisos por correo, pero no hay panel administrativo para revisarlos.

## Despliegue gratuito en Netlify + Neon

El sitio y la función Express están configurados en `netlify.toml`. Antes del despliegue:

1. Crea un proyecto PostgreSQL en Neon Free y copia su connection string con SSL.
2. Crea un proyecto de Google Apps Script con el código de `scripts/email-notifier.gs`. En la configuración del proyecto agrega una propiedad de script `APP_TOKEN` con una clave aleatoria larga.
3. Despliega el script como aplicación web ejecutada como tu cuenta y accesible para cualquiera. Copia la URL `/exec`; protege el acceso con la clave compartida y no la publiques.
4. Importa `LEO3347/ALEO` desde GitHub en Netlify. Netlify lee de `netlify.toml` el comando `pnpm build` y el directorio `dist`.
5. Configura en Netlify `DATABASE_URL`, `DATABASE_SSL=true`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `ADMIN_NOTIFICATION_EMAIL=leonardogrisluciano@gmail.com`, `GOOGLE_APPS_SCRIPT_URL` y `GOOGLE_APPS_SCRIPT_TOKEN`. Para SMS agrega también las cuatro variables de Twilio descritas arriba después de revisar y aceptar el gasto variable.
6. Despliega y revisa `/api/health`, `/admin.html` y `/privacidad.html` antes de invitar al público.

Netlify Free incluye 300 créditos mensuales y detiene el servicio al alcanzar el límite. Neon Free incluye 100 CU-horas, 1 GB de base de datos y 5 GB de transferencia mensuales; el cómputo duerme después de cinco minutos sin actividad. Son cuotas gratuitas, no una garantía de disponibilidad.

## Repositorio

La migración está en [api/schema.sql](api/schema.sql). El diseño y la paleta se editan en `src/App.tsx` y `src/styles.css`. No hay sitio público ni base remota aprovisionados todavía.
