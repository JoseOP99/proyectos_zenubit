# Contexto del proyecto

Documento vivo. Es el punto de entrada para cualquiera (persona o agente) que
retome el proyecto. Actualizar al cerrar cada tarea.

Última actualización del 15 de diciembre de 2026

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
| Neon | Tres migraciones registradas en Drizzle. Lectura y escritura verificadas desde Next.js en local. |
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
    globals.css         temas, galería y estilos base
    panel.tsx           caja, servicios, cocina, inventario, catálogo y cuentas
    bakery.tsx          producción, recetas e insumos
    insights.tsx        operación por negocio, indicadores visuales y gráficos
    menu.tsx            tienda, carta pública y solicitudes de WhatsApp
    appearance.tsx      estilos y paletas por sesión
    design.css          variantes de interfaz y adaptación móvil
    availability.tsx    disponibilidad diaria de la carta
    views.tsx           vista de cliente, agenda y cierre de caja
    food.css            estilos de carta, disponibilidad, caja y agenda
    panel.css           distribución de controles y formularios
    studio.css          panel adaptable, navegación, carta y movimiento reducido
    api/trial/route.ts  control de sesión y operaciones
  trial.ts              reglas de negocio, ejemplos y actualización de perfiles
tests/trial.test.mjs    pruebas de dominio con Node 24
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
node --experimental-strip-types --test tests/trial.test.mjs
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

## 5. Funcionamiento y configuración pendiente

### Accesos de prueba

- Exploración libre. Abre /#panaderia, /#gimnasio, /#barberia, /#comida-rapida, /#ropa o /#discoteca y pulsa Compartir demo. Cada negocio mantiene una sesión independiente en Neon durante 48 horas, vinculada al navegador por una cookie HttpOnly. Recargar conserva los cambios. Al compartir el enlace público cada visitante recibe sus propios ejemplos. Usa datos ficticios. Compartir el enlace público tras desplegar, ya que localhost solo abre en el equipo de desarrollo.
- Perfil privado. Configura TRIAL_ADMIN_SECRET en .env.local y en Vercel con una clave privada aleatoria de al menos 32 caracteres. Reinicia el servidor tras cambiarla. En Ingresar → Administración escribe la clave, el nombre y el negocio. Copia el enlace privado antes de cerrar el cuadro. Quien lo reciba puede entrar durante 48 horas desde la creación. Al cerrar sesión se puede volver con el mismo enlace.
- El servidor limita la cuenta al negocio asignado. La sesión guarda productos, movimientos, registros y ventas en sessions.data (JSONB). Se reutilizan las tablas existentes. Los perfiles antiguos sin asignación requieren un acceso nuevo.

### Producto y pruebas

- Desde Diseño elige Esencial, Tecnológico o Editorial y una paleta por sesión. El botón de sol o luna guarda la preferencia de cada negocio en este navegador.
- Para vender a crédito, elige Abrir cuenta en la caja del negocio, añade productos y escribe el nombre. Para el siguiente consumo selecciona la cuenta por nombre y saldo. En comida rápida puedes pulsar una mesa o escribir otro número o zona. Cada comanda conserva su hora independiente.
- En Deudas puedes revisar los consumos, agregar productos, abonar o cobrar el saldo. El abono se aplica primero al consumo más antiguo. Un nuevo consumo nunca se añade automáticamente por coincidencia de nombre.
- La configuración, las solicitudes y las cuentas usan zenubit_demo.sessions.data en Neon con control de revisión. No hace falta una migración adicional. Las consultas periódicas usan un límite independiente de la creación de sesiones.

Los tableros incluyen hoy, 7 y 30 días según la fecha de Colombia. Las ventas corresponden al pedido registrado. La caja neta suma cobros de productos, abonos y servicios efectivamente registrados y resta los gastos. Las deudas son saldos de clientes pendientes de cobro. Los abonos se registran con la fecha de pago.

Las seis demos incluyen tablero de siete días, filtro por referencia, ranking y alta de productos. Cinco usan inventario con alertas por mínimo. Comida rápida usa disponibilidad por día. Los ejemplos están en src/trial.ts y la interfaz en src/app/panel.tsx y panel.css. Cada perfil nuevo comienza con 65 ventas simuladas, ejemplos de gastos y saldos pendientes. El catálogo permite editar precios y pausar ventas. La carta guarda las descripciones de los platos. Los registros anteriores mantienen los importes originales.

- Panadería. En Producción, revisar las recetas por pieza y las existencias de insumos en gramos. Cada tanda reserva y descuenta su consumo una vez al iniciarse. La tanda aparece en preparación. Pulsa Finalizar indicando las unidades aptas. Al cerrar la tanda, solo las piezas aptas pasan a vitrina. La diferencia se registra como pérdida de tanda. Inventario permite registrar bajas posteriores con motivo, recibir bebidas y lácteos y filtrar por mínimo. Las recetas y fotos son ejemplos. Los productos nuevos de horno requieren guardar una receta. Las tandas antiguas se recuperan en preparación sin volver a descontar ingredientes.
- Plan de horneado. La sugerencia es el mínimo más la venta diaria media de los siete días completos anteriores, redondeada hacia arriba, menos existencias y unidades en proceso. Si el resultado es negativo se toma cero. Es una ayuda editable. Los costos de compra se registran en Gastos.
- Gimnasio. En Socios se registran pagos simulados y entradas. Renovar pase mantiene visitas, compras y pagos. Un plan vigente se extiende a partir del vencimiento. Un pase vencido se reactiva hoy. Agregar compra abre la cuenta del socio. Tienda también permite vender a visitantes sin registrar un ingreso. Los abonos y la liquidación se realizan en Deudas.
- Barbería. Elige fecha, barbero, hora y servicio. Para reservar basta el nombre. Teléfono y correo son opcionales. Los tres profesionales de demostración tienen turnos de 45 minutos dentro de las franjas predefinidas para los próximos 30 días, incluido hoy. El servidor evita dos citas simultáneas con el mismo profesional. Las citas anteriores se asignan a Fernando Mendoza. Se puede cancelar, registrar inasistencia a partir de la hora, pasar a silla y finalizar. La cita aparece como ingreso en caja y en ventas al finalizarse. El modo libre ofrece una vista previa del correo. Para habilitar Enviar confirmación en perfiles privados, configurar RESEND_API_KEY y BOOKING_FROM con un remitente verificado en Resend y redesplegar. Verificar con un destinatario de prueba autorizado. El envío es manual y usa la cita como clave de idempotencia.
- Comida rápida. En Disponibilidad, cada casilla controla un plato o bebida en Mesas y en la carta pública. El modo Pantalla completa oculta la navegación, se sale con el botón o Escape. Al desmarcar un producto se guarda la fecha de Colombia en unavailableOn. Al día siguiente vuelve a la venta. Para una pausa indefinida, editar en Carta. Los productos nuevos están disponibles de inmediato. La gaseosa de ejemplo se añade al final en sesiones antiguas, conservando las posiciones del historial. Los movimientos antiguos permanecen en JSONB sin afectar ventas. El límite por pedido es 99 por producto.
- En dos dispositivos con el mismo enlace privado, abrir Mesas en uno y Cocina en otro. Confirmar el pedido lo envía a la cocina. La cola se actualiza cada cinco segundos y resalta esperas de quince minutos.
- Ropa. Escribir nombre y talla por separado. El catálogo combina ambos en una referencia con inventario propio. Usar la misma categoría para agrupar las tallas de una prenda.
- Discoteca. Las nuevas demos empiezan sin cover. El selector en Ingreso cambia las siguientes entradas y conserva los pagos anteriores. Las sesiones antiguas mantienen el cover hasta desactivarlo. En Bar, elige la cuenta para repetir la última ronda. El turno de puerta comienza a las 06:00 de Colombia y cambia al día siguiente a esa misma hora. La fecha de pago se conserva para caja. La lista y la validación de entradas distinguen turnos. Para las boletas anteriores sin turno guardado se usa la fecha original.
- POST y GET en src/app/api/trial/route.ts. Perfil por navegador mediante cookie HttpOnly con token aleatorio. Neon guarda su SHA-256, vencimiento, revisión y estado JSONB por negocio. Las escrituras comparan revisión para evitar sobrescribir otra pestaña. Un conflicto requiere recargar.
- Vencimiento fijo de 48 horas y límites por perfil de 60 referencias, 500 movimientos ordinarios (se permite terminar tandas abiertas), 150 tandas, 250 entradas de insumos, 30 renovaciones por pase, 200 ventas y 150 registros de servicios o ingresos, incluidos los ejemplos. Al alcanzar el límite se bloquean nuevas altas. El usuario puede cerrar sesión y volver a entrar con su enlace. El acceso caduca aunque la limpieza física siga pendiente.
- En PowerShell, npm run dev usa Neon por defecto. Para pruebas aisladas, definir $env:DEMO_MEMORY='1' antes de npm run dev. Los datos en memoria se pierden al reiniciar y esta opción sólo funciona en desarrollo. Volver a Neon con Remove-Item Env:DEMO_MEMORY y reiniciar.
- Se probaron por HTTP en memoria la emisión, el ingreso, la lectura de datos asignados, una operación por cada uno de los seis negocios, el rechazo de escrituras entre negocios y el cierre de sesión. El 15 de diciembre se verificaron también en Next.js con Neon la apertura de una sesión, el registro de una tanda, la lectura posterior, la consulta por enlace y la revocación. Las sesiones de comprobación se eliminaron. Se probó el rechazo de una revisión obsoleta en una transacción de Neon.
- El historial de Drizzle incluye las tres migraciones del proyecto. La migración 0002_menu_publico añade un índice único parcial por sessions.data->>'menuKey'. La clave de carta se genera al habilitarla y es distinta de la clave de sesión. No hace falta volver a aplicar la migración en esta base.

### Administración y vista de cliente

El botón del ojo abre una vista de prueba dentro del mismo panel y conserva el menú de administración. El botón Volver al panel regresa a la sección anterior. Esta vista es para demostraciones en pantalla. No da de alta un rol ni sirve para compartir acceso restringido. Compartir solo el enlace de carta con clientes que deban ver exclusivamente el menú.

- Barbería guarda las reservas de la vista de cliente en la agenda de esa sesión.
- Panadería, ropa y comida rápida muestran el carrito, los datos de entrega y el borrador de WhatsApp.
- Gimnasio y discoteca permiten revisar planes, entradas y productos antes de acudir a caja. No realizan pagos ni registran ventas automáticas.
- El historial de ventas se filtra por fecha y texto e integra servicios cobrados, planes y entradas cuando corresponde. Incluye ventas a crédito por su valor de venta. Los abonos cuentan en caja en la fecha efectiva de pago.

### Hoy y cierre de caja

El filtro Hoy muestra cobros, gastos y neto del día en Colombia. Las existencias, las deudas pendientes, el estado de la cocina y la próxima disponibilidad reflejan el estado actual. El cierre se abre desde Hoy o desde el menú en las seis aplicaciones. El total esperado es la base inicial más los cobros y abonos recibidos menos los gastos. La diferencia es el importe contado menos el esperado. Sumar todos los medios de pago al contar porque la demo no los separa.

El servidor vuelve a calcular el balance al guardar y conserva hasta 50 cierres por perfil en sessions.data.closings. Se puede seguir operando después de guardar. Los nuevos movimientos se señalan y permiten guardar otro cierre sin borrar el anterior. La retención sigue siendo de 48 horas. Disponibilidad, datos del punto, reservas y cierres usan el JSONB existente, sin otra migración.

### Carta para el cliente

1. En Ropa → Catálogo, Panadería → Catálogo o Comida rápida → Carta, pulsar **Habilitar enlace** y después **Abrir tienda**, **Abrir menú** o **Copiar enlace**. Para compartirlo fuera del equipo, usar el sitio una vez desplegado.
2. En ropa y comida rápida se pueden definir el nombre del punto y el WhatsApp en la demo o en un acceso privado. Usa solo un número que pueda mostrarse públicamente. Un celular colombiano de diez dígitos que empiece por 3 recibe automáticamente el indicativo 57. En panadería, el número fijo requiere el perfil privado. Al omitir el teléfono el cliente selecciona el contacto al abrir WhatsApp. El enlace se desactiva manualmente o al vencer la sesión. La carta pública de comida rápida se actualiza cada 15 segundos mientras está visible y se vuelve a consultar al revisar y antes de abrir WhatsApp.
3. El cliente elige productos, tallas si corresponde, recogida o domicilio y escribe sus datos de prueba. En ropa y comida rápida, Continuar por WhatsApp genera un número de solicitud, valida los precios y guarda los detalles antes de abrir el chat. Hasta 100 solicitudes por sesión. Se conservan el nombre, la dirección y las indicaciones en la sesión temporal. Usa datos ficticios.
4. La apertura del chat no garantiza el envío. Localiza la referencia en WhatsApp dentro del panel y comprueba que coincide con el mensaje recibido. Puedes descartar la solicitud, cobrarla o dejarla por cobrar. Al confirmar, el servidor vuelve a validar los productos y registra la venta una sola vez. En ropa se descuenta la talla y en comida rápida se envía la comanda a cocina. Una solicitud pendiente no reserva stock. En panadería el borrador sigue siendo local y el pedido aceptado se registra en Mostrador.
5. Compartir demo abre un espacio de prueba separado. El enlace de administración da acceso al perfil y debe mantenerse privado.

### Referencias de diseño y operación

Se estudiaron las capturas de paneles y navegación y el recorrido del menú de Baguetto en el video compartido. La interfaz tiene componentes propios y usa fotografías ilustrativas locales.

- [shadcn-admin](https://github.com/satnaing/shadcn-admin) y [Tremor Dashboard](https://github.com/tremorlabs/template-dashboard-oss) para jerarquía del tablero y navegación.
- [Cybake](https://cybake.com/bakery-software/in-store-bakery/production-planning/) y [ERPNext](https://docs.frappe.io/erpnext/scrap-management) para el plan de producción por tandas y el desperdicio.
- [Toast](https://pos.toasttab.com/restaurant-pos/bar-pos) para cuentas de bar, [Gymdesk](https://docs.gymdesk.com/en/help/docs/pos) para ventas sin membresía y [Shopify](https://help.shopify.com/en/manual/fulfillment/managing-orders/create-orders) para pedidos pendientes.
- [Comanda](https://github.com/Softsoto/comanda) para la carta y la revisión antes de WhatsApp.
- [Shopify](https://help.shopify.com/en/manual/products/variants), [Fresha](https://www.fresha.com/en-GB/help-center/knowledge-base/calendar/101226-mark-appointments-as-no-shows), [Gymdesk](https://docs.gymdesk.com/en/help/docs/member-settings) y [Eventbrite](https://www.eventbrite.com/features/check-in-app/) para variantes, inasistencias, membresías e ingreso.
- Las imágenes nuevas de la galería y de productos de muestra se sirven desde public. [Origen de las fotos](FOTOS.md).

### Deploy
- [ ] Verificar el despliegue de main en el proyecto existente de Vercel.
- [ ] Cargar `DATABASE_URL` y `DATABASE_URL_UNPOOLED` en las env vars del
      proyecto, para Production, Preview y Development
- [ ] Después de desplegar, verificar `/api/health` en la URL publica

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
