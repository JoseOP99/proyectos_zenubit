"use client";

import { useEffect, useState, type FormEvent } from "react";
import { type Business, type Trial, type Entry, day, hasShop, inventory, orders, slots } from "@/trial";
import "./panel.css";

type Props = {
  trial: Trial;
  business: Business;
  busy: boolean;
  preview?: boolean;
  request: (input: Record<string,unknown>) => Promise<boolean>;
};
type Stock = ReturnType<typeof inventory>;
const money = (value: number) => "$" + value.toLocaleString("es-CO");
const sum = (rows: Entry[]) => rows.reduce((n,r) => n + r.price,0);
const labelDay = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("es-CO", {weekday:"short",day:"numeric",timeZone:"America/Bogota"});
const sections = {
  gimnasio: ["Socios", "Tienda", "Cuentas"],
  barberia: ["Agenda", "Tienda", "Ventas"],
  panaderia: ["Mostrador", "Producción", "Pedidos"],
  "comida-rapida": ["Mesas", "Cocina", "Historial"],
  ropa: ["Caja", "Ventas"],
  discoteca: ["Ingreso", "Bar", "Ventas"]
};

export default function Panel(props: Props) {
  const {trial,business:b} = props;
  const [tab,setTab] = useState("Tablero");
  const [message,setMessage] = useState("");
  const items = inventory(trial);
  const list = sections[b.id];
  const shop = hasShop(b.id);
  const tabs = ["Tablero", ...list, "Inventario", b.id === "comida-rapida" ? "Carta" : "Catálogo"];
  function open(name: string) {
    setMessage("");
    setTab(name);
  }
  async function save(input: Record<string,unknown>, notice: string) {
    setMessage("");
    const ok = await props.request(input);
    if (ok) setMessage(notice);
    return ok;
  }
  const ctx = {...props,items,save,open};
  return <div className="operations">
    <div className="sections" aria-label="Secciones">
      {tabs.map(name => <button key={name} aria-pressed={name === tab} onClick={() => open(name)}>{name}</button>)}
    </div>
    {message && <p role="status" className="notice">{message}</p>}
    {tab === "Tablero" ? <Dashboard {...ctx} /> :
      tab === "Inventario" || tab === "Producción" ? <Warehouse key={tab} {...ctx} production={tab === "Producción"} /> :
      tab === "Catálogo" || tab === "Carta" ? <Catalog {...ctx} /> :
      tab === "Cocina" ? <Kitchen {...ctx} /> :
      tab === list[0] && shop ? <Services {...ctx} /> :
      tab === list[shop ? 1 : 0] ? <Register {...ctx} /> :
      <History {...ctx} />}
  </div>;
}
type Context = Props & {
  items: Stock;
  open: (name:string) => void;
  save: (input:Record<string,unknown>, notice:string) => Promise<boolean>;
};

function Dashboard({items,trial,business:b,open}: Context) {
  const [selected,setSelected] = useState(-1);
  const rows = trial.records[b.id];
  const sales = orders(trial);
  const low = items.filter(i => i.available <= i.minimum).sort((a,b) => a.available-b.available);
  const ranking = [...items].sort((a,b) => b.sold-a.sold);
  const days = Array.from({length:7},(_,i) => {
    const date = day(i-6);
    const units = sales.filter(r => r.date === date).reduce((total,r) =>
      total + (selected < 0 ? r.cart?.reduce((n,c) => n+c,0) ?? 0 : r.cart?.[selected] ?? 0),0);
    return {date,units};
  });
  const peak = days.reduce((a,b) => b.units > a.units ? b : a);
  const metric = {
    gimnasio:["Socios vigentes",rows.filter(r => r.date >= day()).length],
    barberia:["Citas reservadas",rows.filter(r => r.status === "Reservada").length],
    panaderia:["En producción",items.reduce((n,i) => n+i.pending,0)],
    "comida-rapida":["Por entregar",rows.filter(r => r.status !== "Entregado").length],
    ropa:["Prendas vendidas",items.reduce((n,i) => n+i.sold,0)],
    discoteca:["Ingresaron",rows.filter(r => r.status === "Ingresó").length]
  }[b.id];
  const stats = [
    [b.id === "comida-rapida" ? "Pedidos de hoy" : "Ventas de tienda hoy", money(sum(sales.filter(r => r.date === day())))],
    metric, ["Unidades disponibles",items.reduce((n,i) => n+i.available,0)],["Por reponer",low.length]
  ];
  return <>
    <div className="metrics">{stats.map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    <div className="columns">
      <section className="box">
        <h2>Unidades por día</h2>
        <select aria-label="Ver unidades por producto" value={selected} onChange={e => setSelected(+e.target.value)}>
          <option value={-1}>Todos los productos</option>
          {items.map(i => <option key={i.index} value={i.index}>{i.label}</option>)}
        </select>
        <div className="chart">{days.map(({date,units}) => <div key={date}>
          <b>{units}</b>
          <span className={units === peak.units ? "peak" : ""} style={{height: Math.max(2,118*units/Math.max(peak.units,1))}} />
          <small>{labelDay(date)}</small>
        </div>)}</div>
        <p>{peak.units ? "Mayor venta el " + labelDay(peak.date) + " · " + peak.units + " uds." : "Sin ventas en los últimos siete días."}</p>
      </section>
      <section className="box"><h2>Más vendidos</h2><small>Unidades acumuladas en esta prueba</small>
        {ranking.slice(0,5).map(i => <div className="rank" key={i.index}>
          <span>{i.label}</span><strong>{i.sold}</strong>
          <div><span style={{width: 100*i.sold/Math.max(ranking[0].sold,1)+"%"}} /></div>
        </div>)}
      </section>
      <section className="box"><h2>Stock bajo</h2>
        {!low.length && <p>Todos los productos superan el mínimo.</p>}
        {low.map(i => <div className="row" key={i.index}><div>{i.label}<small>Mínimo {i.minimum}</small></div><b className="low">{i.available} uds.</b></div>)}
        <button onClick={() => open("Inventario")}>Registrar entrada</button>
      </section>
      <section className="box"><h2>Últimas operaciones</h2>
        {rows.slice(0,3).map((r,i) => <div key={i} className="row"><div>{r.customer}<small>{r.detail} · {r.status}</small></div><b>{money(r.price)}</b></div>)}
        <button onClick={() => open(sections[b.id][0])}>Abrir {sections[b.id][0].toLowerCase()}</button>
      </section>
    </div>
  </>;
}

function useProducts(items: Stock) {
  const [category,setCategory] = useState("");
  const [search,setSearch] = useState("");
  const visible = items.filter(i => (!category || i.category === category) && i.label.toLowerCase().includes(search.toLowerCase()));
  const controls = <div className="searchTools">
    <input aria-label="Buscar productos" value={search} placeholder="Buscar producto" onChange={e => setSearch(e.target.value)} />
    <select aria-label="Categoría" value={category} onChange={e => setCategory(e.target.value)}>
      <option value="">Todas las categorías</option>
      {[...new Set(items.map(i => i.category))].map(c => <option key={c}>{c}</option>)}
    </select>
  </div>;
  return {visible,controls};
}
function values(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function Catalog({business:b,items,busy,save}: Context) {
  const {visible, controls} = useProducts(items);
  return <div className="columns">
    <section className="box"><h2>{b.id === "comida-rapida" ? "Carta" : "Catálogo"}</h2>{controls}
      {visible.map(i => <div key={i.index} className="row"><div><strong>{i.label}</strong><small>{i.category} · {i.available} disponibles</small></div><b>{money(i.price)}</b></div>)}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
    <form className="box" onSubmit={async event => {
      const form = event.currentTarget;
      if (await save({action:"product",...values(event)},"Producto creado. Registra las existencias en Inventario.")) form.reset();
    }}>
      <h2>Nuevo producto</h2>
      <label>{b.id === "ropa" ? "Prenda y talla" : "Nombre"}<input required name="label" maxLength={48} /></label>
      <label>Categoría<input required name="category" list="categories" maxLength={48} /></label>
      <datalist id="categories">{[...new Set(items.map(i => i.category))].map(c => <option key={c}>{c}</option>)}</datalist>
      <label>Precio en COP<input type="number" required name="price" min="1" max="10000000" /></label>
      <label>Alertar al llegar a<input type="number" required name="minimum" defaultValue="5" min="0" max="9999" /></label>
      {b.id === "panaderia" && <label><input type="checkbox" name="baked" /> Se prepara en el horno</label>}
      <button disabled={busy}>Agregar al catálogo</button>
    </form>
  </div>;
}

function Warehouse({items,trial,busy,save,production}: Context & {production:boolean}) {
  const options = items.filter(i => !production || i.baked);
  const [index,setIndex] = useState(options[0].index);
  const {visible,controls} = useProducts(options);
  const [kind,setKind] = useState(production ? "Producción" : "Entrada");
  const product = items[index];
  return <div className="columns">
    <section className="box"><h2>{production ? "Tandas de pan" : "Existencias"}</h2>
      {controls}
      {visible.map(i => <div className="row" key={i.index}>
        <div><strong>{i.label}</strong>
          <small>{i.received} entradas · {i.sold} vendidas{i.baked && " · "+i.pending+" en horno"}</small>
        </div>
        <button className={i.available <= i.minimum ? "low" : "soft"} aria-pressed={i.index === index} onClick={() => setIndex(i.index)}>{i.available} uds.</button>
      </div>)}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
    <section className="box">
      <form onSubmit={async event => {
        const form = event.currentTarget;
        if (await save({...values(event),action:"move",index,kind},"Movimiento registrado para " + product.label)) form.reset();
      }}>
        <h2>{production ? "Gestionar producción" : "Recibir mercancía"}</h2>
        <label>Producto<select value={index} onChange={e => setIndex(+e.target.value)}>
          {options.map(i => <option value={i.index} key={i.index}>{i.label}</option>)}
        </select></label>
        {production && <label>Movimiento<select value={kind} onChange={e => setKind(e.target.value)}>
          <option value="Producción">Iniciar tanda</option><option value="Horneado">Terminar y pasar a inventario</option>
        </select></label>}
        <label>Unidades<input required type="number" name="count" min="1" max={kind === "Horneado" ? product.pending : 9999} /></label>
        <button disabled={busy || (kind === "Horneado" && !product.pending)}>{kind === "Producción" ? "Enviar al horno" : "Sumar al inventario"}</button>
      </form>
      <h3>Movimientos de {product.label}</h3>
      {trial.moves.filter(m => m.index === index).slice(-8).reverse().map((m,i) => <div key={i} className="row"><div>{m.kind}<small>{m.date}</small></div>{m.count} uds.</div>)}
    </section>
  </div>;
}


function Register({items,trial,business:b,busy,save,open}: Context) {
  const [cart,setCart] = useState<number[]>([]);
  const [member,setMember] = useState("");
  const {visible,controls} = useProducts(items);
  const chosen = items.filter(i => cart[i.index]);
  const total = chosen.reduce((n,i) => n + i.price*cart[i.index],0);
  const food = b.id === "comida-rapida";
  function adjust(index:number,delta:number) {
    setCart(old => items.map(i => (old[i.index] || 0) + (index === i.index ? delta : 0)));
  }
  return <div className="columns">
    <section className="box"><h2>{food ? "Carta" : "Productos"}</h2>{controls}
      {visible.map(i => <div className="row" key={i.index}>
        <div><strong>{i.label}</strong><small>{money(i.price)} · {i.available} disponibles</small></div>
        <div className="stepper">
          <button className="soft" aria-label={"Quitar " + i.label} disabled={!cart[i.index] || busy} onClick={() => adjust(i.index,-1)}>−</button>
          <b>{cart[i.index] || 0}</b>
          <button aria-label={"Agregar " + i.label} disabled={(cart[i.index] || 0) >= i.available || busy} onClick={() => adjust(i.index,1)}>+</button>
        </div>
      </div>)}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
    <form className="box receipt" onSubmit={async event => {
      const form = event.currentTarget;
      const input = values(event);
      const ok = await save({...input,member,action:"sale",cart:items.map(i => cart[i.index] || 0)},
        food ? "Pedido enviado a cocina." : input.credit ? "Compra cargada a la cuenta." : "Venta registrada.");
      if (ok) {
        form.reset();
        setCart([]);
        setMember("");
      }
    }}>
      <h2>{food ? "Cuenta de la mesa" : "Resumen de venta"}</h2>
      {b.id === "gimnasio" && <label>Cuenta<select value={member} onChange={e => setMember(e.target.value)}>
        <option value="">Venta directa</option>
        {trial.records.gimnasio.map(r => r.id && <option key={r.id} value={r.id}>{r.customer} · {r.detail} · {r.date}</option>)}
      </select></label>}
      {member ? <label><input type="checkbox" name="credit" /> Dejar pendiente en la cuenta del socio</label> :
        <label>{food ? "¿Para quién es?" : "Cliente"}<input name="customer" required maxLength={48} defaultValue={food ? "" : "Mostrador"} /></label>}
      {food && <label>Mesa e indicaciones<input required name="note" maxLength={48} placeholder="Mesa 4 · Sin cebolla" /></label>}
      {!chosen.length && <p>Usa + para agregar productos.</p>}
      {chosen.map(i => <div className="row" key={i.index}><span>{cart[i.index]} × {i.label}</span>{money(cart[i.index]*i.price)}</div>)}
      <div className="row"><strong>Total COP</strong><h2>{money(total)}</h2></div>
      <button disabled={busy || !total}>{food ? "Confirmar y enviar a cocina" : "Registrar venta"}</button>
      {food && <button type="button" className="soft" onClick={() => open("Cocina")}>Ver cocina</button>}
    </form>
  </div>;
}

function Services({business:b,trial,save,busy,preview}: Context) {
  const gym = b.id === "gimnasio";
  const barber = b.id === "barberia";
  const rows = trial.records[b.id];
  const [date,setDate] = useState(day(1));
  const [search,setSearch] = useState("");
  const available = slots.filter(t => !rows.some(r => r.date === date && r.slot === t && r.status !== "Cancelada"));
  const actions: Record<string,string> = {Activo:"Registrar entrada", Reservada:"Pasar a silla", "En silla":"Finalizar", "En lista":"Registrar ingreso"};
  const visible = rows.map((row,index) => ({row,index})).filter(({row}) => row.customer.toLowerCase().includes(search.toLowerCase()));
  if (barber) visible.sort((a,b) => (a.row.date+a.row.slot).localeCompare(b.row.date+b.row.slot));
  return <div className="columns">
    <form className="box" onSubmit={async event => {
      const form = event.currentTarget;
      if (await save({...values(event),action:"add",date},barber ? "Cita reservada. Puedes confirmar por correo desde la agenda." : gym ? "Pago registrado y pase activo." : "Entrada emitida.")) {
        form.reset();
        setSearch("");
      }
    }}>
      <h2>{barber ? "Cita con Fernando Mendoza" : gym ? "Pase o membresía" : "Emitir entrada"}</h2>
      <label>Nombre<input name="customer" required maxLength={48} /></label>
      <label>{barber ? "Servicio · 45 minutos" : gym ? "Plan" : "Entrada"}
        <select name="item">{b.items.map(([name,amount],i) => <option value={i} key={name}>{name} · {money(amount)}</option>)}</select>
      </label>
      {barber && <>
        <label>Teléfono<input name="phone" type="tel" maxLength={48} /></label>
        <label>Correo de confirmación<input name="email" type="email" maxLength={150} required /></label>
        <label>Fecha<input type="date" required min={day(1)} max={day(30)} value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Hora de Colombia<select name="slot" key={date} required>{available.length ? available.map(t => <option key={t}>{t}</option>) : <option value="">Sin horas libres</option>}</select></label>
        {preview && <small>En exploración el correo se muestra en pantalla. Usa datos ficticios.</small>}
      </>}
      <button disabled={busy}>{barber ? "Reservar cita" : gym ? "Registrar pago y activar" : "Emitir entrada"}</button>
    </form>
    <section className="box">
      <h2>{gym ? "Socios" : barber ? "Agenda" : "Invitados"} · {rows.length}</h2>
      <input aria-label="Buscar por nombre" placeholder="Buscar por nombre" value={search} onChange={e => setSearch(e.target.value)} />
      {visible.map(({row:r,index}) => {
        const charges = gym && r.id ? trial.sales.filter(s => s.member === r.id) : [];
        return <article key={r.id ?? index}>
          <strong>{r.customer}</strong>
          <p>{r.detail} · {money(r.price)}</p>
          <small>{gym ? "Vence " : ""}{r.date} {r.slot} · {gym ? r.visits+" entradas" : r.status}</small>
          {gym && <small>Compras {money(sum(charges))} · Saldo {money(sum(charges.filter(c => c.status === "Por cobrar")))}</small>}
          {r.lastVisit && <small>Última entrada · {new Date(r.lastVisit).toLocaleString("es-CO",{timeZone:"America/Bogota"})}</small>}
          {r.email && <small>{r.phone} {r.email}{r.notified && " · Correo enviado"}</small>}
          {r.email && !r.notified && r.status === "Reservada" && (preview ?
            <details><summary>Vista previa del correo</summary><p>Hola, {r.customer}. Tu cita con Fernando Mendoza quedó reservada para el {r.date} a las {r.slot} (Colombia). {r.detail} · 45 minutos.</p></details> :
            <button disabled={busy} onClick={() => save({action:"notify",index},"Confirmación aceptada por el servicio de correo.")}>Enviar confirmación</button>)}
          <div className="actions">
            {actions[r.status] && <button disabled={busy || (gym && r.date < day())} onClick={() => save({action:"advance",index},"Registro actualizado.")}>{actions[r.status]}</button>}
            {r.status === "Reservada" && <button className="soft" disabled={busy} onClick={() => save({action:"cancel",index},"Cita cancelada.")}>Cancelar cita</button>}
          </div>
        </article>;
      })}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
  </div>;
}

function History({trial,busy,save}: Context) {
  const [search,setSearch] = useState("");
  const rows = orders(trial);
  const pending = rows.filter(r => r.status === "Por cobrar");
  return <section className="box">
    <h2>Historial · {rows.length}</h2>
    {pending.length > 0 && <p>Por cobrar {money(sum(pending))}</p>}
    <input aria-label="Buscar ventas" placeholder="Buscar por cliente o producto" value={search} onChange={e => setSearch(e.target.value)} />
    {rows.map((r,index) => (r.customer+" "+r.detail).toLowerCase().includes(search.toLowerCase()) &&
      <article key={index}>
        <strong>{r.customer} · {money(r.price)}</strong>
        <p>{r.detail}</p>
        <small>{r.date} · {r.status} {r.note}</small>
        {r.status === "Pendiente" && <button disabled={busy} onClick={() => save({action:"advance",index},"Pedido entregado.")}>Entregar</button>}
        {r.status === "Por cobrar" && <button disabled={busy} onClick={() => save({action:"settle",index},"Pago registrado.")}>Registrar pago</button>}
      </article>)}
  </section>;
}

function Kitchen({trial,save,busy,preview}: Context) {
  const [now,setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()),1000);
    return () => clearInterval(timer);
  },[]);
  const queue = orders(trial).map((row,index) => ({row,index})).reverse();
  return <>
    {!preview && <p>Abre Cocina en otro dispositivo con el mismo acceso. Se actualiza cada 5 segundos.</p>}
    <div className="kitchen">
      {["En cocina","En preparación","Listo"].map((state,i) => {
        const group = queue.filter(({row}) => row.status === state);
        return <section className="box" key={state}>
          <h2>{i === 0 ? "En espera" : state} · {group.length}</h2>
          {group.map(({row:r,index}) => {
            const seconds = Math.max(0,Math.floor((now-(r.created ?? now))/1000));
            return <article key={index}>
              <div className="row"><strong>{r.customer}</strong>
                {r.created && <b className={seconds >= 900 ? "low" : "soft"}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</b>}
              </div>
              <strong>{r.note}</strong>
              <p>{r.detail}</p>
              <button disabled={busy} onClick={() => save({action:"advance",index},"Comanda actualizada.")}>{["Preparar","Marcar listo","Entregar"][i]}</button>
            </article>;
          })}
          {!group.length && <small>Sin pedidos</small>}
        </section>;
      })}
    </div>
  </>;
}
