# proyectos_zenubit

Aplicacion web de Zenubit: **Next.js 16** + **Neon** (Postgres serverless), desplegada en **Vercel**.

## Requisitos
- Node.js 20 o superior (probado con v24)
- Una base en [Neon](https://neon.tech)

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # y completar las credenciales de Neon
npm run dev
```

Abrir http://localhost:3000 — y http://localhost:3000/api/health para
comprobar que la conexion a la base funciona.

> En redes con inspeccion TLS, `npm install` puede fallar con
> `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. En ese caso:
> `NODE_OPTIONS=--use-system-ca npm install`

## Variables de entorno

| Variable | Para que |
|---|---|
| `DATABASE_URL` | conexion con pooler, la usa la app |
| `DATABASE_URL_UNPOOLED` | conexion directa, la usan las migraciones |

## Base de datos

```bash
npm run db:generate   # genera la migracion SQL desde src/db/schema.ts
npm run db:migrate    # la aplica en Neon
npm run db:studio     # explorador visual
```

## Documentacion
- [CLAUDE.md](CLAUDE.md) — stack, estructura y convenciones
- [docs/CONTEXTO.md](docs/CONTEXTO.md) — que hay hecho y que falta
