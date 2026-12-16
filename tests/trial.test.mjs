import { test } from "node:test";
import assert from "node:assert/strict";
import { barbers, dayBook, freeSlots, menuPhone, onMenu, businesses, change, inventory, menuView, bakePlan, orders, clubNight, seed, upgrade, day, balance, openAccounts, recordRequest } from "../src/trial.ts";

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
  assert.deepEqual(Object.keys(menu).sort(),["business","items","phone","point"]);
  assert.ok(!menu.items.some(i=>i.index===1));
  assert.deepEqual(Object.keys(menu.items[0]).sort(),["available","category","description","index","label","price"]);
});

test("cocina y abonos sin descontar hamburguesas",()=>{
  const {data,act}=example("comida-rapida");
  const cart=data.products.map((_,i)=>Number(i===0));
  const count=inventory(data)[0].available;
  act({action:"sale",cart,customer:"Ana",credit:true});
  const row=orders(data)[0];
  for(const state of ["En preparación","Listo","Entregado"]) {
    act({action:"advance",index:0});
    assert.equal(row.status,state);
  }
  assert.equal(inventory(data)[0].available,count);
  act({action:"payment",index:0,amount:1000});
  assert.equal(balance(row),row.price-1000);
  assert.throws(()=>act({action:"payment",index:0,amount:row.price}));
});

test("control de citas, pases vencidos y reingresos",()=>{
  const salon=example("barberia");
  assert.throws(()=>salon.act({action:"absent",index:0}));
  const {slot,date,barber}=salon.data.records.barberia[0];
  const book={action:"add",item:0,customer:"Ana",slot,date,barber};
  assert.throws(()=>salon.act(book));
  salon.act({action:"cancel",index:0});
  salon.act(book);
  const gym=example("gimnasio");
  gym.data.records.gimnasio[0].date=day(-1);
  assert.throws(()=>gym.act({action:"advance",index:0}));
  const club=example("discoteca");
  assert.throws(()=>club.act({action:"add",item:2,customer:"María"}));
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

test("disponibilidad diaria y productos en pausa permanente",()=>{
  const {data,act,b}=example("comida-rapida");
  assert.equal(data.moves.length,0);
  assert.equal(menuView(data).items.length,data.products.length);
  assert.ok(menuView(data).items.every(i=>i.available===null));
  const cart=data.products.map((_,i)=>i===0?15:0);
  const sale=()=>act({action:"sale",cart,customer:"Sara"});
  sale();sale();
  assert.equal(menuView(data).items.length,data.products.length);
  act({action:"availability",index:0,date:day(),enabled:false});
  assert.throws(sale,/disponible/);
  assert.ok(!menuView(JSON.parse(JSON.stringify(data))).items.some(i=>i.index===0));
  assert.ok(onMenu(data.products[0],day(1)));
  act({action:"edit",index:0,...data.products[0],price:25000});
  assert.equal(onMenu(data.products[0]),false);
  data.products[1].hidden=true;
  act({action:"availability",date:day(),all:true,enabled:true});
  assert.equal(onMenu(data.products[1]),false);
  sale();
  assert.throws(()=>act({action:"move",index:0,count:1,kind:"Entrada"}));
  act({action:"product",label:"Malteada",price:8500,category:"Bebidas"});
  assert.equal(menuView(data).items.at(-1).label,"Malteada");
  assert.equal(upgrade(data,b).products.length,data.products.length);
  assert.throws(()=>example("panaderia").act({action:"availability",index:0,date:day(),enabled:false}));
  assert.equal(menuPhone("300 000 0000"),"573000000000");
  assert.throws(()=>menuPhone("123"));
});

test("misma franja con dos profesionales, sin duplicar hora por barbero",()=>{
  const {data,act}=example("barberia");
  const input={action:"add",item:0,customer:"Ana",date:day(12),slot:"09:00"};
  act({...input,barber:barbers[0]});
  assert.ok(!freeSlots(data.records.barberia,input.date,barbers[0]).includes(input.slot));
  assert.throws(()=>act({...input,barber:barbers[0]}));
  assert.throws(()=>act({...input,barber:"Desconocido"}));
  act({...input,barber:barbers[1]});
  act({action:"cancel",index:0});
  assert.ok(freeSlots(data.records.barberia,input.date,barbers[1]).includes(input.slot));
});

test("cierre de los seis negocios, abono y conservación del corte previo",()=>{
  for (const {id} of businesses) {
    const {data,act}=example(id);
    const {summary}=dayBook(data);
    const expected=100000000+summary.income-summary.spent;
    const close={action:"closeDay",opening:100000000,counted:expected-1000,date:day()};
    assert.throws(()=>act({...close,date:day(-1)}));
    assert.throws(()=>act({...close,counted:""}));
    act(close);
    assert.equal(data.closings[0].difference,-1000);
    assert.throws(()=>act(close));
    const index=orders(data).findIndex(r=>balance(r)>0);
    const delta=id==="barberia"?data.products[0].price:500;
    if(id==="barberia")act({action:"sale",customer:"María",cart:data.products.map((_,i)=>Number(!i))});
    else act({action:"payment",index,amount:delta});
    assert.equal(dayBook(data).summary.income,summary.income+delta);
    act(close);
    assert.equal(data.closings[0].difference,-1000-delta);
    assert.equal(data.closings[1].difference,-1000);
  }
});

test("cada caja suma consumos, aplica abonos en orden y cierra sin duplicar",()=>{
  for (const b of businesses){
    const {data,act}=example(b.id);
    const cart=data.products.map((_,i)=>Number(i===0));
    const price=data.products[0].price;
    const food=b.id==="comida-rapida";
    if(b.id==="barberia"){
      assert.throws(()=>act({action:"sale",cart,customer:"José",credit:true}));
      continue;
    }
    act({action:"sale",cart,customer:"José",credit:true,table:food?"14":""});
    const account=orders(data)[0].account;
    const current=()=>openAccounts(data).find(a=>a.id===account);
    act({action:"sale",cart,account});
    assert.equal(current().due,2*price);
    assert.equal(current().customer,"José");
    if(food){
      assert.equal(orders(data)[0].table,"14");
      assert.throws(()=>act({action:"sale",cart,customer:"Eva",credit:true,table:"14"}));
    }
    act({action:"payAccount",account,amount:price+100});
    assert.equal(current().due,price-100);
    assert.equal(balance(current().sales[1]),0);
    if(food)assert.ok(current().sales.every(r=>r.status==="En cocina"));
    assert.throws(()=>act({action:"payAccount",account,amount:price}));
    act({action:"payAccount",account,amount:price-100});
    assert.equal(current(),undefined);
    assert.throws(()=>act({action:"sale",account,cart}));
  }
});

test("WhatsApp valida los productos, conserva el número y cobra solo al confirmar",()=>{
  for(const id of ["ropa","comida-rapida"]){
    const {data,act}=example(id);
    const {label,price,index}=inventory(data)[0];
    const available=()=>inventory(data)[index].available;
    const before=available();
    const line={index,label,price,qty:2};
    const order={nonce:crypto.randomUUID(),customer:"José",delivery:"Domicilio",address:"Calle 9",lines:[line]};
    assert.throws(()=>recordRequest(data,{...order,lines:[{...line,price:1}]}));
    assert.throws(()=>recordRequest(data,{...order,lines:[line,line]}));
    assert.throws(()=>recordRequest(data,{...order,address:""}));
    const number=recordRequest(data,order);
    assert.equal(recordRequest(data,order),number);
    assert.equal(data.requests.length,1);
    assert.equal(orders(data).length,65);
    assert.equal(available(),before);
    assert.ok(!("requests" in menuView(data)));
    const confirm={action:"resolveRequest",number,result:"sale"};
    act(confirm);
    assert.equal(orders(data)[0].price,2*price);
    assert.equal(orders(data)[0].reference,number);
    assert.throws(()=>act(confirm));
    assert.equal(orders(data).length,66);
    if(id==="ropa")assert.equal(available(),before-2);
    else assert.equal(orders(data)[0].status,"En cocina");
    const next=recordRequest(data,{...order,nonce:crypto.randomUUID()});
    act({...confirm,number:next,result:"cancel"});
    assert.throws(()=>act({...confirm,number:next}));
  }
});

test("la discoteca opera desde el inventario y el bar",()=>{
  const {data,act}=example("discoteca");
  assert.equal(data.records.discoteca.length,0);
  assert.throws(()=>act({action:"cover",cover:true}));
  assert.throws(()=>act({action:"add",customer:"José",item:0}));
  const beer=inventory(data).find(p=>p.label==="Cerveza nacional");
  act({action:"sale",cart:data.products.map((_,i)=>Number(beer.index===i)),customer:"José",credit:true});
  assert.equal(inventory(data)[beer.index].available,beer.available-1);
});

test("punto de venta incluye el ingreso vigente y permite regresar y comprar",()=>{
  const {data,act}=example("gimnasio");
  const member=data.records.gimnasio.find(m=>m.date>=day()&&!m.attendance?.includes(day())&&!openAccounts(data).some(a=>a.member===m.id));
  const open={action:"openGymAccount",member:member.id,visit:true};
  act(open);act(open);
  const ticket=()=>openAccounts(data).find(a=>a.member===member.id);
  assert.equal(ticket().due,0);
  const cart=data.products.map((_,i)=>Number(!i));
  const before=inventory(data)[0].available;
  act({action:"sale",account:ticket().id,cart});
  assert.equal(ticket().due,data.products[0].price);
  act({action:"removeGymLine",account:ticket().id,line:data.sales[0].ticketLine});
  assert.equal(inventory(data)[0].available,before);
  act({action:"payAccount",account:ticket().id,amount:0});
  assert.equal(ticket(),undefined);
  act(open);
  assert.equal(ticket().due,0);
  assert.equal(member.attendance.filter(d=>d===day()).length,1);
  act({action:"openGymAccount",customer:"Visitante nuevo",visit:true});
  assert.equal(openAccounts(data).find(a=>a.customer==="Visitante nuevo").due,15000);
  act({action:"openGymAccount",customer:"Solo agua",visit:false});
  assert.equal(openAccounts(data).find(a=>a.customer==="Solo agua").due,0);
});

test("50 croissants pasan a vitrina de una vez y solo una vez",()=>{
  const {data,act}=example();
  const before=inventory(data)[0].available;
  act({action:"batch",index:0,count:50});
  const {id,phase}=data.bakery.batches.at(-1);
  const finish={action:"finishBatch",id,phase,good:50};
  act(finish);
  assert.equal(inventory(data)[0].available,before+50);
  assert.throws(()=>act(finish));
});

test("el estilo se limita al perfil y llega al menú sin datos internos",()=>{
  const {data,act}=example("ropa");
  const style={layout:"Tecnológico",color:"Bosque"};
  act({action:"style",style});
  assert.deepEqual(menuView(data).style,style);
  assert.throws(()=>act({action:"style",style:{...style,color:"inexistente"}}));
  assert.equal(example("ropa").data.style,undefined);
});
