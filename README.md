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
- Para habilitar la cuenta administradora, registra el correo definido en `ADMIN_EMAIL` desde la aplicación y confirma ese correo. Después ejecuta `npm run admin:promote` desde el backend local. El comando usa `SUPABASE_SECRET_KEY` solo en el entorno local, verifica que el correo configurado pertenezca a una cuenta confirmada y que exista su perfil antes de asignar el rol. No requiere guardar ni proporcionar la contraseña del usuario.
- El correo integrado de Supabase limita los envíos de autenticación a 2 por hora. Para superar ese límite, configura un SMTP personalizado y verificado en Supabase; el backend informa el límite como HTTP 429.
- La recuperación de contraseña requiere un SMTP configurado.
