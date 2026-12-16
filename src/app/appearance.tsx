import {useRef,useState} from "react";
import {colors,layouts,type Business,type Style} from "@/trial";
import type {Context} from "./panel";

const accents=["var(--accent)","#066781","#14654d","#913a70","#ad4628","#4e4cb3"];
const treatments=["Menú lateral y tarjetas","Panel compacto y alto contraste","Navegación superior y portada"];
export function look(id:Business["id"],style?:Style):Style{
  return style??{layout:id==="gimnasio"||id==="discoteca"?"Tecnológico":id==="ropa"||id==="panaderia"?"Editorial":"Esencial",color:"Original"};
}

export function Appearance({ctx,design}:{ctx:Context;design:Style}){
  const modal=useRef<HTMLDialogElement>(null);
  const [draft,setDraft]=useState(design);
  return <>
    <button className="soft designButton" onClick={()=>{setDraft(design);modal.current?.showModal()}}><i aria-hidden/>Diseño</button>
    <dialog className="appearance" ref={modal} aria-label="Diseño del negocio">
      <button className="close" aria-label="Cerrar diseño" onClick={()=>modal.current?.close()}>×</button>
      <h2>{ctx.business.brand}</h2>
      <p>Elige cómo se ven el panel y la vista del cliente.</p>
      <div className="samples" style={{color:accents[colors.indexOf(draft.color)]}}>
        {layouts.map((layout,i)=><button key={layout} aria-pressed={draft.layout===layout} onClick={()=>setDraft({...draft,layout})}>
          <span aria-hidden className={"sample s"+i}><i/><i/><i/><i/></span>
          <b>{layout}</b><small>{treatments[i]}</small>
        </button>)}
      </div>
      <strong>Color · {draft.color}</strong>
      <div className="swatches">{colors.map((color,i)=><button key={color} aria-label={color} title={color} aria-pressed={draft.color===color} style={{background:accents[i]}} onClick={()=>setDraft({...draft,color})}>{draft.color===color?"✓":""}</button>)}</div>
      <div className="between">
        <button className="soft" onClick={()=>setDraft(look(ctx.business.id))}>Restablecer</button>
        <button disabled={ctx.busy} onClick={async()=>{if(await ctx.save({action:"style",style:draft},"Diseño guardado."))modal.current?.close()}}>Aplicar diseño</button>
      </div>
    </dialog>
  </>;
}
