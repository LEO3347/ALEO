# Arquitectura y alcance de Aleo Huellitas

## Estado actual

La app combina React + TypeScript + Vite con API Express y PostgreSQL. La API guarda campañas, ofrece lectura pública de campañas próximas y protege la lectura/escritura administrativa con una sesión temporal. El panel de fechas está en `/admin.html`. Si API no responde, el editor opera de forma local y avisa que no sincroniza. Los formularios de reportes, adopción y artículos aún sólo muestran mensajes; no guardan ni transmiten esos datos. No hay cuentas de adoptantes, mapa, chat, medios remotos, moderación o notificaciones. Las fichas de perritos y necesidades visibles se identifican como ejemplos.

## Arquitectura objetivo

```text
Navegador
      │ HTTPS + sesión temporal de administrador
Frontend React / Vite
      │ API Express validada con Zod
PostgreSQL (campañas/fechas)   Módulos comunitarios pendientes
```

PostgreSQL es la fuente de verdad. Las acciones sensibles se autorizan también en el servidor y en la base de datos; ocultar botones en el navegador no constituye control de acceso. Las ubicaciones privadas se guardan separadas de la ubicación pública aproximada. No se almacenan donaciones monetarias.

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

Los registros publicables necesitan `status`, `created_at`, `updated_at`, `created_by` y, cuando aplique, `reviewed_by` y `reviewed_at`. Los estados solicitados deben modelarse como enumeraciones validadas en el servidor. Borrado y retención deben definirse antes de admitir datos personales. La tabla `campaigns` de esta entrega almacena fechas, hora local, ubicación general, cupo informativo, tipo y estado. El acceso administrativo es una cuenta única definida por variables de entorno; no existe tabla de usuarios o bitácora administrativa todavía.

## Permisos

- **Administrador principal:** gestión global y configuración.
- **Moderador:** revisar publicaciones, reportes y denuncias; no administrar credenciales ni configuración global.
- **Coordinador de campañas:** gestionar campañas y registros asignados.
- **Responsable de refugio:** mantener el perfil verificado y sus animales/necesidades.
- **Usuario:** administrar sus propios datos, publicaciones, solicitudes, mensajes y favoritos según su estado.

El backend debe derivar los permisos de identidad verificada y rol guardado del lado servidor. Las organizaciones se verifican manualmente; un distintivo no se otorga por autodeclaración.

## Límites de seguridad necesarios antes de producción

1. Autenticación con confirmación de correo, restablecimiento seguro, protección contra fuerza bruta y sesiones revocables.
2. RLS de mínimo privilegio y pruebas de acceso cruzado entre usuarios/organizaciones.
3. Validación de tipos, tamaño y contenido de archivos en servidor; nombres aleatorios, límites y análisis de contenido.
4. Cifrado en tránsito; cifrado de campos especialmente sensibles; secretos sólo en el proveedor y nunca en el frontend.
5. No exponer domicilios, teléfonos, coordenadas exactas o metadatos EXIF en vistas públicas. Redactar EXIF al procesar imágenes.
6. Límites de frecuencia, CAPTCHA adaptable y mecanismos de bloqueo/denuncia.
7. Moderación automática sólo como filtro inicial; revisión humana para publicaciones sensibles y decisiones de adopción.
8. Bitácora de decisiones administrativas, política de retención, respaldos y procedimiento de recuperación.
9. Consentimiento explícito y revocable para testimonios/fotografías de historias de éxito.
10. Términos, privacidad, reglas de comunidad y revisión legal local antes del lanzamiento.

## Ruta de implementación pendiente

1. Confirmar políticas de operación, privacidad, retención y proceso de verificación.
2. Provisionar backend, PostgreSQL, almacenamiento privado, correo y dominios; agregar secretos por ambiente.
3. Implementar migraciones, roles, RLS, autenticación y auditoría.
4. Conectar publicaciones y medios; revisión/moderación; búsqueda geográfica con ubicación aproximada.
5. Implementar adopciones, campañas y registro, necesidades y ofertas materiales.
6. Implementar conversaciones, denuncias, notificaciones y panel administrativo.
7. Agregar mapa con geoprivacidad, PWA y SEO para publicaciones públicas aprobadas.
8. Ejecutar pruebas unitarias, integración, autorización, carga/archivos, accesibilidad, móvil y recuperación de respaldos.
9. Configurar despliegue, HTTPS, dominio, correo, alertas y manuales operativos; verificar el despliegue antes de anunciar disponibilidad.
