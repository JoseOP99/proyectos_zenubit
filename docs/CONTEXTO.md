# Bitacora del proyecto

Estado vivo: que ya esta hecho y que falta. Actualizar al cerrar cada tarea.

Ultima actualizacion: 2026-12-13

## Hecho
- [x] Repo clonado y conectado a `origin` (GitHub: JoseOP99/proyectos_zenubit), rama `main`
- [x] `.gitignore`, `README.md`, `.env.example`
- [x] App Next.js 16 creada (TypeScript, Tailwind v4, App Router, `src/`)
- [x] Drizzle ORM + `@neondatabase/serverless` instalados
- [x] Cliente de base en `src/db/index.ts`, esquema vacio en `src/db/schema.ts`
- [x] `drizzle.config.ts` y scripts `db:generate` / `db:migrate` / `db:push` / `db:studio`
- [x] Endpoint de prueba `GET /api/health` (consulta `now()` en Neon)
- [x] Dev server y rutas verificados en local: `/` responde 200, `/api/health` responde
      y devuelve el error esperado mientras falten credenciales
- [x] `CLAUDE.md` con el contexto del stack y convenciones
- [x] Proyecto en Neon creado (rama `production`, base `neondb`, rol `neondb_owner`, us-east-2)
- [x] `.env.local` completo con `DATABASE_URL` (pooled) y `DATABASE_URL_UNPOOLED` (directa)
- [x] Conexion verificada: `GET /api/health` responde ok contra Neon (PostgreSQL 18.7)
- [x] Conexion directa verificada (la que usan las migraciones)

## Falta
### Base de datos
- [ ] Definir el modelo de datos real en `src/db/schema.ts` y generar la primera migracion

### Aplicacion
- [ ] Definir que hace la app (alcance, pantallas, usuarios)
- [ ] Reemplazar la landing por defecto de Next.js
- [ ] Decidir si hace falta autenticacion y con que (Auth.js / Clerk / propia)
- [ ] Layout base: navegacion, tipografia, paleta

### Deploy
- [ ] Conectar el repo a Vercel
- [ ] Cargar las env vars en Vercel (Production / Preview / Development)
- [ ] Primer deploy y verificar `/api/health` en produccion

### Calidad
- [ ] Decidir si se agregan tests y con que (Vitest / Playwright)
- [ ] Revisar `npm audit` (quedaron avisos tras la instalacion)

## Decisiones tomadas
| Fecha | Decision | Motivo |
|---|---|---|
| 2026-12-13 | Next.js sobre Vercel | integracion directa, es el caso de uso natural de Vercel |
| 2026-12-13 | Neon como base | Postgres serverless, se escala a cero, buen fit con Vercel |
| 2026-12-13 | Drizzle en vez de Prisma | mas liviano en serverless, sin binarios ni engine, SQL explicito |
| 2026-12-13 | Driver HTTP de Neon | menos latencia de arranque en funciones serverless |

## Pendientes de decidir
- Dominio del negocio: que gestiona exactamente "proyectos_zenubit"
- Autenticacion y roles
- Si habra panel de administracion
