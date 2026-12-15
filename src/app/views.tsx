"use client";

import {useState} from "react";
import {barbers, day, dayBook, freeSlots, menuView, type Trial} from "@/trial";
import type {Context} from "./panel";
import PublicMenu from "./menu";

const money=(value:number)=>"$"+value.toLocaleString("es-CO");
const when=(date:string)=>new Date(date+"T12:00:00Z").toLocaleDateString("es-CO",{weekday:"short",day:"numeric",month:"short",timeZone:"America/Bogota"});

export function Booking({ctx,date,setDate,client=false}:{ctx:Context;date:string;setDate:(date:string)=>void;client?:boolean}) {
  const {trial,business,busy,save,preview}=ctx;
  const [choice,pick]=useState("");
  const [slot,choose]=useState("");
  const [service,select]=useState(0);
  const [confirmed,confirm]=useState("");
  const staff=barbers.map(name=>({name,free:freeSlots(trial.records.barberia,date,name)}));
  const current=choice?staff.find(b=>b.name===choice&&b.free.length):staff.find(b=>b.free.length);
  const valid=!!current && current.free.includes(slot);
  function changeDate(value:string) {
    if (!value) return;
    setDate(value);pick("");choose("");confirm("");
  }
  if(client&&confirmed) return <section className="box receiptNote"><h2>Tu cita quedó reservada</h2><p>{confirmed}</p><button onClick={()=>confirm("")}>Reservar otra cita</button></section>;
  return <form className="box book" onSubmit={async e=>{
    e.preventDefault();
    if(!valid||!current) return;
    const form=e.currentTarget;
    const fields=Object.fromEntries(new FormData(form));
    const summary=business.items[service][0]+" con "+current.name+" · "+when(date)+" a las "+slot;
    if(await save({...fields,action:"add",date,barber:current.name,slot,item:service},"Cita reservada.")){
      choose("");form.reset();confirm(summary);
    }
  }}>
    <div className="between"><h2>{client?"Reserva tu cita":"Nueva cita"}</h2><small>45 min · Colombia</small></div>
    <fieldset>
      <legend>1. Elige el día</legend>
      <div className="dateOptions">
        {[0,1,2].map(i=><button type="button" key={i} aria-pressed={date===day(i)} onClick={()=>changeDate(day(i))}>{["Hoy","Mañana",when(day(2))][i]}</button>)}
        <input aria-label="Otra fecha" type="date" required min={day()} max={day(30)} value={date} onChange={e=>changeDate(e.target.value)}/>
      </div>
    </fieldset>
    <fieldset><legend>2. Barbero disponible</legend>
      <div className="staff">{staff.map(({name,free})=><button type="button" key={name} disabled={!free.length} aria-pressed={current?.name===name} onClick={()=>{pick(name);choose("")}}>
        <span aria-hidden>{name.split(" ").map(word=>word[0]).join("")}</span>
        <span>{name}<small>{free.length?free.length+" horarios":"Sin cupos"}</small></span>
      </button>)}</div>
    </fieldset>
    <fieldset><legend>3. Hora</legend>
      <div className="hours">{current?.free.map(hour=><button type="button" key={hour} aria-pressed={slot===hour} onClick={()=>{pick(current.name);choose(hour)}}>{hour}</button>)}</div>
      {!current&&<p>Sin horarios libres. Elige otro día.</p>}
    </fieldset>
    <label>Servicio<select value={service} onChange={e=>select(+e.target.value)}>
      {business.items.map(([name,price],i)=><option key={name} value={i}>{name} · {money(price)}</option>)}
    </select></label>
    <label>{client?"Tu nombre":"Nombre del cliente"}<input name="customer" required maxLength={48} autoComplete="off" placeholder="Nombre y apellido"/></label>
    <details><summary>Teléfono y correo (opcional)</summary>
      <label>Teléfono<input name="phone" type="tel" maxLength={48}/></label>
      <label>Correo para confirmar<input name="email" type="email" maxLength={150}/></label>
      {preview&&<small>Usa datos de prueba. En exploración solo se muestra la vista previa del correo.</small>}
    </details>
    <button disabled={busy||!valid}>{valid?"Reservar cita · "+slot:"Elige una hora"}</button>
    {confirmed&&!client&&<small>Última reserva · {confirmed}</small>}
  </form>;
}

export function Customer({ctx}:{ctx:Context}){
  const {business:b,trial,items}=ctx;
  const [date,setDate]=useState(day());
  const [choice,choose]=useState(0);
  const [cart,change]=useState<Record<number,number>>({});
  const [done,finish]=useState(false);
  const [category,filter]=useState("");
  const clothing=b.id==="ropa";
  const gym=b.id==="gimnasio";
  if (b.id==="panaderia"||b.id==="comida-rapida") {
    const menu=menuView(trial);
    return <PublicMenu key={JSON.stringify(menu)} token="" embedded={menu}/>;
  }
  const list=items.filter(i=>!i.hidden&&i.available>0);
  const selected=list.filter(i=>cart[i.index]);
  const total=selected.reduce((n,i)=>n+i.price*cart[i.index],0);
  return <div className="customer">
    <div className="cover" style={{backgroundImage:"linear-gradient(0deg,#121212e6,transparent),url(/"+b.id+(clothing||b.id==="discoteca"?".jpg":".webp")+")"}}>
      <h2>{b.brand}</h2><span>{clothing?"Colección disponible":gym?"Elige tu plan":b.id==="discoteca"?"Entradas para esta noche":"Cortes y cuidado de barba"}</span>
    </div>
    {b.id==="barberia"?<Booking ctx={ctx} date={date} setDate={setDate} client/>:
    <section className="box">
      <h2>{clothing?"Prendas y tallas":gym?"Pases y membresías":"Elige tu zona"}</h2>
      {clothing?<><div className="choices">{["",...new Set(list.map(i=>i.category))].map(c=><button key={c} aria-pressed={c===category} onClick={()=>filter(c)}>{c||"Todo"}</button>)}</div>
        {list.filter(i=>!category||category===i.category).map(i=><div className="row" key={i.index}>
          <div><strong>{i.label}</strong><small>{money(i.price)}</small></div>
          <div className="stepper"><button aria-label={"Quitar "+i.label} disabled={!cart[i.index]} className="soft" onClick={()=>{change({...cart,[i.index]:cart[i.index]-1});finish(false)}}>−</button>
          <b>{cart[i.index]||0}</b><button aria-label={"Agregar "+i.label} disabled={cart[i.index]>=i.available} onClick={()=>{change({...cart,[i.index]:(cart[i.index]||0)+1});finish(false)}}>+</button></div>
        </div>)}
        {!list.length&&<p>En este momento no hay prendas disponibles.</p>}
      </>:<div className="options">{b.items.map(([name,amount],i)=><button key={name} aria-pressed={choice===i} onClick={()=>{choose(i);finish(false)}}>
        <span>{name}{gym&&<small>{[1,30,90][i]} {i===0?"día":"días"}</small>}</span><strong>{money(amount)}</strong>
      </button>)}</div>}
      <button disabled={clothing&&!total} onClick={()=>finish(!done)}>{done?"Editar selección":"Revisar selección"} · {money(clothing?total:b.items[choice][1])}</button>
      {done&&<div className="receiptNote"><strong>{clothing?selected.map(i=>cart[i.index]+" × "+i.label).join(", "):b.items[choice][0]}</strong><p>Presenta esta selección en {gym?"recepción":clothing?"caja":"taquilla"} para confirmar y pagar. Esta vista de prueba no realiza cobros.</p></div>}
    </section>}
  </div>;
}

export function CloseDay({ctx}:{ctx:Context}){
  const {trial,save,busy}=ctx;
  const date=day();
  const previous=trial.closings?.find(c=>c.date===date);
  const [base,setBase]=useState(String(previous?.opening??0));
  const [count,setCount]=useState("");
  const [note,setNote]=useState("");
  const {summary,income,expenses}=dayBook(trial,date);
  const expected=Number(base)+summary.income-summary.spent;
  const diff=Number(count)-expected;
  const changed=previous&&(previous.income!==summary.income||previous.spent!==summary.spent||previous.payments!==income.length||previous.expenses!==expenses.length);
  return <div className="columns closeDay">
    <form className="box" onSubmit={async e=>{
      e.preventDefault();
      if(await save({action:"closeDay",date,opening:base,counted:count,note},"Cierre de caja guardado.")){setCount("");setNote("")}
    }}>
      <h2>Hoy · {when(date)}</h2>
      <small>Consolida todos los medios de pago en COP. Incluye la base en el total contado.</small>
      <div className="row">Cobros del día<strong>{money(summary.income)}</strong></div>
      <div className="row">Gastos del día<strong>− {money(summary.spent)}</strong></div>
      <div className="row">Caja neta<strong>{money(summary.income-summary.spent)}</strong></div>
      <label>Base inicial<input type="number" value={base} min={0} max={999999999999} required onChange={e=>setBase(e.target.value)}/></label>
      <div className="between"><strong>Total esperado</strong><h2>{money(expected)}</h2></div>
      <label>Total contado<input type="number" min={0} max={999999999999} value={count} required placeholder="Incluye base y cobros de todos los medios" onChange={e=>setCount(e.target.value)}/></label>
      {count!==""&&<div className="row">{diff===0?"Caja cuadrada":diff<0?"Faltante":"Sobrante"}<b className={diff?"low":"tag"}>{money(Math.abs(diff))}</b></div>}
      <label>Observaciones (opcional)<input maxLength={160} value={note} onChange={e=>setNote(e.target.value)}/></label>
      <button disabled={busy||count===""||base===""}>{previous?"Guardar nuevo cierre":"Guardar cierre de caja"}</button>
      <small>El cierre guarda una copia del balance. Puedes seguir vendiendo y hacer un nuevo cierre.</small>
    </form>
    <section className="box">
      <h2>Cierres guardados</h2>
      {changed&&<p>Hay movimientos posteriores al último cierre de hoy.</p>}
      {!trial.closings?.length&&<p>Aún no hay cierres registrados.</p>}
      {trial.closings?.map((r,i)=><details key={r.saved} open={i===0}>
        <summary>{new Date(r.saved).toLocaleString("es-CO",{timeZone:"America/Bogota"})} · {money(r.counted)}</summary>
        <p>Base {money(r.opening)} · Cobros {money(r.income)} · Gastos {money(r.spent)}</p>
        <p>Esperado {money(r.expected)} · Diferencia {money(r.difference)}</p>{r.note&&<p>{r.note}</p>}
      </details>)}
      <h3>Movimientos de hoy</h3>
      <details><summary>Cobros · {income.length}</summary><Lines rows={income}/></details>
      <details><summary>Gastos · {expenses.length}</summary><Lines rows={expenses}/></details>
    </section>
  </div>;
}
function Lines({rows}:{rows:Trial["expenses"]|{detail:string;amount:number}[]}) {
  return rows.map((r,i)=><div className="row" key={i}><span>{r.detail}</span><b>{money(r.amount)}</b></div>);
}
