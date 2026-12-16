import {useState} from "react";
import {balance, day, openAccounts} from "@/trial";
import type {Context} from "./panel";

const money=(value:number)=>"$"+value.toLocaleString("es-CO");

export function GymPOS({trial,business,items,save,busy,target,open}:Context){
  const members=trial.records.gimnasio;
  const accounts=openAccounts(trial);
  const [memberId,setMember]=useState(target.startsWith("person:")?target.slice(7):"");
  const [customer,setCustomer]=useState("");
  const [visit,setVisit]=useState(!target.startsWith("person:"));
  const [selected,setSelected]=useState(target);
  const [search,setSearch]=useState("");
  const [receipt,setReceipt]=useState<{name:string;total:number;lines:string[]}>();
  const member=members.find(row=>row.id===memberId);
  const name=member?.customer??customer.trim();
  const identity=(who:string,id?:string)=>id?"member:"+id:"name:"+who.toLocaleLowerCase();
  const ticket=accounts.find(a=>a.id===selected || identity(a.customer,a.member)===selected);
  const included=member && member.date>=day();
  const visited=member?.attendance?.includes(day()) || trial.sales.some(row=>row.gymVisit && row.date===day() && identity(row.customer,row.member)===identity(name,memberId));
  const price=visit&&!included&&!visited?business.items[0][1]:0;
  return <div className="gymDesk">
    <div>
      <form className="box" onSubmit={async e=>{
        e.preventDefault();
        if(await save({action:"openGymAccount",visit,customer:name,member:memberId}, "Cuenta seleccionada.")){
          setSelected(identity(name,memberId));setReceipt(undefined);setSearch("");
        }
      }}>
        <h2>Abrir cuenta</h2>
        <div className="choices">{["Ingreso al gimnasio","Solo productos"].map((label,i)=><button key={label} type="button" aria-pressed={visit===!i} onClick={()=>setVisit(!i)}>{label}</button>)}</div>
        <label>Cliente<select value={memberId} onChange={e=>setMember(e.target.value)}>
          <option value="">Visitante sin membresía</option>{members.map(r=><option key={r.id} value={r.id}>{r.customer} · {r.detail}</option>)}
        </select></label>
        {!member&&<label>Nombre<input required maxLength={48} value={customer} onChange={e=>setCustomer(e.target.value)}/></label>}
        {visit&&<p className="gymPass">{visited?"Ingreso ya registrado hoy":included?"Membresía vigente hasta "+member.date:"Pase diario"} <b>{money(price)}</b></p>}
        <button disabled={busy||!name}>{visit?"Registrar ingreso":"Abrir compra de productos"}</button>
      </form>
      <section className="box"><h2>Cuentas abiertas · {accounts.length}</h2>
        <input type="search" aria-label="Buscar cuenta" placeholder="Buscar por nombre" value={search} onChange={e=>setSearch(e.target.value)}/>
        {accounts.filter(a=>a.customer.toLowerCase().includes(search.toLowerCase())).map(a=><button key={a.id} className="gymBill soft" aria-pressed={a.id===ticket?.id} onClick={()=>setSelected(a.id)}><span>{a.customer}</span><b>{money(a.due)}</b></button>)}
      </section>
    </div>
    <section className="box gymTicket">
      {ticket?<><div className="between"><h2>{ticket.customer}</h2><span className="tag">Cuenta abierta</span></div>
        {ticket.sales.slice().reverse().map((r,i)=><div key={r.ticketLine??i} className="row"><span>{r.detail}</span><b>{money(r.price)}</b>
          {r.ticketLine&&balance(r)===r.price&&<button className="soft" disabled={busy} onClick={()=>save({action:"removeGymLine",account:ticket.id,line:r.ticketLine},"Producto devuelto al inventario.")}>Quitar</button>}</div>)}
        <h3>Agregar productos</h3><div className="gymProducts">{items.filter(i=>!i.hidden).map(i=><button className="soft" key={i.index} disabled={busy||i.available<1}
          onClick={()=>save({action:"sale",account:ticket.id,cart:items.map(product=>Number(product.index===i.index))},"Compra agregada.")}>
          <strong>{i.label}</strong><small>{money(i.price)} · {i.available} disponibles</small></button>)}</div>
        <div className="row"><strong>Saldo por cobrar</strong><strong>{money(ticket.due)}</strong></div>
        <button disabled={busy} onClick={async()=>{if(await save({action:"payAccount",account:ticket.id,amount:ticket.due},"Cuenta de "+ticket.customer+" cerrada · "+money(ticket.due))){setReceipt({name:ticket.customer,total:ticket.due,lines:ticket.sales.slice().reverse().map(r=>r.detail)});setSelected("")}}}>{ticket.due?"Cerrar cuenta y cobrar":"Finalizar sin cobro"}</button>
      </>:receipt?<><h2>Cuenta cerrada · {receipt.name}</h2><p>{receipt.lines.join(" · ")}</p><div className="row"><strong>Total cobrado</strong><strong>{money(receipt.total)}</strong></div></>:<><h2>Detalle de cuenta</h2><p>Selecciona una cuenta abierta para agregar productos o cobrar.</p><button className="soft" onClick={()=>open("Membresías")}>Ver membresías</button></>}
    </section>
  </div>
}
