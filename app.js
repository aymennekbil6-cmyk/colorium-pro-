const seed=[
{id:"demo-1",name:"Rouleau Ravalement Panda 22 cm",category:"rollers",brand:"PANDA BROSSE",description:"رولو مخصص لأعمال الرڤالمون، بعرض 22 سم.",image_url:"assets/ravalement.jpg",price:null,show_price:false,stock:0},
{id:"demo-2",name:"Rouleau Fixateur Panda",category:"special",brand:"PANDA BROSSE",description:"رولو لتطبيق دهانات الطباعة والفيكساتور على الأسطح المنتظمة.",image_url:"assets/fixateur.jpg",price:null,show_price:false,stock:0},
{id:"demo-3",name:"Rouleau 3 en 1 Vernis • Laque • Epoxy",category:"special",brand:"PANDA BROSSE",description:"رولو للأسطح الملساء والمنتظمة، مخصص للورنيش واللاك والإيبوكسي.",image_url:"assets/vernis-epoxy.jpg",price:null,show_price:false,stock:0}
];
const cfg=window.COLORIUM_CONFIG||{},configured=cfg.SUPABASE_URL?.startsWith("https://")&&!cfg.SUPABASE_URL.includes("YOUR-PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
const sb=configured&&window.supabase?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
let products=seed,categories=[{slug:"rollers",name:"رولات الطلاء"},{slug:"special",name:"رولات متخصصة"}],cart=JSON.parse(localStorage.getItem("cp_cart")||"[]");
const money=n=>n==null?"السعر عند الطلب":new Intl.NumberFormat("fr-DZ").format(n)+" دج";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const priceLabel=p=>p.show_price&&p.price!=null?money(p.price):"السعر عند الطلب";
async function loadCatalog(){
 if(sb){
  const [pr,cr]=await Promise.all([sb.from("products").select("*").eq("published",true).order("created_at",{ascending:false}),sb.from("categories").select("*").order("sort_order").order("name")]);
  if(!pr.error)products=(pr.data||[]).map(p=>({...p,image:p.image_url}));
  if(!cr.error&&cr.data)categories=cr.data;
 }
 renderFilters();renderProducts();saveCart();
}
function renderFilters(active="all"){
 const el=document.getElementById("categoryFilters");
 el.innerHTML=`<button class="filter ${active==="all"?"active":""}" data-filter="all">الكل</button>`+categories.map(c=>`<button class="filter ${active===c.slug?"active":""}" data-filter="${esc(c.slug)}">${esc(c.name)}</button>`).join("");
 el.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{renderFilters(b.dataset.filter);renderProducts(b.dataset.filter)});
}
function renderProducts(filter="all"){
 const list=filter==="all"?products:products.filter(p=>p.category===filter);
 document.getElementById("productsGrid").innerHTML=list.map(p=>`<article class="product"><img src="${esc(p.image||p.image_url)}" alt="${esc(p.name)}"><div class="product-body"><span class="product-tag">${esc(p.brand||"COLORIUM PRO")}</span><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><div class="product-bottom"><span class="price">${priceLabel(p)}</span><button class="add" onclick="addToCart('${p.id}')">أضف للسلة +</button></div></div></article>`).join("")||'<p class="muted">لا توجد منتجات في هذا التصنيف حالياً.</p>';
 document.getElementById("productCount").textContent=list.length+" منتجات";
}
function saveCart(){localStorage.setItem("cp_cart",JSON.stringify(cart));document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);renderCart()}
function addToCart(id){let x=cart.find(x=>x.id===id);x?x.qty++:cart.push({id,qty:1});saveCart();openCart()}
function renderCart(){
 let box=document.getElementById("cartItems"),knownTotal=0,needsQuote=false;
 if(!cart.length)box.innerHTML='<p class="muted">السلة فارغة حالياً.</p>';
 else box.innerHTML=cart.map(c=>{let p=products.find(p=>p.id===c.id);if(!p)return "";if(p.show_price&&p.price!=null)knownTotal+=Number(p.price)*c.qty;else needsQuote=true;return `<div class="cart-row"><span>${esc(p.name)}<br><small>${priceLabel(p)}</small></span><span class="qty"><button onclick="changeQty('${p.id}',-1)">−</button> ${c.qty} <button onclick="changeQty('${p.id}',1)">+</button></span></div>`}).join("");
 document.getElementById("cartTotal").textContent=needsQuote?"يُحدد السعر النهائي بعد مراجعة الطلب":money(knownTotal);
}
function changeQty(id,n){let x=cart.find(x=>x.id===id);if(x)x.qty+=n;cart=cart.filter(x=>x.qty>0);saveCart()}
function openCart(){document.getElementById("cartOverlay").classList.add("show");document.getElementById("cartDrawer").classList.add("show")}
function closeCart(){document.getElementById("cartOverlay").classList.remove("show");document.getElementById("cartDrawer").classList.remove("show")}
document.getElementById("openCart").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;document.getElementById("cartOverlay").onclick=closeCart;
document.getElementById("checkoutBtn").onclick=()=>{if(!cart.length){alert("السلة فارغة");return}closeCart();document.getElementById("checkoutModal").classList.add("show")};
document.getElementById("closeCheckout").onclick=()=>document.getElementById("checkoutModal").classList.remove("show");
document.getElementById("closeSuccess").onclick=()=>document.getElementById("orderSuccessModal").classList.remove("show");
document.getElementById("checkoutForm").onsubmit=async e=>{
 e.preventDefault();
 if(!sb){alert("المتجر غير مربوط بقاعدة البيانات بعد. لن يتم تسجيل طلب غير محفوظ. أكمل ربط Supabase أولاً.");return}
 if(!cart.length){alert("السلة فارغة");return}
 const btn=document.getElementById("submitOrderBtn");btn.disabled=true;btn.textContent="جارٍ تسجيل الطلب...";
 try{
  let f=new FormData(e.target),items=cart.map(c=>{let p=products.find(p=>p.id===c.id);return {product_id:p.id,name:p.name,quantity:c.qty,unit_price:(p.show_price&&p.price!=null)?Number(p.price):null,price_visible:!!p.show_price}});
  let subtotal=items.reduce((s,i)=>s+(i.unit_price??0)*i.quantity,0),requires_quote=items.some(i=>i.unit_price===null);
  let order={customer_name:f.get("name"),phone:f.get("phone"),wilaya:f.get("wilaya"),municipality:"",address:f.get("address"),note:f.get("note")||"",items,subtotal,delivery_fee:0,total:subtotal,requires_quote,payment_method:"COD",status:"new"};
  const {error}=await sb.from("orders").insert(order);
  if(error)throw error;
  cart=[];saveCart();document.getElementById("checkoutModal").classList.remove("show");e.target.reset();
  document.getElementById("successOrderRef").textContent="تم تسجيل طلبك بنجاح";
  document.getElementById("orderSuccessModal").classList.add("show");
 }catch(err){alert("تعذر تسجيل الطلب: "+err.message)}
 finally{btn.disabled=false;btn.textContent="تأكيد الطلب"}
};
renderFilters();renderProducts();saveCart();loadCatalog();
