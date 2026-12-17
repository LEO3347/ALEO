# Arquitectura y alcance de Aleo Huellitas

## Estado actual

La app combina React + TypeScript + Vite con API Express, Netlify Functions y PostgreSQL. La API guarda campañas y cuentas comunitarias; el panel de fechas está en `/admin.html`. El registro requiere nombre, fecha de nacimiento, teléfono, correo, contraseña y consentimiento de privacidad, y exige confirmar el correo antes de iniciar sesión. Se guardan hashes de contraseña. Reportes, solicitudes y ofertas de artículos envían por correo los datos escritos en el formulario; no existe una bandeja interna ni SMS. Se retiraron los perros y necesidades de muestra. El catálogo queda vacío hasta contar con fichas reales. El aviso de privacidad informa que su domicilio postal y retención deben confirmarse antes de abrir el registro público.

## Arquitectura objetivo

```text
Navegador
      │ HTTPS + sesión temporal de administrador
Frontend React / Vite
      │ Netlify Function (Express + Zod)
PostgreSQL (campañas, cuentas) ── Resend (correo transaccional)
```

PostgreSQL es la fuente de verdad para campañas y cuentas. Los envíos comunitarios se notifican por correo, no se guardan como una bandeja de trabajo. El correo incluye los datos de contacto enviados y nunca la contraseña. El backend tiene validación, límites de frecuencia y sesiones firmadas. Las ubicaciones se solicitan como aproximadas. No se almacenan donaciones monetarias.

## Dominios y entidades sugeridas

| Dominio | Entidades principales | Notas |
|---|---|---|
| Identidad | `profiles`, `roles`, `organization_verifications` | Perfil ligado al proveedor de autenticación; verificación siempre revisada por una persona. |
| Geografía | `states`, `municipalities`, `localities` | Catálogo jerárquico nacional; no acoplar las publicaciones a Tapachula. |
| Protección | `animals`, `animal_media`, `sightings`, `animal_reports` | Ubicación pública aproximada; coordenada precisa con acceso restringido, si se necesita. |
| Adopción | `adoption_applications`, `application_events`, `adoption_agreements` | Revisión humana obligatoria antes de aprobar o marcar adoptado. |
| Comunidad | `campaigns`, `campaign_registrations`, `campaign_outcomes` | Cupo, requisitos, organizador, estados y resultados. |
| Ayuda material | `material_needs`, `material_offers`, `material_deliveries` | Artículo físico, cantidades y coordinación segura; sin dinero. |
| Comunicación | `conversations`, `conversation_members`, `messages`, `blocks` | Acceso limitado a miembros; protección contra spam y abuso. |
| Confianza | `reports`, `moderation_reviews`, `audit_events`, `notifications`, `favorites` | Moderación y bitácora inmutable o append-only para eventos administrativos. |
| Contenido | `success_stories`, `consents`, `site_settings` | Guardar consentimiento de publicación de imagen y testimonio. |

Los registros publicables necesitan `status`, `created_at`, `updated_at`, `created_by` y, cuando aplique, `reviewed_by` y `reviewed_at`. Los estados solicitados deben modelarse como enumeraciones validadas en el servidor. Borrado y retención deben definirse antes de admitir más datos personales. La tabla `campaigns` almacena fechas, hora local, ubicación general, cupo, tipo y estado. `community_accounts` contiene perfiles de acceso; el panel administrativo sigue usando una cuenta única configurada por variables de entorno.

## Permisos

- **Administrador principal:** gestión global y configuración.
- **Moderador:** revisar publicaciones, reportes y denuncias; no administrar credenciales ni configuración global.
- **Coordinador de campañas:** gestionar campañas y registros asignados.
- **Responsable de refugio:** mantener el perfil verificado y sus animales/necesidades.
- **Usuario:** administrar sus propios datos, publicaciones, solicitudes, mensajes y favoritos según su estado.

El backend debe derivar los permisos de identidad verificada y rol guardado del lado servidor. Las organizaciones se verifican manualmente; un distintivo no se otorga por autodeclaración.

## Límites de seguridad necesarios antes de producción

1. Restablecimiento seguro de contraseña, revocación de sesiones y revisar la política de sesiones de las cuentas comunitarias.
2. Bandeja privada para envíos, roles, RLS de mínimo privilegio y pruebas de acceso cruzado entre usuarios/organizaciones.
3. Conectar almacenamiento de imágenes con validación de tipo, tamaño y contenido en servidor; nombres aleatorios, límites y análisis de contenido. Hoy no se suben fotos.
4. Cifrado en tránsito; cifrado de campos especialmente sensibles; secretos sólo en el proveedor y nunca en el frontend.
5. No exponer domicilios, teléfonos, coordenadas exactas o metadatos EXIF en vistas públicas. Redactar EXIF al procesar imágenes.
6. Límites de frecuencia, CAPTCHA adaptable y mecanismos de bloqueo/denuncia.
7. Moderación automática sólo como filtro inicial; revisión humana para publicaciones sensibles y decisiones de adopción.
8. Bitácora de decisiones administrativas, política de retención, respaldos y procedimiento de recuperación.
9. Consentimiento explícito y revocable para testimonios/fotografías de historias de éxito.
10. Confirmar domicilio postal del responsable, retención, canal ARCO y términos antes de abrir el registro público.

## Ruta de implementación pendiente

1. Completar aviso de privacidad, proceso ARCO y retención de datos.
2. Conectar Netlify y crear PostgreSQL en Neon; configurar Resend y secretos por ambiente.
3. Conectar almacenamiento de fotos y terminar moderación/aprobación de publicaciones.
4. Implementar bandeja administrativa, adopciones, campañas y cupos, necesidades/ofertas y registro a eventos.
5. Implementar conversaciones, denuncias, notificaciones y roles administrativos.
6. Agregar mapa con geoprivacidad, PWA y SEO para publicaciones públicas aprobadas.
7. Ejecutar pruebas unitarias, integración, autorización, carga/archivos, accesibilidad, móvil y recuperación de respaldos.
8. Verificar despliegue, configuración de correo y enlaces públicos antes de anunciar disponibilidad.
