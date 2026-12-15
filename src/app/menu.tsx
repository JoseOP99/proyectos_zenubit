"use client";

import { useEffect, useRef, useState } from "react";
import { businesses, type Menu } from "@/trial";
import type { Context } from "./panel";

const money = (n:number) => "$"+n.toLocaleString("es-CO");
const publicLink = (key:string) => location.origin+location.pathname+"#carta="+key;

export function Sharing({trial,busy,save,preview}:Context) {
  const key=trial.menuKey;
  const [copied,setCopied]=useState(false);
  return <section className="box sharing">
    <div className="between">
      <div><h2>Menú para clientes</h2><small>{key?"Disponible hasta que venza la prueba.":"Comparte los productos activos y sus precios sin dar acceso al panel."}</small></div>
      {key && <div className="actions">
        <a className="soft" href={publicLink(key)} target="_blank" rel="noreferrer">Abrir menú ↗</a>
        <button onClick={()=>copy(publicLink(key),setCopied)}>{copied?"Copiado":"Copiar enlace"}</button>
      </div>}
    </div>
    <form className="actions" onSubmit={async e=>{
      e.preventDefault();
      const phone=new FormData(e.currentTarget).get("phone");
      if(await save({action:"publishMenu",phone},"Menú habilitado.")) setCopied(false);
    }}>
      {!preview && <label>WhatsApp público con indicativo (opcional)<input name="phone" type="tel" placeholder="+57…" defaultValue={trial.menuPhone} maxLength={24}/></label>}
      {(!key || !preview) && <button disabled={busy}>{key?"Guardar número":"Habilitar enlace"}</button>}
      {key && <button type="button" className="soft" disabled={busy} onClick={()=>save({action:"closeMenu"},"El enlace dejó de funcionar.")}>Desactivar enlace</button>}
    </form>
    <small>{preview?"En la demo el cliente elige el contacto en WhatsApp.":"Si dejas el número vacío, el cliente elige el contacto en WhatsApp."} Registra el pedido en caja al confirmarlo.</small>
  </section>;
}
async function copy(value:string,done:(ok:boolean)=>void) {
  try { await navigator.clipboard.writeText(value); done(true); }
  catch { window.prompt("Copia el contenido",value); }
}

export function ProductPhoto({item,business}:{item:{label:string;index:number};business:string}) {
  const businessData=businesses.find(b=>b.id===business);
  const id=business==="panaderia"?item.index:item.index+10;
  if (!["panaderia","comida-rapida"].includes(business) 
      || item.label!==businessData?.items[item.index]?.[0]) return null;
  return <span className="dish" aria-hidden style={{backgroundImage:"url(/menu/"+id+".jpg)"}}/>;
}

export default function PublicMenu({token}:{token:string}) {
  const [menu,setMenu]=useState<Menu>();
  const [error,setError]=useState("");
  const [category,filter]=useState("");
  const [cart,setCart]=useState<Record<number,number>>({});
  const [delivery,setDelivery]=useState(false);
  const [message,setMessage]=useState("");
  const [copied,setCopied]=useState(false);
  const [checking,setChecking]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);

  useEffect(()=>{
    const controller=new AbortController();
    readMenu(token,controller.signal).then(setMenu).catch(e=>{if(!controller.signal.aborted) setError(e.message)});
    return ()=>controller.abort();
  },[token]);

  if(!menu) return <main className="site"><h2>{error || "Abriendo la carta…"}</h2></main>;
  const b=businesses.find(b=>b.id===menu.business)!;
  const chosen=menu.items.filter(i=>cart[i.index]);
  const total=chosen.reduce((n,i)=>n+i.price*cart[i.index],0);
  const units=chosen.reduce((n,i)=>n+cart[i.index],0);
  function adjust(i:Menu["items"][number],delta:number) {
    setCart(old=>({...old,[i.index]:Math.min(i.available,Math.max(0,(old[i.index]||0)+delta))}));
  }
  function counter(i:Menu["items"][number]) {
    const n=cart[i.index]||0;
    return <div className="stepper">
      {n>0 && <><button type="button" aria-label={"Quitar "+i.label} className="soft" onClick={()=>adjust(i,-1)}>−</button><b>{n}</b></>}
      <button disabled={n>=i.available} type="button" aria-label={"Agregar "+i.label} onClick={()=>adjust(i,1)}>{!i.available?"Agotado":n?"+":"+ Agregar"}</button>
    </div>;
  }
  return <div className={"site storefront "+b.id}>
    <main>
      <section className="cover" style={{backgroundImage:"linear-gradient(0deg,#120c09dc,transparent),url(/"+b.id+".webp)"}}>
        <h1>{b.brand}</h1><span>Para recoger o a domicilio · COP</span>
      </section>
      <div className="choices">
        {["",...new Set(menu.items.map(i=>i.category))].map(c=><button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c||"Todo el menú"}</button>)}
      </div>
      <div className="dishes">
        {menu.items.filter(i=>!category||i.category===category).map(i=><article key={i.index}>
          <ProductPhoto item={i} business={b.id}/>
          <div><small>{i.category}</small><h2>{i.label}</h2><p>{i.description}</p></div>
          <div className="between"><strong>{money(i.price)}</strong>{counter(i)}</div>
        </article>)}
      </div>
      {!menu.items.length && <p>No hay productos activos en este momento.</p>}
      {error && <p role="alert">{error}</p>}
      {!!units && <button className="basket" onClick={()=>{setMessage("");setError("");dialog.current?.showModal()}}>Ver mi pedido · {units}<strong>{money(total)} →</strong></button>}
      <footer>Menú de demostración · Zenubit</footer>
    </main>
    <dialog ref={dialog} aria-label="Mi pedido">
      <button className="close" aria-label="Cerrar" onClick={()=>dialog.current?.close()}>×</button>
      <form hidden={!!message} onSubmit={async e=>{
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        setChecking(true); setError("");
        try {
          const fresh=await readMenu(token);
          if(JSON.stringify(fresh)!==JSON.stringify(menu)){
            setMenu(fresh);filter("");
            const next=Object.fromEntries(fresh.items.map(i=>[i.index,Math.min(i.available,cart[i.index]||0)]));
            setCart(next);
            setError("La carta cambió. Revisa de nuevo los productos y el total.");
            return;
          }
          setCopied(false);
          setMessage(["*Pedido · "+b.brand+"*",...chosen.map(i=>cart[i.index]+" × "+i.label+" · "+money(cart[i.index]*i.price)),
            "Total productos: "+money(total)+" COP","Nombre: "+fields.get("customer"),
            delivery?"Domicilio: "+fields.get("address")+" (envío por confirmar)":"Para recoger",
            fields.get("note") && "Indicaciones: "+fields.get("note")].filter(Boolean).join("\n"));
        }catch(e){setError((e as Error).message)}
        finally {setChecking(false)}
      }}>
        <h2>Mi pedido</h2>
        <fieldset disabled={checking}>
          {chosen.map(i=><div className="row" key={i.index}><div>{i.label}<small>{money(i.price*cart[i.index])}</small></div>{counter(i)}</div>)}
          <div className="row"><b>Total productos</b><strong>{money(total)}</strong></div>
          <label>Tu nombre<input required name="customer" maxLength={48}/></label>
          <div className="choices">
            <button type="button" aria-pressed={!delivery} onClick={()=>setDelivery(false)}>Para recoger</button>
            <button type="button" aria-pressed={delivery} onClick={()=>setDelivery(true)}>A domicilio</button>
          </div>
          {delivery && <label>Dirección de entrega<input required name="address" maxLength={120}/><small>El negocio confirma el costo del envío.</small></label>}
          <label>Indicaciones (opcional)<input name="note" maxLength={140}/></label>
          {error && <p role="alert">{error}</p>}
          <button disabled={!units}>{checking?"Verificando…":"Revisar mensaje →"}</button>
        </fieldset>
      </form>
      {message && <>
        <h2>Revisa tu pedido</h2>
        <p className="draft">{message}</p>
        <small>{menu.phone?"Destino +"+menu.phone:"Elige el contacto en WhatsApp."} Tú decides si envías el mensaje. El negocio debe confirmar tu pedido.</small>
        <a className="whatsapp" target="_blank" rel="noreferrer" href={"https://wa.me/"+(menu.phone||"")+"?text="+encodeURIComponent(message)}>Continuar en WhatsApp ↗</a>
        <div className="actions"><button className="soft" onClick={()=>copy(message,setCopied)}>{copied?"Copiado":"Copiar pedido"}</button>
        <button className="soft" onClick={()=>setMessage("")}>Editar</button></div>
      </>}
    </dialog>
  </div>;
}

async function readMenu(key:string,signal?:AbortSignal):Promise<Menu> {
  const response=await fetch("/api/trial",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"menu",key}),signal})
    .catch(()=>{throw Error("No se pudo consultar el menú. Revisa tu conexión.")});
  const data=await response.json();
  if(!response.ok) throw Error(data.error);
  return data;
}
