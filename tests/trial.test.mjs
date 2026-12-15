import { test } from "node:test";
import assert from "node:assert/strict";
import { businesses, change, inventory, menuView, bakePlan, orders, clubNight, seed, upgrade, day, balance } from "../src/trial.ts";

function example(id="panaderia"){
  const b=businesses.find(b=>b.id===id);
  const data=seed("Prueba",["Eva","Édgar","Jorge"],b);
  return {b,data,act:input=>change(data,b,input)};
}

test("las seis demos sobreviven el ciclo JSON de la sesión",()=>{
  for(const b of businesses) {
    const {data}=example(b.id);
    const restored=upgrade(JSON.parse(JSON.stringify(data)),b);
    assert.deepEqual(inventory(restored),inventory(JSON.parse(JSON.stringify(data))));
    assert.equal(orders(restored).length,65);
    assert.ok(inventory(restored).every(i=>i.available>=0));
  }
});

test("tanda, consumo, rendimiento, baja y cierre único",()=>{
  const {data,act}=example();
  const stock=()=>inventory(data)[3];
  const initial=stock().available, grams=data.bakery.grams[0];
  assert.ok(bakePlan(data).find(i=>i.index===3).suggested>0);
  act({action:"batch",index:3,count:6});
  const lot=data.bakery.batches.at(-1);
  assert.equal(data.bakery.grams[0],grams-6*180);
  assert.equal(stock().available,initial);
  assert.equal(stock().pending,6);
  assert.equal(bakePlan(data).find(i=>i.index===3).suggested,0);
  for(const phase of [0,1,2]) act({action:"stage",id:lot.id,phase});
  const close=good=>act({action:"stage",id:lot.id,phase:3,good});
  assert.throws(()=>close(7));
  close(5);
  assert.throws(()=>close(5));
  assert.equal(stock().pending,0);
  assert.equal(stock().available,initial+5);
  assert.equal(stock().waste,1);
  const loss=count=>act({action:"move",kind:"Merma",index:3,count,reason:"Sobrante"});
  assert.throws(()=>loss(initial+6));
  loss(2);
  assert.equal(stock().waste,3);
  assert.equal(stock().available,initial+3);
});

test("recetas y entradas, sin consumos parciales ni producción de bebidas",()=>{
  const {data,act}=example();
  const start=[...data.bakery.grams];
  assert.throws(()=>act({action:"batch",index:6,count:1}));
  assert.throws(()=>act({action:"batch",index:0,count:9999}));
  assert.throws(()=>act({action:"move",index:0,count:1,kind:"Horneado"}));
  assert.deepEqual(data.bakery.grams,start);
  act({action:"supply",index:1,grams:800});
  act({action:"recipe",index:0,recipe:[10,20,0,0,1,0,0,0,0,0]});
  act({action:"batch",index:0,count:10});
  assert.equal(data.bakery.grams[1],start[1]+600);
});

test("sesiones anteriores conservan el pendiente sin volver a descontar insumos",()=>{
  const {b,data}=example();
  delete data.bakery;
  const stock=inventory(data);
  upgrade(data,b);
  upgrade(data,b);
  assert.equal(data.bakery.batches.length,2);
  assert.deepEqual(inventory(data),stock);
});

test("la carta excluye caja, contactos, movimientos, enlaces y productos pausados",()=>{
  const {data}=example("comida-rapida");
  data.menuKey="secreto";
  data.products[1].hidden=true;
  const menu=menuView(data);
  assert.deepEqual(Object.keys(menu).sort(),["business","items","phone"]);
  assert.ok(!menu.items.some(i=>i.index===1));
  assert.deepEqual(Object.keys(menu.items[0]).sort(),["available","category","description","index","label","price"]);
});

test("cocina, abonos y protección de existencias",()=>{
  const {data,act}=example("comida-rapida");
  const cart=data.products.map((_,i)=>Number(i===0));
  const count=inventory(data)[0].available;
  act({action:"sale",cart,customer:"Ana",credit:true});
  const row=orders(data)[0];
  for(const state of ["En preparación","Listo","Entregado"]) {
    act({action:"advance",index:0});
    assert.equal(row.status,state);
  }
  assert.equal(inventory(data)[0].available,count-1);
  act({action:"payment",index:0,amount:1000});
  assert.equal(balance(row),row.price-1000);
  assert.throws(()=>act({action:"payment",index:0,amount:row.price}));
});

test("control de citas, pases vencidos y reingresos",()=>{
  const salon=example("barberia");
  assert.throws(()=>salon.act({action:"absent",index:0}));
  const {slot,date}=salon.data.records.barberia[0];
  const book={action:"add",item:0,customer:"Ana",slot,date};
  assert.throws(()=>salon.act(book));
  salon.act({action:"cancel",index:0});
  salon.act(book);
  const gym=example("gimnasio");
  gym.data.records.gimnasio[0].date=day(-1);
  assert.throws(()=>gym.act({action:"advance",index:0}));
  const club=example("discoteca");
  club.act({action:"add",item:2,customer:"María"});
  club.act({action:"advance",index:0});
  assert.throws(()=>club.act({action:"advance",index:0}));
});

test("renovación conserva socio, visitas, saldo y pagos anteriores",()=>{
  const {act,data}=example("gimnasio");
  const r=data.records.gimnasio[0];
  r.date=day(2);
  const {id,visits,price}=r;
  act({action:"renew",index:0,item:1});
  assert.equal(r.date,day(32));
  assert.equal(r.renewals[0].price,price);
  assert.equal(r.id,id);
  assert.equal(r.visits,visits);
  r.date=day(-12);
  act({action:"renew",index:0,item:0});
  assert.equal(r.date,day());
});

test("la taquilla cambia de turno a las seis en Colombia",()=>{
  assert.equal(clubNight(Date.parse("2026-12-16T05:59:59-05:00")),"2026-12-15");
  assert.equal(clubNight(Date.parse("2026-12-16T06:00:00-05:00")),"2026-12-16");
});

test("una talla nueva tiene stock propio",()=>{
  const {act,data}=example("ropa");
  const product={action:"product",label:"Camiseta",size:"XL",price:35000,minimum:4,category:"Camiseta"};
  act(product);
  assert.equal(data.products.at(-1).label,"Camiseta · XL");
  assert.equal(inventory(data).at(-1).available,0);
  assert.throws(()=>act(product));
});
