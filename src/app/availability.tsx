"use client";

import { useEffect, useState } from "react";
import { day, onMenu } from "@/trial";
import { ProductPhoto } from "./menu";
import type { Context } from "./panel";

function ScreenIcon({wide}:{wide:boolean}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={wide?"M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5":"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"}/>
  </svg>;
}

export function Availability({trial,items,busy,save,open}:Context) {
  const [wide,setWide]=useState(false);
  const [category,setCategory]=useState("");
  const [onlyOff,setOnlyOff]=useState(false);
  const [search,setSearch]=useState("");
  const [saving,setSaving]=useState<number>();
  const active=items.filter(i=>!i.hidden);
  const paused=items.length-active.length;
  const today=day();
  const off=active.filter(i=>!onMenu(i,today)).length;
  const matches=active.filter(i=>(!onlyOff||!onMenu(i,today)) && (!category||category===i.category)
    && i.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const formatted=new Date(today+"T12:00:00Z").toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long",timeZone:"America/Bogota"});
  useEffect(()=>{
    if(!wide) return;
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape") setWide(false)};
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[wide]);

  return <section className={"availability"+(wide?" wide":"")}>
    <div className="between boardTop">
      <div><small>{formatted}</small><h2>Disponibilidad de hoy</h2></div>
      <div className="actions">
        <button className="soft" onClick={()=>open("Carta")}>{trial.menuKey?"Gestionar carta":"Compartir carta"}</button>
        <button aria-pressed={wide} onClick={()=>{setWide(!wide);window.scrollTo(0,0)}}><ScreenIcon wide={wide}/>{wide?"Salir de pantalla completa":"Pantalla completa"}</button>
      </div>
    </div>
    <div className="dailyTools">
      <div className="between">
        <div className="todayCount"><b>{active.length-off}</b> de {active.length} en carta</div>
        <button className="soft" disabled={busy||!off} onClick={()=>save({action:"availability",all:true,enabled:true,date:today},"Carta de hoy restablecida.")}>Activar todos</button>
      </div>
      <p>Desmarca lo que se agotó. A medianoche, hora de Colombia, vuelve a estar disponible.</p>
      {paused>0 && <small>{paused} en pausa permanente. Reactívalos en Carta.</small>}
      <div className="dayFilters">
        <div className="choices">
          {["",...new Set(active.map(i=>i.category))].map(c=><button key={c} aria-pressed={category===c&&!onlyOff} onClick={()=>{setCategory(c);setOnlyOff(false)}}>{c||"Todo"}</button>)}
          <button aria-pressed={onlyOff} onClick={()=>{setOnlyOff(!onlyOff);setCategory("")}}>Agotados · {off}</button>
        </div>
        <input type="search" aria-label="Buscar en disponibilidad" value={search} placeholder="Buscar plato o bebida" onChange={e=>setSearch(e.target.value)}/>
      </div>
    </div>
    <div className="boardGrid">
      {matches.map(item=>{
        const enabled=saving===item.index?!onMenu(item,today):onMenu(item,today);
        return <label key={item.index} className={"dayItem"+(enabled?"":" out")}>
          <ProductPhoto item={item} business="comida-rapida"/>
          <span className="dayName"><small>{item.category}</small><strong>{item.label}</strong><span>{saving===item.index?"Guardando…":enabled?"Disponible":"Agotado hoy"}</span></span>
          <input type="checkbox" aria-label={item.label} checked={enabled} disabled={busy}
            onChange={async e=>{
              setSaving(item.index);
              try {
                await save({action:"availability",date:today,index:item.index,enabled:e.target.checked},
                  item.label+(enabled?" se retiró de la carta de hoy.":" volvió a la carta."));
              } finally {setSaving(undefined)}
            }}/>
          <span className="checkMark" aria-hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d={enabled?"M5 12l5 5L20 7":"M6 12h12"}/></svg></span>
        </label>;
      })}
    </div>
    {!matches.length && <p className="dayEmpty">{!active.length?"Agrega o reactiva productos en Carta.":onlyOff&&!off?"Todo está disponible.":"Sin resultados para este filtro."}</p>}
  </section>;
}
