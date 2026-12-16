"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { type Business, type Trial, type Entry, onMenu, orderLimit, dayBook, colombiaTime, day, hasShop, inventory, orders, servicePayments, balance, payments, openAccounts } from "@/trial";
import { GymPOS } from "./gym-pos";
import { Booking, Customer, CloseDay } from "./views";
import { Availability } from "./availability";
import { Bakery } from "./bakery";
import { ProductPhoto, Sharing } from "./menu";
import { Activity, Glyph, MainChart, Mix, links } from "./insights";
import "./panel.css";
import "./studio.css";
import "./food.css";
import { Appearance, look } from "./appearance";
import "./design.css";

type Props = {
  trial: Trial;
  business: Business;
  busy: boolean;
  preview?: boolean;
  request: (input: Record<string,unknown>) => Promise<boolean>;
};
type Stock = ReturnType<typeof inventory>;
const money = (value: number) => "$" + value.toLocaleString("es-CO");
const sum = (rows: {price:number}[]) => rows.reduce((n,r) => n + r.price,0);
const labelDay = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("es-CO", {weekday:"short",day:"numeric",timeZone:"America/Bogota"});
const sections = {
  gimnasio: ["Punto de venta", "Membresías", "Ventas"],
  barberia: ["Agenda", "Tienda", "Ventas"],
  panaderia: ["Mostrador", "Producción", "Pedidos"],
  "comida-rapida": ["Mesas", "Cocina", "Historial","WhatsApp"],
  ropa: ["Caja", "Ventas","WhatsApp"],
  discoteca: ["Bar", "Ventas"]
};

export default function Panel(props: Props) {
  const {trial,business:b} = props;
  const [tab,setTab] = useState(b.id==="gimnasio"?"Punto de venta":b.id==="discoteca"?"Inventario":"Tablero");
  const [customer,showCustomer]=useState(false);
  const [message,setMessage] = useState("");
  const [collapsed,collapse]=useState(false);
  const [expanded,expand]=useState(false);
  useEffect(()=>{
    if(!message) return;
    const timer=setTimeout(()=>setMessage(""),3500);
    return ()=>clearTimeout(timer);
  },[message]);
  const [,tick]=useState(0);
  useEffect(()=>{
    if (b.id!=="comida-rapida" && b.id!=="barberia") return;
    let current=day()+colombiaTime();
    const timer=setInterval(()=>{
      if(day()+colombiaTime()!==current){current=day()+colombiaTime();tick(n=>n+1)}
    },5000);
    return ()=>clearInterval(timer);
  },[b.id]);
  const items = inventory(trial);
  const list = sections[b.id];
  const tabs = ["Tablero", ...list, ...(b.id==="comida-rapida"?["Disponibilidad","Carta"]:["Inventario","Catálogo"]), ...(b.id==="barberia"||b.id==="gimnasio"?[]:["Deudas"]), "Gastos","Cierre de caja"];
  const [target,setTarget]=useState("");
  const design=look(b.id,trial.style);
  const pending=trial.requests?.filter(r=>r.status==="Por confirmar").length??0;
  function open(name: string, selected="") {
    setTarget(selected);
    setMessage("");
    expand(false);
    showCustomer(false);
    setTab(name);
    window.scrollTo(0,0);
  }
  async function save(input: Record<string,unknown>, notice: string) {
    setMessage("");
    const ok = await props.request(input);
    if (ok) setMessage(notice);
    return ok;
  }
  const ctx = {...props,items,save,open,target};
  const direct=b.id==="comida-rapida"?["Tablero","Mesas","Cocina","Carta"]:b.id==="discoteca"?["Inventario","Bar","Tablero","Ventas"]:tabs.slice(0,4);
  const button=(name:string)=><button key={name} title={name} aria-label={name} aria-pressed={!customer && name===tab} onClick={()=>open(name)}>
    <Glyph name={links[name]}/><span>{name}{name==="WhatsApp"&&pending>0?" · "+pending:""}</span></button>;
  return <div data-layout={design.layout} data-color={design.color} className={"operations"+(collapsed?" compact":"")}>
    <aside className="sections" aria-label="Secciones">
      <div className="navHeading"><small>Operación</small><button aria-label={collapsed?"Ampliar menú":"Contraer menú"} onClick={()=>collapse(!collapsed)}><Glyph name="panel"/></button></div>
      {tabs.map(button)}
      <div className="railPhoto" style={{backgroundImage:"url(/"+b.id+(["discoteca","ropa"].includes(b.id)?".jpg":".webp")+")"}}/>
    </aside>
    <div className="dock">
      {expanded && <><button className="veil" aria-label="Cerrar menú" onClick={()=>expand(false)}/><div className="more">{tabs.filter(name=>!direct.includes(name)).map(button)}</div></>}
      {direct.map(button)}<button aria-expanded={expanded} aria-pressed={(!customer&&!direct.includes(tab))||expanded} onClick={()=>expand(!expanded)}><Glyph name="more"/>Más</button>
    </div>
    <div className="viewSwitch">
      <span>{customer?"Vista del cliente":"Administración"}</span>
      <Appearance ctx={ctx} design={design}/>
      <button type="button" className="soft" aria-pressed={customer} onClick={()=>{
        showCustomer(!customer);expand(false);setMessage("");window.scrollTo(0,0);
      }}><Glyph name="eye"/>{customer?"Volver al panel":"Ver como cliente"}</button>
    </div>
    <div key={customer?"cliente":tab} className="canvas">
    {!customer && tab!=="Tablero" && tab!=="Disponibilidad" && <div className="sectionTitle"><h2>{tab}</h2><button className="soft" onClick={()=>open("Tablero")}><Glyph name="home"/>Tablero</button></div>}
    {message && <p role="status" className="notice">{message}</p>}
    {customer ? <Customer ctx={ctx}/> :
      tab==="WhatsApp" ? <Inbox {...ctx}/> :
      tab==="Cierre de caja" ? <CloseDay ctx={ctx}/> :
      tab === "Tablero" ? <Dashboard {...ctx} /> :
      tab === "Producción" ? <Bakery {...ctx}/> :
      tab === "Disponibilidad" ? <Availability {...ctx}/> :
      tab === "Inventario" ? <Warehouse {...ctx} /> :
      tab === "Catálogo" || tab === "Carta" ? <Catalog {...ctx} /> :
      tab === "Deudas" ? <Debts {...ctx} /> :
      tab === "Gastos" ? <Expenses {...ctx} /> :
      tab === "Cocina" ? <Kitchen {...ctx} /> :
      tab==="Punto de venta" ? <GymPOS {...ctx}/> :
      tab==="Membresías" || tab==="Agenda" ? <Services {...ctx} /> :
      tab === tabFor(b.id) ? <Register {...ctx} /> :
      <History {...ctx} />}
    </div>
  </div>;
}
export type Context = Props & {
  items: Stock;
  target:string;
  open: (name:string, selected?:string) => void;
  save: (input:Record<string,unknown>, notice:string) => Promise<boolean>;
};

const titles = {
  barberia:"Servicios y caja", gimnasio:"Membresías y asistencia", panaderia:"Ventas y producción",
  "comida-rapida":"Servicio y cocina", ropa:"Ventas por talla", discoteca:"Inventario y ventas del bar"
};
const totalAmount = (rows: {amount:number}[]) => rows.reduce((n,r) => n+r.amount,0);
const totalDue = (rows: Entry[]) => rows.reduce((n,r) => n+balance(r),0);

function Dashboard(ctx: Context) {
  const {items,trial,business:b,open}=ctx;
  const [period,setPeriod] = useState(7);
  const [selected,setSelected] = useState(-1);

  const today = day();
  const start = day(1-period);
  const within = (date:string) => date >= start && date <= today;
  const rows = trial.records[b.id];
  const all = orders(trial);
  const sales = all.filter(s => within(s.date));
  const expenses = trial.expenses.filter(e => within(e.date));
  const transactions = all.flatMap(payments).filter(p => within(p.date));
  const services = servicePayments(trial).filter(r=>r.paidOn && within(r.paidOn));
  const income = sum(services) + totalAmount(transactions);
  const spent = totalAmount(expenses);
  const due = totalDue(all);
  const low = items.filter(i=>!i.hidden).sort((a,b) => a.available-b.available);
  const ranking = items.map(i => ({...i, units:sales.reduce((n,r) => n+(r.cart?.[i.index] ?? 0),0)})).sort((a,b) => b.units-a.units);
  const units = ranking.reduce((n,i) => n+i.units,0);
  const pending = items.reduce((n,i) => n+i.pending,0);
  const completed = sales.filter(r => r.finished && r.created);
  const prepTime = completed.reduce((n,r) => n+(r.finished! - r.created!),0);
  const queue = rows.filter(r => r.status !== "Entregado").reverse();
  const members = rows.filter(r => r.date >= today).sort((a,b) => a.date.localeCompare(b.date));
  const visits = rows.flatMap(r => r.attendance ?? []).filter(within).length + all.filter(r=>r.gymVisit && !r.member && within(r.date)).length;
  const club=b.id==="discoteca";
  const close=trial.closings?.find(c=>c.date===today);
  const currentBook=dayBook(trial,today).summary;
  const newMovements=close && (close.income!==currentBook.income || close.spent!==currentBook.spent || close.payments!==currentBook.payments || close.expenses!==currentBook.expenses);
  const booked = rows.filter(r => r.status === "Reservada").sort((a,b) => (a.date+a.slot).localeCompare(b.date+b.slot));
  const serviceRanking = b.items.map(([label]) => ({label,units:services.filter(s => s.detail === label).length})).sort((a,b) => b.units-a.units);
  const byService = b.id === "barberia" || b.id === "gimnasio" || b.id === "discoteca";
  const top = byService && !club ? serviceRanking : ranking;
  const stats = {
    barberia:[["Servicios terminados",services.length],["Cobrado",money(income)],["Gastos",money(spent)],["Caja neta",money(income-spent)]],
    gimnasio:[["Pases vigentes hoy",members.length],["Visitas",visits],["Pagos de planes",money(sum(services))],["Saldo actual",money(due)]],
    panaderia:[["Ventas",money(sum(sales))],["Unidades vendidas",units],["En producción",pending],["Por reponer hoy",low.filter(i=>i.available<=i.minimum).length]],
    "comida-rapida":[["Pedidos",sales.length],["Venta promedio",money(Math.round(sum(sales)/(sales.length||1)))],["Hasta la entrega",completed.length ? Math.round(prepTime/completed.length/60000)+" min" : "Sin entregas"],["Saldo pendiente",money(due)]],
    ropa:[["Ventas",money(sum(sales))],["Prendas vendidas",units],["En tienda ahora",items.reduce((n,i)=>n+i.available,0)],["Saldo pendiente",money(due)]],
    discoteca:[["Bebidas en stock",items.reduce((n,i)=>n+i.available,0)],["Referencias por reponer",low.filter(i=>i.available<=i.minimum).length],["Unidades vendidas",units],["Ventas del bar",money(sum(sales))]]
  }[b.id];
  const primary = club?"Inventario":sections[b.id][0];
  const series = Array.from({length:period},(_,i) => {
    const date = day(i+1-period);
    const amount = totalAmount(transactions.filter(p=>p.date===date)) + sum(services.filter(r=>r.paidOn===date));
    const cost = totalAmount(expenses.filter(p=>p.date===date));
    const count = sales.filter(r=>r.date===date).reduce((n,r)=>n+(r.cart?.[selected] ?? 0),0);
    return {date,amount,cost,count,value:selected < 0 ? amount : count};
  });
  const periodLabels = [1,7,30];
  const panels = {
    barberia:{title:"Próximas citas",tab:"Agenda",list:booked.map(r=>[r.customer,r.detail+" · "+(r.barber??"Fernando Mendoza"),labelDay(r.date)+" · "+r.slot])},
    gimnasio:{title:"Próximos vencimientos",tab:"Membresías",list:members.map(r=>[r.customer,r.detail,r.date===today?"Hoy":labelDay(r.date)])},
    discoteca:{title:"Bebidas por reponer",tab:"Inventario",list:low.filter(i=>i.available<=i.minimum).map(i=>[i.label,"Mínimo "+i.minimum,i.available+" uds."])},
    "comida-rapida":{title:"Comandas activas",tab:"Cocina",list:queue.map(r=>[who(r),r.note || r.detail,r.status])},
    ropa:{title:"Tallas con menos stock",tab:"Inventario",list:low.map(i=>[i.label,i.category,i.available+" uds."])},
    panaderia:{title:"Menor disponibilidad",tab:"Inventario",list:low.map(i=>[i.label,i.pending ? i.pending+" en proceso" : "Mínimo "+i.minimum,i.available+" uds."])}
  }[b.id];
  const rankTitle = {barberia:"Servicios realizados",gimnasio:"Planes vendidos",discoteca:"Bebidas más vendidas",panaderia:"Más vendidos","comida-rapida":"Platos más pedidos",ropa:"Prendas y tallas más vendidas"}[b.id];
  return <>
    <div className="dashHead">
      <div><h2>{titles[b.id]}</h2><small>{labelDay(start)}{period>1 && " — "+labelDay(today)} · COP</small></div>
      <div className="period">{periodLabels.map(n=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(n)}}>{n===1?"Hoy":n+" días"}</button>)}</div>
      <button onClick={()=>open(primary)}>{b.id==="barberia" ? "Agendar cita" : "Abrir "+primary.toLowerCase()} ↗</button>
    </div>
    {close&&<div className="todayActions"><strong>Cierre de hoy confirmado · Contado {money(close.counted)}</strong><span>Diferencia {money(close.difference)}{newMovements?" · Hay movimientos posteriores":""}</span><button onClick={()=>open("Cierre de caja")}>Ver cierre</button></div>}
    {period===1&&<div className="todayActions">
      <span>Hoy · Cobros {money(income)} · Gastos {money(spent)} · Neto {money(income-spent)}</span>
      <button onClick={()=>open("Cierre de caja")}>Cerrar caja</button>
    </div>}
    <div className="metrics">{stats.map(([label,value],i)=><div key={label}><small><Glyph name={["trend","box","clock","wallet"][i]}/>{label}</small><strong>{value}</strong></div>)}</div>
    {b.id==="gimnasio"&&<div className="foodLinks"><button className="soft" onClick={()=>open("Punto de venta")}>Venta sin ingreso ↗</button><button className="soft" onClick={()=>open("Membresías")}>Membresías ↗</button></div>}
    {b.id==="ropa"&&<div className="foodLinks"><button className="soft" onClick={()=>open("Catálogo")}>Configurar tienda y WhatsApp ↗</button></div>}
    {b.id==="comida-rapida" && <div className="foodLinks">
      <button className="soft" onClick={()=>open("Disponibilidad")}><Glyph name="check"/>Disponibilidad · {items.filter(i=>onMenu(i)).length} en carta</button>
      <button className="soft" onClick={()=>open("Carta")}><Glyph name="menu"/>Menú para clientes ↗</button>
    </div>}
    {["comida-rapida","ropa"].includes(b.id)&&<button className="soft inboxJump" onClick={()=>open("WhatsApp")}>WhatsApp · {trial.requests?.filter(r=>r.status==="Por confirmar").length||0} por confirmar ↗</button>}
    <div className="insights">
      <section className="box cash">
        <div className="between"><h2>{selected<0?"Flujo de caja":"Unidades vendidas"}</h2>
          <select aria-label="Detalle por producto" value={selected} onChange={e=>{setSelected(+e.target.value)}}>
            <option value={-1}>Cobros y gastos</option>
            {items.map(i=><option key={i.index} value={i.index}>{i.label}</option>)}
          </select>
        </div>
        <div className="legend">{selected<0?<><span>● Cobros {money(income)}</span><span>● Gastos {money(spent)}</span></>:<span>{ranking.find(i=>i.index===selected)?.units} unidades en el periodo</span>}</div>
        <MainChart key={selected+"-"+period} series={series} cash={selected<0}/>
      </section>
      <Mix title={rankTitle} items={top}/>
      <Activity {...ctx}/>
      <section className="box alerts"><div className="between"><h2>{panels.title}</h2><button className="soft" onClick={()=>open(panels.tab)}>{panels.tab} ↗</button></div>
        {panels.list.slice(0,4).map(([name,detail,value],i)=><div className="row" key={i}><div><strong>{name}</strong><small>{detail}</small></div>
          <b className={["ropa","panaderia"].includes(b.id) && low[i].available<=low[i].minimum ? "low" : ""}>{value}</b></div>)}
        {!panels.list.length && <p>Todo al día.</p>}
      </section>
      <section className="box summary"><h2>Resumen de caja</h2>

        {byService && (!club||services.length>0) && <div className="row"><span>{b.id==="barberia"?"Servicios":b.id==="discoteca"?"Boletas":"Planes"}</span><strong>{money(sum(services))}</strong></div>}
        <div className="row"><span>Cobros de productos</span><strong>{money(totalAmount(transactions))}</strong></div>
        <div className="row"><span>Gastos registrados</span><strong>{money(spent)}</strong></div>
        <div className="row"><strong>Caja neta</strong><strong>{money(income-spent)}</strong></div>
        <div className="actions"><button onClick={()=>open("Cierre de caja")}>Cerrar caja de hoy</button><button className="soft" onClick={()=>open("Gastos")}>Registrar gasto</button>{b.id!=="barberia"&&<button className="soft" onClick={()=>open(b.id==="gimnasio"?"Punto de venta":"Deudas")}>Por cobrar · {money(due)}</button>}</div>
      </section>
    </div>
  </>;
}

function Expenses({trial,busy,save}:Context) {
  const [date,setDate] = useState(day());
  const rows = [...trial.expenses].sort((a,b)=>b.date.localeCompare(a.date));
  return <div className="columns">
    <form className="box" onSubmit={async event=>{
      const form=event.currentTarget;
      if (await save({...values(event),date,action:"expense"},"Gasto registrado.")) form.reset();
    }}>
      <h2>Registrar gasto</h2>
      <label>Concepto<input required name="detail" maxLength={48} placeholder="Ej. Compra de insumos" /></label>
      <label>Categoría<select name="category">{["Insumos","Operación","Arriendo","Personal","Transporte","Otros"].map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Valor en COP<input required name="amount" type="number" min="1" max="100000000" /></label>
      <label>Fecha<input required type="date" value={date} onChange={e=>setDate(e.target.value)} min={day(-30)} max={day()} /></label>
      <button disabled={busy}>Guardar gasto</button>
    </form>
    <section className="box"><h2>Gastos · {money(totalAmount(rows))}</h2>
      {rows.map((r,i)=><div key={i} className="row"><div>{r.detail}<small>{r.date} · {r.category}</small></div><strong>{money(r.amount)}</strong></div>)}
    </section>
  </div>;
}

function tabFor(id:Business["id"]){
  return sections[id][id==="barberia"?1:0];
}
function who(r:{customer:string;table?:string;reference?:string}){
  return [r.reference,r.table&&r.customer!=="Mesa "+r.table?"Mesa "+r.table:null,r.customer].filter(Boolean).join(" · ");
}
function Debts({trial,busy,save,open,business:b,target}:Context) {
  const [search,setSearch]=useState("");
  const debts=openAccounts(trial);
  const filtered=debts.filter(a=>who(a).toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>Number(b.id===target)-Number(a.id===target));
  return <section className="box">
    <div className="between"><h2>Por cobrar · {money(totalDue(orders(trial)))}</h2><small>{debts.length} cuentas abiertas</small></div>
    <input aria-label="Filtrar deudas" placeholder={b.id==="comida-rapida"?"Buscar cliente o mesa":"Buscar cliente"} value={search} onChange={e=>setSearch(e.target.value)} />
    {filtered.map(a=><article className="openBill" key={a.id+"-"+a.due}>
      <div className="between"><strong>{who(a)}</strong><strong className="low">{money(a.due)}</strong></div>
      <small>Total {money(a.total)} · Abonado {money(a.total-a.due)}</small>
      <details open={target===a.id}><summary>Ver consumos y pagos · {a.sales.length}</summary>
        {a.sales.map((r,i)=><div key={i} className="row"><div>{r.detail}<small>{[r.date,r.reference,r.note].filter(Boolean).join(" · ")}</small>
          {payments(r).map((p,j)=><small key={j}>Pago {p.date} · {money(p.amount)}</small>)}</div><strong>{money(r.price)}</strong></div>)}
      </details>
      <div className="actions">
        <button className="soft" onClick={()=>open(tabFor(b.id),a.id)}>+ Agregar consumo</button>
        <button disabled={busy} onClick={()=>save({action:"payAccount",account:a.id,amount:a.due},"Cuenta pagada.")}>Cobrar {money(a.due)}</button>
      </div>
      <details><summary>Registrar abono</summary><form className="payment" onSubmit={async event=>{await save({...values(event),action:"payAccount",account:a.id},"Abono registrado.")}}>
        <label>Abono en COP<input name="amount" type="number" min="1" max={a.due} required /></label>
        <button disabled={busy}>Guardar abono</button>
      </form></details>
    </article>)}
    {!filtered.length && <p>{debts.length ? "Sin coincidencias." : "Todas las cuentas están al día."}</p>}
  </section>;
}

function Inbox({trial,business,busy,save}:Context){
  const [past,setPast]=useState(false);
  const [search,setSearch]=useState("");
  const list=(trial.requests??[]).filter(r=>(r.status!=="Por confirmar")===past && (r.number+" "+r.customer).toLowerCase().includes(search.toLowerCase()));
  const food=business.id==="comida-rapida";
  return <section className="box">
    <div className="choices">{["Por confirmar","Historial"].map((label,i)=><button key={label} aria-pressed={past===!!i} onClick={()=>setPast(!!i)}>{label}</button>)}</div>
    <p>Al abrir WhatsApp el cliente deja una solicitud. Confirma el número en el chat antes de {food?"enviar a cocina":"descontar las prendas del inventario"}.</p>
    <input type="search" aria-label="Buscar pedido" placeholder="Número o cliente" value={search} onChange={e=>setSearch(e.target.value)}/>
    {list.map(r=>{
      function resolve(result:string){
        return save({action:"resolveRequest",number:r.number,result},r.number+(result==="cancel"?" descartado.":food?" enviado a cocina.":" confirmado."));
      }
      return <article key={r.number}>
        <div className="between"><strong>{r.number} · {r.customer}</strong><strong>{money(r.price)}</strong></div>
        <small>{new Date(r.created).toLocaleString("es-CO",{timeZone:"America/Bogota"})} · {r.status}</small>
        {r.lines.map(l=><div className="row" key={l.index}><span>{l.qty} × {l.label}</span>{money(l.price*l.qty)}</div>)}
        <p>{[r.delivery,r.address,r.note].filter(Boolean).join(" · ")}</p>
        {!past&&<div className="actions">
          <button disabled={busy} onClick={()=>resolve("sale")}>{food?"Cobrar y enviar a cocina":"Confirmar y cobrar"}</button>
          <button disabled={busy} className="soft" onClick={()=>resolve("credit")}>{food?"Enviar a cocina sin cobrar":"Dejar por cobrar"}</button>
          <button disabled={busy} className="soft" onClick={()=>{if(confirm("¿Descartar "+r.number+"?"))void resolve("cancel")}}>Descartar</button>
        </div>}
      </article>
    })}
    {!list.length&&<p>Sin solicitudes en esta vista.</p>}
  </section>;
}

function useProducts(items: Stock) {
  const [category,setCategory] = useState("");
  const [search,setSearch] = useState("");
  const visible = items.filter(i => (!category || i.category === category) && i.label.toLowerCase().includes(search.toLowerCase()));
  const controls = <div className="searchTools">
    <input aria-label="Buscar productos" value={search} placeholder="Buscar producto" onChange={e => setSearch(e.target.value)} />
    <select aria-label="Categoría" value={category} onChange={e => setCategory(e.target.value)}>
      <option value="">Categorías</option>
      {[...new Set(items.map(i => i.category))].map(c => <option key={c}>{c}</option>)}
    </select>
  </div>;
  return {visible,controls};
}
function values(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function Catalog(ctx: Context) {
  const {business:b,items,busy,save}=ctx;
  const {visible,controls}=useProducts(items);
  const [index,setIndex]=useState(-1);
  const editor=useRef<HTMLFormElement>(null);
  function edit(next:number) {
    setIndex(next);
    if (window.innerWidth<=1000) requestAnimationFrame(()=>editor.current?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"}));
  }
  const current=items[index];
  const variant=b.id==="ropa"?current?.label.split(" · "):undefined;
  const food=b.id==="comida-rapida";
  return <>{(food||b.id==="panaderia"||b.id==="ropa") && <Sharing {...ctx}/>}
  <div className="columns">
    <section className="box">
      <div className="between"><h2>{food ? "Carta de la casa" : "Catálogo"}</h2>
        <button className="soft" onClick={()=>edit(-1)}>+ Nuevo</button></div>{controls}
      {[...new Set(visible.map(i=>i.category))].map(category=><div key={category}>
        <h3 className="categoryTitle">{category}</h3>
        {visible.filter(i=>i.category===category).map(i=><button key={i.index} className="productLine catalogLine" aria-pressed={index===i.index} onClick={()=>edit(i.index)}>
          {food||b.id==="panaderia"?<ProductPhoto item={i} business={b.id}/>:<span className="catalogIcon"><Glyph name="box"/></span>}
          <span><strong>{i.label}</strong>{i.description && <small>{i.description}</small>}<small>{i.hidden ? "Pausado" : food ? onMenu(i)?"Disponible hoy":"Agotado hoy" : i.available+" disponibles"}</small></span>
          <span>{money(i.price)}<small>Editar ↗</small></span>
        </button>)}
      </div>)}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
    <form ref={editor} className="box receipt" key={index} onSubmit={async event=>{
      const form=event.currentTarget;
      if (await save({...values(event),index,action:current?"edit":"product"},current?"Cambios guardados.":food?"Producto agregado a la carta.":"Producto creado. Registra las existencias en Inventario.")) {
        setIndex(-1);
        form.reset();
      }
    }}>
      <h2>{current ? "Editar "+current.label : food ? "Nuevo plato" : "Nuevo producto"}</h2>
      <label>{b.id==="ropa"?"Prenda":"Nombre"}<input required name="label" defaultValue={variant?.[0]??current?.label} maxLength={48} /></label>
      {b.id==="ropa" && <label>Talla<input required name="size" maxLength={12} placeholder="S, M, L, 32…" defaultValue={variant?.slice(1).join(" · ")}/></label>}
      <label>Categoría<input required name="category" defaultValue={current?.category} list="categories" maxLength={48} /></label>
      <datalist id="categories">{[...new Set(items.map(i=>i.category))].map(c=><option key={c}>{c}</option>)}</datalist>
      <label>{food?"Ingredientes y presentación":"Descripción"}<input name="description" defaultValue={current?.description} maxLength={120} /></label>
      <label>Precio en COP<input type="number" required name="price" defaultValue={current?.price} min="1" max="10000000" /></label>
      {!food && <label>Alertar al llegar a<input type="number" required name="minimum" defaultValue={current?.minimum??5} min="0" max="9999" /></label>}
      {b.id==="panaderia" && !current && <label><input type="checkbox" name="baked" /> Se prepara en el horno</label>}
      <label><input type="checkbox" name="hidden" defaultChecked={current?.hidden} /> {food?"Pausar hasta que lo reactive":"Pausar venta"}</label>
      <button disabled={busy}>{current?"Guardar cambios":"Agregar al catálogo"}</button>
    </form>
  </div></>;
}

function Warehouse({items,trial,busy,save}: Context) {
  const options = items;
  const [index,setIndex] = useState(options[0].index);
  const {visible,controls} = useProducts(options);
  const [kind,setKind] = useState("Entrada");
  const product = items[index];
  const [critical,showCritical]=useState(false);
  const shown=visible.filter(i=>!critical || i.available<=i.minimum);
  return <>{trial.business==="discoteca"&&<div className="clubStock"><div><h2>Inventario de barra</h2><p>{items.length} referencias de bebidas</p></div>
      <div><strong>{items.reduce((n,i)=>n+i.available,0)}</strong><small>Unidades disponibles</small></div>
      <button className="soft" aria-pressed={critical} onClick={()=>showCritical(!critical)}>{items.filter(i=>i.available<=i.minimum).length} por reponer</button>
    </div>}<div className="columns">
    <section className="box"><h2>{trial.business==="discoteca"?"Existencias de la barra":"Existencias"}</h2>
      {controls}
      <div className="choices"><button aria-pressed={!critical} onClick={()=>showCritical(false)}>Todos</button>
      <button aria-pressed={critical} onClick={()=>showCritical(true)}>Stock bajo · {visible.filter(i=>i.available<=i.minimum).length}</button></div>
      {shown.map(i => <div className="row" key={i.index}>
        <div><strong>{i.label}</strong>
          <small>Mínimo {i.minimum} · {i.received} entradas · {i.sold} vendidas · {i.waste} bajas{i.baked && " · "+i.pending+" en proceso"}</small>
        </div>
        <button className={i.available <= i.minimum ? "low" : "soft"} aria-pressed={i.index === index} onClick={() => setIndex(i.index)}>{i.available} uds.</button>
      </div>)}
      {!shown.length && <p>Sin coincidencias.</p>}
    </section>
    <section className="box">
      <form onSubmit={async event => {
        const form = event.currentTarget;
        if (await save({...values(event),action:"move",index,kind},"Movimiento registrado para " + product.label)) form.reset();
      }}>
        <h2>Movimiento de inventario</h2>
        <label>Producto<select value={index} onChange={e => setIndex(+e.target.value)}>
          {options.map(i => <option value={i.index} key={i.index}>{i.label}</option>)}
        </select></label>
        <label>Tipo<select value={kind} onChange={e => setKind(e.target.value)}>
          <option>Entrada</option><option value="Merma">Baja o merma</option>
        </select></label>
        {kind==="Merma" && <label>Motivo<input required name="reason" maxLength={48} placeholder="Vencimiento, daño, sobrante…"/></label>}
        <label>Unidades<input required type="number" name="count" min="1" max={kind === "Merma" ? product.available : 9999} /></label>
        <button disabled={busy || (kind === "Merma" && !product.available)}>{kind === "Merma" ? "Descontar del inventario" : "Sumar al inventario"}</button>
      </form>
      <h3>Movimientos de {product.label}</h3>
      {trial.moves.filter(m => m.index === index).slice(-8).reverse().map((m,i) => <div key={i} className="row"><div>{m.kind}{m.batch?" #"+m.batch:""}<small>{m.date} {m.reason}</small></div>{m.count} uds.</div>)}
    </section>
  </div></>;
}

function Register({items,trial,business:b,busy,save,open,target}: Context) {
  const [cart,setCart] = useState<number[]>([]);
  const receipt=useRef<HTMLFormElement>(null);
  const accounts=openAccounts(trial);
  const [table,setTable]=useState("");
  const [mode,select]=useState(target.startsWith("person:")?"new":target||"cash");
  const account=accounts.find(a=>a.id===mode);
  const [member,setMember] = useState(target.startsWith("person:")?target.slice(7):"");
  const people=b.id==="barberia"?trial.records[b.id].filter(r=>r.id&&!["Cancelada","No asistió"].includes(r.status)):[];
  const headline={gimnasio:"Tienda del gimnasio",barberia:"Productos de cuidado",discoteca:"Bebidas del bar",panaderia:"Vitrina",ropa:"Prendas por talla","comida-rapida":"Carta de hoy"}[b.id];
  const stale=!account&&!["cash","new"].includes(mode);
  const food = b.id === "comida-rapida";
  const {visible,controls} = useProducts(items.filter(i=>food?onMenu(i):!i.hidden));
  const chosen = items.filter(i => cart[i.index]);
  const total = chosen.reduce((n,i) => n + i.price*cart[i.index],0);
  const last=account?.sales[0].cart;
  const repeatable=last?.every((qty,i)=>!qty||(items[i]&&!items[i].hidden&&qty+(cart[i]||0)<=items[i].available));
  const blocked=stale||chosen.some(i=>food?!onMenu(i):i.hidden||cart[i.index]>i.available);
  function adjust(index:number,delta:number) {
    setCart(old => items.map(i => (old[i.index] || 0) + (index === i.index ? delta : 0)));
  }
  return <>
    {food&&<div className="tableStrip" aria-label="Mesas">
      {Array.from({length:6},(_,i)=>String(i+1)).map(n=>{
        const current=accounts.find(a=>a.table===n);
        return <button className="soft" key={n} aria-pressed={current?mode===current.id:mode==="new"&&table===n} onClick={()=>{
          select(current?.id??"new");setTable(n);
        }}><strong>Mesa {n}</strong><small>{current?money(current.due):"+ Abrir"}</small></button>
      })}
    </div>}
    {b.id!=="barberia"&&<div className="accountPicker">
      <label>{food?"Mesa o cliente":"Cobro"}<select value={mode} onChange={e=>{select(e.target.value);setMember("");setTable("")}}>
        <option value="cash">{b.id==="gimnasio"?"Venta directa · Sin ingreso":"Cobrar ahora"}</option>
        <option value="new">{food?"Abrir mesa o cuenta":"Abrir cuenta"}</option>
        {stale&&<option value={mode}>Cuenta cerrada</option>}
        {accounts.map(a=><option key={a.id} value={a.id}>{who(a)} · {money(a.due)} · {a.sales.at(-1)?.detail.slice(0,24)}</option>)}
      </select></label>
      <div className="quickTabs">{accounts.slice(0,6).map(a=><button key={a.id} className="soft" aria-pressed={mode===a.id} onClick={()=>{select(a.id);setMember("")}}>{who(a)}<small>{money(a.due)}</small></button>)}</div>
      <button className="soft" onClick={()=>open("Deudas",account?.id)}>Por cobrar · {accounts.length} ↗</button>
    </div>}
    <div className="columns">
    <section className="box">{food?<div className="between"><h2>Carta de hoy</h2><button className="soft" onClick={()=>open("Disponibilidad")}>Disponibilidad ↗</button></div>:<h2>{headline}</h2>}{controls}
      {b.id==="discoteca"&&account&&last&&<button className="soft repeatRound" disabled={busy||!repeatable} onClick={()=>setCart(items.map(i=>(cart[i.index]||0)+(last[i.index]||0)))}>
        Repetir ronda · {account.sales[0].detail}
      </button>}
      {b.id==="ropa" ? <div className="variantRack">{[...new Set(visible.map(i=>i.label.split(" · ")[0]))].map(name=>{
        const variants=visible.filter(i=>i.label.split(" · ")[0]===name);
        return <article key={name}><ProductPhoto item={variants[0]} business={b.id}/><div>
          <strong>{name}</strong><div className="sizes">{variants.map(i=><button key={i.index} className="soft" aria-label={"Agregar "+i.label} disabled={busy||(cart[i.index]||0)>=i.available}
            onClick={()=>adjust(i.index,1)}>{i.label.split(" · ")[1]||"Única"} · {money(i.price)}<small>{i.available-(cart[i.index]||0)} libres</small></button>)}</div>
        </div></article>;
      })}</div>:<div className="registerItems">
      {visible.map(i => <div className="row addItem" key={i.index}>
        <ProductPhoto item={i} business={b.id}/>
        <div><strong>{i.label}</strong>{food && <small>{i.description}</small>}<small>{money(i.price)}{!food && " · "+i.available+" disponibles"}</small></div>
        <div className="stepper">
          <button className="soft" aria-label={"Quitar " + i.label} disabled={!cart[i.index] || busy} onClick={() => adjust(i.index,-1)}>−</button>
          <b>{cart[i.index] || 0}</b>
          <button aria-label={"Agregar " + i.label} disabled={(cart[i.index] || 0) >= (food?orderLimit:i.available) || busy} onClick={() => adjust(i.index,1)}>+</button>
        </div>
      </div>)}
      </div>}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
    {!!total && <button className="jump" onClick={()=>receipt.current?.scrollIntoView({block:"start"})}>Revisar cuenta · {money(total)} →</button>}
    <form ref={receipt} className="box receipt" onSubmit={async event => {
      const form = event.currentTarget;
      const input = values(event);
      const ok = await save({...input,customer:input.customer||(!input.table&&mode==="cash"?"Mostrador":""),member,credit:mode!=="cash",account:account?.id,action:"sale",cart:items.map(i => cart[i.index] || 0)},
        food ? "Pedido enviado a cocina." : mode!=="cash" ? "Compra cargada a la cuenta." : "Venta registrada.");
      if (ok) {
        form.reset();
        setCart([]);
        setMember("");setTable("");select("cash");
      }
    }}>
      <h2>{account?who(account):mode==="new"?"Nueva cuenta":food?"Nueva comanda":"Resumen de venta"}</h2>
      {account?<><div className="row"><span>Saldo anterior</span><strong>{money(account.due)}</strong></div>
        <small>{account.sales.length} consumos · {account.sales[0].detail}</small></>:stale?<p>Elige otra cuenta para continuar.</p>:<>
        {people.length>0&&<label>Cliente de la agenda
          <select value={member} onChange={e=>{
            const id=e.target.value;
            const match=accounts.find(a=>a.member===id);
            if(match&&mode==="new"){select(match.id);setMember("")}else setMember(id);
          }}>
            <option value="">Sin vincular</option>
            {people.map(r=><option key={r.id} value={r.id}>{r.customer} · {r.detail} · {r.date}</option>)}
          </select></label>}
        {food&&<label>Mesa<input name="table" value={table} onChange={e=>setTable(e.target.value)} maxLength={12} placeholder="Ej. 4 o Terraza"/></label>}
        {!member&&<label>Cliente<input name="customer" required={!food&&mode==="new"} maxLength={48} placeholder={food?"Nombre o solo la mesa":mode==="new"?"Nombre de la cuenta":"Mostrador"}/></label>}
      </>}
      {food && <label>Indicaciones para cocina<input name="note" maxLength={48} placeholder="Ej. Sin cebolla"/></label>}
      {!chosen.length && <p>Usa + para agregar productos.</p>}
      {chosen.map(i => <div className="row" key={i.index}><span>{cart[i.index]} × {i.label}</span>
        {(food?!onMenu(i):i.hidden||cart[i.index]>i.available)?<button type="button" className="low" onClick={()=>adjust(i.index,-cart[i.index])}>Agotado · Quitar</button>:<>{money(cart[i.index]*i.price)}{b.id==="ropa"&&<button type="button" aria-label={"Quitar "+i.label} className="soft" onClick={()=>adjust(i.index,-1)}>−</button>}</>}</div>)}
      <div className="row"><strong>Total COP</strong><h2>{money(total)}</h2></div>
      {account&&<div className="row"><strong>Nuevo saldo</strong><strong>{money(account.due+total)}</strong></div>}
      <button disabled={busy || !total || blocked}>{food ? (mode==="cash"?"Cobrar":"Anotar")+" y enviar a cocina" : account?"Sumar a la cuenta":mode==="new"?"Abrir cuenta":"Registrar venta"}</button>
      {account&&<button type="button" className="soft" onClick={()=>open("Deudas",account.id)}>Abonar o cerrar cuenta ↗</button>}
      {food && <button type="button" className="soft" onClick={() => open("Cocina")}>Ver cocina</button>}
    </form>
  </div></>;
}

function Services(ctx:Context) {
  const [plan,setPlan]=useState(1);
  const {business:b,trial,save,busy,preview}=ctx;
  const gym = b.id === "gimnasio";
  const barber = b.id === "barberia";
  const rows = trial.records[b.id];
  const [date,setDate] = useState(day());
  const [search,setSearch] = useState("");
  const [scope,setScope]=useState(barber?"Fecha elegida":"");
  const groups=barber?["Por atender","Fecha elegida","Historial"]:["Vigentes","Vencen en 7 días","Vencidos"];
  const actions: Record<string,string> = {Reservada:"Pasar a silla", "En silla":"Finalizar y cobrar"};
  const visible = rows.map((row,index) => ({row,index})).filter(({row:r}) => {
    if (!(r.customer+" "+(r.barber??"")).toLowerCase().includes(search.toLowerCase())) return false;
    if (!scope) return true;
    const group=groups.indexOf(scope);
    if (barber) return group===1?r.date===date:["Reservada","En silla"].includes(r.status)===(group===0);
    if (gym) return group===2?r.date<day():r.date>=day() && (group===0 || r.date<=day(7));
    return true;
  });
  if (barber) {
    const priority:Record<string,number>={"En silla":0,Reservada:1,Finalizada:2,Cancelada:3,"No asistió":4};
    visible.sort(({row:a},{row:b}) => {
      const order=priority[a.status]-priority[b.status];
      const byDate=(a.date+a.slot).localeCompare(b.date+b.slot);
      return scope==="Fecha elegida"?byDate:order || (priority[a.status]<2 ? byDate : -byDate);
    });
  }
  return <div className={barber?"barberSchedule":"columns"}>
    {barber?<details className="box newBooking"><summary>Agendar cita</summary><Booking ctx={ctx} date={date} setDate={setDate}/></details>:<form className="box" onSubmit={async event => {
      const form = event.currentTarget;
      if (await save({...values(event),action:"add",date},"Pago registrado y pase activo.")) {
        form.reset();
        setSearch("");setScope("");
      }
    }}>
      <h2>Activar membresía o pase</h2>
      <button type="button" className="soft" onClick={()=>ctx.open("Punto de venta")}>Ir al punto de venta ↗</button>
      <label>Nombre<input name="customer" required maxLength={48} /></label>
      <div className="planCards">{b.items.map(([name,amount],i)=><button key={name} type="button" className="soft" aria-pressed={i===plan} onClick={()=>setPlan(i)}>
        <span>{name}<small>{[1,30,90][i]} {i===0?"día":"días"}</small></span><strong>{money(amount)}</strong></button>)}</div>
        <input name="item" type="hidden" value={plan}/>
      <button disabled={busy}>Registrar pago y activar</button>
    </form>}
    <section className="box">
      <h2>{gym ? "Socios" : "Agenda del barbero"} · {visible.length}</h2>
      <div className="choices">{["",...groups].map(g=><button key={g} aria-pressed={scope===g} onClick={()=>setScope(g)}>{g||"Todos"}</button>)}</div>
      {barber&&<label>Día de la agenda<input type="date" value={date} onChange={e=>{if(e.target.value){setDate(e.target.value);setScope("Fecha elegida")}}}/></label>}
      <input id="findMember" aria-label="Buscar por nombre" placeholder={barber?"Buscar cliente o barbero":"Buscar por nombre"} value={search} onChange={e => setSearch(e.target.value)} />
      {visible.map(({row:r,index}) => {
        const charges = gym && r.id ? trial.sales.filter(s => s.member === r.id) : [];
        return <article key={r.id ?? index}>
          <div className="between"><strong>{r.customer}</strong><span className="tag">{gym?(r.date<day()?"Vencido":r.date===day()?"Vence hoy":"Vigente"):barber?r.slot:r.detail}</span></div>
          <p>{r.detail} · {money(r.price)}</p>
          {barber&&<strong>{r.barber??"Fernando Mendoza"}</strong>}
          <small>{gym ? "Vence " : ""}{r.date} {r.slot} · {gym ? r.visits+" entradas" : r.status}</small>
          {gym && <small>Compras {money(sum(charges))} · Saldo {money(totalDue(charges))}</small>}
          {gym && r.paidOn && <details className="renew">
            <summary>Renovar pase · {1+(r.renewals?.length||0)} pagos</summary>
            <form onSubmit={async event=>{
              const details=event.currentTarget.closest("details");
              if(await save({...values(event),index,action:"renew"},"Pago registrado. Vigencia actualizada.") && details) details.open=false;
            }}>
              <label>Sumar al vencimiento o iniciar hoy si venció
                <select name="item" defaultValue={1}>{b.items.map(([name,price],i)=><option value={i} key={name}>{name} · {money(price)}</option>)}</select>
              </label>
              <button disabled={busy}>Confirmar pago y renovar</button>
            </form>
            {[...(r.renewals??[]),r].reverse().map((payment,i)=><small key={i}>{payment.paidOn} · {payment.detail} · {money(payment.price)}</small>)}
          </details>}
          {r.lastVisit && <small>Última entrada · {new Date(r.lastVisit).toLocaleString("es-CO",{timeZone:"America/Bogota"})}</small>}
          {r.email && <small>{r.phone} {r.email}{r.notified && " · Correo enviado"}</small>}
          {r.email && !r.notified && r.status === "Reservada" && (preview ?
            <details><summary>Vista previa del correo</summary><p>Hola, {r.customer}. Tu cita con {r.barber??"Fernando Mendoza"} quedó reservada para el {r.date} a las {r.slot} (Colombia). {r.detail} · 45 minutos.</p></details> :
            <button disabled={busy} onClick={() => save({action:"notify",index},"Confirmación aceptada por el servicio de correo.")}>Enviar confirmación</button>)}
          <div className="actions">
            {gym&&r.id&&<button className="soft" onClick={()=>ctx.open("Punto de venta",openAccounts(trial).find(a=>a.member===r.id)?.id??"person:"+r.id)}>Agregar compra ↗</button>}
            {barber && actions[r.status] && <button disabled={busy} onClick={() => save({action:"advance",index},"Registro actualizado.")}>{actions[r.status]}</button>}
            {r.status==="Reservada" && r.date+(r.slot??"")<=day()+colombiaTime() && <button className="soft" disabled={busy} onClick={()=>save({action:"absent",index},"Inasistencia registrada.")}>No asistió</button>}
            {r.status === "Reservada" && <button className="soft" disabled={busy} onClick={() => save({action:"cancel",index},"Cita cancelada.")}>Cancelar cita</button>}
          </div>
        </article>;
      })}
      {!visible.length && <p>Sin coincidencias.</p>}
    </section>
  </div>;
}

function History({trial,busy,save,business}: Context) {
  const [search,setSearch] = useState("");
  const [scope,filter]=useState("");
  const shop=hasShop(business.id);
  const [date,byDate]=useState("");
  const paid=servicePayments(trial).map(r=>({...r,date:r.paidOn!,status:"Pagada",detail:r.detail+(r.barber?" · "+r.barber:"")}));
  const rows = orders(trial);
  const history=[...rows.map((r,index)=>({r,index,kind:r.gymVisit?"Servicios":"Productos"})),...paid.map(r=>({r,index:-1,kind:"Servicios"}))]
    .filter(({kind,r})=>(!scope||scope===kind) && (!date||r.date===date) &&
      (who(r)+" "+r.detail).toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>b.r.date.localeCompare(a.r.date));
  const pending = rows.filter(r => balance(r)>0);
  return <section className="box">
    <h2>Historial de ventas · {history.length}</h2>
    {shop&&(business.id!=="discoteca"||trial.cover!==false||paid.length>0)&&<div className="choices">{["","Productos","Servicios"].map(k=><button key={k} aria-pressed={scope===k} onClick={()=>filter(k)}>{!k?"Todo":k==="Productos"?k:business.id==="gimnasio"?"Pases y planes":business.id==="discoteca"?"Boletas":"Cortes y servicios"}</button>)}</div>}
    {business.id!=="barberia" && pending.length > 0 && <p>Saldo pendiente de todas las ventas · {money(totalDue(pending))}</p>}
    <div className="historySearch">
      <input aria-label="Buscar ventas" placeholder="Cliente, producto o servicio" value={search} onChange={e => setSearch(e.target.value)} />
      <input aria-label="Fecha de venta" type="date" value={date} max={day()} onChange={e=>byDate(e.target.value)}/>
      <button className="soft" onClick={()=>byDate(date===day()?"":day())}>{date===day()?"Todas las fechas":"Hoy"}</button>
    </div>
    <div className="todayActions"><strong>Ventas filtradas</strong><b>{money(sum(history.map(x=>x.r)))}</b></div>
    {!history.length && <p>No hay ventas con estos filtros.</p>}
    {history.map(({r,index},i) =>
      <article key={i}>
        <strong>{who(r)} · {money(r.price)}</strong>
        <p>{r.detail}</p>
        <small>{r.date} · {r.status} {r.note}</small>
        <small>{balance(r) ? "Por cobrar "+money(balance(r)) : r.status==="Abierta"?"Cuenta abierta · "+money(0):"Pago completo"}</small>
        {r.receipts && r.receipts.length>0 && <details><summary>Abonos</summary>{r.receipts.map((p,i)=><small key={i}>{p.date} · {money(p.amount)}</small>)}</details>}
        {r.status === "Pendiente" && <button disabled={busy} onClick={() => save({action:"advance",index},"Pedido entregado.")}>Entregar</button>}
        {business.id!=="gimnasio" && r.status === "Por cobrar" && <button disabled={busy} onClick={() => save({action:"settle",index},"Pago registrado.")}>Registrar pago</button>}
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
              <div className="row"><strong>{who(r)}</strong>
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
