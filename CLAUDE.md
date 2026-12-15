# proyectos_zenubit — contexto para Claude Code

## Que es
Aplicacion web de Zenubit. Repo: https://github.com/JoseOP99/proyectos_zenubit

> **Leer primero [docs/CONTEXTO.md](docs/CONTEXTO.md)**: estado actual, que hay
> en cada archivo y que falta. Este archivo cubre el stack y las convenciones.

**Que es el producto:** cuatro aplicaciones de demostracion (barberia, gimnasio,
panaderia, comida rapida) que el visitante prueba con un perfil temporal de 48h.
El perfil vive en una cookie HttpOnly cuyo SHA-256 se guarda en Neon junto al
estado JSONB de cada negocio. Las reglas y los datos de cada demo estan en
`src/trial.ts`.

## Stack
| Pieza | Eleccion |
|---|---|
| Framework | Next.js 16.5.1 (App Router, `src/`) |
| Lenguaje | TypeScript (strict) |
| Estilos | Tailwind CSS v4 (via `@tailwindcss/turbopack`) |
| Base de datos | Neon (Postgres serverless) |
| ORM | Drizzle ORM + drizzle-kit |
| Driver | `@neondatabase/serverless` (cliente HTTP) |
| Deploy | Vercel |
| Lint | ESLint 10 + `eslint-config-next` |

## Next.js 16: leer antes de escribir codigo
Esta version es posterior al corte de entrenamiento del modelo y tiene breaking
changes. Antes de tocar routing, server actions, caching, `params`/`searchParams`
o config, consultar la documentacion local:

```
node_modules/next/dist/docs/
```

Ver tambien `AGENTS.md` (lo regenera `next dev`; se commitea tal cual).

Cosas que ya nos mordieron:
- `cacheComponents: true` esta activo en `next.config.ts`. Por eso
  `export const dynamic = 'force-dynamic'` **rompe el build**. Para que algo se
  ejecute por request (consultar la base, `Date.now()`, `Math.random()`), usar
  `await connection()` de `next/server` antes de la operacion.
- El build usa Turbopack; Tailwind v4 entra como loader de CSS desde `next.config.ts`.

## Estructura
```
src/
  app/              rutas (App Router)
    api/health/     GET /api/health -> prueba la conexion a Neon
    api/trial/      GET/POST -> perfil de prueba (crear, modificar, reiniciar)
    api/trial/cleanup/  GET -> purga de vencidos; lo llama el cron de Vercel
    layout.tsx
    page.tsx        la demo completa
    globals.css
  trial.ts          negocios, datos iniciales y reglas de negocio
  db/
    limits.ts       allow(): limite de peticiones por IP, contado en Neon
    index.ts        cliente: exporta `getDb()` (Drizzle) y `getSql()` (query cruda)
    schema.ts       esquema `zenubit_demo`: `sessions`, `examples` y `attempts`
    cleanup.ts      purgeExpired(): borra sesiones vencidas
drizzle/            migraciones SQL generadas (no editar a mano)
drizzle.config.ts   config de drizzle-kit
docs/CONTEXTO.md    bitacora: que hay hecho y que falta
```

## Base de datos
Neon, organizacion **zenubit**, region `us-east-2`. Rama `production`, base
`neondb`, rol `neondb_owner`, PostgreSQL 18.7. El compute escala a cero: la
primera consulta tras inactividad tarda unos segundos mas.

- `DATABASE_URL` → connection string **con pooler** (`-pooler` en el host). Lo usa la app.
- `DATABASE_URL_UNPOOLED` → conexion **directa**. Lo usan las migraciones.
- `CRON_SECRET` → protege `GET /api/trial/cleanup`. Vercel lo manda como
  `Authorization: Bearer <valor>` al ejecutar el cron de `vercel.json`.
  Sin esa variable la ruta responde 403 siempre.
- `DEMO_MEMORY=1` → solo en local: guarda los perfiles en memoria, sin tocar Neon.
- Todas van en `.env.local` (ignorado por git) y en las env vars del proyecto de Vercel.
- Nunca commitear credenciales ni pegarlas en el chat: van directo a `.env.local`.

Flujo de cambios en el esquema:
1. Editar `src/db/schema.ts`
2. `npm run db:generate` (crea el SQL en `drizzle/`)
3. `npm run db:migrate` (lo aplica)
4. Commitear el SQL generado junto al cambio de schema

Usar `npm run db:push` solo para prototipar; en lo que vaya a produccion, migraciones.

## Seguridad
- **Limite de peticiones** (`src/db/limits.ts`): por IP y ventana fija, contado
  en la tabla `attempts` porque en Vercel cada peticion puede caer en otra
  instancia y un contador en memoria no se compartiria. Cupos: 10 por 10 min
  para `issue` y `login` (fuerza bruta), 12 por hora para `explore` y `start`
  (crean filas), 240 por hora para el uso normal. Al pasarse responde 429 con
  `Retry-After`. `purgeExpired()` borra los contadores vencidos.
- **Cabeceras** (`next.config.ts`): CSP propia sin terceros, `frame-ancestors
  'none'`, nosniff, `Referrer-Policy`, `Permissions-Policy` y HSTS. El CSP
  necesita `'unsafe-inline'` porque Next inyecta estilos y datos en linea;
  `'unsafe-eval'` solo en desarrollo. Si algun dia se carga algo de otro
  dominio (fuentes, analitica), hay que agregarlo al CSP o se bloquea.
- **`/api/health`** responde solo `{ok:true}` o 503: ni version del motor ni
  detalle del error, que solo sirven a quien busque vulnerabilidades conocidas.
- El acceso privado se emite con `TRIAL_ADMIN_SECRET` (accion `issue`) y se
  canjea con el codigo de 64 hex (accion `login`). No hay usuarios: quien tiene
  la clave administra.

## Comandos
```bash
npm run dev          # desarrollo
npm run build        # build de produccion
npm run lint         # eslint
npm run db:studio    # explorador de la base
npm test             # pruebas del dominio (node --test)
```

## Nota del entorno (Windows)
La red local intercepta TLS, asi que `npm install` falla con
`UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Instalar siempre asi:

```bash
NODE_OPTIONS=--use-system-ca npm install <paquete>
```

## Convenciones
- Codigo y nombres de archivo en ingles; textos de interfaz y docs en espanol.
- Server Components por defecto; `'use client'` solo cuando haga falta interactividad.
- Acceso a datos en el servidor (route handlers / server actions), nunca desde el cliente.
- Import alias: `@/*` → `src/*`.
