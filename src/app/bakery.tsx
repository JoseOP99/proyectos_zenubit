"use client";

import { useState } from "react";
import { bakePlan, day, ingredients, phases } from "@/trial";
import type { Context } from "./panel";

export function Bakery({trial,items,busy,save}:Context) {
  const bakery=trial.bakery!;
  const plan=bakePlan(trial);
  const [index,select]=useState(plan[0]?.index??0);
  const [qty,setQty]=useState(plan[0]?.suggested||12);
  const [mode,setMode]=useState("Tandas");
  const [supply,choose]=useState(0);
  const recipe=bakery.recipes[index]??[];
  const chosen=items[index];
  const active=bakery.batches.filter(l=>!l.end);
  const history=bakery.batches.filter(l=>l.end).reverse();
  const today=trial.moves.filter(m=>m.date===day());
  const count=(kind:string)=>today.reduce((n,m)=>n+(m.kind===kind?m.count:0),0);
  const needed=ingredients.map((name,i)=>({name,i,grams:(recipe[i]||0)*qty})).filter(m=>m.grams);
  const missing=needed.find(m=>m.grams>bakery.grams[m.i]);
  function pick(i:number) {
    select(i);
    setQty(plan.find(p=>p.index===i)?.suggested||12);
  }
  const picker=<label>Producto<select value={index} onChange={e=>pick(+e.target.value)}>
    {items.filter(i=>i.baked).map(i=><option key={i.index} value={i.index}>{i.label}{i.hidden?" · Pausado":""}</option>)}
  </select></label>;
  return <>
    <div className="between bakeHead">
      <div><h2>Obrador</h2><small>Hoy · {count("Horneado")} a vitrina · {count("Pérdida de tanda")} descartados al hornear · {count("Merma")} bajas de inventario</small></div>
      <div className="period">{["Tandas","Recetas","Insumos"].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m}</button>)}</div>
    </div>
    {mode==="Tandas" && <div className="columns production">
      <section className="box">
        <h2>En producción · {active.reduce((n,l)=>n+l.count,0)} uds.</h2>
        {!active.length && <p>Sin tandas abiertas. Inicia una con el plan de horneado.</p>}
        {active.map(l=><article key={l.id}>
          <div className="between"><strong>#{l.id} · {items[l.index].label}</strong><b>{l.count} uds.</b></div>
          <small>{l.start?new Date(l.start).toLocaleString("es-CO",{timeZone:"America/Bogota",timeStyle:"short",dateStyle:"short"}):"Tanda anterior"}</small>
          <ol className="phases">{phases.map((p,i)=><li key={p} className={l.phase>=i?"done":""} aria-current={l.phase===i?"step":undefined}>{p}</li>)}</ol>
          {l.phase<phases.length-1 ? <button className="soft" disabled={busy} onClick={()=>save({action:"stage",id:l.id,phase:l.phase},"Tanda #"+l.id+" · "+phases[l.phase+1])}>Pasar a {phases[l.phase+1].toLowerCase()} →</button>:
          <form className="payment" onSubmit={async e=>{
            e.preventDefault();
            const good=Number(new FormData(e.currentTarget).get("good"));
            await save({action:"stage",id:l.id,phase:l.phase,good},good+" a vitrina · "+(l.count-good)+" de merma");
          }}><label>Unidades aptas de {l.count}<input name="good" type="number" required min={0} max={l.count} defaultValue={l.count}/></label>
            <button disabled={busy}>Cerrar tanda</button><small>El resto queda registrado como merma.</small></form>}
        </article>)}
        {history.length>0 && <><h3>Últimas tandas cerradas</h3>{history.slice(0,8).map(l=><details key={l.id}>
          <summary>#{l.id} · {items[l.index].label} · {l.good}/{l.count} aptas</summary>
          <small>{new Date(l.end!).toLocaleString("es-CO",{timeZone:"America/Bogota"})} · {l.count-l.good!} de merma</small>
          <p>{l.used?.map((g,i)=>g?ingredients[i]+" "+g+" g":null).filter(Boolean).join(" · ")}</p>
        </details>)}</>}
      </section>
      <form className="box" onSubmit={async e=>{e.preventDefault();await save({action:"batch",index,count:qty},"Tanda iniciada. Insumos descontados.")}}>
        <h2>Plan de horneado</h2>
        <small>Sugerencia para un día según ventas de los 7 días anteriores, mínimo, vitrina y producción.</small>
        {plan.filter(p=>p.suggested>0).map(p=><button type="button" className="productLine" key={p.index} onClick={()=>pick(p.index)}>
          <span>{p.label}<small>{p.available} en vitrina · {p.average}/día · mínimo {p.minimum}</small></span><span>+{p.suggested} uds.</span>
        </button>)}
        {!plan.some(p=>p.suggested) && <p>Las existencias cubren la demanda estimada.</p>}
        {picker}
        <label>Unidades a preparar<input type="number" min={1} max={9999} required value={qty||""} onChange={e=>setQty(+e.target.value)}/></label>
        <div className="between"><b>Consumo de la tanda</b><button type="button" className="soft" onClick={()=>setMode("Recetas")}>Ver receta</button></div>
        {needed.map(m=><div className="row" key={m.i}>{m.name}<b>{m.grams} g</b></div>)}
        {missing && <button className="soft" type="button" onClick={()=>{choose(missing.i);setMode("Insumos")}}>Recibir {missing.name.toLowerCase()} · faltan {missing.grams-bakery.grams[missing.i]} g</button>}
        {!recipe.length && <p>Configura una receta para este pan.</p>}
        <button disabled={busy||!!missing||!needed.length||chosen.hidden}>Iniciar tanda</button>
      </form>
    </div>}
    {mode==="Recetas" && <form className="box" key={index} onSubmit={async e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      await save({action:"recipe",index,recipe:ingredients.map(m=>Number(form.get(m)))},"Receta guardada para las próximas tandas.");
    }}>
      <h2>Receta por unidad</h2>{picker}<p>Ajusta los gramos para una pieza. Las tandas abiertas conservan su consumo original.</p>
      <div className="recipe">{ingredients.map((m,i)=><label key={m}>{m} (g)<input type="number" name={m} min={0} max={5000} required defaultValue={recipe[i]||0}/></label>)}</div>
      <button disabled={busy}>Guardar receta</button>
    </form>}
    {mode==="Insumos" && <div className="columns">
      <section className="box"><h2>Despensa</h2>{ingredients.map((m,i)=><div className="row" key={m}>
        <strong>{m}</strong><button className="soft" aria-pressed={supply===i} onClick={()=>choose(i)}>{bakery.grams[i].toLocaleString("es-CO")} g</button>
      </div>)}</section>
      <form className="box" onSubmit={async e=>{
        e.preventDefault();
        const form=e.currentTarget;
        if(await save({action:"supply",index:supply,grams:new FormData(form).get("grams")},"Insumos recibidos.")) form.reset();
      }}><h2>Recibir insumos</h2>
        <label>Ingrediente<select value={supply} onChange={e=>choose(+e.target.value)}>{ingredients.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>
        <label>Cantidad en gramos<input name="grams" type="number" required min={1} max={100000}/></label>
        <button disabled={busy}>Registrar entrada</button>
        <small>Registra el costo de compra en Gastos.</small>
        {bakery.deliveries.slice(-8).reverse().map((m,i)=><div className="row" key={i}><span>{ingredients[m.index]}<small>{m.date}</small></span>+{m.grams} g</div>)}
      </form>
    </div>}
  </>;
}
