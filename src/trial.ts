export const businesses = [
  { id: "gimnasio", title: "Gimnasio", brand: "Fit Tuchín", description: "Membresías, entradas y tienda", category: "Servicios",
    items: [["Pase diario", 15000], ["Mensual", 95000], ["Trimestral", 250000]] },
  { id: "barberia", title: "Barbería", brand: "Barbería Zenubit", description: "Agenda, servicios y reservas", category: "Servicios",
    items: [["Corte clásico", 35000], ["Perfilado de barba", 25000], ["Corte y barba", 55000]] },
  { id: "panaderia", title: "Panadería", brand: "Panes Zenubit", description: "Ventas, inventario y producción", category: "Gastronomía",
    items: [["Croissant de mantequilla", 6500], ["Pan de masa madre", 18000], ["Rollo de canela", 7500], ["Baguette", 9000], ["Pan de chocolate", 8000], ["Café filtrado", 5500], ["Coca-Cola 400 ml", 4000], ["Yogur de fresa", 4500], ["Bon Yurt", 6500], ["Pan de queso", 2500]] },
  { id: "comida-rapida", title: "Comida rápida", brand: "Comida Rápida Zenubit", description: "Menú, comandas y cocina", category: "Gastronomía",
    items: [["Smash clásica", 22000], ["Doble cheddar", 29000], ["Pollo crispy", 23000], ["Papas rústicas", 9500], ["Aros de cebolla", 11500], ["Limonada", 6500], ["Coca-Cola 400 ml", 4500]] },
  { id: "ropa", title: "Tienda de ropa", brand: "Ropa Zenubit", description: "Prendas, ventas e inventario por talla", category: "Comercio",
    items: [["Camiseta · S", 45000], ["Camiseta · M", 45000], ["Camiseta · L", 45000], ["Jean · 30", 98000], ["Jean · 32", 98000], ["Jean · 34", 98000], ["Vestido · S", 89000], ["Vestido · M", 89000], ["Chaqueta · L", 139000]] },
  { id: "discoteca", title: "Discoteca", brand: "Discoteca Zenubit", description: "Inventario de bebidas, rondas y caja del bar", category: "Servicios",
    items: [["General", 25000], ["Preferencial", 45000], ["VIP", 70000]] },
] as const;

export type Business = typeof businesses[number];

export type Entry = {
  account?: string;
  gymVisit?: boolean;
  ticketLine?: string;
  table?: string;
  checkedIn?: string;
  reference?: string;
  customer: string;
  detail: string;
  price: number;
  status: string;
  date: string;
  slot?: string;
  barber?: string;
  visits?: number;
  lastVisit?: string;
  cart?: number[];
  created?: number;
  finished?: number;
  email?: string;
  phone?: string;
  notified?: boolean;
  note?: string;
  member?: string;
  id?: string;
  paidOn?: string;
  receipts?: Payment[];
  attendance?: string[];
  renewals?: {detail:string; price:number; paidOn:string}[];
  eventDay?: string;
};
export type Payment = { date:string; amount:number };
export type Product = { unavailableOn?:string; description?:string; hidden?:boolean; label: string; price: number; category: string; minimum: number; baked: boolean };
type Movement = { index: number; count: number; kind: "Entrada" | "Producción" | "Horneado" | "Merma" | "Pérdida de tanda"; date: string; reason?: string; batch?: number };
export const ingredients = ["Harina", "Agua", "Mantequilla", "Azúcar", "Sal", "Levadura", "Queso", "Chocolate", "Canela", "Masa madre"];
export const phases = ["Amasado","Fermentación","Horno","Enfriado"] as const;
type Batch = { id:number; index:number; count:number; phase:number; start:number; used?:number[]; good?:number; end?:number };
type Bakery = { grams:number[]; recipes:number[][]; batches:Batch[]; deliveries:{index:number; grams:number; date:string}[] };

function bakerySetup(data: Trial): Bakery {
  const recipes = [
    [50,25,22,5,1,1], [320,210,0,0,6,0,0,0,0,65], [60,30,14,12,1,1,0,0,2],
    [180,120,0,0,4,2], [50,25,18,6,1,1,0,16], [],[],[],[], [35,14,5,0,1,1,26]
  ];
  // Antes se acumulaba el pendiente por producto, sin identificar tandas.
  const batches = inventory(data).filter(i=>i.pending>0).map((i,n)=>({
    id:n+1,index:i.index,count:i.pending,phase:2,start:0
  }));
  return {grams:[25000,20000,6500,4200,1200,400,3000,1800,350,3000], recipes, batches, deliveries:[]};
}

export function bakePlan(data:Trial) {
  const recent = orders(data).filter(s=>s.date>=day(-7) && s.date<day());
  return inventory(data).filter(i=>i.baked && !i.hidden).map(i=>{
    const average = Math.ceil(recent.reduce((n,s)=>n+(s.cart?.[i.index]??0),0)/7);
    return {...i,average,suggested:Math.max(0,i.minimum+average-i.available-i.pending)};
  }).sort((a,b)=>b.suggested-a.suggested);
}
// La comida se vende por disponibilidad del día. El límite es por pedido.
export const orderLimit = 99;
export function onMenu(product:Product, date=day()) {
  return !product.hidden && product.unavailableOn!==date;
}
export function menuPhone(value:unknown) {
  const digits=String(value??"").replace(/[ +()-]/g,"");
  if (!digits) return undefined;
  if (/^3\d{9}$/.test(digits)) return "57"+digits;
  if (!/^[1-9]\d{7,14}$/.test(digits)) throw Error("Revisa el número de WhatsApp e incluye el indicativo del país.");
  return digits;
}
export function menuView(data:Trial) {
  const food=data.business==="comida-rapida";
  const today=day();
  return {
    business:data.business, phone:data.menuPhone, point:data.menuPoint, ...(data.style?{style:data.style}:{}),
    items:inventory(data).filter(i=>food?onMenu(i,today):!i.hidden).map(({index,label,category,description,price,available})=>
      ({index,label,category,description,price,available:food ? null : Math.min(orderLimit,Math.max(0,available))}))
  };
}
export type Menu = ReturnType<typeof menuView>;
export type Trial = {
  business: Business["id"];
  name: string;
  bakery?: Bakery;
  closings?: Closing[];
  menuKey?: string;
  menuPhone?: string;
  menuPoint?: string;
  dailyMenu?: boolean;
  cover?: boolean;
  style?: Style;
  requests?: ShopRequest[];
  records: Record<string, Entry[]>;
  products: Product[];
  moves: Movement[];
  sales: Entry[];
  expenses: (Payment & {detail:string; category:string})[];
};
export const barbers=["Fernando Mendoza","Luis Torres","Andrés Silva"] as const;
export function freeSlots(rows:Entry[],date:string,barber:string){
  const today=day();
  const now=colombiaTime();
  return slots.filter(slot=>(date>today || (date===today && slot>now)) && !rows.some(r=>
    r.date===date && (r.barber??barbers[0])===barber && r.slot===slot && r.status!=="Cancelada"
  ));
}
export const slots = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
export function day(offset = 0) {
  return new Date(Date.now() + (offset * 24 - 5) * 3600000).toISOString().slice(0, 10);
}
export function colombiaTime() {
  return new Date(Date.now()-5*3600000).toISOString().slice(11,16);
}
export function clubNight(now=Date.now()) {
  // El turno de taquilla termina a las 6 a. m. de Colombia.
  return new Date(now-11*3600000).toISOString().slice(0,10);
}
export function nightOf(row:Entry) {
  return row.eventDay ?? row.date;
}
export function nameOf(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.length > 48) throw Error("Escribe un nombre de hasta 48 caracteres.");
  return value.trim();
}

const shops = {
  gimnasio: [["Guantes", 42000], ["Proteína · porción", 8500], ["Agua", 3000], ["Bocadillo", 2000]],
  barberia: [["Gorra negra", 55000], ["Gorra beige", 59000], ["Cera mate", 29000], ["Aceite para barba", 35000]],
  discoteca: [["Agua", 6000], ["Limonada", 12000], ["Gaseosa", 7000], ["Soda de frutos rojos", 15000], ["Cerveza nacional", 8000]],
} as const;
export function hasShop(id: Business["id"]) {
  return id === "gimnasio" || id === "barberia" || id === "discoteca";
}
function catalog(b: Business): Product[] {
  const items = b.id === "gimnasio" || b.id === "barberia" || b.id === "discoteca" ? shops[b.id] : b.items;
  return items.map(([label, price], i) => {
    const baked = b.id === "panaderia" && (i < 5 || i === 9);
    let category = "Bebidas";
    if (b.id === "ropa") category = label.split(" · ")[0];
    if (baked) category = "Panadería";
    if (b.id === "panaderia" && [7,8].includes(i)) category = "Lácteos";
    if (b.id === "comida-rapida" && i < 5) category = i < 3 ? "Hamburguesas" : "Acompañamientos";
    if (b.id === "gimnasio") category = i === 0 ? "Accesorios" : "Nutrición";
    if (b.id === "barberia") category = i < 2 ? "Gorras" : "Cuidado";
    const descriptions = [
      "Carne a la plancha, cheddar y salsa de la casa", "Doble carne, cheddar y cebolla caramelizada",
      "Pollo crujiente, lechuga y mayonesa de ajo", "Papas con piel, romero y sal", "Cebolla crujiente y salsa BBQ", "Limón natural, hielo y hierbabuena", "Gaseosa fría · botella personal"
    ];
    const description = b.id === "comida-rapida" ? descriptions[i] : b.id==="panaderia" ? [
      "Hojaldre de mantequilla, dorado y crujiente", "Corteza rústica y miga de fermentación lenta", "Espiral suave de canela y azúcar",
      "Barra de corteza fina", "Hojaldre relleno de chocolate", "Café colombiano recién preparado", "Gaseosa fría", "Yogur con fresa", "Yogur con cereal", "Pan suave de queso"
    ][i] : "";
    return { label, price, category, baked, minimum:b.id==="comida-rapida"?0:5, description };
  });
}

// Los perfiles anteriores tenían 24 unidades iniciales por referencia.
export function upgrade(data: Trial, business: Business) {
  data.products ??= catalog(business);
  if(business.id==="discoteca") data.cover=false;
  data.sales ??= [];
  data.expenses ??= [];
  if (business.id === "gimnasio") {
    data.records.gimnasio.forEach((row,i) => { row.id ??= "legacy-" + i; });
  }
  data.moves ??= data.products.map((_, index) => ({index, count: 24, kind: "Entrada", date: day()}));
  if (business.id==="discoteca" && data.products.length===4 && data.products[3].label==="Soda de frutos rojos") {
    data.products.push(catalog(business)[4]);
    data.moves.push({index:4,count:48,kind:"Entrada",date:day()});
  }
  if (business.id==="comida-rapida" && !data.dailyMenu) {
    // Añadir al final para conservar los índices de los pedidos antiguos.
    const soda=catalog(business).at(-1)!;
    if (data.products.length<60 && !data.products.some(p=>/coca[ -]?cola|gaseosa/i.test(p.label))) data.products.push(soda);
    data.dailyMenu=true;
  }
  orders(data).forEach((sale,i)=>{
    if(business.id==="comida-rapida"&&!sale.table&&/^Mesa [0-9]+$/.test(sale.note??"")){
      sale.table=sale.note!.slice(5);
      sale.note="";
    }
    if (!sale.account && balance(sale)>0) sale.account=sale.member?"member-"+sale.member:"old-"+(orders(data).length-i);
  });
  if (business.id === "panaderia") data.bakery ??= bakerySetup(data);
  return data;
}

export function orders(data: Trial) {
  return hasShop(data.business) ? data.sales : data.records[data.business];
}

export function inventory(data: Trial) {
  const result = data.products.map((product, index) => ({
    ...product, index, received: 0, available: 0, pending: 0, sold: 0, waste: 0
  }));
  const counted=data.business!=="comida-rapida";
  if (counted) for (const move of data.moves) {
    const item = result[move.index];
    if (move.kind === "Producción") item.pending += move.count;
    else if (move.kind === "Merma") { item.waste += move.count; item.available -= move.count; }
    else if (move.kind === "Pérdida de tanda") { item.waste += move.count; item.pending -= move.count; }
    else {
      if (move.kind === "Horneado") item.pending -= move.count;
      item.received += move.count;
      item.available += move.count;
    }
  }
  for (const row of orders(data)) {
    row.cart?.forEach((count, i) => {
      result[i].sold += count;
      if (counted) result[i].available -= count;
    });
  }
  return result;
}

export function payments(sale:Entry): Payment[] {
  if (sale.receipts) return sale.receipts;
  return sale.status === "Por cobrar" ? [] : [{date:sale.date,amount:sale.price}];
}
export function balance(sale:Entry) {
  return sale.price - payments(sale).reduce((n,p) => n+p.amount,0);
}

export function servicePayments(data:Trial) {
  if (!hasShop(data.business)) return [];
  const rows=data.records[data.business];
  return [...rows,...rows.flatMap(r=>(r.renewals??[]).map(p=>({...r,...p})))].filter(r=>r.paidOn);
}
export function dayBook(data:Trial,date=day()){
  const products=orders(data).flatMap(r=>payments(r).filter(p=>p.date===date).map(p=>({
    detail:r.customer+" · "+r.detail, amount:p.amount
  })));
  const services=servicePayments(data).filter(r=>r.paidOn===date).map(r=>({
    detail:r.customer+" · "+r.detail,amount:r.price
  }));
  const expenses=data.expenses.filter(e=>e.date===date);
  const income=[...services,...products];
  const total=(list:{amount:number}[])=>list.reduce((n,r)=>n+r.amount,0);
  const summary={date,income:total(income),spent:total(expenses),payments:income.length,expenses:expenses.length};
  return {summary,income,expenses};
}
export type Closing=ReturnType<typeof dayBook>["summary"] & {
  opening:number; counted:number; expected:number; difference:number; note:string; saved:number;
};

export function seed(name: string, customers: string[], b: Business): Trial {
  const names = [...customers, "Valentina Ríos", "Andrés López", "Daniela Mora", "Luis Peña", "Juliana Sol", "Juan Vera"];
  const data: Trial = {name, business:b.id, records:{[b.id]:[]}, products:catalog(b), moves:[], sales:[], expenses:[]};
  if(b.id==="discoteca") data.cover=false;
  const rows = data.records[b.id];
  if (hasShop(b.id) && b.id!=="discoteca") {
    names.forEach((customer, i) => {
      change(data, b, {action:"add", customer, item:i % 3, barber:barbers[i%3], slot:slots[i % 4], date:day(1 + Math.floor(i / 4))});
      if (b.id === "gimnasio") {
        rows[0].attendance = Array.from({length:i%5},(_,j) => day(-j));
        rows[0].visits = i%5;
        const offset = i===3 ? -1 : i%3 === 0 ? 0 : i===1 ? -26 : -i;
        rows[0].paidOn = day(offset);
        rows[0].date = day(offset + [0,29,89][i%3]);
      }
    });
  }
  if (b.id === "barberia") {
    for (let i=0; i<35; i++) {
      const [detail,price] = b.items[(i%5)%3];
      const date = day(-Math.floor(i*0.84));
      rows.push({customer:names[i%names.length], barber:barbers[i%3], detail,price,date,slot:slots[i%slots.length],status:"Finalizada",paidOn:date});
    }
  }
  const costs = {
    gimnasio:["Mantenimiento","Limpieza"], barberia:["Cuchillas y productos","Arriendo de silla"],
    panaderia:["Harina y levadura","Empaques"], "comida-rapida":["Ingredientes","Domicilios"],
    ropa:["Transporte","Bolsas"],discoteca:["Sonido","Personal"]
  }[b.id];
  data.expenses = [0,3,6,12,18,26].map((offset,i) => ({
    date:day(-offset),category:i%2 ? "Operación" : "Insumos",detail:costs[i%2],amount:18500+8500*i
  }));
  if (b.id==="comida-rapida") data.dailyMenu=true;
  else data.products.forEach((_, index) => {
    data.moves.push({index, kind:"Entrada", date:day(-29), count:300});

  });
  for (let i = 0; i < 65; i++) {
    const cart = data.products.map((_, j) => (i + j * 2) % 5 === 0 ? 1 + (i + j) % 3 : 0);
    cart[i % cart.length] += 1;
    const customer = names[i % names.length];
    change(data, b, {action:"sale", cart, customer, table: b.id === "comida-rapida" ? String(1 + i % 6) : ""});
    const sale = orders(data)[0];
    sale.created = Date.now() - (Math.floor((64 - i) / 3) * 1440 + (64 - i) % 3 * 8 + 2 + (i<44 ? (44-i)*240 : 0)) * 60000;
    sale.date = new Date(sale.created - 18000000).toISOString().slice(0,10);
    if (b.id!=="barberia" && (i === 60 || i === 62)) {
      sale.receipts = i === 60 ? [] : [{date:sale.date,amount:Math.floor(sale.price/2)}];
      if (b.id === "gimnasio") {
        sale.member = rows[i%rows.length].id;
        sale.customer = rows[i%rows.length].customer;
        sale.status = "Por cobrar";
      }
    }
    if (b.id === "comida-rapida" && i < 64) {
      sale.status = i < 62 ? "Entregado" : i === 62 ? "Listo" : "En preparación";
      if (i < 62) sale.finished = sale.created + (6 + i%10)*60000;
    }
    if (b.id === "panaderia" && i < 63) sale.status = "Entregado";
  }
  if (b.id!=="comida-rapida") inventory(data).forEach(({index,sold}) => {
    data.moves[indexOfReceipt(data,index)].count = sold + (index === 1 ? 2 : index === 3 ? 4 : 12 + index * 2);
  });
  if (b.id==="panaderia") {
    data.bakery = bakerySetup(data);
    for (const index of [0,1]) {
      change(data,b,{action:"batch",index,count:index===0?12:18});
      const lot=data.bakery.batches[index];
      lot.phase=index===0?2:1;
      lot.start-=(index===0?55:25)*60000;
    }
  }
  return upgrade(data,b);
}
function indexOfReceipt(data: Trial, index: number) {
  return data.moves.findIndex(m => m.index === index && m.kind === "Entrada");
}

export function change(data: Trial, b: Business, input: Record<string, unknown>) {
  const rows = data.records[b.id];
  const invalid = Error("Revisa los datos de la operación.");
  const index = Number(input.index);
  if (data.business !== b.id) throw invalid;
  if (input.action==="style") {
    if (!isStyle(input.style)) throw invalid;
    const {layout,color}=input.style;
    data.style={layout,color};
    return;
  }
  if (b.id==="discoteca" && ["cover","add","advance"].includes(String(input.action))) throw invalid;
  if (input.action==="openGymAccount" && b.id==="gimnasio") {
    const member=input.member ? rows.find(row=>row.id===input.member) : undefined;
    if (input.member && !member) throw invalid;
    const customer=member?.customer??nameOf(input.customer);
    const matches=(row:{member?:string;customer:string})=>member ? row.member===member.id :
      !row.member && row.customer.toLocaleLowerCase()===customer.toLocaleLowerCase();
    const active=openAccounts(data).find(matches);
    const visit=input.visit===true;
    const alreadyVisited=orders(data).some(row=>row.gymVisit && row.date===day() && matches(row)) || !!member?.attendance?.includes(day());
    const newVisit=visit&&!alreadyVisited;
    if (active && !newVisit) return;
    if (orders(data).length>=200) throw Error("Se alcanzó el límite de operaciones de la demo.");
    const included=member && member.date>=day();
    const price=newVisit && !included ? b.items[0][1] : 0;
    const detail=newVisit ? (included?"Ingreso incluido en membresía":"Pase diario") : "Compra de productos";
    orders(data).unshift({account:active?.id??crypto.randomUUID(),customer,member:member?.id,gymVisit:newVisit,
      status:"Abierta",date:day(),created:Date.now(),price,detail,receipts:[]});
    if (newVisit && member) {
      (member.attendance??=[]).push(day());
      member.visits=(member.visits??0)+1;
      member.lastVisit=new Date().toISOString();
    }
    return;
  }
  if(input.action==="removeGymLine" && b.id==="gimnasio"){
    const line=data.sales.findIndex(r=>r.ticketLine && r.ticketLine===input.line && r.account===input.account);
    if(line<0 || balance(data.sales[line])!==data.sales[line].price || !openAccounts(data).some(a=>a.id===input.account)) throw invalid;
    data.sales.splice(line,1);
    return;
  }
  if(input.action==="payAccount"){
    const account=openAccounts(data).find(a=>a.id===input.account);
    let amount=Number(input.amount);
    if(!account || !Number.isSafeInteger(amount) || amount<0 || (amount===0 && (account.due>0 || b.id!=="gimnasio")) || amount>account.due) throw Error("Revisa el saldo de la cuenta.");
    if(amount===account.due) for(const row of account.sales) if(row.status==="Abierta")row.status="Pagada";
    for(const sale of account.sales.slice().reverse()){
      const due=balance(sale);
      if(!due || !amount) continue;
      const paid=Math.min(due,amount);
      sale.receipts=[...payments(sale),{date:day(),amount:paid}];
      if (sale.status==="Por cobrar" && paid===due) sale.status="Pagada";
      amount-=paid;
    }
    return;
  }
  if(input.action==="resolveRequest"){
    const request=data.requests?.find(r=>r.number===input.number);
    if(!request || request.status!=="Por confirmar") throw Error("Este pedido ya se procesó.");
    if(input.result==="cancel"){request.status="Descartado";return}
    if(input.result!=="sale" && input.result!=="credit") throw invalid;
    const cart=requestCart(data,request.lines);
    change(data,b,{action:"sale",customer:request.customer,cart,credit:input.result==="credit",note:request.delivery});
    const sale=orders(data)[0];
    sale.reference=request.number;
    sale.note=[request.delivery,request.address,request.note].filter(Boolean).join(" · ");
    request.status="Confirmado";
    return;
  }
  if (input.action==="closeDay") {
    const date=day();
    const opening=Number(input.opening);
    const counted=Number(input.counted);
    const note=String(input.note??"").trim();
    if (input.date!==date || note.length>160 || (data.closings?.length??0)>=50 ||
        [input.opening,input.counted].some(value=>!["string","number"].includes(typeof value)||!/^\d{1,12}$/.test(String(value)))) throw invalid;
    const summary=dayBook(data,date).summary;
    const expected=opening+summary.income-summary.spent;
    const previous=data.closings?.[0];
    if (previous?.date===date && previous.payments===summary.payments && previous.expenses===summary.expenses &&
        previous.expected===expected && previous.counted===counted && previous.opening===opening && previous.note===note)
      throw Error("Este cierre ya está guardado.");
    (data.closings??=[]).unshift({...summary,opening,counted,expected,difference:counted-expected,note,saved:Date.now()});
    return;
  }
  const food = b.id==="comida-rapida";
  if (input.action==="availability") {
    if (!food || typeof input.enabled!=="boolean" || input.date!==day()) throw invalid;
    if (input.all===true && input.enabled) {
      for (const product of data.products) if (!product.hidden) delete product.unavailableOn;
      return;
    }
    const product=data.products[index];
    if (!Number.isInteger(input.index) || !product || product.hidden) throw invalid;
    if (input.enabled) delete product.unavailableOn;
    else product.unavailableOn=input.date;
    return;
  }
  const bakery = data.bakery;
  if (b.id==="panaderia" && bakery) {
    if (input.action==="supply") {
      const grams=Number(input.grams);
      if (!ingredients[index] || !Number.isInteger(grams) || grams<1 || grams>100000 || bakery.deliveries.length>=250) throw invalid;
      bakery.grams[index]+=grams;
      bakery.deliveries.push({index,grams,date:day()});
      return;
    }
    if (input.action==="recipe") {
      const recipe=input.recipe;
      if (!data.products[index]?.baked || !Array.isArray(recipe) || recipe.length!==ingredients.length ||
        recipe.some(n=>!Number.isInteger(n)||n<0||n>5000) || !recipe.some(Boolean)) throw Error("Indica los gramos por unidad de al menos un ingrediente.");
      bakery.recipes[index]=recipe;
      return;
    }
    if (input.action==="batch") {
      const count=Number(input.count);
      const product=data.products[index];
      if (!product?.baked || product.hidden || !Number.isInteger(count) || count<1 || count>9999 || bakery.batches.length>=150 || data.moves.length>=500) throw invalid;
      const recipe=bakery.recipes[index];
      if (!recipe?.some(Boolean)) throw Error("Guarda primero la receta del producto.");
      const used=ingredients.map((_,i)=>(recipe[i]||0)*count);
      const missing=used.findIndex((g,i)=>g>bakery.grams[i]);
      if (missing>=0) throw Error("Faltan "+(used[missing]-bakery.grams[missing])+" g de "+ingredients[missing].toLowerCase()+".");
      bakery.grams=bakery.grams.map((g,i)=>g-used[i]);
      const id=bakery.batches.length+1;
      bakery.batches.push({id,index,count,phase:0,start:Date.now(),used});
      data.moves.push({index,count,kind:"Producción",batch:id,date:day()});
      return;
    }
    if (input.action==="stage" || input.action==="finishBatch") {
      const lot=bakery.batches.find(t=>t.id===input.id);
      if (!lot || lot.end || lot.phase!==input.phase) throw invalid;
      if (input.action==="stage" && lot.phase<phases.length-1) { lot.phase++; return; }
      const good=Number(input.good);
      if ((typeof input.good!=="number" && typeof input.good!=="string") || String(input.good).trim()==="" || !Number.isInteger(good) || good<0 || good>lot.count) throw invalid;
      const info={index:lot.index,batch:lot.id,date:day()};
      if (good) data.moves.push({...info,kind:"Horneado",count:good});
      if (good<lot.count) data.moves.push({...info,kind:"Pérdida de tanda",count:lot.count-good});
      lot.phase=phases.length-1;
      lot.good=good;
      lot.end=Date.now();
      return;
    }
  }
  if (input.action === "expense") {
    const amount = Number(input.amount);
    const date = String(input.date);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000000 || data.expenses.length >= 250 ||
        !Array.from({length:31},(_,i) => day(-i)).includes(date)) throw invalid;
    data.expenses.unshift({date,amount,category:nameOf(input.category),detail:nameOf(input.detail)});
    return;
  }
  if (input.action === "payment" || input.action === "settle") {
    const sale = orders(data)[index];
    if (!sale) throw invalid;
    const due = balance(sale);
    const amount = input.action === "settle" ? due : Number(input.amount);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > due) throw Error("El abono debe estar entre $1 y el saldo pendiente.");
    sale.receipts = [...payments(sale),{date:day(),amount}];
    if (sale.status === "Por cobrar" && amount === due) sale.status = "Pagada";
    return;
  }
  if (input.action === "product" || input.action === "edit") {
    const label = b.id==="ropa" && input.size ? nameOf(nameOf(input.label)+" · "+nameOf(input.size)) : nameOf(input.label);
    const price = Number(input.price);
    const minimum = food ? 0 : Number(input.minimum);
    if (!Number.isInteger(price) || price < 1 || price > 10000000 || !Number.isInteger(minimum) || minimum < 0 || minimum > 9999) throw invalid;
    const editing = input.action === "edit";
    if (editing && !data.products[index]) throw invalid;
    if ((!editing && data.products.length >= 60) || data.products.some((p,i) => (!editing || i !== index) && p.label.toLowerCase() === label.toLowerCase())) throw Error("Producto repetido o catálogo lleno.");
    const description = String(input.description ?? "").trim();
    if (description.length > 120) throw invalid;
    const product = {label, price, minimum, description, hidden:input.hidden === "on",
      unavailableOn:food && editing ? data.products[index].unavailableOn : undefined,
      category:nameOf(input.category), baked:editing ? data.products[index].baked : b.id === "panaderia" && input.baked === "on"};
    if (editing) data.products[index] = product;
    else data.products.push(product);
    return;
  }
  if (input.action === "move") {
    if (food) throw Error("Gestiona los productos en Disponibilidad.");
    const count = Number(input.count);
    const kind = input.kind;
    const product = inventory(data)[index];
    if (!product || !Number.isInteger(count) || count < 1 || count > 9999 || data.moves.length >= 500) throw invalid;
    if (kind !== "Entrada" && kind !== "Merma") throw invalid;
    if (kind === "Merma" && count > product.available) throw Error("La baja supera las existencias.");
    data.moves.push({index,count,kind,date:day(),reason:kind==="Merma" ? nameOf(input.reason) : undefined});
    return;
  }

  if (input.action==="renew" && b.id==="gimnasio") {
    const row=rows[index];
    const item=Number(input.item);
    if (!row || !b.items[item] || !row.paidOn || (row.renewals?.length??0)>=30) throw invalid;
    const base=row.date>=day()?row.date:day(-1);
    const [detail,price]=b.items[item];
    (row.renewals??=[]).push({detail:row.detail,price:row.price,paidOn:row.paidOn});
    row.date=new Date(Date.parse(base)+[1,30,90][item]*86400000).toISOString().slice(0,10);
    row.paidOn=day();
    row.detail=detail;
    row.price=price;
    return;
  }
  if (input.action === "advance" || input.action === "cancel" || input.action === "absent") {
    const row = rows[index];
    if (!row) throw invalid;
    if (b.id==="discoteca" && nightOf(row)!==clubNight()) throw Error("Esta entrada es de otra fecha.");
    if (input.action !== "advance") {
      if (b.id !== "barberia" || row.status !== "Reservada") throw invalid;
      if (input.action==="absent" && row.date+(row.slot??"")>day()+colombiaTime()) throw invalid;
      row.status = input.action==="absent" ? "No asistió" : "Cancelada";
    } else if (b.id === "gimnasio") {
      if (row.date < day()) throw Error("La membresía venció.");
      row.visits = (row.visits ?? 0) + 1;
      row.lastVisit = new Date().toISOString();
      (row.attendance ??= []).push(day());
    } else {
      const transitions: Record<string,string> = {
        "En lista":"Ingresó", Reservada:"En silla", "En silla":"Finalizada",
        "En cocina":"En preparación", "En preparación":"Listo", Listo:"Entregado", Pendiente:"Entregado"
      };
      if (!transitions[row.status]) throw invalid;
      row.status = transitions[row.status];
      if (row.status === "Ingresó") row.checkedIn=day();
      if (row.status === "Finalizada") row.paidOn = day();
      if (row.status === "Entregado") row.finished = Date.now();
    }
    return;
  }
  if (input.action === "add" && hasShop(b.id)) {
    const customer = nameOf(input.customer);
    const item = Number(input.item);
    if (!b.items[item] || rows.length >= 150) throw invalid;
    const [detail,price] = b.items[item];
    const entry = {customer, detail, price, paidOn:b.id === "barberia" ? undefined : day(), id:crypto.getRandomValues(new Uint32Array(4)).join("-")};

    if (b.id === "gimnasio") rows.unshift({...entry, status:"Activo", date:day([0,29,89][item]), visits:0});
    if (b.id === "barberia") {
      const { date, slot } = input;
      const barber=barbers.find(name=>name===(input.barber??barbers[0]));
      if (!barber) throw invalid;
      if (typeof date !== "string" || !Array.from({length:31}, (_,i) => day(i)).includes(date) || (date===day() && String(slot)<=colombiaTime())
        || typeof slot !== "string" || !slots.includes(slot)) throw invalid;
      if (!freeSlots(rows,date,barber).includes(slot)) throw Error("La hora ya está reservada.");
      const email = input.email ? String(input.email).trim() : "";
      if (email && (email.length > 150 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email))) throw Error("Revisa el correo.");
      rows.unshift({...entry, date, slot, barber, email, phone:input.phone ? nameOf(input.phone) : "", status:"Reservada"});
    }
    return;
  }
  if (input.action !== "sale" && !(input.action === "add" && !hasShop(b.id))) throw invalid;
  const cart = input.cart;
  if (!Array.isArray(cart) || cart.length !== data.products.length || orders(data).length >= 200) throw invalid;
  let price = 0;
  const lines: string[] = [];
  for (const product of inventory(data)) {
    const count = cart[product.index];
    if (!Number.isInteger(count) || count < 0) throw invalid;
    if (food) {
      if (count>orderLimit) throw Error("El máximo por pedido es de "+orderLimit+" por producto.");
      if (count && !onMenu(product)) throw Error(product.label+" ya no está disponible. Revisa tu pedido.");
    } else if (count > product.available || (count && product.hidden)) throw Error("Revisa las existencias de " + product.label);
    if (count) lines.push(count + " × " + product.label);
    price += product.price * count;
  }
  if (!price) throw Error("Selecciona al menos un producto.");
  const accounts=openAccounts(data);
  const chosen=accounts.find(a=>a.id===input.account);
  if (input.account && !chosen) throw Error("La cuenta ya se cerró. Selecciona otra.");
  const memberId=chosen?.member??input.member;
  const member=hasShop(b.id)&&memberId?rows.find(r=>r.id && r.id===memberId):undefined;
  if(memberId&&!member) throw invalid;
  const table=chosen?.table??(food&&input.table?nameOf(input.table).replace(/^mesa\s+/i,"").replace(/^0+(?=\d+$)/,""):undefined);
  const credit=!!input.credit||!!chosen;
  if(b.id==="barberia" && credit)throw Error("Los productos de barbería se cobran al vender.");
  const customer=chosen?.customer??member?.customer??(table&&!input.customer?"Mesa "+table:nameOf(input.customer));
  if(credit && customer.toLowerCase()==="mostrador") throw Error("Escribe el nombre del cliente para abrir una cuenta.");
  const previous=accounts.find(a=>member ? a.member===member.id : table ? a.table?.toLowerCase()===table.toLowerCase() : false);
  if(previous && !chosen && credit) throw Error("Ya hay una cuenta abierta. Selecciónala para sumar el pedido.");
  const account=chosen?.id??(credit?crypto.randomUUID():undefined);
  let status=credit?"Por cobrar":"Pagada";
  if (b.id === "comida-rapida") status = "En cocina";
  if (b.id === "panaderia") status = "Pendiente";
  orders(data).unshift({
    customer, account, table, member:member?.id, ticketLine:b.id==="gimnasio"&&chosen?crypto.randomUUID():undefined, price, cart, status, receipts:credit ? [] : undefined,
    detail:lines.join(", "), date:day(), created:Date.now(), note:input.note ? nameOf(input.note) : ""
  });
}

export const layouts=["Esencial","Tecnológico","Editorial"] as const;
export const colors=["Original","Océano","Bosque","Ciruela","Terracota","Índigo"] as const;
export type Style={layout:typeof layouts[number];color:typeof colors[number]};
export function isStyle(value:unknown):value is Style {
  return !!value && typeof value==="object" && layouts.includes((value as Style).layout) && colors.includes((value as Style).color);
}

export function openAccounts(data:Trial){
  type Account={id:string;customer:string;member?:string;table?:string;sales:Entry[];due:number;total:number};
  const accounts=new Map<string,Account>();
  for(const sale of orders(data)){
    if(!sale.account) continue;
    const id=sale.account;
    const account:Account=accounts.get(id)??{id,customer:sale.customer,member:sale.member,table:sale.table,sales:[],due:0,total:0};
    account.sales.push(sale);
    account.total+=sale.price;
    account.due+=balance(sale);
    accounts.set(id,account);
  }
  return [...accounts.values()].filter(a=>a.due>0 || a.sales.some(r=>r.status==="Abierta"));
}

type RequestLine={index:number;label:string;price:number;qty:number};
export type ShopRequest={
  nonce:string;number:string;customer:string;created:number;lines:RequestLine[];price:number;
  delivery:string;address:string;note:string;status:"Por confirmar"|"Descartado"|"Confirmado";
};
function requestCart(data:Trial,lines:RequestLine[]){
  if(!Array.isArray(lines)||!lines.length||lines.length>data.products.length) throw Error("Revisa el carrito.");
  const stock=inventory(data);
  const cart=stock.map(()=>0);
  for(const line of lines){
    const product=stock[line?.index];
    if(!product||!Number.isInteger(line.index)||cart[line.index]||product.hidden||
        line.label!==product.label||line.price!==product.price||!Number.isInteger(line.qty)||line.qty<1||line.qty>orderLimit||
        (data.business==="comida-rapida"?!onMenu(product):line.qty>product.available))
      throw Error("Cambió la carta, el precio o la disponibilidad. Revisa los productos.");
    cart[line.index]=line.qty;
  }
  return cart;
}
export function recordRequest(data:Trial,input:Record<string,unknown>){
  const nonce=input.nonce;
  if (!["ropa","comida-rapida"].includes(data.business)||typeof nonce!=="string"||!/^[-a-f0-9]{36}$/.test(nonce)) throw Error("Pedido inválido.");
  const existing=data.requests?.find(r=>r.nonce===nonce);
  if(existing){
    if(existing.status!=="Por confirmar")throw Error("El negocio ya procesó este pedido.");
    return existing.number;
  }
  if((data.requests?.length??0)>=100) throw Error("Se alcanzó el límite de pedidos de esta prueba.");
  const cart=requestCart(data,input.lines as RequestLine[]);
  const lines=data.products.flatMap((p,index)=>cart[index]?[{index,label:p.label,price:p.price,qty:cart[index]}]:[]);
  const price=lines.reduce((n,l)=>n+l.price*l.qty,0);
  const delivery=input.delivery==="Domicilio"?"Domicilio":"Para recoger";
  const address=delivery==="Domicilio"?String(input.address??"").trim():"";
  const note=String(input.note??"").trim();
  if ((delivery==="Domicilio"&&!address)||address.length>120||note.length>140) throw Error("Revisa la dirección y las indicaciones.");
  const customer=nameOf(input.customer);
  const number=(data.business==="ropa"?"R":"C")+"-"+String((data.requests?.length??0)+1).padStart(4,"0");
  (data.requests??=[]).unshift({number,nonce,customer,delivery,address,note,price,lines,created:Date.now(),status:"Por confirmar"});
  return number;
}
