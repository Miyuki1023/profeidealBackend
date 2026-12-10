# Ideal Teacher API

API REST con NestJS, Supabase Auth y PostgreSQL administrado en Supabase. Prisma gestiona los perfiles, docentes, reseñas y favoritos; Supabase Auth gestiona las credenciales de acceso.

Los perfiles docentes admiten hasta 12 enlaces públicos HTTP/HTTPS (por ejemplo, LinkedIn, web institucional o perfiles académicos). Las respuestas API negocian Brotli, gzip o deflate con clientes compatibles para cuerpos superiores a 1 KB.

## Requisitos

- Node.js 22 y npm.
- Un proyecto Supabase.
- Variables locales configuradas a partir de `.env.example`.

No uses las credenciales compartidas anteriormente: rótalas en Supabase antes de conectar la aplicación. Mantén `.env` fuera de Git.

## Configuración y ejecución

```powershell
npm ci
Copy-Item .env.example .env
```

Completa `.env` con `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `SUPABASE_JWKS_URL`. Usa la cadena de conexión PostgreSQL proporcionada por Supabase, con SSL habilitado. Si la contraseña contiene caracteres especiales, codifícala para URL.

Aplica las migraciones y arranca:

```powershell
npm run db:deploy
npm run start:dev
```

La API escucha en `http://localhost:4000/api`. La comprobación de disponibilidad es `GET /api/health/ready`; `GET /api/health/live` solo comprueba que el proceso responde.

## Verificación

```powershell
npm run lint
npm run build
npm test -- --runInBand
```

Las pruebas E2E requieren una base PostgreSQL local y desechable. El Compose aislado publica una base de prueba en `localhost:55432`; no lo configures con una URL remota:

```powershell
docker compose -f docker-compose.test.yml up -d
$env:TEST_DATABASE_URL = "postgresql://idealtest:local-test-only@localhost:55432/idealteacher_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:deploy
npm run test:e2e
docker compose -f docker-compose.test.yml down
```

El proveedor de autenticación se simula en E2E; estas pruebas no verifican el proyecto Supabase remoto ni sus claves/JWKS.

## Notas operativas

- La confirmación del correo depende de la configuración de autenticación de Supabase. Si está activada, el registro devuelve `confirmationRequired` y la persona debe confirmar su dirección antes de iniciar sesión.
- Para habilitar la cuenta administradora, registra el correo definido en `ADMIN_EMAIL` desde la aplicación usando una contraseña nueva y única de al menos 16 caracteres. Completa `ADMIN_PASSWORD` solo en el `.env` local ignorado y ejecuta `npm run admin:promote`; el comando verifica el inicio de sesión con Supabase y cambia el rol del perfil. Nunca guardes la contraseña en Git. La contraseña compartida previamente es débil y debe considerarse comprometida.
- La recuperación de contraseña requiere un SMTP configurado.
