# Contexto del proyecto

Documento vivo. Es el punto de entrada para cualquiera (persona o agente) que
retome el proyecto. Actualizar al cerrar cada tarea.

Ultima actualizacion: 2026-12-13

---

## 1. Resumen en una linea

Zenubit reúne cuatro aplicaciones de demostración en Next.js 16, con perfiles temporales y almacenamiento compartido en Neon. El propietario gestiona el push con Claude y el despliegue en Vercel.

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
| Neon | Tablas y ejemplos creados desde SQL Editor. Escritura y limpieza comprobadas. El proceso local de Codex recibió EACCES al conectar directamente. |
| Modelo de datos | Esquema zenubit_demo con sessions y examples |
| Interfaz | Galería adaptable con filtros, tema claro y oscuro y cuatro demos |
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
    layout.tsx          idioma y metadatos
    page.tsx            galería, perfiles y paneles por negocio
    globals.css         temas, tarjetas y estilos adaptables
    api/health/route.ts GET /api/health: prueba la conexion a Neon
  db/
    index.ts            getSql() y getDb(). Inicializacion perezosa:
                        no falla el build si no hay credenciales
    schema.ts           tablas de la demo
drizzle/                migraciones iniciales repetibles con ejemplos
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

### Producto y pruebas

- La galería enlaza a /#gimnasio, /#barberia, /#panaderia y /#comida-rapida. Las dos primeras adaptan los flujos principales de gym-main y barberia_cenit-main a un negocio cada una. La administración multisede, finanzas, sorteos, tienda de Cénit y pagos reales quedan fuera de esta versión.
- Fit Tuchín registra socios, vigencias y entradas. Barbería Zenubit reserva y cancela turnos de 45 minutos con Fernando, desde mañana hasta 30 días. Panes Zenubit descuenta existencias al registrar pedidos. Comida Rápida Zenubit mueve comandas de cocina a listo y entregado.
- Editar marcas, productos, precios en COP y reglas en src/trial.ts. Los tres nombres de examples se convierten en tres registros iniciales por negocio al crear el perfil. El servidor calcula importes y valida inventario, horarios y transiciones.
- POST y GET en src/app/api/trial/route.ts. Perfil por navegador mediante cookie HttpOnly con token aleatorio. Neon guarda su SHA-256, vencimiento, revisión y estado JSONB por negocio. Las escrituras comparan revisión para evitar sobrescribir otra pestaña. Un conflicto requiere recargar.
- Vencimiento fijo de 48 horas y máximo de 50 filas por negocio incluyendo ejemplos. Al alcanzar el límite se bloquean nuevas altas. El usuario puede eliminar su perfil completo. El acceso caduca aunque la limpieza física siga pendiente.
- En PowerShell, npm run dev usa Neon por defecto. Para pruebas aisladas, definir $env:DEMO_MEMORY='1' antes de npm run dev. Los datos en memoria se pierden al reiniciar y esta opción sólo funciona en desarrollo. Volver a Neon con Remove-Item Env:DEMO_MEMORY y reiniciar.
- Se probaron en memoria las cuatro operaciones, perfiles independientes, conflicto de versión, reserva duplicada, inventario insuficiente y eliminación. Falta validar desde Next.js contra Neon en un entorno con acceso de red.
- El 13 de diciembre se aplicó el DDL en SQL Editor de Neon, rama production. Se comprobaron tres ejemplos y se insertó y eliminó una sesión vencida artificial. Para registrar las migraciones en el historial de Drizzle, ejecutar npm run db:migrate con acceso de red. Las dos migraciones iniciales toleran tablas ya creadas y conservan las filas existentes.

### Deploy
- [ ] Importar el repo en Vercel (vercel.com/new)
- [ ] Cargar `DATABASE_URL` y `DATABASE_URL_UNPOOLED` en las env vars del
      proyecto, para Production, Preview y Development
- [ ] Primer deploy y verificar `/api/health` en la URL publica

- Configurar CRON_SECRET en Vercel. vercel.json programa GET /api/trial/cleanup cada día a las 08 UTC con autorización Bearer. También se purgan sesiones al escribir. Sin actividad, el borrado físico espera la siguiente ejecución diaria tras el vencimiento.
- Confirmar el dominio antes de configurar DNS. El dominio mencionado fue xenowit.com. El crédito del pie enlaza a https://zenubit.com/. El encabezado y la pestaña usan los recursos de JoseOP99/zenubit.

## 6. Decisiones tomadas

| Fecha | Decision | Motivo |
|---|---|---|
| 2026-12-13 | Next.js | integracion directa con Vercel, es su caso de uso natural |
| 2026-12-13 | Neon | Postgres serverless, escala a cero, buen fit con Vercel |
| 2026-12-13 | Drizzle en vez de Prisma | mas liviano en serverless, sin engine ni binarios, SQL explicito |
| 2026-12-13 | Driver HTTP de Neon | menos latencia de arranque en funciones serverless |
| 2026-12-13 | Sesiones temporales | aislar las pruebas de clientes y conservar los ejemplos |
| 2026-12-13 | Publicación a cargo del propietario | cambios locales y Neon durante el desarrollo |
