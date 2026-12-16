"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { businesses, orderLimit, type Menu } from "@/trial";
import { look } from "./appearance";
import {useColorMode} from "./color-mode";
import type { Context } from "./panel";

const money = (n:number) => "$"+n.toLocaleString("es-CO");
const publicLink = (key:string) => location.origin+location.pathname+"#carta="+key;

export function Sharing({trial,busy,save,preview,open}:Context) {
  const key=trial.menuKey;
  const food=trial.business==="comida-rapida";
  const [copied,setCopied]=useState(false);
  const [configure,setConfigure]=useState(false);
  const [point,setPoint]=useState(trial.menuPoint??"");
  const [phone,setPhone]=useState(trial.menuPhone??"");
  if(food||trial.business==="ropa") return <section className="box sharing point">
    <div className="between">
      <div><h2>{food?"Menú para clientes":"Tienda en línea"}</h2><small>{key?(trial.menuPoint||businesses.find(b=>b.id===trial.business)?.brand)+(trial.menuPhone?" · WhatsApp +"+trial.menuPhone:" · El cliente elige el contacto"):"Elige dónde recibir los pedidos del menú."}</small></div>
      {food&&<button className="soft" onClick={()=>open("Disponibilidad")}>Disponibilidad ↗</button>}
    </div>
    {key && <div className="actions">
      <a className="viewMenu" href={publicLink(key)} target="_blank" rel="noreferrer">{food?"Abrir menú":"Abrir tienda"} ↗</a>
      <button className="soft" onClick={()=>copy(publicLink(key),setCopied)}>{copied?"Enlace copiado":"Copiar enlace"}</button>
      <button className="soft" aria-expanded={configure} onClick={()=>{
        setPhone(trial.menuPhone??"");setPoint(trial.menuPoint??"");setConfigure(!configure);
      }}>{configure?"Cerrar ajustes":"Configurar WhatsApp"}</button>
    </div>}
    {(!key||configure) && <form onSubmit={async e=>{
      e.preventDefault();
      if(await save({action:"publishMenu",phone,point:point.trim()},"Configuración de la carta guardada.")){
        setCopied(false);setConfigure(false);
      }
    }}>
      <div className="pointFields">
        <label>Nombre del punto<input value={point} maxLength={48} placeholder="Ej. Sede Centro" onChange={e=>setPoint(e.target.value)}/></label>
        <label>WhatsApp del negocio<input type="tel" value={phone} maxLength={24} placeholder="Celular o +57…" onChange={e=>setPhone(e.target.value)}/></label>
        <button disabled={busy}>{key?"Guardar cambios":"Habilitar enlace"}</button>
      </div>
      <small>Estos datos serán públicos en el enlace. Si omites el número, el cliente elegirá el contacto en WhatsApp.</small>
      {key && <button type="button" className="soft" disabled={busy} onClick={async ()=>{
        if(await save({action:"closeMenu"},"Enlace desactivado.")){setConfigure(false);setPhone("");setPoint("")}
      }}>Desactivar enlace</button>}
    </form>}
    {key && <small>El enlace vence con la demo. Revisa las solicitudes en la sección WhatsApp.</small>}
  </section>;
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
  if(business==="ropa"){
    const name=item.label.split(" · ")[0].toLowerCase();
    const src=["camiseta","jean","vestido","chaqueta"].includes(name)?"/collection/"+name+".jpg":"/ropa.jpg";
    return <span className="dish" aria-hidden style={{backgroundImage:"url("+src+")"}}/>;
  }
  if(business==="discoteca"&&item.label==="Cerveza nacional")return <span className="dish" aria-hidden style={{backgroundImage:"url(/collection/bar.jpg)"}}/>;
  const businessData=businesses.find(b=>b.id===business);
  const id=business==="panaderia"?item.index:item.label==="Coca-Cola 400 ml"?6:item.index+10;
  if (!["panaderia","comida-rapida"].includes(business)) return null;
  if (item.label!==businessData?.items[item.index]?.[0] && !(business==="comida-rapida" && id===6)) {
    return business==="comida-rapida"?<span aria-hidden className="dish photoFallback">{item.label.slice(0,1).toUpperCase()}</span>:null;
  }
  return <span className="dish" aria-hidden style={{backgroundImage:"url(/menu/"+id+".jpg)"}}/>;
}

type Product=Menu["items"][number];
function Garment({options,counter}:{options:Product[];counter:(i:Product)=>React.ReactNode}){
  const [size,choose]=useState<number>();
  const item=options.find(i=>i.index===size)??options.find(i=>i.available)??options[0];
  return <article>
    <ProductPhoto item={item} business="ropa"/>
    <div className="between"><h2>{item.label.split(" · ")[0]}</h2><strong>{money(item.price)}</strong></div>
    <div className="sizes">{options.map(i=><button key={i.index} className="soft" aria-label={"Talla "+i.label} aria-pressed={item.index===i.index} disabled={!i.available} onClick={()=>choose(i.index)}>{i.label.split(" · ")[1]||"Única"}</button>)}</div>
    <div className="between"><small>{item.available?item.available+" en stock":"Agotado"}</small>{counter(item)}</div>
  </article>
}
export default function PublicMenu({token,embedded,preview}:{token:string;embedded?:Menu;preview?:boolean}) {
  const request=useRef({body:"",nonce:""});
  const [reference,track]=useState("");
  const [remote,setMenu]=useState<Menu>();
  const menu=embedded??remote;
  const [dark,toggleMode]=useColorMode(menu?.business);
  const [error,setError]=useState("");
  const [category,filter]=useState("");
  const [cart,setCart]=useState<Record<number,number>>({});
  const [delivery,setDelivery]=useState(false);
  const [message,setMessage]=useState("");
  const [copied,setCopied]=useState(false);
  const [checking,setChecking]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState("");
  const [warning,setWarning]=useState("");
  const [expired,setExpired]=useState(false);
  const checkId=useRef(0);

  function reconcile(fresh:Menu) {
    if(!menu || JSON.stringify(fresh)===JSON.stringify(menu)) return true;
    const next:Record<number,number>={};
    const changed:string[]=[];
    for(const old of menu.items) {
      const qty=cart[old.index];
      if(!qty) continue;
      const current=fresh.items.find(i=>i.index===old.index);
      if(!current){changed.push(old.label);continue}
      next[old.index]=Math.min(current.available??orderLimit,qty);
      if(current.price!==old.price || current.label!==old.label || next[old.index]!==qty) changed.push(old.label);
    }
    setMenu(fresh);
    setCart(next);
    if(!fresh.items.some(i=>i.category===category))filter("");
    if(changed.length || menu.phone!==fresh.phone || menu.point!==fresh.point){
      setMessage("");
      setWarning(changed.length?"Cambió la disponibilidad o el precio de "+changed.join(", ")+". Revisa el pedido actualizado.":"Cambió el punto de atención. Revisa el nuevo destino.");
      return false;
    }
    return true;
  }

  useEffect(()=>{
    if (!token) return;
    const controller=new AbortController();
    readMenu(token,controller.signal).then(setMenu).catch(e=>{if(!controller.signal.aborted) setError(e.message)});
    return ()=>controller.abort();
  },[token]);

  const update=useEffectEvent((fresh:Menu)=>{if(!checking&&!reference)reconcile(fresh)});
  const markExpired=useEffectEvent(()=>{setExpired(true);dialog.current?.close()});
  useEffect(()=>{
    if(!token||!menu?.business||menu.business==="panaderia"||expired) return;
    const controller=new AbortController();
    let fetching=false;
    const refresh=async()=>{
      if(fetching || document.hidden || controller.signal.aborted) return;
      fetching=true;
      const current=++checkId.current;
      try {
        const fresh=await readMenu(token,controller.signal);
        if(!controller.signal.aborted && current===checkId.current) update(fresh);
      } catch(e) {
        if(e instanceof ClosedMenu) markExpired();
      } finally {fetching=false}
    };
    const timer=setInterval(refresh,15000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{controller.abort();clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[token,menu?.business,expired]);
  if(expired) return <main className="site"><h2>Esta carta ya no está disponible.</h2></main>;
  if(!menu) return <main className="site"><h2>{error || "Abriendo la carta…"}</h2></main>;
  const b=businesses.find(b=>b.id===menu.business)!;
  const food=b.id==="comida-rapida";
  const shop=b.id==="ropa";
  const design=look(b.id,menu.style);
  const dishes=menu.items.filter(i=>(!category||i.category===category) && (i.label+" "+(i.description??"")+" "+i.category).toLowerCase().includes(query.trim().toLowerCase()));
  const chosen=menu.items.filter(i=>cart[i.index]);
  const total=chosen.reduce((n,i)=>n+i.price*cart[i.index],0);
  const units=chosen.reduce((n,i)=>n+cart[i.index],0);
  function adjust(i:Menu["items"][number],delta:number) {
    if(reference){dialog.current?.showModal();return}
    setCart(old=>({...old,[i.index]:Math.min(i.available??orderLimit,Math.max(0,(old[i.index]||0)+delta))}));
  }
  function counter(i:Menu["items"][number]) {
    const n=cart[i.index]||0;
    return <div className="stepper">
      {n>0 && <><button type="button" aria-label={"Quitar "+i.label} className="soft" onClick={()=>adjust(i,-1)}>−</button><b>{n}</b></>}
      <button disabled={n>=(i.available??orderLimit)} type="button" aria-label={"Agregar "+i.label} onClick={()=>adjust(i,1)}>{i.available===0?"Agotado":n?"+":"+ Agregar"}</button>
    </div>;
  }
  return <div data-layout={design.layout} data-color={design.color} className={"site storefront "+b.id+(embedded?" inlineMenu":dark?" dark":"")}>
    <div className="menuBody">
      <section className="cover" style={{backgroundImage:"linear-gradient(0deg,#120c09dc,transparent),url(/"+b.id+(shop?".jpg)":".webp)")}}>
        {!embedded&&<button className="modeToggle" onClick={toggleMode}>{dark?"Modo claro":"Modo oscuro"}</button>}
        <span>{shop?"Colección · Ropa":food?"Menú del día":"Panadería"}</span>
        <h1>{menu.point||b.brand}</h1><span>{shop?"Elige tu talla · Envío o recogida":"Para recoger o a domicilio"} · COP</span>
      </section>
      {food && <input className="dishSearch" value={query} onChange={e=>setQuery(e.target.value)} type="search" aria-label="Buscar en el menú" placeholder="Buscar un plato o una bebida"/>}
      <div className="choices">
        {["",...new Set(menu.items.map(i=>i.category))].map(c=><button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c||(shop?"Toda la colección":"Todo el menú")}</button>)}
      </div>
      {warning && <p className="menuWarning" role="status">{warning}</p>}
      {shop?<div className="collection">
        {[...new Set(dishes.map(i=>i.label.split(" · ")[0]))].map(name=><Garment key={name} options={dishes.filter(i=>i.label.split(" · ")[0]===name)} counter={counter}/>)}
      </div>:<div className="dishes">
        {dishes.map(i=><article key={i.index} className={cart[i.index]?"chosen":""}>
          <ProductPhoto item={i} business={b.id}/>
          <div><small>{i.category}</small><h2>{i.label}</h2><p>{i.description}</p></div>
          <div className="between"><strong>{money(i.price)}</strong>{counter(i)}</div>
        </article>)}
      </div>}
      {!menu.items.length?<p>Por ahora no hay productos disponibles.</p>:!dishes.length&&<button className="soft" onClick={()=>{filter("");setQuery("")}}>Sin resultados · Ver todo</button>}
      {error && <p role="alert">{error}</p>}
      {(!!units||!!reference) && <button className="basket" onClick={()=>{if(!reference)setMessage("");setError("");dialog.current?.showModal()}}>{reference?reference+" · Ver solicitud":<>{shop?"Ver carrito":"Ver mi pedido"} · {units}<strong key={total}>{money(total)} →</strong></>}</button>}
      <footer>Menú de demostración · Zenubit</footer>
    </div>
    <dialog ref={dialog} aria-label="Mi pedido">
      <button className="close" aria-label="Cerrar" onClick={()=>dialog.current?.close()}>×</button>
      <form hidden={!!message} onSubmit={async e=>{
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        setChecking(true); setError("");
        try {
          checkId.current++;
          const fresh=embedded??await readMenu(token);
          if(!reconcile(fresh)) return;
          setWarning("");
          setCopied(false);
          let number="";
          if(food||shop){
            const order={customer:fields.get("customer"),address:fields.get("address"),note:fields.get("note"),
              delivery:delivery?"Domicilio":"Para recoger",lines:chosen.map(({label,index,price})=>({label,index,price,qty:cart[index]}))};
            const body=JSON.stringify(order);
            if(request.current.body!==body) request.current={body,nonce:crypto.randomUUID()};
            const response=await fetch("/api/trial",{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({...order,nonce:request.current.nonce,action:"requestOrder",business:b.id,key:token,preview:!!preview,phone:menu.phone,point:menu.point})});
            const result=await response.json();
            if(!response.ok)throw Error(result.error||"No se pudo guardar el pedido.");
            number=result.number;
            track(number);
            if(embedded)window.dispatchEvent(new Event("zen-order"));
          }
          const text=["*Pedido "+number+" · "+b.brand+"*",menu.point&&"Punto: "+menu.point,...chosen.map(i=>cart[i.index]+" × "+i.label+" · "+money(i.price)+" c/u · "+money(cart[i.index]*i.price)),
            "Total productos: "+money(total)+" COP","Nombre: "+fields.get("customer"),
            delivery?"Domicilio: "+fields.get("address")+" (envío por confirmar)":"Para recoger",
            fields.get("note") && "Indicaciones: "+fields.get("note")].filter(Boolean).join("\n");
          setMessage(text);
          if(number&&dialog.current?.open)location.assign("https://wa.me/"+(fresh.phone||"")+"?text="+encodeURIComponent(text));
        }catch(e){if(e instanceof ClosedMenu)setExpired(true);else setError((e as Error).message)}
        finally {setChecking(false)}
      }}>
        <h2>Mi pedido</h2>
        {warning&&<p className="menuWarning" role="status">{warning}</p>}
        {!units && <button className="soft" type="button" onClick={()=>dialog.current?.close()}>Volver al menú</button>}
        <fieldset hidden={!units} disabled={checking}>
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
          {(food||shop)&&<small>Usa datos de prueba. Al continuar se guardarán tus datos y el pedido en esta demo. Envía el mensaje por WhatsApp para que el negocio lo confirme.</small>}
          <button className={food||shop?"whatsapp":""} disabled={!units}>{checking?"Verificando…":food||shop?"Continuar por WhatsApp ↗":"Revisar pedido →"}</button>
        </fieldset>
      </form>
      {message && <>
        <h2>{reference?reference+" · Por confirmar":"Revisa tu pedido"}</h2>
        <p className="draft">{message}</p>
        <small>{menu.phone?"Destino +"+menu.phone+".":"Elige el contacto en WhatsApp."} Tú decides si envías el mensaje. El negocio debe confirmar tu pedido.</small>
        {error && <p role="alert">{error}</p>}
        <button className="whatsapp" disabled={checking} onClick={async()=>{
          setChecking(true);setError("");
          try {
            checkId.current++;
            const fresh=embedded??await readMenu(token);
            if(reference && (fresh.phone!==menu.phone||fresh.point!==menu.point))throw Error("El destino cambió. Consulta al negocio antes de reenviar.");
            if((reference||reconcile(fresh)) && dialog.current?.open) location.assign("https://wa.me/"+(fresh.phone||"")+"?text="+encodeURIComponent(message));
          } catch(e) {
            if(e instanceof ClosedMenu)setExpired(true);else setError((e as Error).message);
          } finally {setChecking(false)}
        }}>{checking?"Verificando…":"Enviar pedido por WhatsApp ↗"}</button>
        <div className="actions"><button className="soft" onClick={()=>copy(message,setCopied)}>{copied?"Copiado":"Copiar pedido"}</button>
        {reference?<button className="soft" disabled={checking} onClick={()=>{
          setMessage("");track("");request.current={body:"",nonce:""};setCart({});setDelivery(false);
          dialog.current?.querySelector("form")?.reset();dialog.current?.close();
        }}>Nuevo pedido</button>:<button className="soft" disabled={checking} onClick={()=>setMessage("")}>Editar</button>}</div>
      </>}
    </dialog>
  </div>;
}

class ClosedMenu extends Error {}
async function readMenu(key:string,signal?:AbortSignal):Promise<Menu> {
  const response=await fetch("/api/trial",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"menu",key}),signal})
    .catch(()=>{throw Error("No se pudo consultar el menú. Revisa tu conexión.")});
  const data=await response.json();
  if(response.status===404) throw new ClosedMenu(data.error);
  if(!response.ok) throw Error(data.error);
  return data;
}
