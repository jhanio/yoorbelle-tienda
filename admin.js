const sb=supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],S=n=>"S/ "+(+n||0).toFixed(2);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let cats=[],prods=[],banners=[],set={},sel=new Set(),orders=[],custs=[],camps=[],sends=[];
const msg=(t,bad)=>{const m=$("#msg");m.textContent=t;m.style.background=bad?"#C8312B":"#2E8B3A";m.hidden=false;clearTimeout(msg.t);msg.t=setTimeout(()=>m.hidden=true,3600)};
const show=v=>{$("#login").hidden=v!="login";$("#app").hidden=v!="app";$("#out").hidden=v!="app"};
const label=c=>(cats.find(x=>x.slug==c)||{}).label||c;
const loc=d=>{if(!d)return"";d=new Date(d);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
const iso=v=>v?new Date(v).toISOString():null;
const fmt=d=>d?new Date(d).toLocaleString("es-PE",{dateStyle:"short",timeStyle:"short"}):"";
const fday=d=>new Date(d).toLocaleDateString("es-PE",{day:"2-digit",month:"short"});
const gAct=()=>+set.g_disc_pct>0&&(!set.g_disc_ends||new Date(set.g_disc_ends)>new Date());
const iAct=p=>+p.discount_pct>0&&(!p.discount_ends||new Date(p.discount_ends)>new Date());
const pct=p=>Math.max(iAct(p)?+p.discount_pct:0,gAct()?+set.g_disc_pct:0);
const fin=p=>Math.round(p.price*(1-pct(p)/100)*100)/100;
const priceHtml=p=>pct(p)?`<span class="old">${S(p.price)}</span> <span class="now">${S(fin(p))}</span> <span class="badge">-${+pct(p)}%</span>`:`<b>${S(p.price)}</b>`;
const up=async(rows)=>{const{error}=await sb.from("settings").upsert(rows);if(error){msg(error.message,1);return false}Object.assign(set,...rows.map(r=>({[r.key]:r.value})));return true};
const phn=v=>{let d=String(v||"").replace(/\D/g,"");if(d.length==9)d="51"+d;return d.length>=10&&d.length<=15?d:""};
const phShow=d=>d?"+"+d.replace(/^(\d{2})(\d{3})(\d{3})(\d*)$/,"$1 $2 $3 $4").trim():"";
const wal=(ph,t)=>"https://wa.me/"+ph+(t?"?text="+encodeURIComponent(t):"");
const ST={nuevo:"Pendiente",cotizado:"Cotizado",vendido:"Vendido",cancelado:"Cancelado"};
const PAY={yape:"Yape",plin:"Plin",efectivo:"Efectivo",transferencia:"Transferencia",tarjeta:"Tarjeta"};
const CHN={presencial:"Presencial",whatsapp:"WhatsApp",web:"Tienda web"};
const odate=o=>new Date(o.status=="vendido"?(o.sold_at||o.created_at):o.status=="cotizado"?(o.quoted_at||o.created_at):o.created_at);
const ago=d=>{const m=Math.floor((Date.now()-new Date(d))/6e4);return m<60?"hace "+Math.max(1,m)+" min":m<1440?"hace "+Math.floor(m/60)+" h":"hace "+Math.floor(m/1440)+" d"};
const sum=a=>a.reduce((s,x)=>s+ +x.total,0);
/* periodos */
function rangeOf(st){const n=new Date(),d0=new Date(n.getFullYear(),n.getMonth(),n.getDate()),k=st.k;
if(k=="hoy")return[d0,new Date(+d0+864e5)];if(k=="7d")return[new Date(+d0-6*864e5),new Date(+d0+864e5)];
if(k=="mes")return[new Date(n.getFullYear(),n.getMonth(),1),new Date(n.getFullYear(),n.getMonth()+1,1)];
if(k=="anio")return[new Date(n.getFullYear(),0,1),new Date(n.getFullYear()+1,0,1)];
if(k=="pers"&&st.f&&st.t)return[new Date(st.f+"T00:00"),new Date(+new Date(st.t+"T00:00")+864e5)];return null}
const inR=(d,r)=>!r||(new Date(d)>=r[0]&&new Date(d)<r[1]);
function perUI(box,st,cb){box.innerHTML=[["hoy","Hoy"],["7d","7 días"],["mes","Este mes"],["anio","Este año"],["todo","Todo"],["pers","Fechas…"]].map(([k,t])=>`<button class="pill ${st.k==k?"on":""}" data-k="${k}">${t}</button>`).join("")+(st.k=="pers"?`<input type="date" data-f="f" value="${st.f||""}" style="width:150px"><input type="date" data-f="t" value="${st.t||""}" style="width:150px">`:"");
box.onclick=e=>{if(e.target.dataset.k){st.k=e.target.dataset.k;perUI(box,st,cb);cb()}};box.onchange=e=>{if(e.target.dataset.f){st[e.target.dataset.f]=e.target.value;cb()}}}
const RG={k:"mes"},RV={k:"todo"};
const TABS=["res","ped","cli","ofe","prod","promo","ban","aju"];

async function boot(){
const{data:{session}}=await sb.auth.getSession();if(!session)return show("login");
const{data:a}=await sb.from("admins").select("user_id").maybeSingle();
if(!a){await sb.auth.signOut();$("#lerr").textContent="Esta cuenta no tiene permisos de administrador.";return show("login")}
show("app");perUI($("#rper"),RG,rRes);perUI($("#vper"),RV,paintOrd);await loadAll();tab(TABS.includes(localStorage.yt)?localStorage.yt:"res")}
async function loadAll(){
const[c,p,s,b,o,cu,ca,se]=await Promise.all([sb.from("categories").select("*").order("sort"),sb.from("products").select("*").order("sort").order("created_at"),sb.from("settings").select("*"),sb.from("banners").select("*").order("sort"),sb.from("orders").select("*").order("created_at",{ascending:false}).limit(3000),sb.from("customers").select("*").order("created_at",{ascending:false}).limit(5000),sb.from("campaigns").select("*").order("created_at",{ascending:false}),sb.from("campaign_sends").select("*")]);
cats=c.data||[];prods=p.data||[];banners=b.data||[];orders=o.data||[];custs=cu.data||[];camps=ca.data||[];sends=se.data||[];set={};(s.data||[]).forEach(r=>set[r.key]=r.value);
$("#wa").value=set.whatsapp||"";$("#yp").value=set.yape||set.whatsapp||"";$("#pf").pcat.innerHTML=cats.map(x=>`<option value="${esc(x.slug)}">${esc(x.label)}</option>`).join("");
$("#fc").innerHTML='<option value="">Todas las categorías</option>'+cats.map(x=>`<option value="${esc(x.slug)}">${esc(x.label)}</option>`).join("");
rProd();rPromo();rBan();rCats();rRes();paintOrd();rCli();rOfe()}
function tab(t){localStorage.yt=t;TABS.forEach(k=>$("#t-"+k).hidden=k!=t);$$("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.t==t));window.scrollTo({top:0})}
$("#go").onclick=async()=>{$("#lerr").textContent="";const{error}=await sb.auth.signInWithPassword({email:$("#em").value.trim(),password:$("#pw").value});if(error)$("#lerr").textContent="Correo o contraseña incorrectos.";else boot()};
$("#pw").onkeydown=e=>{if(e.key=="Enter")$("#go").click()};
$("#out").onclick=async()=>{await sb.auth.signOut();show("login")};
$("#tabs").onclick=e=>{if(e.target.dataset.t)tab(e.target.dataset.t)};


/* ---------- PANEL ---------- */
function rRes(){
const r=rangeOf(RG),V=orders.filter(o=>o.status=="vendido"&&inR(odate(o),r)),Cq=orders.filter(o=>o.status=="cotizado"),Pn=orders.filter(o=>o.status=="nuevo"),Cr=orders.filter(o=>o.status=="cotizado"&&inR(odate(o),r));
const ventas=sum(V);let profit=0,hasCost=false;V.forEach(o=>o.items.forEach(i=>{const p=prods.find(x=>x.id==i.id);if(p&&p.cost!=null){hasCost=true;profit+=(i.price-p.cost)*i.q}}));
const conv=V.length+Cr.length?Math.round(100*V.length/(V.length+Cr.length)):0;
$("#pipe").innerHTML=`<button class="p1" data-go="nuevo"><span>Pendientes por atender</span><b>${Pn.length}</b><span>${S(sum(Pn))} en espera</span></button><button class="p2" data-go="cotizado"><span>Cotizados (esperando respuesta)</span><b>${Cq.length}</b><span>${S(sum(Cq))} por cerrar</span></button><button class="p3" data-go="vendido"><span>Vendidos en el periodo</span><b>${V.length}</b><span>${S(ventas)} vendidos</span></button>`;
$("#kpi").innerHTML=[["Ventas del periodo",S(ventas)],["Ticket promedio",V.length?S(ventas/V.length):"—"],["Conversión",conv+"%"],["Clientes nuevos",custs.filter(c=>inR(c.created_at,r)).length],["Clientes totales",custs.length]].concat(hasCost?[["Utilidad estimada",S(profit)]]:[]).map(([a,b])=>`<div><b>${b}</b><span>${a}</span></div>`).join("");
/* atención */
const old=Date.now()-48*36e5,seg=Cq.filter(o=>new Date(o.quoted_at||o.created_at)<old);
const row=(o,kind)=>`<div class="row" style="padding:8px"><div class="nm"><b>${esc(o.customer||"Sin nombre")}</b> <small style="display:inline">${S(o.total)} · ${ago(kind=="seg"?(o.quoted_at||o.created_at):o.created_at)}</small><small>${o.items.map(i=>i.q+"× "+esc(i.name)).join(", ")}</small></div>${o.phone?`<a class="wab" href="${wal(o.phone,kind=="seg"?`Hola${o.customer?" "+o.customer.split(" ")[0]:""}, ¿pudiste revisar la cotización que te envié? Quedo atento para ayudarte 😊`:"")}" target="_blank" rel="noopener">💬 ${kind=="seg"?"Seguimiento":"WhatsApp"}</a>`:""}<button class="ok sm" data-qt="${o.id}">${kind=="seg"?"Cerrar venta":"Cotizar"}</button></div>`;
$("#attn").innerHTML=(Pn.length?`<b>Pendientes (${Pn.length})</b>`+Pn.slice().reverse().slice(0,6).map(o=>row(o,"p")).join(""):"")+(seg.length?`<b style="display:block;margin-top:10px">Cotizados sin respuesta +48 h (${seg.length})</b>`+seg.slice(0,6).map(o=>row(o,"seg")).join(""):"")||"<p>🎉 Todo al día: no tienes pedidos pendientes ni cotizaciones sin seguimiento.</p>";
/* gráfico */
const byM=!r||(r[1]-r[0])/864e5>45,m={};V.forEach(o=>{const d=odate(o),k=byM?d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"):d.toISOString().slice(0,10).replace(/./,c=>c);const key=byM?k:new Date(+d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);m[key]=(m[key]||0)+ +o.total});
let keys=Object.keys(m).sort();
if(!byM&&r){keys=[];for(let t=+r[0];t<Math.min(+r[1],Date.now()+864e5);t+=864e5)keys.push(new Date(t-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,10))}
const mx=Math.max(1,...keys.map(k=>m[k]||0));$("#cht").textContent=byM?"mes":"día";
$("#chart").innerHTML=keys.length?`<div class="bars">${keys.map(k=>`<div style="height:${Math.max(2,(m[k]||0)/mx*100)}%" title="${k}: ${S(m[k]||0)}"></div>`).join("")}</div><div class="axis">${keys.map(k=>`<span>${byM?k.slice(5):k.slice(8)}</span>`).join("")}</div>`:"<p>Aún no hay ventas en este periodo.</p>";
/* más vendidos */
const tp={};V.forEach(o=>o.items.forEach(i=>{const t=tp[i.name]||(tp[i.name]={q:0,r:0});t.q+=i.q;t.r+=i.q*i.price}));
const tl=Object.entries(tp).sort((a,b)=>b[1].q-a[1].q).slice(0,8),tm=Math.max(1,...tl.map(x=>x[1].q));
$("#top").innerHTML=tl.map(([n,t])=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(n)}</b><span>${t.q} uds · ${S(t.r)}</span></div><div class="hb"><i style="width:${t.q/tm*100}%"></i></div></div>`).join("")||"<p>Aún no hay ventas.</p>";
const tc={};V.forEach(o=>{const k=o.phone||o.customer||"Mostrador";const t=tc[k]||(tc[k]={n:o.customer||phShow(o.phone)||"Mostrador",r:0,c:0});t.r+=+o.total;t.c++});
$("#topc").innerHTML=Object.values(tc).sort((a,b)=>b.r-a.r).slice(0,5).map(t=>`<div class="row" style="padding:6px 8px;margin-bottom:4px"><b style="flex:1">${esc(t.n)}</b><span>${t.c} compra${t.c>1?"s":""}</span><b>${S(t.r)}</b></div>`).join("")||"<p>Aún no hay ventas.</p>";
const grp=(f,L)=>{const g={};V.forEach(o=>{const k=o[f]||"—";g[k]=(g[k]||0)+ +o.total});return Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span class="badge n" style="margin:2px">${L[k]||"Sin dato"}: ${S(v)}</span>`).join("")};
$("#chan").innerHTML=V.length?`<div>${grp("channel",CHN)}</div><div style="margin-top:6px">${grp("pay_method",PAY)}</div>`:"<p>Sin datos aún.</p>"}
$("#t-res").onclick=e=>{const b=e.target.closest("[data-go],[data-qt]");if(!b)return;
if(b.dataset.go){FV.st=b.dataset.go;RV.k=b.dataset.go=="vendido"?RG.k:"todo";Object.assign(RV,b.dataset.go=="vendido"?RG:{k:"todo"});perUI($("#vper"),RV,paintOrd);tab("ped");paintOrd()}
if(b.dataset.qt){const o=orders.find(x=>x.id==b.dataset.qt);openQ(o,"cotizado")}};

/* ---------- VENTAS ---------- */
const FV={st:"",ch:"",q:""};let Q=null;
const SB={"":"Todos",nuevo:"Pendientes",cotizado:"Cotizados",vendido:"Vendidos",cancelado:"Cancelados"};
function filtOrd(){const r=rangeOf(RV),q=FV.q.toLowerCase().trim();
return orders.filter(o=>(!FV.st||o.status==FV.st)&&(!FV.ch||o.channel==FV.ch)&&inR(odate(o),r)&&(!q||[o.code,o.customer,o.phone].join(" ").toLowerCase().includes(q)))}
function paintOrd(){
const base=orders.filter(o=>inR(odate(o),rangeOf(RV)));
$("#vst").innerHTML=Object.entries(SB).map(([k,t])=>`<button class="pill ${FV.st==k?"on":""}" data-st="${k}">${t} (${k?base.filter(o=>o.status==k).length:base.length})</button>`).join("");
const pend=orders.filter(o=>o.status=="nuevo").length;$$("#tabs button[data-t=ped]").forEach(b=>b.textContent="🧾 Ventas"+(pend?" ("+pend+")":""));
const L=filtOrd();
$("#vsum").innerHTML=`<b>${L.length}</b> registros · Total mostrado: <b>${S(sum(L.filter(o=>o.status!="cancelado")))}</b>`+(!FV.st?` · Vendido: <b style="color:var(--selva)">${S(sum(L.filter(o=>o.status=="vendido")))}</b>`:"");
$("#olist").innerHTML=L.map(o=>`<div class="row ord st-${o.status}" style="flex-direction:column;align-items:stretch">
<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><span><b>${esc(o.code)}</b> <span class="badge n">${CHN[o.channel]||o.channel||""}</span> <small style="display:inline">${fmt(odate(o))}</small></span><b>${S(o.total)}${+o.quote_discount>0?` <span class="badge">-${+o.quote_discount}%</span>`:""}</b></div>
<div class="ctl" style="margin:6px 0"><span>👤 ${esc(o.customer||"Sin nombre")}</span>${o.phone?`<a class="wab" href="${wal(o.phone)}" target="_blank" rel="noopener">💬 ${phShow(o.phone)}</a>`:'<span class="badge n">Sin número</span>'}${o.status=="vendido"&&o.pay_method?`<span class="badge g">${PAY[o.pay_method]||o.pay_method}</span>`:""}</div>
<ul style="margin:0 0 6px;padding-left:18px">${o.items.map(i=>`<li>${i.q} × ${esc(i.name)} <small style="display:inline">(${S(i.price)})</small></li>`).join("")}</ul>${o.note?`<div>📝 ${esc(o.note)}</div>`:""}
<div class="ctl"><span class="stb" data-id="${o.id}">${["nuevo","cotizado","vendido","cancelado"].map(s=>`<button class="${o.status==s?"on s-"+s:""}" data-s="${s}">${ST[s]}</button>`).join("")}</span><button class="ok sm" data-q="${o.id}">${o.status=="vendido"?"Ver / reenviar":"Cotizar / vender"}</button><button class="del sm" data-d="${o.id}">🗑</button></div></div>`).join("")||"<p>No hay registros con esos filtros. Usa «+ Nueva venta / cotización».</p>"}
$("#vst").onclick=e=>{if(e.target.dataset.st!==undefined){FV.st=e.target.dataset.st;paintOrd()}};
$("#oq").oninput=e=>{FV.q=e.target.value;paintOrd()};$("#och").onchange=e=>{FV.ch=e.target.value;paintOrd()};
$("#olist").onclick=async e=>{const b=e.target;
if(b.dataset.s){const id=b.parentNode.dataset.id,o=orders.find(x=>x.id==id),s=b.dataset.s;if(o.status==s)return;
if(s=="vendido")return openQ(o,"vendido");
const row={status:s};if(s=="cotizado")row.quoted_at=new Date().toISOString();
const{data,error}=await sb.from("orders").update(row).eq("id",id).select().single();if(error)return msg(error.message,1);Object.assign(o,data);msg("Marcado como "+ST[s]);paintOrd();rRes()}
if(b.dataset.q)openQ(orders.find(x=>x.id==b.dataset.q),orders.find(x=>x.id==b.dataset.q).status=="vendido"?"vendido":"cotizado");
if(b.dataset.d){if(!confirm("¿Eliminar este registro? No se puede deshacer."))return;const{error}=await sb.from("orders").delete().eq("id",b.dataset.d);if(error)return msg(error.message,1);orders=orders.filter(o=>o.id!=b.dataset.d);paintOrd();rRes();rCli()}};
$("#csv").onclick=()=>{const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const rows=[["codigo","fecha","estado","canal","pago","cliente","whatsapp","total","descuento_%","detalle"]].concat(filtOrd().map(o=>[o.code,fmt(odate(o)),ST[o.status],CHN[o.channel]||"",PAY[o.pay_method]||"",o.customer,o.phone,o.total,o.quote_discount,o.items.map(i=>i.q+"x "+i.name).join(" | ")]));
const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.download="ventas-yoorbelle.csv";a.click()};

/* ---------- DIALOGO VENTA / COTIZACIÓN ---------- */
function openQ(o,tipo,pre){pre=pre||{};
Q={id:o?o.id:null,tipo:tipo||"cotizado",items:o?o.items.map(i=>({id:i.id,name:i.name,q:+i.q,price:+i.price,list:i.list??i.price,pct:i.pct||0})):[],dirty:false,pre:o?null:pre};
$("#qn").value=o?o.customer||"":pre.name||"";$("#qp").value=o?phShow(o.phone).replace(/^\+51 /,""):pre.phone?phShow(pre.phone).replace(/^\+51 /,""):"";
$("#qd_pct").value=o?+o.quote_discount||0:0;$("#qch").value=o?o.channel||"presencial":"presencial";$("#qpm").value=o&&o.pay_method||"yape";
$("#cdl").innerHTML=custs.map(c=>`<option value="${esc(phShow(c.phone).replace(/^\+51 /,""))}">${esc(c.name||"")}</option>`).join("");
$("#qadd").innerHTML='<option value="">Agregar producto…</option>'+prods.filter(p=>p.active&&!p.soldout).map(p=>`<option value="${p.id}">${esc(p.name)} — ${S(fin(p))}</option>`).join("");
tipoQ(Q.tipo);drawQ();$("#qd").showModal()}
function tipoQ(t){Q.tipo=t;$("#tp1").classList.toggle("on",t=="cotizado");$("#tp2").classList.toggle("on",t=="vendido");$("#qpmw").hidden=t!="vendido";if(!Q.dirty)$("#qtx").value=msgQ();
$("#qsend").textContent=t=="vendido"?"Guardar venta y enviar recibo":"Guardar y enviar cotización";$("#qsave").textContent=t=="vendido"?"Solo guardar venta":"Solo guardar cotización"}
$("#tp1").onclick=()=>tipoQ("cotizado");$("#tp2").onclick=()=>tipoQ("vendido");
function calcQ(){const sub=Q.items.reduce((s,i)=>s+i.price*i.q,0),pc=Math.min(90,Math.max(0,+$("#qd_pct").value||0)),dis=Math.round(sub*pc)/100,tot=Math.round((sub-dis)*100)/100;return{sub,pc,dis,tot}}
function msgQ(){const c=calcQ(),n=$("#qn").value.trim().split(" ")[0],yp=set.yape||set.whatsapp||"";
const lines=Q.items.map(i=>`• ${i.q} × ${i.name} — ${S(i.price*i.q)}`).join("\n")||"•";
const tot=(c.pc?`Subtotal: ${S(c.sub)}\nDescuento (${c.pc}%): -${S(c.dis)}\n`:"")+`*Total: ${S(c.tot)}*`;
if(Q.tipo=="vendido")return`Hola${n?" "+n:""} 👋 ¡Gracias por tu compra en Yoorbelle! 💛\n\nTu pedido:\n${lines}\n\n${tot}\nPago: ${PAY[$("#qpm").value]}\n\nCualquier consulta me escribes. ¡Que lo disfrutes!`;
return`Hola${n?" "+n:""} 👋 Te envío esta cotización:\n\n${lines}\n\n${tot}\n\n¿Me confirmas si está bien o hacemos algún cambio?\nSi todo va bien con el pedido, me envías la captura de tu pago a mi Yape ${phShow(phn(yp))||yp}. ¡Gracias!`}
function totQ(){const c=calcQ();$("#qsub").textContent=S(c.sub);$("#qdis").textContent="-"+S(c.dis);$("#qtot").textContent=S(c.tot);if(!Q.dirty)$("#qtx").value=msgQ()}
function drawQ(){$("#qi").innerHTML=Q.items.map((i,k)=>`<div class="row" style="padding:6px 8px;margin-bottom:6px"><b style="flex:1;min-width:140px">${esc(i.name)}</b><label class="inl">Cant. <input type="number" min="1" max="99" value="${i.q}" data-qq="${k}" style="width:64px"></label><label class="inl">S/ <input type="number" step="0.1" min="0" value="${i.price}" data-qpz="${k}" style="width:84px"></label><button class="del sm" data-qrm="${k}">✕</button></div>`).join("")||"<p>Agrega los productos del pedido.</p>";totQ()}
$("#qi").oninput=e=>{const t=e.target;if(t.dataset.qq!==undefined)Q.items[+t.dataset.qq].q=Math.max(1,+t.value||1);if(t.dataset.qpz!==undefined)Q.items[+t.dataset.qpz].price=Math.max(0,+t.value||0);totQ()};
$("#qi").onclick=e=>{if(e.target.dataset.qrm!==undefined){Q.items.splice(+e.target.dataset.qrm,1);drawQ()}};
$("#qaddb").onclick=()=>{const p=prods.find(x=>x.id==$("#qadd").value);if(!p)return;const ex=Q.items.find(i=>i.id==p.id);if(ex)ex.q++;else Q.items.push({id:p.id,name:p.name,q:1,price:fin(p),list:+p.price,pct:pct(p)});drawQ()};
$("#qd_pct").oninput=totQ;$$(".qpc").forEach(b=>b.onclick=()=>{$("#qd_pct").value=b.dataset.v;totQ()});
$("#qn").oninput=()=>{if(!Q.dirty)$("#qtx").value=msgQ()};$("#qpm").onchange=()=>{if(!Q.dirty)$("#qtx").value=msgQ()};$("#qtx").oninput=()=>Q.dirty=true;
$("#qp").onchange=()=>{const ph=phn($("#qp").value),c=custs.find(x=>x.phone==ph);if(c&&c.name&&!$("#qn").value)$("#qn").value=c.name;totQ()};
$("#qcancel").onclick=()=>$("#qd").close();
$("#qcopy").onclick=async()=>{try{await navigator.clipboard.writeText($("#qtx").value);msg("Texto copiado")}catch(e){$("#qtx").select();msg("Selecciona y copia el texto",1)}};
$("#nq").onclick=()=>openQ(null,"cotizado");
async function saveQ(send){
if(!Q.items.length)return msg("Agrega al menos un producto",1);
const ph=phn($("#qp").value);if(send&&!ph)return msg("Escribe el WhatsApp del cliente (9 dígitos)",1);
if($("#qp").value.trim()&&!ph)return msg("El número de WhatsApp no es válido",1);
const c=calcQ(),now=new Date().toISOString(),v=Q.tipo=="vendido",ex=Q.id?orders.find(o=>o.id==Q.id):null;
const row={customer:$("#qn").value.trim()||null,phone:ph||null,items:Q.items.map(i=>({id:i.id,name:i.name,list:i.list,pct:i.pct,price:i.price,q:i.q})),total:c.tot,quote_discount:c.pc,status:v?"vendido":"cotizado",channel:$("#qch").value,pay_method:v?$("#qpm").value:null};
if(!v)row.quoted_at=now;else if(!ex||!ex.quoted_at)row.quoted_at=ex&&ex.quoted_at||now;
const w=send?window.open(wal(ph,$("#qtx").value),"_blank","noopener"):null;
$("#qsave").disabled=$("#qsend").disabled=true;
const r=Q.id?await sb.from("orders").update(row).eq("id",Q.id).select().single():await sb.from("orders").insert({...row,code:(v?"VT-":"CT-")+Date.now().toString(36).toUpperCase()}).select().single();
$("#qsave").disabled=$("#qsend").disabled=false;
if(r.error)return msg((send?"Se abrió WhatsApp, pero no se pudo guardar: ":"No se pudo guardar: ")+r.error.message,1);
msg(v?"Venta registrada":"Cotización guardada");if(send&&!w)msg("Tu navegador bloqueó la ventana de WhatsApp: permite ventanas emergentes",1);
$("#qd").close();await loadAll()}
$("#qsave").onclick=()=>saveQ(false);$("#qsend").onclick=()=>saveQ(true);

/* ---------- CLIENTES ---------- */
const FC={q:"",seg:""};
function cstats(){const m={};custs.forEach(c=>m[c.phone]={c,buy:0,tot:0,quo:0,last:null,int:{}});
orders.forEach(o=>{if(!o.phone)return;const s=m[o.phone];if(!s||o.status=="cancelado")return;const d=odate(o);
if(o.status=="vendido"){s.buy++;s.tot+= +o.total}else s.quo++;if(!s.last||d>s.last)s.last=d;o.items.forEach(i=>s.int[i.name]=(s.int[i.name]||0)+i.q)});
return Object.values(m)}
function segOk(s,seg){const old=!s.last||Date.now()-s.last>30*864e5;
return !seg||(seg=="comp"&&s.buy>0&&!s.c.optout)||(seg=="preg"&&s.buy==0&&!s.c.optout)||(seg=="inact"&&old&&!s.c.optout)||(seg=="opt"&&s.c.optout)||(seg=="__ok"&&!s.c.optout)}
function rCli(){const q=FC.q.toLowerCase().trim(),A=cstats();
const L=A.filter(s=>segOk(s,FC.seg)&&(!q||(s.c.name+" "+s.c.phone).toLowerCase().includes(q))).sort((a,b)=>(b.last||0)-(a.last||0));
$("#csum").innerHTML=`<b>${A.length}</b> clientes · ${A.filter(s=>s.buy>0).length} ya compraron · ${A.filter(s=>!s.buy).length} solo preguntaron · ${A.filter(s=>s.c.optout).length} sin ofertas`;
$("#clients").innerHTML=L.map(s=>{const c=s.c,top=Object.entries(s.int).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]).join(", ");
return`<div class="row ${c.optout?"off":""}" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>👤 ${esc(c.name||"Sin nombre")}</b><span>${s.buy?`<span class="badge g">${s.buy} compra${s.buy>1?"s":""} · ${S(s.tot)}</span>`:'<span class="badge n">Solo preguntó</span>'} ${s.quo?`<span class="badge n">${s.quo} cotiz.</span>`:""}</span></div>
<div class="ctl" style="margin:6px 0"><a class="wab" href="${wal(c.phone)}" target="_blank" rel="noopener">💬 ${phShow(c.phone)}</a><small style="display:inline">${s.last?"Última actividad: "+fday(s.last):"Sin actividad"}</small></div>
${top?`<div>⭐ Le interesa: ${esc(top)}</div>`:""}${c.note?`<div>📝 ${esc(c.note)}</div>`:""}
<div class="ctl"><button class="ok sm" data-nv="${c.id}">Nueva venta/cotización</button><button class="sm" data-hs="${c.id}">Historial</button><button class="sm" data-ed="${c.id}">Editar</button><label class="inl"><input type="checkbox" data-oo="${c.id}" ${c.optout?"checked":""}> No quiere ofertas</label></div></div>`}).join("")||"<p>Aún no hay clientes. Se guardan solos cuando alguien pide en la tienda o cuando registras una venta/cotización con su número.</p>"}
$("#cq").oninput=e=>{FC.q=e.target.value;rCli()};$("#cseg").onchange=e=>{FC.seg=e.target.value;rCli()};
$("#clients").onclick=e=>{const b=e.target,c=custs.find(x=>x.id==(b.dataset.nv||b.dataset.ed||b.dataset.hs));
if(b.dataset.nv)openQ(null,"cotizado",{phone:c.phone,name:c.name});
if(b.dataset.ed)editC(c);
if(b.dataset.hs){FV.q=c.phone;$("#oq").value=c.phone;FV.st="";Object.assign(RV,{k:"todo"});perUI($("#vper"),RV,paintOrd);tab("ped");paintOrd()}};
$("#clients").onchange=async e=>{const id=e.target.dataset.oo;if(!id)return;const{error}=await sb.from("customers").update({optout:e.target.checked}).eq("id",id);if(error)return msg(error.message,1);custs.find(c=>c.id==id).optout=e.target.checked;msg("Guardado");rCli();rOfe()};
function editC(c){c=c||{};$("#cid").value=c.id||"";$("#cph").value=c.phone?phShow(c.phone).replace(/^\+51 /,""):"";$("#cnm").value=c.name||"";$("#cnt").value=c.note||"";$("#cdt").textContent=c.id?"Editar cliente":"Nuevo cliente";$("#cdel").hidden=!c.id;$("#cd").showModal()}
$("#ncl").onclick=()=>editC();$("#ccancel").onclick=()=>$("#cd").close();
$("#csave").onclick=async()=>{const ph=phn($("#cph").value);if(!ph)return msg("Escribe un WhatsApp válido (9 dígitos)",1);
const row={phone:ph,name:$("#cnm").value.trim()||null,note:$("#cnt").value.trim()||null};
const r=$("#cid").value?await sb.from("customers").update(row).eq("id",$("#cid").value):await sb.from("customers").insert({...row,source:"manual"});
if(r.error)return msg(r.error.code=="23505"?"Ese número ya está registrado":r.error.message,1);$("#cd").close();msg("Cliente guardado");loadAll()};
$("#cdel").onclick=async()=>{if(!confirm("¿Eliminar este cliente? Sus ventas se conservan."))return;const{error}=await sb.from("customers").delete().eq("id",$("#cid").value);if(error)return msg(error.message,1);$("#cd").close();loadAll()};

/* ---------- OFERTAS ---------- */
let OC={id:null,img:""};
function offerLink(){const k=$("#olk").value,o=location.origin;
if(k=="tienda")return o+"/#tienda";if(k=="pers")return o+"/#personalizados";if(k=="none")return"";
if(k=="producto")return $("#oprod").value?o+"/?p="+$("#oprod").value:o+"/#tienda";return $("#ourl").value.trim()}
function offerText(nombre){const lk=offerLink(),img=OC.img;
return $("#ob").value.replace(/\{nombre\}/gi,nombre||"").replace(/ {2,}/g," ").replace(/Hola ,/,"Hola,")+(img?"\n\n"+img:"")+(lk?"\n\n👉 "+lk:"")}
function prevO(){$("#opv").value=offerText("María");$("#oprev").hidden=!OC.img;if(OC.img)$("#oprev").src=OC.img}
function rOfe(){
$("#oprod").innerHTML=prods.filter(p=>p.active).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");
const k=$("#olk").value;$("#oprod").hidden=k!="producto";$("#ourl").hidden=k!="custom";prevO();
const A=cstats().filter(s=>segOk(s,$("#oseg").value||"__ok")&&!s.c.optout),q=$("#orq").value.toLowerCase().trim(),
sent=new Set(sends.filter(x=>x.campaign_id==OC.id).map(x=>x.customer_id));
const L=A.filter(s=>!q||(s.c.name+" "+s.c.phone).toLowerCase().includes(q));
$("#ocnt").textContent=L.length+" clientes";
$("#orcp").innerHTML=L.map(s=>`<div class="row" style="padding:6px 8px;margin-bottom:4px"><div class="nm"><b>${esc(s.c.name||"Sin nombre")}</b><small>${phShow(s.c.phone)}${s.buy?" · "+s.buy+" compras":""}</small></div>${sent.has(s.c.id)?'<span class="badge g">✓ enviado</span>':""}<button class="ok sm" data-snd="${s.c.id}">${sent.has(s.c.id)?"Reenviar":"Enviar"}</button></div>`).join("")||"<p>No hay clientes en este grupo todavía.</p>";
$("#ocamps").innerHTML=camps.map(c=>`<div class="row"><input type="checkbox" data-sc="${c.id}" ${selC.has(c.id)?"checked":""} style="width:auto"><div class="nm"><b>${esc(c.title)}</b><small>${fmt(c.created_at)} · ${sends.filter(x=>x.campaign_id==c.id).length} enviados</small></div><button class="sm" data-cu="${c.id}">Usar</button><button class="del sm" data-cx="${c.id}">Eliminar</button></div>`).join("")||"<p>Aún no guardaste ofertas.</p>"}
["ob","olk","oprod","ourl"].forEach(i=>$("#"+i).addEventListener("input",()=>{rOfe()}));
["oseg","orq"].forEach(i=>$("#"+i).addEventListener("input",rOfe));
$("#oimg").onchange=async()=>{const f=$("#oimg").files[0];if(!f)return;try{msg("Subiendo imagen…");OC.img=await upload(f,1200,"ofertas/");msg("Imagen lista");rOfe()}catch(x){msg(x.message,1)}};
async function sendTo(id){const c=custs.find(x=>x.id==id);if(!c)return;if(!$("#ob").value.trim())return msg("Escribe el texto de la oferta",1);
if(!OC.id){const ok=await saveOfe(true);if(!ok)return}
window.open(wal(c.phone,offerText((c.name||"").split(" ")[0])),"_blank","noopener");
const{error}=await sb.from("campaign_sends").upsert({campaign_id:OC.id,customer_id:id,sent_at:new Date().toISOString()});if(!error){sends=sends.filter(x=>!(x.campaign_id==OC.id&&x.customer_id==id)).concat({campaign_id:OC.id,customer_id:id});rOfe()}}
async function saveOfe(quiet){const title=$("#ot").value.trim()||"Oferta "+new Date().toLocaleDateString("es-PE");
const row={title,body:$("#ob").value,image_url:OC.img||null,link:$("#olk").value=="producto"?"producto:"+$("#oprod").value:$("#olk").value=="custom"?"custom:"+$("#ourl").value.trim():$("#olk").value};
const r=OC.id?await sb.from("campaigns").update(row).eq("id",OC.id).select().single():await sb.from("campaigns").insert(row).select().single();
if(r.error){msg(r.error.message,1);return false}OC.id=r.data.id;if(!quiet)msg("Oferta guardada");const i=camps.findIndex(c=>c.id==OC.id);i<0?camps.unshift(r.data):camps[i]=r.data;rOfe();return true}
$("#osave").onclick=()=>saveOfe();
$("#onew").onclick=()=>{OC={id:null,img:""};$("#ot").value="";$("#ob").value="Hola {nombre} 👋 Esta semana en Yoorbelle tenemos una oferta especial para ti. ¡Aprovecha antes de que termine!";$("#oimg").value="";rOfe()};
$("#orcp").onclick=e=>{if(e.target.dataset.snd)sendTo(e.target.dataset.snd)};
$("#onext").onclick=()=>{const sent=new Set(sends.filter(x=>x.campaign_id==OC.id).map(x=>x.customer_id)),q=$("#orq").value.toLowerCase().trim(),
A=cstats().filter(s=>segOk(s,$("#oseg").value||"__ok")&&!s.c.optout&&(!q||(s.c.name+" "+s.c.phone).toLowerCase().includes(q))&&!sent.has(s.c.id));
if(!A.length)return msg("¡Ya enviaste a todos los de este grupo!");sendTo(A[0].c.id)};
$("#ocamps").onclick=async e=>{const b=e.target;
if(b.dataset.cu){const c=camps.find(x=>x.id==b.dataset.cu);OC={id:c.id,img:c.image_url||""};$("#ot").value=c.title;$("#ob").value=c.body;
const[k,v]=String(c.link||"tienda").split(/:(.*)/s);$("#olk").value=["tienda","producto","pers","custom","none"].includes(k)?k:"tienda";rOfe();if(k=="producto")$("#oprod").value=v;if(k=="custom")$("#ourl").value=v||"";rOfe();window.scrollTo({top:0})}
if(b.dataset.cx&&confirm("¿Eliminar esta oferta guardada?")){const{error}=await sb.from("campaigns").delete().eq("id",b.dataset.cx);if(error)return msg(error.message,1);if(OC.id==b.dataset.cx)OC.id=null;loadAll()}};

/* ---------- PRODUCTOS ---------- */
function vis(){const q=$("#q").value.toLowerCase(),c=$("#fc").value,f=$("#fs").value;
return prods.filter(p=>p.name.toLowerCase().includes(q)&&(!c||p.category==c)&&(!f||(f=="desc"&&pct(p)>0)||(f=="agot"&&p.soldout)||(f=="oculto"&&!p.active)||(f=="sinfoto"&&!p.image_url)))}
function rProd(){const v=vis();
$("#plist").innerHTML=v.map(p=>EM?rowEdit(p):`<div class="row ${p.active?"":"off"} ${sel.has(p.id)?"sel":""}"><input type="checkbox" class="sl" data-id="${p.id}" ${sel.has(p.id)?"checked":""} style="width:auto"><div class="th">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:""}</div><div class="nm"><b>${esc(p.name)}</b> ${p.soldout?'<span class="badge n">Agotado</span>':""}<small>${esc(label(p.category))} · ${priceHtml(p)}</small></div><label>S/ <input class="pr" type="number" step="0.1" min="0" value="${p.price}" data-id="${p.id}"></label><label><input type="checkbox" class="ac" data-id="${p.id}" ${p.active?"checked":""}> Visible</label><button data-e="${p.id}">Editar</button></div>`).join("")||"<p>No hay productos con ese filtro.</p>";
$("#selc").textContent=sel.size+" seleccionados"}
["q","fc","fs"].forEach(i=>$("#"+i).oninput=rProd);
$("#selall").onchange=e=>{vis().forEach(p=>e.target.checked?sel.add(p.id):sel.delete(p.id));rProd()};
$("#plist").onchange=async e=>{const t=e.target,id=t.dataset.id;if(!id||t.dataset.f)return;
if(t.classList.contains("sl")){t.checked?sel.add(id):sel.delete(id);rProd();return}
const row=t.classList.contains("pr")?{price:+t.value}:{active:t.checked};
const{error}=await sb.from("products").update(row).eq("id",id);if(error)return msg(error.message,1);msg("Guardado");Object.assign(prods.find(p=>p.id==id),row);rProd();rPromo()};
$("#plist").onclick=e=>{const b=e.target;if(b.dataset.e)edit(prods.find(p=>p.id==b.dataset.e))};
$("#bulk").onclick=async e=>{const a=e.target.dataset.bulk;if(!a)return;const ids=[...sel];if(!ids.length)return msg("Selecciona productos primero",1);
if(a=="del"){if(!confirm("¿Eliminar "+ids.length+" productos? No se puede deshacer."))return;const{error}=await sb.from("products").delete().in("id",ids);if(error)return msg(error.message,1);sel.clear();msg("Eliminados");return loadAll()}
if(a=="up"||a=="down"){const k=+$("#bpct").value;if(!(k>0&&k<=90))return msg("Escribe un porcentaje entre 1 y 90",1);const f=a=="up"?1+k/100:1-k/100;
if(!confirm((a=="up"?"Subir ":"Bajar ")+"el precio de lista de "+ids.length+" productos un "+k+"%?"))return;
for(const id of ids){const p=prods.find(x=>x.id==id),n=Math.max(0.5,Math.round(p.price*f*2)/2);const{error}=await sb.from("products").update({price:n}).eq("id",id);if(error)return msg(error.message,1)}
msg("Precios actualizados");return loadAll()}
if(a=="setprice"){const v=$("#bprice").value;if(v===""||+v<0)return msg("Escribe el precio",1);if(!confirm("¿Poner S/ "+(+v).toFixed(2)+" a "+ids.length+" productos?"))return;const{error}=await sb.from("products").update({price:+v}).in("id",ids);if(error)return msg(error.message,1);msg("Precio actualizado");return loadAll()}
if(a=="setdisc"){const v=+$("#bdisc").value;if(!(v>0&&v<=90))return msg("Descuento entre 1 y 90 %",1);const{error}=await sb.from("products").update({discount_pct:v,discount_ends:null}).in("id",ids);if(error)return msg(error.message,1);msg("Descuento aplicado (sin fecha de fin; ponle fecha en Promociones)");return loadAll()}
if(a=="nodisc"||a=="nodetail"||a=="nocost"){if(!confirm("¿Aplicar a "+ids.length+" productos?"))return;const row={nodisc:{discount_pct:0,discount_ends:null},nodetail:{detail:""},nocost:{cost:null}}[a];const{error}=await sb.from("products").update(row).in("id",ids);if(error)return msg(error.message,1);msg("Listo");return loadAll()}
const row={soldout:{soldout:true},avail:{soldout:false},hide:{active:false},show:{active:true}}[a];
const{error}=await sb.from("products").update(row).in("id",ids);if(error)return msg(error.message,1);msg("Listo");loadAll()};
const f=$("#pf");
function edit(p){p=p||{};f.reset();f.pid.value=p.id||"";f.purl.value=p.image_url||"";$("#dt").textContent=p.id?"Editar producto":"Nuevo producto";
f.pname.value=p.name||"";if(p.category)f.pcat.value=p.category;f.pprice.value=p.price??"";f.pdetail.value=p.detail||"";f.psort.value=p.sort??(prods.length+1);f.pmotif.value=p.motif||0;f.pcost.value=p.cost??"";f.pactive.checked=p.active!==false;f.psold.checked=!!p.soldout;
$("#prev").hidden=!p.image_url;$("#prev").src=p.image_url||"";$("#dlg").showModal()}
$("#new").onclick=()=>edit();$("#cancel").onclick=()=>$("#dlg").close();
f.pphoto.onchange=()=>{const x=f.pphoto.files[0];if(x){$("#prev").src=URL.createObjectURL(x);$("#prev").hidden=false}};
async function shrink(file,max=900,q=.82){const b=await createImageBitmap(file),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext("2d").drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,"image/jpeg",q))}
async function upload(file,max,folder=""){const path=folder+crypto.randomUUID()+".jpg",r=await sb.storage.from("productos").upload(path,await shrink(file,max),{contentType:"image/jpeg"});if(r.error)throw r.error;return sb.storage.from("productos").getPublicUrl(path).data.publicUrl}
f.onsubmit=async e=>{e.preventDefault();$("#save").disabled=true;
try{let url=f.prm.checked?"":f.purl.value;const file=f.pphoto.files[0];if(file)url=await upload(file,900);
const row={name:f.pname.value.trim(),category:f.pcat.value,price:+f.pprice.value,detail:f.pdetail.value.trim(),image_url:url||null,motif:+f.pmotif.value,cost:f.pcost.value===""?null:+f.pcost.value,active:f.pactive.checked,soldout:f.psold.checked,sort:+f.psort.value||0};
const r=f.pid.value?await sb.from("products").update(row).eq("id",f.pid.value):await sb.from("products").insert(row);
if(r.error)throw r.error;$("#dlg").close();msg("Producto guardado");await loadAll()}catch(x){msg(x.message,1)}$("#save").disabled=false};

/* ---------- PROMOCIONES ---------- */
const CH=[["24 h",24],["3 días",72],["7 días",168],["Fin de mes",-1],["Sin fin",0]];
const chipsHtml=()=>CH.map(([t,h])=>`<button type="button" data-chip="${h}">${t}</button>`).join("");
function chipEnd(h){if(h==0)return"";const d=h<0?new Date(new Date().getFullYear(),new Date().getMonth()+1,1,0,0):new Date(Date.now()+h*36e5);if(h<0)d.setMinutes(-1);return loc(d)}
function rPromo(){
$("#gpct").value=set.g_disc_pct&&+set.g_disc_pct?set.g_disc_pct:"";$("#glabel").value=set.g_disc_label||"";$("#gend").value=loc(set.g_disc_ends);
$("#gstat").innerHTML=gAct()?`<span class="badge g">ACTIVO -${+set.g_disc_pct}%${set.g_disc_ends?" hasta "+fmt(set.g_disc_ends):""}</span>`:'<span class="badge n">Sin descuento global</span>';
$$("[data-chips]").forEach(c=>c.innerHTML=chipsHtml());
$("#pgroups").innerHTML=cats.map(c=>{const ps=prods.filter(p=>p.category==c.slug),n=ps.filter(iAct).length;
return`<details class="card" data-cat="${esc(c.slug)}"><summary>${esc(c.label)} <small style="color:var(--mute);font-weight:400">${ps.length} productos</small> ${n?`<span class="badge">${n} con descuento</span>`:""}</summary><div class="in">
<div class="ctl" data-scope="cat"><b>Toda la categoría:</b><input type="number" min="1" max="90" placeholder="%" data-f="pct"><input type="datetime-local" data-f="end"><div class="chips">${chipsHtml()}</div><button class="ok sm" data-act="cat-apply" data-c="${esc(c.slug)}">Aplicar</button><button class="del sm" data-act="cat-clear" data-c="${esc(c.slug)}">Quitar</button></div>
${ps.map(p=>`<div class="row" style="margin-top:8px"><div class="th">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:""}</div><div class="nm"><b>${esc(p.name)}</b><small>${priceHtml(p)}${iAct(p)&&p.discount_ends?" · termina "+fmt(p.discount_ends):""}</small></div>
<div class="ctl" data-scope="p" style="margin:0"><input type="number" min="1" max="90" placeholder="%" data-f="pct" value="${iAct(p)?+p.discount_pct:""}"><input type="datetime-local" data-f="end" value="${iAct(p)?loc(p.discount_ends):""}"><div class="chips">${chipsHtml()}</div><button class="ok sm" data-act="p-apply" data-id="${p.id}">Aplicar</button><button class="del sm" data-act="p-clear" data-id="${p.id}">Quitar</button></div></div>`).join("")}
</div></details>`}).join("")}
const openCats=()=>$$("#pgroups details[open]").map(d=>d.dataset.cat);
async function after(t){const o=openCats();await loadAll();$$("#pgroups details").forEach(d=>d.open=o.includes(d.dataset.cat));msg(t)}
$("#t-promo").onclick=async e=>{const b=e.target;
if(b.dataset.chip!==undefined){const i=b.closest(".ctl").querySelector("input[type=datetime-local]");i.value=chipEnd(+b.dataset.chip);return}
const a=b.dataset.act;if(!a)return;const ctl=b.closest(".ctl"),P=ctl.querySelector("[data-f=pct]")||$("#gpct"),E=ctl.querySelector("[data-f=end]")||$("#gend"),k=+P.value,end=iso(E.value);
const chk=()=>{if(!(k>0&&k<=90)){msg("Escribe un descuento entre 1 y 90 %",1);return false}if(end&&new Date(end)<=new Date()){msg("La fecha de fin ya pasó",1);return false}return true};
if(a=="g-apply"){if(!chk())return;if(await up([{key:"g_disc_pct",value:String(k)},{key:"g_disc_ends",value:end||""},{key:"g_disc_label",value:$("#glabel").value.trim()||"Oferta especial"}]))after("Descuento global activado")}
if(a=="g-clear"){if(await up([{key:"g_disc_pct",value:"0"},{key:"g_disc_ends",value:""}]))after("Descuento global quitado")}
if(a=="cat-apply"){if(!chk())return;const{error}=await sb.from("products").update({discount_pct:k,discount_ends:end}).eq("category",b.dataset.c);if(error)return msg(error.message,1);after("Descuento aplicado a la categoría")}
if(a=="cat-clear"){const{error}=await sb.from("products").update({discount_pct:0,discount_ends:null}).eq("category",b.dataset.c);if(error)return msg(error.message,1);after("Descuentos quitados de la categoría")}
if(a=="p-apply"){if(!chk())return;const{error}=await sb.from("products").update({discount_pct:k,discount_ends:end}).eq("id",b.dataset.id);if(error)return msg(error.message,1);after("Descuento aplicado")}
if(a=="p-clear"){const{error}=await sb.from("products").update({discount_pct:0,discount_ends:null}).eq("id",b.dataset.id);if(error)return msg(error.message,1);after("Descuento quitado")}};

/* ---------- BANNER ---------- */
const selB=new Set(),selC=new Set();
function rBan(){selB.forEach(i=>{if(!banners.find(b=>b.id==i))selB.delete(i)});$("#bsc").textContent=selB.size+" seleccionadas";$("#bsall").checked=banners.length>0&&selB.size==banners.length;const s=+set.carousel_seconds||5;$("#cspd").value=s;$("#cspdv").textContent=s+" s";
$("#blist").innerHTML=banners.map((b,i)=>`<div class="card"><div class="in bn" data-b="${b.id}" style="border:0"><input type="checkbox" class="bsl" data-sb="${b.id}" ${selB.has(b.id)?"checked":""} style="width:22px;height:22px;position:absolute;margin:6px;z-index:2"><img src="${esc(b.image_url)}" alt="">
<div><div class="ctl" style="margin-top:0"><input data-bf="title" value="${esc(b.title||"")}" placeholder="Título" style="flex:1;min-width:160px"><select data-bf="link" style="width:auto">${[["#tienda","Lleva a la tienda"],["#personalizados","Lleva a Personalizados"],["#historia","Lleva a Historia"],["#talleres","Lleva a Talleres"]].map(([v,t])=>`<option value="${v}" ${b.link==v?"selected":""}>${t}</option>`).join("")}</select></div>
<div class="ctl"><label class="inl"><input type="checkbox" data-bf="active" ${b.active?"checked":""}> Visible</label><label class="inl">Orden <input type="number" data-bf="sort" value="${b.sort}" style="width:70px"></label></div>
<div class="ctl"><label class="inl">Desde <input type="datetime-local" data-bf="starts_at" value="${loc(b.starts_at)}"></label><label class="inl">Hasta <input type="datetime-local" data-bf="ends_at" value="${loc(b.ends_at)}"></label></div>
<div class="ctl"><button class="del sm" data-bdel="${b.id}">Eliminar imagen</button></div></div></div></div>`).join("")||"<p>Aún no hay imágenes en el carrusel.</p>"}
$("#cspd").oninput=e=>$("#cspdv").textContent=e.target.value+" s";
$("#cspdsave").onclick=async()=>{if(await up([{key:"carousel_seconds",value:$("#cspd").value}]))msg("Velocidad guardada")};
$("#blist").onchange=async e=>{if(e.target.dataset.sb){e.target.checked?selB.add(e.target.dataset.sb):selB.delete(e.target.dataset.sb);$("#bsc").textContent=selB.size+" seleccionadas";$("#bsall").checked=selB.size==banners.length;return}const t=e.target,f=t.dataset.bf,id=t.closest("[data-b]")?.dataset.b;if(!f)return;
let v=t.type=="checkbox"?t.checked:t.type=="number"?+t.value:t.type=="datetime-local"?iso(t.value):t.value;
const{error}=await sb.from("banners").update({[f]:v}).eq("id",id);msg(error?error.message:"Guardado",!!error);if(!error)Object.assign(banners.find(b=>b.id==id),{[f]:v})};
$("#blist").onclick=async e=>{const id=e.target.dataset.bdel;if(!id||!confirm("¿Eliminar esta imagen del carrusel?"))return;const{error}=await sb.from("banners").delete().eq("id",id);if(error)return msg(error.message,1);msg("Eliminada");loadAll()};
$("#bnadd").onclick=async()=>{const files=[...$("#bnfile").files];if(!files.length)return msg("Elige una o varias imágenes",1);$("#bnadd").disabled=true;let ok=0,n=banners.reduce((m,b)=>Math.max(m,b.sort),0);
try{for(const [i,file] of files.entries()){msg("Subiendo "+(i+1)+" de "+files.length+"…");const url=await upload(file,1800,"banners/");const{error}=await sb.from("banners").insert({image_url:url,title:files.length==1?$("#bntitle").value.trim():"",sort:++n});if(error)throw error;ok++}
$("#bnfile").value=$("#bntitle").value="";msg(ok+" imagen(es) agregadas al carrusel")}catch(x){msg(x.message+" (se subieron "+ok+")",1)}$("#bnadd").disabled=false;await loadAll()};
/* subida múltiple de fotos de productos */
const norm=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\.[a-z0-9]+$/,"").replace(/[^a-z0-9]+/g," ").trim();
$("#multi").onclick=()=>$("#multif").click();
$("#multif").onchange=async()=>{const files=[...$("#multif").files];if(!files.length)return;
const cat=$("#fc").value||cats[0]?.slug;
const price=+prompt("Se subirán "+files.length+" fotos.\n\n• Si el nombre del archivo coincide con un producto (ej. «Aretes Círculo.jpg»), se pone la foto a ese producto.\n• Si no coincide, se crea un producto nuevo en la categoría «"+label(cat)+"» con el nombre del archivo.\n\nPrecio para los productos nuevos (S/):","25");
if(!(price>=0)){$("#multif").value="";return}
const P=$("#mprog");P.hidden=false;let upd=0,add=0,fail=0,sort=prods.reduce((m,p)=>Math.max(m,p.sort||0),0);
for(const [i,f] of files.entries()){P.textContent="Subiendo "+(i+1)+" de "+files.length+": "+f.name;
try{const url=await upload(f,900),key=norm(f.name),ex=prods.find(p=>norm(p.name)==key);
if(ex){const{error}=await sb.from("products").update({image_url:url}).eq("id",ex.id);if(error)throw error;upd++}
else{const name=f.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim();const{error}=await sb.from("products").insert({name:name.charAt(0).toUpperCase()+name.slice(1),category:cat,price,detail:"",image_url:url,motif:0,active:true,soldout:false,sort:++sort});if(error)throw error;add++}}catch(x){fail++}}
P.hidden=true;$("#multif").value="";msg(upd+" fotos asignadas, "+add+" productos nuevos"+(fail?", "+fail+" fallaron":""),!!fail);await loadAll()};

/* ---------- AJUSTES ---------- */
$("#ypsave").onclick=async()=>{const v=$("#yp").value.replace(/\D/g,"");if(v.length<9)return msg("Escribe el número de Yape",1);if(await up([{key:"yape",value:v}]))msg("Yape actualizado")};
$("#wasave").onclick=async()=>{const v=$("#wa").value.replace(/\D/g,"");if(v.length<9)return msg("Escribe el número con código de país, ej. 51933431802",1);if(await up([{key:"whatsapp",value:v}]))msg("WhatsApp actualizado")};
function rCats(){$("#clist").innerHTML=cats.map(c=>`<div class="row"><b style="width:110px">${esc(c.slug)}</b><input value="${esc(c.label)}" data-s="${esc(c.slug)}" style="flex:1"><button class="del" data-x="${esc(c.slug)}">Eliminar</button></div>`).join("")}
$("#clist").onchange=async e=>{if(!e.target.dataset.s)return;const{error}=await sb.from("categories").update({label:e.target.value.trim()}).eq("slug",e.target.dataset.s);msg(error?error.message:"Categoría actualizada",!!error)};
$("#clist").onclick=async e=>{const s=e.target.dataset.x;if(!s||!confirm("¿Eliminar la categoría? Solo se puede si no tiene productos."))return;const{error}=await sb.from("categories").delete().eq("slug",s);if(error)return msg("No se pudo: la categoría aún tiene productos.",1);loadAll()};
$("#cadd").onclick=async()=>{const slug=$("#cs").value.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-"),lb=$("#cl").value.trim();if(!slug||!lb)return msg("Completa clave y nombre",1);const{error}=await sb.from("categories").insert({slug,label:lb,sort:+$("#co").value||99});if(error)return msg(error.message,1);$("#cs").value=$("#cl").value="";loadAll()};
boot();

/* ---------- MODO EDICIÓN EN GRUPO ---------- */
let EM=false,ED={};
const nE=()=>Object.keys(ED).length;
function rowEdit(p){const o=ED[p.id]||{};p={...p,...o};return`<div class="row ${sel.has(p.id)?"sel":""}" style="flex-wrap:wrap;align-items:flex-end"><input type="checkbox" class="sl" data-id="${p.id}" ${sel.has(p.id)?"checked":""} style="width:auto"><div class="th">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:""}</div>
<label style="flex:2;min-width:160px">Nombre<input data-f="name" data-id="${p.id}" value="${esc(p.name)}"></label>
<label style="min-width:120px">Categoría<select data-f="category" data-id="${p.id}">${cats.map(c=>`<option value="${esc(c.slug)}" ${c.slug==p.category?"selected":""}>${esc(c.label)}</option>`).join("")}</select></label>
<label style="width:90px">Precio S/<input data-f="price" data-id="${p.id}" type="number" step="0.1" min="0" value="${p.price}"></label>
<label style="flex:1;min-width:130px">Detalle<input data-f="detail" data-id="${p.id}" value="${esc(p.detail||"")}"></label>
<label style="width:80px">Desc. %<input data-f="discount_pct" data-id="${p.id}" type="number" min="0" max="90" value="${+p.discount_pct||""}"></label>
<label style="width:90px">Costo S/<input data-f="cost" data-id="${p.id}" type="number" step="0.1" min="0" value="${p.cost??""}"></label></div>`}
function eBar(){$("#ebar").hidden=!EM;$("#emode").textContent=EM?"✏️ Salir de edición":"✏️ Editar todo";$("#esave").textContent="Guardar cambios"+(nE()?" ("+nE()+")":"");$("#ecnt").textContent=nE()?nE()+" producto(s) con cambios sin guardar":"Modo edición: cambia lo que quieras en cualquier fila"}
$("#emode").onclick=()=>{if(EM&&nE()&&!confirm("Tienes cambios sin guardar. ¿Salir y descartarlos?"))return;EM=!EM;ED={};eBar();rProd()};
$("#ecancel").onclick=()=>{ED={};EM=false;eBar();rProd()};
$("#plist").addEventListener("input",e=>{const t=e.target,f=t.dataset.f,id=t.dataset.id;if(!EM||!f)return;
const p=prods.find(x=>x.id==id);let v=t.value;if(f=="price")v=+v;else if(f=="discount_pct")v=+v||0;else if(f=="cost")v=v===""?null:+v;
const same=(p[f]??(f=="detail"?"":null))==v||(f=="discount_pct"&&(+p.discount_pct||0)==v);
ED[id]=ED[id]||{};if(same)delete ED[id][f];else ED[id][f]=v;if(!Object.keys(ED[id]).length)delete ED[id];eBar()});
$("#esave").onclick=async()=>{if(!nE())return msg("No hay cambios",1);
for(const [id,r] of Object.entries(ED)){if("name" in r&&!String(r.name).trim())return msg("Un nombre quedó vacío",1);if("price" in r&&!(r.price>=0))return msg("Un precio no es válido",1);if("discount_pct" in r&&(r.discount_pct<0||r.discount_pct>90))return msg("Descuento entre 0 y 90 %",1)}
$("#esave").disabled=true;let ok=0;
for(const [id,r] of Object.entries(ED)){const row={...r};if("discount_pct" in row&&!row.discount_pct)row.discount_ends=null;if("name" in row)row.name=row.name.trim();const{error}=await sb.from("products").update(row).eq("id",id);if(error){msg(error.message,1);break}ok++}
$("#esave").disabled=false;ED={};msg(ok+" producto(s) guardados");EM=true;await loadAll();eBar()};

$("#bsall").onchange=e=>{banners.forEach(b=>e.target.checked?selB.add(b.id):selB.delete(b.id));rBan()};
$("#bbar").onclick=async e=>{const a=e.target.dataset.bb;if(!a)return;const ids=[...selB];if(!ids.length)return msg("Marca primero las imágenes",1);
if(a=="del"){if(!confirm("¿Eliminar "+ids.length+" imagen(es) del carrusel? No se puede deshacer."))return;const{error}=await sb.from("banners").delete().in("id",ids);if(error)return msg(error.message,1);selB.clear();msg(ids.length+" eliminadas");return loadAll()}
const{error}=await sb.from("banners").update({active:a=="show"}).in("id",ids);if(error)return msg(error.message,1);msg("Listo");loadAll()};
/* ofertas guardadas: marcar y borrar */
$("#ocamps").addEventListener("change",e=>{if(e.target.dataset.sc){e.target.checked?selC.add(e.target.dataset.sc):selC.delete(e.target.dataset.sc)}});
$("#casl").onchange=e=>{$$("#ocamps [data-sc]").forEach(c=>{c.checked=e.target.checked;e.target.checked?selC.add(c.dataset.sc):selC.delete(c.dataset.sc)})};
$("#cadel").onclick=async()=>{const ids=[...selC];if(!ids.length)return msg("Marca primero las ofertas",1);if(!confirm("¿Eliminar "+ids.length+" oferta(s) guardadas?"))return;const{error}=await sb.from("campaigns").delete().in("id",ids);if(error)return msg(error.message,1);selC.clear();loadAll()};
