# Contexto del proyecto

Documento vivo. Es el punto de entrada para cualquiera (persona o agente) que
retome el proyecto. Actualizar al cerrar cada tarea.

Ultima actualizacion: 2026-12-13

---

## 1. Resumen en una linea

Aplicacion web de Zenubit en Next.js 16, con base Postgres en Neon, pensada para
desplegarse en Vercel. **La infraestructura esta lista y verificada; el producto
todavia no esta definido.**

- Repo: https://github.com/JoseOP99/proyectos_zenubit (rama `main`)
- Local: `C:\Users\USUARIO\Desktop\proyectos_zenubit`

---

## 2. Estado actual

### Lo que funciona hoy
| Pieza | Estado |
|---|---|
| Repo git conectado a GitHub | OK |
| App Next.js 16 (App Router, TS, Tailwind v4) | OK, corre con `npm run dev` |
| `npm run build` | OK |
| `npm run lint` | OK, sin avisos |
| Conexion a Neon desde la app | **verificada** contra la base real |
| Conexion directa (migraciones) | **verificada** |
| Modelo de datos | **vacio a proposito** |
| Interfaz | landing por defecto de Next.js, sin tocar |
| Deploy en Vercel | **no conectado todavia** |

### Datos de la base (Neon)
- Proyecto en la organizacion **zenubit**, region `us-east-2` (AWS)
- Rama `production`, base `neondb`, rol `neondb_owner`
- Version: PostgreSQL 18.7
- Host: `ep-plain-lab-bdaq7r0p.c-8.us-east-2.aws.neon.tech`
  (con pooler: el mismo host con `-pooler` antes del primer punto)
- El compute escala a cero: la primera consulta tras un rato de inactividad
  tarda un par de segundos mas. Es normal.
- Las credenciales viven solo en `.env.local` (ignorado por git). **Nunca
  commitearlas ni pegarlas en un chat.** Si hay que rotarlas: boton
  *Reset password* en el dialogo "Connect" de Neon, y actualizar `.env.local`.

---

## 3. Que hay en cada archivo

```
src/
  app/
    layout.tsx          layout raiz (sin tocar, viene de create-next-app)
    page.tsx            landing por defecto -> ESTO SE REEMPLAZA
    globals.css         estilos base de Tailwind v4
    api/health/route.ts GET /api/health: prueba la conexion a Neon
  db/
    index.ts            getSql() y getDb(). Inicializacion perezosa:
                        no falla el build si no hay credenciales
    schema.ts           VACIO. Aca van las tablas (hay un ejemplo comentado)
drizzle/                migraciones SQL generadas. No editar a mano
drizzle.config.ts       config de drizzle-kit (usa la conexion directa)
next.config.ts          cacheComponents y Tailwind v4 como loader de turbopack
.env.local              credenciales reales. Ignorado por git
.env.example            plantilla de las variables, sin valores
CLAUDE.md               stack, convenciones y trampas conocidas
AGENTS.md               lo regenera `next dev`. Se commitea tal cual
```

---

## 4. Como se trabaja

```bash
npm run dev          # desarrollo -> http://localhost:3000
npm run build        # build de produccion
npm run lint         # eslint
npm run db:studio    # explorador visual de la base
```

### Para agregar una tabla
1. Definirla en `src/db/schema.ts`
2. `npm run db:generate` — escribe el SQL en `drizzle/`
3. `npm run db:migrate` — lo aplica en Neon
4. Commitear el SQL generado junto al cambio de schema

### Para consultar la base desde el codigo
```ts
import { getDb } from '@/db';
const db = getDb();
// const filas = await db.select().from(miTabla);
```
Siempre del lado del servidor (route handlers o server actions), nunca desde el cliente.

### Instalar paquetes en esta maquina
La red intercepta TLS, asi que npm falla con `UNABLE_TO_VERIFY_LEAF_SIGNATURE`.
Usar siempre:
```bash
NODE_OPTIONS=--use-system-ca npm install <paquete>
```

---

## 5. Que falta

### Lo primero: definir el producto
Nada del modelo de datos ni de la interfaz se puede escribir antes de contestar:
- Que gestiona exactamente la app
- Quien la usa y si hace falta login
- Que pantallas tiene

### Base de datos
- [ ] Definir las tablas en `src/db/schema.ts`
- [ ] Generar y aplicar la primera migracion

### Aplicacion
- [ ] Reemplazar `src/app/page.tsx` (landing por defecto de Next.js)
- [ ] Layout base: navegacion, tipografia, paleta de Zenubit
- [ ] Decidir autenticacion (Auth.js / Clerk / propia) si hace falta

### Deploy
- [ ] Importar el repo en Vercel (vercel.com/new)
- [ ] Cargar `DATABASE_URL` y `DATABASE_URL_UNPOOLED` en las env vars del
      proyecto, para Production, Preview y Development
- [ ] Primer deploy y verificar `/api/health` en la URL publica

### Calidad
- [ ] Decidir si se agregan tests (Vitest / Playwright)
- [ ] Revisar `npm audit` (quedaron avisos tras la instalacion)

---

## 6. Decisiones tomadas

| Fecha | Decision | Motivo |
|---|---|---|
| 2026-12-13 | Next.js | integracion directa con Vercel, es su caso de uso natural |
| 2026-12-13 | Neon | Postgres serverless, escala a cero, buen fit con Vercel |
| 2026-12-13 | Drizzle en vez de Prisma | mas liviano en serverless, sin engine ni binarios, SQL explicito |
| 2026-12-13 | Driver HTTP de Neon | menos latencia de arranque en funciones serverless |
| 2026-12-13 | Esquema vacio | no inventar un modelo antes de definir el producto |
| 2026-12-13 | Vercel para despues | primero el producto, luego el deploy |

## 7. Pendientes de decidir
- Dominio del negocio: que gestiona "proyectos_zenubit"
- Autenticacion y roles
- Si habra panel de administracion
