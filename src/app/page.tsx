"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { businesses, type Trial, type Business, day, slots, stock, limit } from "@/trial";

const paths = {
  gimnasio: "M6 5v14M3 8v8m15-11v14m3-11v8M6 12h12M1 12h2m18 0h2",
  barberia: "M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 8l13 13M8 16 21 3",
  panaderia: "M5 17c-5 0-4-8 0-10 3-5 11-5 14 0 4 2 5 10 0 10v3H5zM9 6l-1 3m6-3-1 3",
  "comida-rapida": "M3 10a9 7 0 0 1 18 0ZM2 14l4-1 4 2 4-2 4 2 4-1M3 18h18q0 3-3 3H6q-3 0-3-3",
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
const money = (amount: number) => "$" + amount.toLocaleString("es-CO");

export default function Home() {
  const [dark, setDark] = useState(false);
  const [filter, setFilter] = useState("Todas");
  const [trial, setTrial] = useState<Profile | null>(null);
  const [business, setBusiness] = useState<Business>();
  const [error, setError] = useState("");
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const loadProfile = useEffectEvent(() => request());

  useEffect(() => {
    const sync = () => {
      setBusiness(businesses.find(b => b.id === location.hash.slice(1)));
      window.scrollTo(0, 0);
      setError("");
    };
    window.addEventListener("hashchange", sync);
    const init = async () => {
      setDark(localStorage.theme === "dark");
      sync();
      await loadProfile();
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
        body: JSON.stringify({ ...payload, revision: trial?.revision, business: business?.id }),
      } : {});
      const result = await response.json();
      if (!response.ok) {
        setError(result.error);
        return false;
      }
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
    dialog.current?.showModal();
  }
  return <div className={dark ? "site dark" : "site"}>
    <header><nav>
      <a href="#" className="logo"><Image className="mark" src="/zenubit.webp" alt="" width={36} height={36} unoptimized />Zenubit</a>
      <button className="theme" aria-label={dark ? "Modo claro" : "Modo oscuro"} onClick={() => {
        localStorage.theme = dark ? "light" : "dark";
        setDark(!dark);
      }}><Icon name={dark ? "sun" : "moon"} /></button>
      <button disabled={busy} onClick={() => profile()}><Icon name="user" />{trial?.name || "Crear perfil"}</button>
    </nav></header>
    <main>
      {error && <p role="alert">{error}</p>}
      {!business ? <>
        <section className="intro">
          <div><h1>Explora las demos<span>.</span></h1>
            <p>Elige un negocio y prueba su aplicación con datos de ejemplo.</p></div>
          <div className="filters">{["Todas", "Servicios", "Gastronomía"].map(label =>
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
              {label === "Todas" && <Icon name="grid" />}{label}
            </button>)}</div>
        </section>
        <section className="gallery">{businesses.filter(b => filter === "Todas" || b.category === filter).map(b =>
          <a className="tile" href={"#" + b.id} key={b.id}>
            <div className="photo" style={{backgroundImage: "url(/" + b.id + ".webp)"}} />
            <span className="brand"><Icon name={b.id} />{b.brand}</span>
            <div><h2>{b.title}</h2><p>{b.description}</p></div>
            <span className="arrow"><Icon name="arrow" /></span>
          </a>)}</section>
      </> : <>
        <a className="back" href="#">← Todas las demos</a>
        <div className={"workspace " + business.id}>
          <section className="banner" style={{backgroundImage: "linear-gradient(90deg,#090909ed,transparent),url(/" + business.id + ".webp)"}}>
            <span><Icon name={business.id} />{business.title}</span>
            <h1>{business.brand}</h1>
            <p>{business.description}</p>
          </section>
          {trial ? <Panel key={business.id} business={business} trial={trial} busy={busy} request={request} /> :
            <section className="box"><h2>{business.id === "barberia" ? "Reserva con Fernando Mendoza" : "Explora " + business.brand}</h2>
              {business.items.map(([label, price]) => <p className="row" key={label}>{label}<strong>{money(price)}</strong></p>)}
              <button disabled={busy} onClick={() => profile()}>Iniciar prueba</button>
            </section>}
        </div>
      </>}
      <footer><Icon name="clock" />{trial ? "Tu prueba vence el " + new Date(trial.expires).toLocaleString("es-CO",{timeZone:"America/Bogota"}) + " (Colombia)" : "Tu perfil de prueba vence después de 48 horas."}
        {local && <small>Prueba local en memoria</small>}
        <a className="creator" href="https://zenubit.com/" target="_blank" rel="noopener noreferrer">Creado por <strong>Zenubit</strong></a>
      </footer>
    </main>
    <dialog ref={dialog} onClose={() => setError("")}>
      <button className="close" aria-label="Cerrar" onClick={() => dialog.current?.close()}>×</button>
      <h2>{trial?.name || "Crear perfil de prueba"}</h2>
      <p>Un perfil para las cuatro demos en este navegador. Dura 48 horas y admite {limit} registros por negocio, incluidos los ejemplos.</p>
      {trial ? <button disabled={busy} onClick={async () => {
        if (confirm("¿Eliminar tu perfil y todos sus datos en las cuatro demos?") && await request({action:"reset"})) {
          dialog.current?.close();
          location.hash = "";
        }
      }}>Eliminar mi perfil y mis datos</button> :
        <form onSubmit={async event => {
          event.preventDefault();
          const name = new FormData(event.currentTarget).get("name");
          if (await request({action:"start", name})) {
            dialog.current?.close();

          }
        }}>
          <label>Nombre o alias<input name="name" required maxLength={48} placeholder="Ej. Camila" /></label>
          <button disabled={busy}>Crear perfil</button>
        </form>}
      {error && <p role="alert">{error}</p>}
    </dialog>
  </div>;
}

function Panel({ business, trial, busy, request }: {
  business: Business; trial: Profile; busy: boolean; request: (payload: object) => Promise<boolean>;
}) {
  const gym = business.id === "gimnasio";
  const barber = business.id === "barberia";
  const bakery = business.id === "panaderia";
  const rows = trial.records[business.id];
  const empty = business.items.map(() => 0);
  const [cart, setCart] = useState<number[]>(empty);
  const [date, setDate] = useState(day(1));
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const total = cart.reduce((sum, n, i) => sum + n * business.items[i][1], 0);
  const available = slots.filter(time => !rows.some(r => r.slot === time && r.date === date && r.status === "Reservada"));
  const submit = gym ? "Registrar socio" : barber ? "Reservar cita" : bakery ? "Crear pedido" : "Enviar a cocina";
  return <div className="columns">
    <form className="box" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      setMessage("");
      if (await request({ ...Object.fromEntries(new FormData(form)), action: "add", date, cart })) {
        form.reset();
        setCart(empty);
        setSearch("");
        setMessage(gym ? "Socio registrado" : barber ? "Cita reservada" : "Pedido registrado");
      }
    }}>
      <h2>{gym ? "Nuevo socio" : barber ? "Cita con Fernando Mendoza" : bakery ? "Mostrador" : "Nuevo pedido"}</h2>
      <label>{gym ? "Nombre del socio" : "Cliente"}<input name="customer" required maxLength={48} placeholder="Nombre o alias" /></label>
      {gym || barber ? <label>{gym ? "Membresía" : "Servicio · 45 min"}
        <select name="item">{business.items.map(([label, amount], i) => <option key={label} value={i}>{label} · {money(amount)}</option>)}</select>
      </label> : business.items.map(([label, amount], i) => {
        const max = bakery ? stock(rows, i) : 24;
        return <div className="row" key={label}>
          <div>{label}<small>{money(amount)}{bakery && " · " + max + " disponibles"}</small></div>
          <div className="stepper">{[-1,1].map(delta => <button type="button" key={delta}
            aria-label={(delta > 0 ? "Agregar " : "Quitar ") + label}
            disabled={delta > 0 ? cart[i] >= max : !cart[i]}
            onClick={() => setCart(cart.map((n,j) => i === j ? n + delta : n))}>{delta > 0 ? "+" : "−"}</button>)}
            <b>{cart[i]}</b></div>
        </div>;
      })}
      {barber && <>
        <label>Fecha<input type="date" min={day(1)} max={day(30)} value={date} required onChange={e => setDate(e.target.value)} /></label>
        <label>Hora de Colombia<select key={date} name="slot" required>{available.length ? available.map(s => <option key={s}>{s}</option>) : <option value="">Sin horarios disponibles</option>}</select></label>
      </>}
      {!gym && !barber && <strong className="row">Total COP <span>{money(total)}</span></strong>}
      <button disabled={busy || rows.length >= limit || (!gym && !barber && !total)}>{submit}</button>
      {rows.length >= limit && <p>Límite alcanzado. Elimina el perfil para iniciar otra prueba.</p>}
      <span role="status">{message}</span>
    </form>
    <section className="box">
      <h2>{gym ? "Socios" : barber ? "Agenda" : bakery ? "Pedidos" : "Cocina"} · {rows.length}</h2>
      <input aria-label="Buscar por nombre" placeholder="Buscar por nombre" value={search} onChange={e => setSearch(e.target.value)} />
      {rows.map((row, index) => {
        if (!row.customer.toLowerCase().includes(search.toLowerCase())) return null;
        const action = gym ? "Registrar entrada" : ({ Reservada:"Cancelar", Pendiente:"Entregar", "En cocina":"Marcar listo", Listo:"Entregar" } as Record<string,string>)[row.status];
        return <article key={index}>
          <strong>{row.customer}</strong>
          <p>{row.detail} · {money(row.price)}</p>
          <small>{gym ? "Vence " : ""}{row.date} {row.slot} · {gym ? row.visits + " entradas" : row.status}</small>
          {row.lastVisit && <small>Última entrada · {new Date(row.lastVisit).toLocaleString("es-CO",{timeZone:"America/Bogota"})}</small>}
          {action && <button disabled={busy || (gym && row.date < day())} onClick={() => {
            setMessage("");
            void request({action:"advance",index});
          }}>{action}</button>}
        </article>;
      })}
      {!rows.some(row => row.customer.toLowerCase().includes(search.toLowerCase())) && <p>Sin coincidencias.</p>}
    </section>
  </div>;
}
