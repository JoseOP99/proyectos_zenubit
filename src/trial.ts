export const businesses = [
  { id: "gimnasio", title: "Gimnasio", brand: "Fit Tuchín", description: "Socios, membresías y control de acceso", category: "Servicios",
    items: [["Pase diario", 15000], ["Mensual", 95000], ["Trimestral", 250000]] },
  { id: "barberia", title: "Barbería", brand: "Barbería Zenubit", description: "Agenda, servicios y reservas", category: "Servicios",
    items: [["Corte clásico", 35000], ["Perfilado de barba", 25000], ["Corte y barba", 55000]] },
  { id: "panaderia", title: "Panadería", brand: "Panes Zenubit", description: "Mostrador, pedidos e inventario", category: "Gastronomía",
    items: [["Croissant de mantequilla", 6500], ["Pan de masa madre", 18000], ["Rollo de canela", 7500], ["Baguette", 9000], ["Pan de chocolate", 8000], ["Café filtrado", 5500]] },
  { id: "comida-rapida", title: "Comida rápida", brand: "Comida Rápida Zenubit", description: "Menú, comandas y cocina", category: "Gastronomía",
    items: [["Smash clásica", 22000], ["Doble cheddar", 29000], ["Pollo crispy", 23000], ["Papas rústicas", 9500], ["Aros de cebolla", 11500], ["Limonada", 6500]] },
] as const;

export type Business = typeof businesses[number];
export type Entry = {
  customer: string;
  detail: string;
  price: number;
  status: string;
  date: string;
  slot?: string;
  visits?: number;
  lastVisit?: string;
  cart?: number[];
};
export type Trial = { name: string; records: Record<string, Entry[]> };
export const limit = 50;
export const slots = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
export function day(offset = 0) {
  return new Date(Date.now() + (offset * 24 - 5) * 3600000).toISOString().slice(0, 10);
}
export function stock(records: Entry[], index: number) {
  return records.reduce((n, row) => n - (row.cart?.[index] ?? 0), 24);
}
export function nameOf(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.length > 48) throw Error("Escribe un nombre de hasta 48 caracteres.");
  return value.trim();
}
export function seed(name: string, customers: string[]): Trial {
  const trial: Trial = { name, records: {} };
  for (const business of businesses) {
    trial.records[business.id] = [];
    customers.forEach((customer, i) => {
      change(trial, business, { customer, item: i, slot: slots[i], date: day(1),
        cart: business.items.map((_, j) => Number(j === i)), action: "add" });
    });
  }
  return trial;
}

export function change(trial: Trial, business: Business, input: Record<string, unknown>) {
  const rows = trial.records[business.id];
  const gym = business.id === "gimnasio";
  const barber = business.id === "barberia";
  const bakery = business.id === "panaderia";
  const invalid = Error("Revisa los datos de la operación.");
  if (input.action === "advance") {
    const row = typeof input.index === "number" && rows[input.index];
    if (!row) throw invalid;
    if (gym) {
      if (row.date < day()) throw Error("La membresía venció.");
      row.visits = (row.visits ?? 0) + 1;
      row.lastVisit = new Date().toISOString();
    } else if (row.status === "Reservada") {
      row.status = "Cancelada";
    } else if (row.status === "En cocina") {
      row.status = "Listo";
    } else if (["Listo", "Pendiente"].includes(row.status)) {
      row.status = "Entregado";
    } else throw invalid;
    return;
  }
  if (input.action !== "add") throw invalid;
  if (rows.length >= limit) throw Error("Llegaste al límite de esta demo. Reinicia la prueba para continuar.");
  const customer = nameOf(input.customer);
  if (gym || barber) {
    const item = Number(input.item);
    const product = business.items[item];
    if (!product) throw invalid;
    const [detail, price] = product;
    if (gym) {
      rows.unshift({ customer, detail, price, status: "Activo", date: day([0,29,89][item]), visits: 0 });
    } else {
      const { date, slot } = input;
      if (typeof date !== "string" || !Array.from({length: 30}, (_, i) => day(i + 1)).includes(date)
          || typeof slot !== "string" || !slots.includes(slot)) throw invalid;
      if (rows.some(r => r.date === date && r.slot === slot && r.status === "Reservada"))
        throw Error("La hora ya está reservada. Elige otra.");
      rows.unshift({ customer, detail, price, status: "Reservada", date, slot });
    }
    return;
  }
  const cart = input.cart;
  if (!Array.isArray(cart) || cart.length !== business.items.length) throw invalid;
  let price = 0;
  const lines: string[] = [];
  business.items.forEach(([label, cost], i) => {
    const count = cart[i];
    if (!Number.isInteger(count) || count < 0 || count > 24) throw invalid;
    if (bakery && count > stock(rows, i)) throw Error("Cantidad superior al inventario.");
    if (count) lines.push(count + " × " + label);
    price += cost * count;
  });
  if (!price) throw Error("Agrega productos al pedido.");
  rows.unshift({ customer, detail: lines.join(", "), price, date: day(), cart, status: bakery ? "Pendiente" : "En cocina" });
}
