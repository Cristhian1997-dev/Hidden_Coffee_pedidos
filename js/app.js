// ===============================
// Estado (la “memoria” del carrito)
// ===============================
const state = {
  cart: [], // items: {key, id, name, basePrice, milkId, milkLabel, milkExtra, qty}
  selectedCategory: "all",
  search: "",
  pendingProduct: null, // producto que se está configurando en el modal de leche
  fulfillment: "delivery" // delivery | pickup | table
};

// Helpers DOM
const $ = (id) => document.getElementById(id);
const NO_MILK = { id: "none", label: "", extra: 0 }
const OPEN_TIME = "08:00";
const CLOSE_TIME = "20:00";


function timeToMinutes(hhmm){
    //hhmm: "HH:MM"
    if(!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
    const [h, m] = hhmm.split(":").map(Number);
    if(h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
}

function isWithinBusinessHours(hhmm){
    const t = timeToMinutes(hhmm);
    const open = timeToMinutes(OPEN_TIME);
    const close = timeToMinutes(CLOSE_TIME);
    if(t === null) return false;
    return t >= open && t <= close;
}

// ===============================
// Utilidades
// ===============================
function money(q){
  const n = Number(q);
  if (!Number.isFinite(n)) return "Q0";
  return `Q${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

function toast(msg){
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

// Crea una “llave única” para diferenciar Espresso + entera VS Espresso + almendra
function buildKey(productId, milkId){
  return `${productId}__${milkId}`;
}

function cartCount(){
  return state.cart.reduce((acc, it) => acc + it.qty, 0);
}

function cartTotal(){
  return state.cart.reduce((acc, it) => {
    const unit = it.basePrice + it.milkExtra;
    return acc + unit * it.qty;
  }, 0);
}

// ===============================
// Render del menú
// ===============================
function getAllItems(){
  const out = [];
  MENU.categories.forEach(cat => {
    cat.items.forEach(it => out.push({ ...it, categoryId: cat.id, categoryName: cat.name }));
  });
  return out;
}

function renderChips(){
  const wrap = $("categoryChips");
  wrap.innerHTML = "";

  const allBtn = document.createElement("button");
  allBtn.className = "chip" + (state.selectedCategory === "all" ? " active" : "");
  allBtn.textContent = "Todo";
  allBtn.onclick = () => { state.selectedCategory = "all"; renderMenu(); renderChips(); };
  wrap.appendChild(allBtn);

  MENU.categories.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "chip" + (state.selectedCategory === cat.id ? " active" : "");
    btn.textContent = cat.name;
    btn.onclick = () => { state.selectedCategory = cat.id; renderMenu(); renderChips(); };
    wrap.appendChild(btn);
  });
}

function renderMenu(){
  const grid = $("menuGrid");
  grid.innerHTML = "";

  const q = state.search.trim().toLowerCase();
  const all = getAllItems();

  const filtered = all.filter(p => {
    const matchCat = state.selectedCategory === "all" || p.categoryId === state.selectedCategory;
    const matchSearch = !q || p.name.toLowerCase().includes(q) || (p.desc || "").toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  filtered.forEach(p => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h4");
    title.textContent = p.name;

    const desc = document.createElement("p");
    desc.textContent = p.desc || "";

    const row = document.createElement("div");
    row.className = "row";

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = money(p.price);

    // Botón (solo desktop, en móvil se oculta por CSS)
    const btn = document.createElement("button");
    btn.className = "add-btn";
    btn.type = "button";
    btn.textContent = "Agregar";

    // Acción: abrir modal de leche
    const open = () =>{
        if(p.needsMilk){
            openMilkModal(p);
        } else {
            addToCart(p, NO_MILK);
            toast("Agregado al Carrito.");
        }
    }
    btn.onclick = (e) => { e.stopPropagation(); open(); };
    card.onclick = open; // en móvil funciona por tap al card

    row.appendChild(price);
    row.appendChild(btn);

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(row);

    grid.appendChild(card);
  });

  if (filtered.length === 0){
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "No hay resultados.";
    grid.appendChild(p);
  }
}

// ===============================
// Modal de leche (reemplaza prompt())
// ===============================
function openMilkModal(product){
  state.pendingProduct = product;

  $("milkTitle").textContent = `Leche para: ${product.name}`;
  const body = $("milkBody");
  body.innerHTML = "";

  // Creamos radios con opciones
  MENU.milkOptions.forEach((opt, idx) => {
    const label = document.createElement("label");
    label.className = "option";

    const left = document.createElement("div");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "milk";
    radio.value = opt.id;
    radio.checked = idx === 0;

    const txt = document.createElement("span");
    txt.textContent = opt.label;

    left.appendChild(radio);
    left.appendChild(txt);

    const extra = document.createElement("div");
    extra.className = "extra";
    extra.textContent = opt.extra > 0 ? `+${money(opt.extra)}` : "";

    label.appendChild(left);
    label.appendChild(extra);
    body.appendChild(label);
  });

  showModal("milkModal");
}

function closeMilkModal(){
  hideModal("milkModal");
  state.pendingProduct = null;
}

function confirmMilk(){
  const product = state.pendingProduct;
  if (!product) return;

  const checked = document.querySelector('input[name="milk"]:checked');
  const milkId = checked ? checked.value : MENU.milkOptions[0].id;

  const milk = MENU.milkOptions.find(m => m.id === milkId) || MENU.milkOptions[0];

  addToCart(product, milk);
  closeMilkModal();
  toast("Agregado al carrito ✅");
}

// ===============================
// Carrito
// ===============================
function addToCart(product, milk){
  const key = buildKey(product.id, milk.id);

  const found = state.cart.find(it => it.key === key);
  if (found){
    found.qty += 1;
  } else {
    state.cart.push({
      key,
      id: product.id,
      name: product.name,
      basePrice: product.price,
      milkId: milk.id,
      milkLabel: milk.label,
      milkExtra: milk.extra,
      qty: 1
    });
  }
  renderCart();
}

function changeQty(key, delta){
  const it = state.cart.find(x => x.key === key);
  if (!it) return;
  it.qty += delta;
  if (it.qty <= 0) state.cart = state.cart.filter(x => x.key !== key);
  renderCart();
}

function removeItem(key){
  state.cart = state.cart.filter(x => x.key !== key);
  renderCart();
}

function resetOrder(){
  // Vaciar carrito
  state.cart = [];
  renderCart();          // actualiza lista, total y burbuja

  // Resetear formulario
  const form = $("checkoutForm");
  if (form) form.reset();

  // Volver a “Entrega” por defecto y limpiar campos visibles
  setFulfillment("delivery");

  // Cerrar modales/drawer por si acaso
  closeCheckout();
  closeCart();

  toast("Pedido enviado. Carrito reiniciado ✅");
}


function renderCart(){
  $("cartBadge").textContent = cartCount();
  $("cartTotal").textContent = money(cartTotal());

  const wrap = $("cartItems");
  wrap.innerHTML = "";

  if (state.cart.length === 0){
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Tu carrito está vacío.";
    wrap.appendChild(p);
    return;
  }

  state.cart.forEach(it => {
    const div = document.createElement("div");
    div.className = "cart-item";

    const top = document.createElement("div");
    top.className = "top";

    const left = document.createElement("div");
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = it.name;

    const meta = document.createElement("div");
    meta.className = "meta";
    const unit = it.basePrice + it.milkExtra;
    if(it.milkID === "none" || !it.milkLabel){
        meta.textContent = `Unit: ${money(unit)}`;
    } else{
        meta.textContent = `${it.milkLaber}${it.milkExtra > 0 ? `(+${money(it.milkExtra)})`: ""} • Unit: ${money(unit)}`;
    }

    left.appendChild(name);
    left.appendChild(meta);

    const right = document.createElement("button");
    right.className = "icon-btn";
    right.type = "button";
    right.textContent = "🗑";
    right.onclick = () => removeItem(it.key);

    top.appendChild(left);
    top.appendChild(right);

    const qty = document.createElement("div");
    qty.className = "qty";

    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.onclick = () => changeQty(it.key, -1);

    const n = document.createElement("div");
    n.className = "n";
    n.textContent = it.qty;

    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.onclick = () => changeQty(it.key, +1);

    qty.appendChild(minus);
    qty.appendChild(n);
    qty.appendChild(plus);

    div.appendChild(top);
    div.appendChild(qty);
    wrap.appendChild(div);
  });
}

// ===============================
// Drawer + Modales (mostrar/ocultar)
// ===============================
function openCart(){
  const d = $("cartDrawer");
  d.classList.add("show");
  d.setAttribute("aria-hidden", "false");
}
function closeCart(){
  const d = $("cartDrawer");
  d.classList.remove("show");
  d.setAttribute("aria-hidden", "true");
}

function showModal(id){
  const m = $(id);
  m.classList.add("show");
  m.setAttribute("aria-hidden", "false");
}
function hideModal(id){
  const m = $(id);
  m.classList.remove("show");
  m.setAttribute("aria-hidden", "true");
}

// ===============================
// Checkout (validación + WhatsApp)
// ===============================
function setFulfillment(type){
  state.fulfillment = type;

  // botones activos
  document.querySelectorAll("#fulfillment .seg").forEach(b => {
    b.classList.toggle("active", b.dataset.type === type);
  });

  // campos visibles
  $("deliveryFields").classList.toggle("hidden", type !== "delivery");
  $("pickupFields").classList.toggle("hidden", type !== "pickup");
  $("tableFields").classList.toggle("hidden", type !== "table");
}

function clearErrors(){
  document.querySelectorAll(".error").forEach(e => e.textContent = "");
}

function setError(key, msg){
  const el = document.querySelector(`[data-err="${key}"]`);
  if (el) el.textContent = msg;
}

function validateCheckout(){
  clearErrors();
  let ok = true;

  const name = $("name").value.trim();
  const phone = $("phone").value.trim();
  const address = $("address").value.trim();
  const pickupTime = $("pickupTime").value;
  const people = $("tablePeople").value.trim();
  const tableTime = $("tableTime").value;

  if (!name){ setError("name", "Escribí tu nombre."); ok = false; }
  if (!phone){ setError("phone", "Escribí tu teléfono."); ok = false; }

  if (state.fulfillment === "delivery"){
    if (!address){ setError("address", "Escribí tu dirección para entrega."); ok = false; }
  }

  if (state.fulfillment === "pickup") {
  // 1) Obligatorio
    if (!pickupTime) {
        setError("pickupTime", "Elegí una hora para recoger.");
        ok = false;
    }
    // 2) Rango permitido
    else if (!isWithinBusinessHours(pickupTime)) {
        setError("pickupTime", `Hora fuera de horario (${OPEN_TIME}-${CLOSE_TIME}).`);
        ok = false;
    }
  }


  if(state.fulfillment === "table"){
    const nPeople = Number(people);

    if(!people || !Number.isFinite(nPeople) || nPeople <= 0){
        setError("table", "Ingresá un número válido de persona.");
        ok = false;
    }

    if(!tableTime){
        setError("table", "Eligí una hora para la reserva.");
        ok = false;
    } else if(!isWithinBusinessHours(tableTime)){
        setError("table", `Hora fuera de horario (${OPEN_TIME}-${CLOSE_TIME}).`);
        ok = false;
    }
  }

  return ok;
}

function buildWhatsappMessage(){
  const name = $("name").value.trim();
  const phone = $("phone").value.trim();
  const notes = $("notes").value.trim();

  const pickupTime = $("pickupTime").value.trim();
  const address = $("address").value.trim();
  const people = $("tablePeople").value.trim();
  const tableTime = $("tableTime").value.trim();
  

  let fText = "";
  if (state.fulfillment === "delivery") fText = `Entrega: ${address}`;
  if (state.fulfillment === "pickup") fText = `Recoger${pickupTime ? ` a las ${pickupTime}` : ""}`;
  if (state.fulfillment === "table") fText = `Reservar mesa: ${people} personas, ${tableTime}`;

  const lines = [];
  lines.push("*Hidden Coffee - Pedido*");
  lines.push("");
  lines.push(`Nombre: ${name}`);
  lines.push(`Teléfono: ${phone}`);
  lines.push(`Tipo: ${fText}`);
  lines.push("");

  lines.push("*Items:*");
  state.cart.forEach(it => {
    const unit = it.basePrice + it.milkExtra;
    const sub = unit * it.qty;
    const milkText = (it.milkId === "none" || !it.milkLabel)
    ? ""
    : ` (${it.milkLabel}${it.milkExtra ? ` +Q${it.milkExtra}` : ""})`;

    lines.push(`- ${it.qty}x ${it.name}${milkText} = ${money(sub)}`);

  });

  lines.push("");
  lines.push(`*Total: ${money(cartTotal())}*`);

  if (notes){
    lines.push("");
    lines.push(`*Notas:* ${notes}`);
  }

  return lines.join("\n");
}

function openCheckout(){
  if (state.cart.length === 0){
    toast("Agregá algo al carrito primero 🙂");
    return;
  }
  showModal("checkoutModal");
}

function closeCheckout(){
  hideModal("checkoutModal");
}

function submitCheckout(e){
  e.preventDefault();

  if (!validateCheckout()){
    toast("Revisá los campos marcados ❗");
    return;
  }

  const msg = buildWhatsappMessage();
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  // Abrimos WhatsApp con el mensaje listo
  window.open(url, "_blank", "noopener");

  resetOrder();
  toast("Abriendo WhatsApp… ✅");
  closeCheckout();
  closeCart();
}

// ===============================
// Eventos
// ===============================
function init(){
  renderChips();
  renderMenu();
  renderCart();

  $("search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderMenu();
  });

  // Drawer carrito
  $("cartBtn").onclick = openCart;
  $("closeCartBtn").onclick = closeCart;
  $("drawerBackdrop").onclick = closeCart;

  // Modal leche
  $("closeMilkModal").onclick = closeMilkModal;
  $("cancelMilk").onclick = closeMilkModal;
  $("confirmMilk").onclick = confirmMilk;
  $("milkModal").addEventListener("click", (e) => {
    if (e.target.id === "milkModal") closeMilkModal();
  });

  // Checkout
  $("checkoutBtn").onclick = openCheckout;
  $("closeCheckoutModal").onclick = closeCheckout;
  $("cancelCheckout").onclick = closeCheckout;

  // Segmented fulfillment
  document.querySelectorAll("#fulfillment .seg").forEach(btn => {
    btn.addEventListener("click", () => setFulfillment(btn.dataset.type));
  });

  setFulfillment("delivery");

  $("checkoutForm").addEventListener("submit", submitCheckout);

  // Cerrar modal al tocar el fondo
  $("checkoutModal").addEventListener("click", (e) => {
    if (e.target.id === "checkoutModal") closeCheckout();
  });
}

init();

