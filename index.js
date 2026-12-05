// ---------- Data produk (tukar mengikut produk sebenar) ----------
const PRODUCTS = [
  { id: 1, name: "Hoodie Klasik", price: 89.00 },
  { id: 2, name: "T-Shirt Grafik", price: 49.00 },
  { id: 3, name: "Cap Logo", price: 35.00 },
  { id: 4, name: "Tote Bag", price: 29.00 },
  { id: 5, name: "Beanie Hitam", price: 39.00 },
  { id: 6, name: "Sticker Pack", price: 12.00 },
];

const CART_KEY = "brand-anda-cart";
let cart = loadCart(); // { productId: qty }

// ---------- Elemen DOM ----------
const $ = (id) => document.getElementById(id);
const gate = $("gate");
const site = $("site");
const grid = $("productGrid");
const cartPanel = $("cartPanel");
const overlay = $("overlay");
const checkoutModal = $("checkoutModal");
const successModal = $("successModal");
const form = $("checkoutForm");

// ---------- Utiliti ----------
const formatRM = (n) => "RM " + n.toFixed(2);

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function cartLines() {
  return Object.entries(cart)
    .map(([id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === Number(id));
      return p ? { ...p, qty } : null;
    })
    .filter(Boolean);
}

function cartTotal() {
  return cartLines().reduce((sum, l) => sum + l.price * l.qty, 0);
}

// ---------- Halaman masuk ----------
$("enterBtn").addEventListener("click", () => {
  gate.classList.add("leaving");
  setTimeout(() => {
    gate.hidden = true;
    site.hidden = false;
  }, 600);
});

// ---------- Paparan produk ----------
function renderProducts() {
  grid.innerHTML = "";
  PRODUCTS.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-img">IMEJ PRODUK</div>
      <div class="card-body">
        <div class="card-name"></div>
        <div class="card-price">${formatRM(p.price)}</div>
        <button class="btn" type="button">Tambah ke troli</button>
      </div>`;
    card.querySelector(".card-name").textContent = p.name;
    card.querySelector("button").addEventListener("click", () => addToCart(p.id));
    grid.appendChild(card);
  });
}

// ---------- Troli ----------
function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  updateCartUI();
  openCart();
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  updateCartUI();
}

function removeItem(id) {
  delete cart[id];
  saveCart();
  updateCartUI();
}

function updateCartUI() {
  const lines = cartLines();
  const count = lines.reduce((s, l) => s + l.qty, 0);
  $("cartCount").textContent = count;
  $("cartTotal").textContent = formatRM(cartTotal());
  $("checkoutBtn").disabled = lines.length === 0;

  const box = $("cartItems");
  if (lines.length === 0) {
    box.innerHTML = '<p class="empty">Troli anda kosong.</p>';
    return;
  }
  box.innerHTML = "";
  lines.forEach((l) => {
    const item = document.createElement("div");
    item.className = "cart-item";
    item.innerHTML = `
      <div>
        <div class="name"></div>
        <div class="sub">${formatRM(l.price)} × ${l.qty}</div>
        <div class="qty">
          <button type="button" data-act="minus">−</button>
          <span>${l.qty}</span>
          <button type="button" data-act="plus">+</button>
          <button type="button" class="remove" data-act="remove">Buang</button>
        </div>
      </div>
      <strong>${formatRM(l.price * l.qty)}</strong>`;
    item.querySelector(".name").textContent = l.name;
    item.querySelector('[data-act="minus"]').addEventListener("click", () => changeQty(l.id, -1));
    item.querySelector('[data-act="plus"]').addEventListener("click", () => changeQty(l.id, 1));
    item.querySelector('[data-act="remove"]').addEventListener("click", () => removeItem(l.id));
    box.appendChild(item);
  });
}

function openCart() {
  cartPanel.classList.add("open");
  overlay.hidden = false;
  cartPanel.setAttribute("aria-hidden", "false");
}

function closeCart() {
  cartPanel.classList.remove("open");
  overlay.hidden = true;
  cartPanel.setAttribute("aria-hidden", "true");
}

$("cartToggle").addEventListener("click", openCart);
$("cartClose").addEventListener("click", closeCart);
overlay.addEventListener("click", () => {
  closeCart();
  closeCheckout();
});

// ---------- Checkout ----------
function openCheckout() {
  closeCart();
  $("payTotal").textContent = formatRM(cartTotal());
  $("formError").textContent = "";
  checkoutModal.hidden = false;
  overlay.hidden = false;
}

function closeCheckout() {
  checkoutModal.hidden = true;
  overlay.hidden = true;
}

$("checkoutBtn").addEventListener("click", openCheckout);
$("checkoutClose").addEventListener("click", closeCheckout);
$("successClose").addEventListener("click", () => {
  successModal.hidden = true;
  overlay.hidden = true;
});

// Tukar panel mengikut kaedah pembayaran
const panels = {
  debit: $("panelDebit"),
  duitnow: $("panelDuitnow"),
  cod: $("panelCod"),
};
form.querySelectorAll('input[name="bayar"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    Object.entries(panels).forEach(([key, el]) => {
      el.hidden = key !== radio.value;
    });
  });
});

// Format nombor kad: 4 digit setiap blok
form.kadNo.addEventListener("input", (e) => {
  const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
  e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
});

// Format tarikh luput: MM/YY
form.kadExp.addEventListener("input", (e) => {
  let v = e.target.value.replace(/\D/g, "").slice(0, 4);
  if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
  e.target.value = v;
});

function validate(data) {
  if (!data.nama.trim()) return "Sila masukkan nama penuh.";
  if (!/^(\+?60|0)[0-9]{8,10}$/.test(data.telefon.replace(/[\s-]/g, "")))
    return "Sila masukkan no. telefon yang sah.";
  if (!data.alamat.trim()) return "Sila masukkan alamat penghantaran.";

  if (data.bayar === "debit") {
    const no = data.kadNo.replace(/\s/g, "");
    if (!/^\d{13,19}$/.test(no)) return "No. kad tidak sah.";
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(data.kadExp)) return "Tarikh luput mesti MM/YY.";
    if (!/^\d{3,4}$/.test(data.kadCvv)) return "CVV tidak sah.";
  }
  if (data.bayar === "duitnow" && !data.bukti) {
    return "Sila muat naik bukti pembayaran DuitNow.";
  }
  return null;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries());
  data.bukti = fd.get("bukti") && fd.get("bukti").name ? fd.get("bukti") : null;

  const error = validate(data);
  if (error) {
    $("formError").textContent = error;
    return;
  }

  // Di sini sambungkan ke pembekal pembayaran / backend sebenar.
  // Jangan hantar data kad mentah ke pelayan sendiri tanpa PCI-DSS.
  const orderId = "BA" + Date.now().toString().slice(-7);
  const labels = { debit: "Kad Debit", duitnow: "DuitNow", cod: "COD" };

  $("orderInfo").textContent =
    `No. pesanan: ${orderId}. Kaedah: ${labels[data.bayar]}. ` +
    `Jumlah: ${formatRM(cartTotal())}. Kami akan hubungi anda untuk pengesahan.`;

  cart = {};
  saveCart();
  updateCartUI();
  form.reset();
  Object.entries(panels).forEach(([key, el]) => (el.hidden = key !== "debit"));
  closeCheckout();
  successModal.hidden = false;
  overlay.hidden = false;
});

// ---------- Mula ----------
renderProducts();
updateCartUI();
