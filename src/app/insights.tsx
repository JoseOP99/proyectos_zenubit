import {useState} from "react";
import {bakePlan, clubNight, nightOf, day, orders, barbers, freeSlots} from "@/trial";
import type {Context} from "./panel";

const icons={
  chat:"M4 18a9 9 0 1 1 4 3l-6 1 2-4ZM8 10h8M8 14h5",
  eye:"M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  check:"M20 11v9H4V4h10M9 10l4 4 8-10",
  home:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  panel:"M3 4h18v16H3zM9 4v16",
  cart:"M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  box:"M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7 5l9 5",
  menu:"M4 4h7l1 2 1-2h7v16h-7l-1 1-1-1H4zM12 6v15M6 8h3m6 0h3",
  clock:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  wallet:"M20 9V6H5a2 2 0 0 1 0-4h12v4M3 4v14a2 2 0 0 0 2 2h15v-5m1-5h-6v5h6z",
  cash:"M3 6h18v13H3zM3 10h18M6 15h4",
  oven:"M3 3h18v18H3zM3 9h18M7 6h1m4 0h1m4 0h1M7 13h10v4H7z",
  users:"M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a7 6 0 0 1 14 0M17 5q5 4 0 7m1 3q4 1 4 6",
  date:"M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 7h3m3 0h2m-8 3h3",
  trend:"M3 18l7-7 4 4 7-10m-7 0h7v7",
  more:"M4 12h2m5 0h2m5 0h2"
};
export const links:Record<string,keyof typeof icons>={
  "Cierre de caja":"wallet",Tablero:"home",Socios:"users",Tienda:"cart",Cuentas:"clock",Agenda:"date",Ventas:"clock",
  Mostrador:"cart",Producción:"oven",Pedidos:"clock",Mesas:"cart",Cocina:"oven",Historial:"clock",Caja:"cart",
  WhatsApp:"chat",Ingreso:"users",Bar:"cart",Inventario:"box",Disponibilidad:"check",Carta:"menu",Catálogo:"menu",Deudas:"wallet",Gastos:"cash"
};
export function Glyph({name}:{name:string}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icons[name as keyof typeof icons]}/></svg>;
}

const money = (v:number)=>"$"+v.toLocaleString("es-CO");
const dateLabel=(s:string)=>new Date(s+"T12:00:00Z").toLocaleDateString("es-CO",{weekday:"short",day:"numeric",month:"short",timeZone:"America/Bogota"});
type Sample={date:string;cost:number;value:number};

export function MainChart({series,cash}:{series:Sample[];cash:boolean}) {
  const [focus,setFocus]=useState<number>();
  const max=Math.max(1,...series.map(d=>cash?Math.max(d.value,d.cost):d.value));
  const peak=series.findIndex(d=>d.value===Math.max(...series.map(i=>i.value)));
  const active=series[focus??peak];
  const x=(i:number)=>(i+.5)*600/series.length;
  const y=(v:number)=>156-v/max*144;
  const path=(key:"cost"|"value")=>series.map((d,i)=>(i?"L":"M")+x(i)+" "+y(d[key])).join(" ");
  const format=(v:number)=>cash?money(v):v+" uds.";
  return <>
    <div className="curve">
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id="wash" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".21"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
        {series.length>1?<><path fill="url(#wash)" d={path("value")+" L"+x(series.length-1)+" 158 L"+x(0)+" 158 Z"}/>
          <path className="line" d={path("value")}/>{cash&&<path className="line cost" d={path("cost")}/>}</>:
          <><rect x={cash?230:270} y={y(active.value)} width="60" height={156-y(active.value)} fill="currentColor" rx="5"/>{cash&&<rect x="310" y={y(active.cost)} width="60" height={156-y(active.cost)} fill="#d88c4f" rx="5"/>}</>}
      </svg>
      {series.map((d,i)=><button key={d.date} aria-label={dateLabel(d.date)+" · "+format(d.value)+(cash?" cobrado, "+money(d.cost)+" gastado":"")} aria-pressed={active===d}
        onFocus={()=>setFocus(i)} onMouseEnter={()=>setFocus(i)} onClick={()=>setFocus(i)}>
        {active===d && series.length>1 && <i style={{top:y(d.value)/1.6+"%"}}/>}
        {(series.length<10||i%5===2)&&<small>{series.length===7?dateLabel(d.date).slice(0,3):d.date.slice(-2)}</small>}
      </button>)}
    </div>
    <p className="readout">{active===series[peak]&&active.value?"Máximo · ":""}{dateLabel(active.date)} · {format(active.value)}{cash?" en cobros y "+money(active.cost)+" en gastos":""}</p>
  </>;
}

export function Mix({title,items}:{title:string;items:{label:string;units:number}[]}) {
  const total=items.reduce((n,r)=>n+r.units,0);
  const rows=items.filter(i=>i.units>0);
  const parts=rows.slice(0,4);
  if(rows.length>4) parts.push({label:"Otros",units:rows.slice(4).reduce((n,i)=>n+i.units,0)});
  const colors=["var(--chart)","color-mix(in srgb,var(--chart) 64%,var(--panel))","#d9a264","#69a69d","#9697a5"];
  const ends=parts.map((_,i)=>100*parts.slice(0,i+1).reduce((n,r)=>n+r.units,0)/total);
  return <section className="box mix"><h2>{title}</h2>
    {total?<div className="split">
      <div className="ring" aria-hidden style={{background:"conic-gradient("+ends.map((end,i)=>colors[i]+" "+(ends[i-1]||0)+"% "+end+"%").join(",")+")"}}><div><strong>{total}</strong><small>Unidades</small></div></div>
      <div>{parts.map((r,i)=><div className="slice" key={i}><i style={{background:colors[i]}}/><span>{r.label}</span><b>{r.units}</b></div>)}</div>
    </div>:<p>Aún no hay ventas en este periodo.</p>}
    {rows.length>4&&<details><summary>Ver los {rows.length} productos</summary>{rows.map(r=><div className="row" key={r.label}>{r.label}<b>{r.units}</b></div>)}</details>}
  </section>;
}

export function Activity({business:b,trial,items,open}:Context) {
  const rows=trial.records[b.id];
  const sell=orders(trial);
  const today=day();
  let title="",tab="",note="";
  let list:{name:string;detail:string;value:string}[]=[];
  switch(b.id) {
    case "panaderia":{
      const active=trial.bakery!.batches.filter(l=>!l.end);
      const plan=bakePlan(trial).filter(p=>p.suggested);
      title="Horneado de hoy";tab="Producción";
      note=plan.length?plan.length+(plan.length===1?" producto por preparar":" productos por preparar")+" según la demanda estimada.":"Vitrina y producción cubren la demanda estimada.";
      list=[...active.map(l=>({name:items[l.index].label,detail:"Tanda #"+l.id+" · En preparación",value:l.count+" uds."})),
        ...plan.map(p=>({name:p.label,detail:"Sugerencia · "+p.available+" en vitrina",value:"+"+p.suggested+" uds."}))];
      break;
    }
    case "barberia":{
      title="Disponibilidad";tab="Agenda";
      list=[0,1,2].map(n=>{
        const free=barbers.flatMap(barber=>freeSlots(rows,day(n),barber)).sort();
        return {name:n?dateLabel(day(n)):"Hoy",detail:free.length?"Próxima hora · "+free[0]:"Sin horas libres",value:free.length+" libres"};
      });
      note=rows.filter(r=>r.status==="En silla").length+" en silla · "+rows.filter(r=>r.date===today&&r.status==="No asistió").length+" inasistencias hoy";
      break;
    }
    case "gimnasio":{
      title="Recepción";tab="Socios";
      note=rows.flatMap(r=>r.attendance??[]).filter(d=>d===today).length+" ingresos hoy · "+rows.filter(r=>r.date<today).length+" pases vencidos";
      list=b.items.map(([name])=>({name,detail:"Vigentes hoy",value:String(rows.filter(r=>r.date>=today&&r.detail===name).length)}));
      break;
    }
    case "discoteca":{
      const tickets=rows.filter(r=>nightOf(r)===clubNight());
      title="Turno de puerta";tab="Ingreso";
      note=tickets.filter(r=>r.status==="Ingresó").length+" de "+tickets.length+" entradas validadas";
      list=[...new Set(tickets.map(r=>r.detail))].map(name=>{
        const zone=tickets.filter(r=>r.detail===name);
        return {name,detail:zone.filter(r=>r.status==="En lista").length+" por ingresar",value:zone.filter(r=>r.status==="Ingresó").length+" validadas"};
      });
      break;
    }
    case "ropa":{
      title="Tallas en tienda";tab="Inventario";
      note="Unidades disponibles por referencia";
      list=[...new Set(items.map(i=>i.category))].map(name=>{
        const variants=items.filter(i=>i.category===name);
        return {name,detail:variants.map(v=>v.label.split(" · ").at(-1)+" ("+v.available+")").join(" · "),value:variants.reduce((n,i)=>n+i.available,0)+" uds."};
      });
      break;
    }
    case "comida-rapida":{
      title="Pase de cocina";tab="Cocina";
      note="Comandas abiertas por etapa";
      list=["En cocina","En preparación","Listo"].map(name=>{
        const orders=sell.filter(s=>s.status===name);
        return {name:name==="En cocina"?"En espera":name,detail:orders.map(r=>r.table?"Mesa "+r.table:r.note||r.customer).join(", ")||"Sin comandas",value:String(orders.length)};
      });
      break;
    }
  }
  return <section className="box activity">
    <div className="between"><h2>{title}</h2><button className="soft" onClick={()=>open(tab)}>{tab} ↗</button></div>
    <small>{note}</small>
    {list.map((r,i)=><div key={i} className="row"><div><strong>{r.name}</strong><small>{r.detail}</small></div><b className="tag">{r.value}</b></div>)}
  </section>;
}
