# Contexto del proyecto

Documento vivo. Es el punto de entrada para cualquiera (persona o agente) que
retome el proyecto. Actualizar al cerrar cada tarea.

Ultima actualizacion: 2026-12-14

---

## 1. Resumen en una linea

Zenubit reúne seis aplicaciones de demostración en Next.js 16, con perfiles temporales y almacenamiento compartido en Neon. El despliegue previsto es en Vercel.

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
| Interfaz | Galería adaptable con filtros, tema claro y oscuro y seis demos |
| Deploy en Vercel | Sitio existente en https://proyectos-zenubit.vercel.app |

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

### Accesos de prueba

- Exploración libre. Abre /#panaderia, /#gimnasio, /#barberia, /#comida-rapida, /#ropa o /#discoteca y pulsa Compartir demo. Cada negocio mantiene una sesión independiente en Neon durante 48 horas, vinculada al navegador por una cookie HttpOnly. Recargar conserva los cambios. Al compartir el enlace público cada visitante recibe sus propios ejemplos. Usa datos ficticios. Compartir el enlace público tras desplegar, ya que localhost solo abre en el equipo de desarrollo.
- Perfil privado. Configura TRIAL_ADMIN_SECRET en .env.local y en Vercel con una clave privada aleatoria de al menos 32 caracteres. Reinicia el servidor tras cambiarla. En Ingresar → Administración escribe la clave, el nombre y el negocio. Copia el enlace privado antes de cerrar el cuadro. Quien lo reciba puede entrar durante 48 horas desde la creación. Al cerrar sesión se puede volver con el mismo enlace.
- El servidor limita la cuenta al negocio asignado. La sesión guarda productos, movimientos, registros y ventas en sessions.data (JSONB). Se reutilizan las tablas existentes. Los perfiles antiguos sin asignación requieren un acceso nuevo.

### Producto y pruebas

Los tableros incluyen hoy, 7 y 30 días según la fecha de Colombia. Las ventas corresponden al pedido registrado. La caja neta suma cobros de productos, abonos y servicios efectivamente registrados y resta los gastos. Las deudas son saldos de clientes pendientes de cobro. Los abonos se registran con la fecha de pago.

Las seis demos incluyen tablero de siete días, filtro por referencia, ranking, alertas por mínimo, inventario y alta de productos. Los ejemplos están en src/trial.ts y la interfaz en src/app/panel.tsx y panel.css. Cada perfil nuevo comienza con 65 ventas simuladas, ejemplos de gastos y saldos pendientes. El catálogo permite editar precios y pausar ventas. La carta guarda las descripciones de los platos. Los registros anteriores mantienen los importes originales.

- Panadería. Iniciar una tanda en Producción aumenta las unidades en horno. Terminarla las pasa al inventario. Las compras de bebidas y lácteos entran por Inventario. Mostrador descuenta las unidades al registrar el pedido.
- Gimnasio. En Socios se registran pagos simulados y entradas. Tienda permite asociar productos a un pase y dejar un saldo que se liquida en Cuentas.
- Barbería. Agenda permite reservar, cancelar, pasar a silla y finalizar. El modo libre ofrece una vista previa del correo. Para habilitar Enviar confirmación en perfiles privados, configurar RESEND_API_KEY y BOOKING_FROM con un remitente verificado en Resend y redesplegar. Verificar con un destinatario de prueba autorizado. El envío es manual y usa la cita como clave de idempotencia.
- Comida rápida. Abrir el mismo enlace privado en dos dispositivos, uno en Mesas y otro en Cocina. Confirmar el pedido para descontar existencias y enviarlo a cocina. La cola se actualiza cada cinco segundos. El contador resalta esperas de quince minutos. El inventario cuenta porciones de carta.
- Ropa. Crear una referencia por prenda y talla, asignar categoría y registrar entradas antes de vender.
- Discoteca. Registrar entradas e ingresos y llevar ventas del bar.
- POST y GET en src/app/api/trial/route.ts. Perfil por navegador mediante cookie HttpOnly con token aleatorio. Neon guarda su SHA-256, vencimiento, revisión y estado JSONB por negocio. Las escrituras comparan revisión para evitar sobrescribir otra pestaña. Un conflicto requiere recargar.
- Vencimiento fijo de 48 horas y límites por perfil de 60 referencias, 500 movimientos, 200 ventas y 150 registros de servicios o ingresos, incluidos los ejemplos. Al alcanzar el límite se bloquean nuevas altas. El usuario puede cerrar sesión y volver a entrar con su enlace. El acceso caduca aunque la limpieza física siga pendiente.
- En PowerShell, npm run dev usa Neon por defecto. Para pruebas aisladas, definir $env:DEMO_MEMORY='1' antes de npm run dev. Los datos en memoria se pierden al reiniciar y esta opción sólo funciona en desarrollo. Volver a Neon con Remove-Item Env:DEMO_MEMORY y reiniciar.
- Se probaron por HTTP en memoria la emisión, el ingreso, la lectura de datos asignados, una operación por cada uno de los seis negocios, el rechazo de escrituras entre negocios y el cierre de sesión. Falta validar desde Next.js contra Neon en un entorno con acceso de red.
- El 13 de diciembre se aplicó el DDL en SQL Editor de Neon, rama production. Se comprobaron tres ejemplos y se insertó y eliminó una sesión vencida artificial. Para registrar las migraciones en el historial de Drizzle, ejecutar npm run db:migrate con acceso de red. Las dos migraciones iniciales toleran tablas ya creadas y conservan las filas existentes.

### Deploy
- [ ] Verificar el despliegue de main en el proyecto existente de Vercel.
- [ ] Cargar `DATABASE_URL` y `DATABASE_URL_UNPOOLED` en las env vars del
      proyecto, para Production, Preview y Development
- [ ] Primer deploy y verificar `/api/health` en la URL publica

- Configurar CRON_SECRET en Vercel. vercel.json programa GET /api/trial/cleanup cada día a las 08 UTC con autorización Bearer. También se purgan sesiones al emitir accesos. Sin actividad, el borrado físico espera la siguiente ejecución diaria tras el vencimiento.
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
