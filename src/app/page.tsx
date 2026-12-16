"use client";

import PublicMenu from "./menu";
import Panel from "./panel";
import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { businesses, type Trial, type Business } from "@/trial";

const paths = {
  gimnasio: "M6 5v14M3 8v8m15-11v14m3-11v8M6 12h12M1 12h2m18 0h2",
  barberia: "M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 8l13 13M8 16 21 3",
  panaderia: "M5 17c-5 0-4-8 0-10 3-5 11-5 14 0 4 2 5 10 0 10v3H5zM9 6l-1 3m6-3-1 3",
  "comida-rapida": "M3 10a9 7 0 0 1 18 0ZM2 14l4-1 4 2 4-2 4 2 4-1M3 18h18q0 3-3 3H6q-3 0-3-3",
  ropa: "M8 3 2 7l3 5 3-2v11h8V10l3 2 3-5-6-4c-1 4-7 4-8 0Z",
  discoteca: "M9 16V5l12-3v12M9 8l12-3M9 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0",
  arrow: "M5 19 19 5M6 5h13v13",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[name]} /></svg>;
}
type Profile = Trial & { revision: number; expires: string };
function backdrop(id: Business["id"]) {
  if (id === "ropa" || id === "discoteca") return "url(/"+id+".jpg)";
  return "url(/" + id + ".webp)";
}


export default function Home() {
  const [menu,setMenu]=useState("");
  const [dark, setDark] = useState(false);
  const [code, setCode] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [trial, setTrial] = useState<Profile | null>(null);
  const [business, setBusiness] = useState<Business>();
  const [error, setError] = useState("");
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const started = useRef(false);
  const [ready,setReady] = useState(false);
  const loadProfile = useEffectEvent(async () => {
    const token = location.hash.match(/^#acceso=([a-f0-9]{64})$/)?.[1];
    if (token) {
      history.replaceState(null, "", location.pathname);
      await request({action:"login", code:token});
    } else await request();
  });
  const refresh = useEffectEvent(async () => {
    if (busy || document.hidden) return;
    try {
      const response = await fetch("/api/trial");
      if (!response.ok) return;
      const result = await response.json();
      if (!result.trial || result.trial.expires !== trial?.expires) return;
      setTrial(old => old && old.expires === result.trial.expires && result.trial.revision > old.revision ? result.trial : old);
    } catch { /* Reintentar en el siguiente intervalo. */ }
  });
  useEffect(() => {
    if (trial?.business !== "comida-rapida" && trial?.business !== "barberia" && trial?.business !== "ropa") return;
    const poll = setInterval(refresh, 5000);
    window.addEventListener("zen-order",refresh);
    return () => { clearInterval(poll);window.removeEventListener("zen-order",refresh); };
  }, [trial?.business]);

  useEffect(() => {
    const sync = () => {
      setMenu(location.hash.match(/^#carta=([a-f0-9]{32})$/)?.[1]||"");
      const current=businesses.find(b=>b.id===location.hash.slice(1));
      setBusiness(current);
      setDark((localStorage.getItem("zen-mode-"+(current?.id??"home"))??localStorage.theme)==="dark");
      window.scrollTo(0, 0);
      setError("");
    };
    window.addEventListener("hashchange", sync);
    const init = async () => {

      sync();
      if (!started.current) {
        started.current = true;
        await loadProfile();
        setReady(true);
      }
    };
    void init();
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!trial) return;
    const timer = setTimeout(() => setTrial(null), Date.parse(trial.expires) - Date.now());
    return () => clearTimeout(timer);
  }, [trial]);

  async function request(payload?: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/trial", payload ? {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, revision: trial?.revision, expires:trial?.expires, business: business?.id }),
      } : {});
      const result = await response.json();
      if (!response.ok) {
        setError(result.error);
        return false;
      }
      if (result.code) {
        if (dialog.current?.open) setCode(result.code);
        return true;
      }
      if (result.trial && payload && "action" in payload && payload.action === "login") location.hash = result.trial.business;
      setTrial(result.trial);
      setLocal(result.local);
      return true;
    } catch {
      setError("No se pudo contactar con el servidor. Inténtalo de nuevo.");
      return false;
    } finally { setBusy(false); }
  }
  function profile() {
    setError("");
    setCode("");
    dialog.current?.showModal();
  }
  if(menu) return <PublicMenu key={menu} token={menu}/>;
  return <div className={"site"+(dark?" dark":"")+(business?" studio "+business.id:"")}>
    <header><nav>
      <a href="#" className="logo"><Image className="mark" src="/zenubit.webp" alt="" width={36} height={36} unoptimized />Zenubit</a>
      {business && <a href="#" className="back">← Demos</a>}
      <button className="theme" aria-label={dark ? "Modo claro" : "Modo oscuro"} onClick={() => {
        localStorage.setItem("zen-mode-"+(business?.id??"home"),dark?"light":"dark");
        setDark(!dark);
      }}><Icon name={dark ? "sun" : "moon"} /></button>
      <button disabled={busy} onClick={() => profile()}><Icon name="user" />{trial?.name || "Ingresar"}</button>
    </nav></header>
    <main>
      {error && <p role="alert">{error}</p>}
      {!business ? <>
        <section className="intro">
          <div><h1>Elige tu negocio<span>.</span></h1>
            <p>Prueba las ventas, la caja y el día a día de cada negocio.</p></div>
          <div className="filters" hidden={!!trial}>{["Todas", "Servicios", "Gastronomía", "Comercio"].map(label =>
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
              {label === "Todas" && <Icon name="grid" />}{label}
            </button>)}</div>
        </section>
        <section className="gallery">{businesses.filter(b => (trial ? b.id === trial.business : filter === "Todas" || b.category === filter)).map(b =>
          <a className="tile" href={"#" + b.id} key={b.id}>
            <div className="photo" style={{backgroundImage: backdrop(b.id)}} />
            <span className="brand"><Icon name={b.id} />{b.brand}</span>
            <div><h2>{b.title}</h2><p>{b.description}</p></div>
            <span className="arrow"><Icon name="arrow" /></span>
          </a>)}</section>
      </> : <>
        <div className={"workspace " + business.id}>
          <div className="identity"><span className="avatar"><Icon name={business.id}/></span><div><h1>{business.brand}</h1><small>{business.title}</small></div></div>
          {trial?.business === business.id ? <Panel key={business.id} business={business} trial={trial} busy={busy} request={request} /> :
            trial ? <a className="box" href={"#" + trial.business}>Volver a mi negocio</a> :
            ready ? <Preview key={business.id} business={business} /> : <p>Cargando…</p>}
        </div>
      </>}
      <footer><Icon name="clock" />{trial ? "Tu prueba vence el " + new Date(trial.expires).toLocaleString("es-CO",{timeZone:"America/Bogota"}) + " (Colombia)" : "Exploración libre · Tus datos se conservan 48 horas en este navegador."}
        {local && <small>Prueba local en memoria</small>}
        <a className="creator" href="https://zenubit.com/" target="_blank" rel="noopener noreferrer">Creado por <strong>Zenubit</strong></a>
      </footer>
    </main>
    <dialog ref={dialog} onClose={event => {
      setError("");
      setCode("");
      event.currentTarget.querySelectorAll("form").forEach(form => form.reset());
    }}>
      <button className="close" aria-label="Cerrar" onClick={() => dialog.current?.close()}>×</button>
      <h2>{trial?.name || "Acceso de prueba"}</h2>
      {trial ? <>
        <p>{businesses.find(b => b.id === trial.business)?.brand}</p>
        <button disabled={busy} onClick={async () => {
          if (await request({action:"logout"})) { location.hash = ""; dialog.current?.close(); }
        }}>Cerrar sesión</button>
      </> : <form onSubmit={async event => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get("code")).trim().split("#acceso=").pop();
        if (await request({action:"login", code})) { setFilter("Todas"); dialog.current?.close(); }
      }}>
        <label>Enlace o código de Zenubit<input name="code" required autoComplete="off" /></label>
        <button disabled={busy}>Entrar a mi negocio</button>
      </form>}
      <details onToggle={event => { if (!event.currentTarget.open) setCode(""); }}>
        <summary>Administración</summary>
        <form onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          setCode("");
          if (await request({action:"issue", ...Object.fromEntries(new FormData(form))})) form.reset();
        }}>
          <label>Clave de administrador<input type="password" name="secret" required autoComplete="off" /></label>
          <label>Nombre de la cuenta<input name="name" maxLength={48} required /></label>
          <label>Negocio asignado<select name="assigned">{businesses.map(b => <option key={b.id} value={b.id}>{b.brand}</option>)}</select></label>
          <button disabled={busy}>Crear acceso por 48 horas</button>
        </form>
        {code && <label role="status">Enlace privado de acceso por 48 horas<input readOnly value={location.origin + location.pathname + "#acceso=" + code} onFocus={event => event.target.select()} /></label>}
      </details>
      {error && <p role="alert">{error}</p>}
    </dialog>
  </div>;
}


function Preview({business}: {business: Business}) {
  const [data,setData] = useState<Profile | null>(null);
  const [local,setLocal] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const pending = useRef(false);
  const started = useRef(false);

  async function request(input: Record<string,unknown>, silent = false) {
    if (pending.current) return false;
    if (!silent) {
      pending.current = true;
      setBusy(true);
      setError("");
    }
    try {
      const response = await fetch("/api/trial", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...input,preview:true,business:business.id,revision:data?.revision,expires:data?.expires})
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error);
        return false;
      }
      setData(old => silent && old && old.expires === result.trial.expires && old.revision >= result.trial.revision ? old : result.trial);
      setLocal(result.local);
      return true;
    } catch {
      setError("No se pudo conectar. Revisa tu conexión y vuelve a cargar.");
      return false;
    } finally {
      if (!silent) {
        pending.current = false;
        setBusy(false);
      }
    }
  }
  const refresh = useEffectEvent((silent:boolean) => {
    if (!silent || !document.hidden) void request({action:"explore"},silent);
  });
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      refresh(false);
    }
    if (business.id !== "comida-rapida" && business.id !== "barberia" && business.id !== "ropa") return;
    const syncOrder=()=>refresh(true);
    window.addEventListener("zen-order",syncOrder);
    const timer = setInterval(syncOrder, 5000);
    return () => {clearInterval(timer);window.removeEventListener("zen-order",syncOrder)};
  },[business.id]);

  return <>
    <div className="demoNotice">
      {data ? (local ? "Prueba local" : "Demo de 48 h") : "Abriendo tu demo…"}
      <button onClick={async event => {
        const button = event.currentTarget;
        try {
          await navigator.clipboard.writeText(location.href);
          button.textContent = "Enlace copiado";
        } catch { window.prompt("Copia el enlace público", location.href); }
      }}>Compartir demo</button>
    </div>
    {error && <div role="alert">{error}<button disabled={busy} onClick={() => request({action:"explore"})}>Volver a cargar</button></div>}
    {!data && !error && <div className="skeleton" aria-label="Cargando tablero" role="status"/>}
    {data && <Panel key={data.expires} business={business} trial={data} request={request} busy={busy} preview />}
  </>;
}
