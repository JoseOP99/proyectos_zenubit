# proyectos_zenubit — contexto para Claude Code

## Que es
Aplicacion web de Zenubit. Repo: https://github.com/JoseOP99/proyectos_zenubit

> **Leer primero [docs/CONTEXTO.md](docs/CONTEXTO.md)**: estado actual, que hay
> en cada archivo y que falta. Este archivo cubre el stack y las convenciones.

**El producto todavia no esta definido.** La infraestructura (app + base
conectada) esta lista, pero el modelo de datos y las pantallas los define el
equipo. No inventar tablas ni entidades: preguntar antes.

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
    layout.tsx
    page.tsx
    globals.css
  db/
    index.ts        cliente: exporta `getDb()` (Drizzle) y `getSql()` (query cruda)
    schema.ts       tablas; de momento vacio, falta definir el modelo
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
- Ambas van en `.env.local` (ignorado por git) y en las env vars del proyecto de Vercel.
- Nunca commitear credenciales ni pegarlas en el chat: van directo a `.env.local`.

Flujo de cambios en el esquema:
1. Editar `src/db/schema.ts`
2. `npm run db:generate` (crea el SQL en `drizzle/`)
3. `npm run db:migrate` (lo aplica)
4. Commitear el SQL generado junto al cambio de schema

Usar `npm run db:push` solo para prototipar; en lo que vaya a produccion, migraciones.

## Comandos
```bash
npm run dev          # desarrollo
npm run build        # build de produccion
npm run lint         # eslint
npm run db:studio    # explorador de la base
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
