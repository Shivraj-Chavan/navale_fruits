const WHATSAPP_NUMBER = "918329155157";
const products = [
  {id:"apple",name:"Fresh Apples",category:"fruits",label:"Fresh pick",desc:"Crisp, juicy everyday fruit.",price:180,unit:"per kg",image:"https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=85"},
  {id:"banana",name:"Fresh Bananas",category:"fruits",label:"Daily favourite",desc:"A handy fruit for every day.",price:60,unit:"per dozen",image:"https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85"},
  {id:"tomato",name:"Fresh Tomatoes",category:"vegetables",label:"Kitchen essential",desc:"A staple for everyday cooking.",price:40,unit:"per kg",image:"https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=85"},
  {id:"vegetables",name:"Seasonal Vegetables",category:"vegetables",label:"Seasonal",desc:"Ask us what is fresh today.",price:80,unit:"per pack",image:"https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=85"},
  {id:"jowar",name:"Jowar",category:"grains",label:"Selected grain",desc:"A versatile grain for your pantry.",price:70,unit:"per kg",image:"https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85"},
  {id:"bajra",name:"Bajra",category:"grains",label:"Selected grain",desc:"A traditional kitchen staple.",price:60,unit:"per kg",image:"https://images.unsplash.com/photo-1601593768790-9d6c6c0b8f1c?auto=format&fit=crop&w=800&q=85"},
  {id:"wheat",name:"Wheat",category:"grains",label:"Everyday staple",desc:"A pantry essential for home cooking.",price:45,unit:"per kg",image:"https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85"},
  {id:"indrayani",name:"Indrayani Rice",category:"rice",label:"Premium quality",desc:"Selected rice for everyday meals.",price:80,unit:"per kg",image:"https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85"},
  {id:"wadkolam",name:"Wadkolam Rice",category:"rice",label:"Quality rice",desc:"A familiar favourite for the family table.",price:90,unit:"per kg",image:"https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=85"},
  {id:"tukda",name:"Tukda Rice",category:"rice",label:"Everyday value",desc:"A versatile rice choice for daily cooking.",price:45,unit:"per kg",image:"https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85"},
  {id:"amrut",name:"Amrut Bakery Special",category:"bakery",label:"No maida",desc:"Traditional recipe with jaggery, pure ghee and wheat.",price:180,unit:"per pack",image:"assets/navale-banner.png"},
  {id:"amrut-bites",name:"Amrut Bakery Favourites",category:"bakery",label:"Traditional taste",desc:"Ask the store about today's available varieties.",price:200,unit:"per pack",image:"assets/navale-banner.png"}
];
const categoryNames = {fruits:"Fruits",vegetables:"Vegetables",grains:"Grains",rice:"Rice",bakery:"Amrut Bakery"};
let activeCategory = "all";
let cart = {};
const $ = id => document.getElementById(id);
const money = amount => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(amount);

function renderProducts(){
  const term = $("searchInput").value.trim().toLowerCase();
  const filtered = products.filter(p => (activeCategory === "all" || p.category === activeCategory) && [p.name,p.desc,p.category,p.label].join(" ").toLowerCase().includes(term));
  $("productGrid").innerHTML = filtered.map(p => `
    <article class="product-card">
      <div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='assets/navale-banner.png'"><span class="product-tag">${p.label}</span></div>
      <div class="product-body"><div class="product-category">${categoryNames[p.category]}</div><h3>${p.name}</h3><p class="product-desc">${p.desc}</p>
      <div class="product-bottom"><div class="product-price">${money(p.price)} <small>${p.unit}</small></div><button class="add-btn" data-add="${p.id}">＋ Add</button></div></div>
    </article>`).join("");
  $("emptyState").hidden = filtered.length !== 0;
}
function renderCart(){
  const items = Object.entries(cart).filter(([,qty])=>qty>0);
  const count = items.reduce((sum,[,qty])=>sum+qty,0);
  const subtotal = items.reduce((sum,[id,qty])=>sum+products.find(p=>p.id===id).price*qty,0);
  $("cartCount").textContent = count;
  $("drawerCount").textContent = `(${count})`;
  $("cartItems").innerHTML = items.map(([id,qty])=>{
    const p=products.find(item=>item.id===id);
    return `<div class="cart-row"><div class="cart-thumb"><img src="${p.image}" alt="" onerror="this.onerror=null;this.src='assets/navale-banner.png'"></div><div><h3>${p.name}</h3><small>${money(p.price)} ${p.unit}</small><div class="qty-control"><button data-qty="${id}" data-change="-1" aria-label="Decrease ${p.name} quantity">−</button><span>${qty}</span><button data-qty="${id}" data-change="1" aria-label="Increase ${p.name} quantity">＋</button></div></div><div class="cart-row-price">${money(p.price*qty)}</div></div>`;
  }).join("");
  $("cartEmpty").hidden = items.length > 0;
  $("cartBottom").hidden = items.length === 0;
  $("cartSubtotal").textContent = money(subtotal);
}
function toast(message){
  $("toast").textContent=message;$("toast").classList.add("show");
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.remove("show"),2200);
}
function openCart(){ $("cartDrawer").hidden=false;$("cartOverlay").hidden=false;document.body.style.overflow="hidden"; }
function closeCart(){ $("cartDrawer").hidden=true;$("cartOverlay").hidden=true;document.body.style.overflow=""; }
function openCheckout(){ if(!Object.keys(cart).length){toast("Add products to your cart first.");return;} $("checkoutModal").hidden=false; }
function closeCheckout(){ $("checkoutModal").hidden=true; }
function orderMessage(data){
  const lines=Object.entries(cart).filter(([,qty])=>qty>0).map(([id,qty])=>{const p=products.find(x=>x.id===id);return `• ${p.name} — ${qty} × ${money(p.price)} (${p.unit}) = ${money(p.price*qty)}`;});
  const total=Object.entries(cart).reduce((sum,[id,qty])=>sum+products.find(p=>p.id===id).price*qty,0);
  return `Hello Navale Fruits & Vegetables! I'd like to place an order.\n\n*ORDER ITEMS*\n${lines.join("\n")}\n\n*Estimated subtotal: ${money(total)}*\nPayment: Cash on Delivery\n\n*CUSTOMER DETAILS*\nName: ${data.name}\nMobile: ${data.phone}\nAddress: ${data.address}\n${data.note?`Order note: ${data.note}\n`:""}\nPlease confirm availability, final price and delivery details. Thank you!`;
}
$("productGrid").addEventListener("click",e=>{
  const btn=e.target.closest("[data-add]");if(!btn)return;
  const id=btn.dataset.add;cart[id]=(cart[id]||0)+1;renderCart();toast(`${products.find(p=>p.id===id).name} added to cart`);
});
$("cartItems").addEventListener("click",e=>{
  const btn=e.target.closest("[data-qty]");if(!btn)return;
  const id=btn.dataset.qty;cart[id]=(cart[id]||0)+Number(btn.dataset.change);if(cart[id]<=0)delete cart[id];renderCart();
});
$("categoryTabs").addEventListener("click",e=>{
  const btn=e.target.closest("[data-category]");if(!btn)return;
  activeCategory=btn.dataset.category;
  document.querySelectorAll(".category-tab").forEach(el=>el.classList.toggle("active",el===btn));
  renderProducts();
});
$("searchInput").addEventListener("input",renderProducts);
$("openCart").addEventListener("click",openCart);
$("closeCart").addEventListener("click",closeCart);
$("cartOverlay").addEventListener("click",closeCart);
$("continueShopping").addEventListener("click",closeCart);
$("checkoutBtn").addEventListener("click",openCheckout);
$("closeCheckout").addEventListener("click",closeCheckout);
$("modalBackdrop").addEventListener("click",closeCheckout);
$("checkoutForm").addEventListener("submit",e=>{
  e.preventDefault();
  if(!e.currentTarget.reportValidity())return;
  const data={name:$("customerName").value.trim(),phone:$("customerPhone").value.trim(),address:$("customerAddress").value.trim(),note:$("customerNote").value.trim()};
  if(!/^[0-9+\-\s]{10,15}$/.test(data.phone)){toast("Please enter a valid mobile number.");return;}
  const url=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderMessage(data))}`;
  window.open(url,"_blank","noopener");
  closeCheckout();closeCart();
  toast("Order message prepared. Send it in WhatsApp to confirm.");
});
document.querySelectorAll("[data-jump-category]").forEach(el=>el.addEventListener("click",()=>{
  activeCategory=el.dataset.jumpCategory;
  document.querySelectorAll(".category-tab").forEach(tab=>tab.classList.toggle("active",tab.dataset.category===activeCategory));
  renderProducts();
}));
$("menuToggle").addEventListener("click",()=>{
  const nav=$("mainNav");const open=nav.classList.toggle("open");
  $("menuToggle").setAttribute("aria-expanded",String(open));
});
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>{$("mainNav").classList.remove("open");$("menuToggle").setAttribute("aria-expanded","false");}));
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeCart();closeCheckout();}});
$("year").textContent=new Date().getFullYear();
renderProducts();renderCart();
