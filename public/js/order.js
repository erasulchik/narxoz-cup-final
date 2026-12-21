// One menu and one order for all public pages.
const orderButton = document.querySelector("#order-bar");
const orderWindow = document.querySelector("#order-dialog");
const orderLines = document.querySelector("#order-lines");
const orderClear = document.querySelector("#order-clear");
const amount = new Intl.NumberFormat("ru-RU");
const formatPrice = (value) => amount.format(value) + " ₸";
const findDish = (id) => dishes.find((item) => item.id === Number(id));
let dishes = [],
  order = [],
  savedDishes = [];
let noticeTimer;
function notifyDish(text) {
  const el = document.querySelector("#notice");
  el.textContent = text;
  el.classList.add("visible");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => el.classList.remove("visible"), 2200);
}
function storedList(key) {
  try {
    const value = JSON.parse(getPref(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function syncOrder() {
  order = storedList("narxozCupOrder").filter(
    (x) => x && Number.isSafeInteger(x.id) && findDish(x.id) && Number.isSafeInteger(x.qty) && x.qty > 0,
  );
  savedDishes = storedList("narxozSavedDishes").filter((id) => findDish(id));
  updateCount();
  if (orderWindow.open) renderOrder();
  document
    .querySelectorAll("[data-save]")
    .forEach((el) => el.setAttribute("aria-pressed", savedDishes.includes(Number(el.dataset.save))));
  document.dispatchEvent(new Event("dishchange"));
}
function updateCount() {
  const count = order.reduce((sum, x) => sum + x.qty, 0);
  document.querySelector("#order-count").textContent = count;
  orderButton.setAttribute("aria-label", "My order, " + count + " items");
}
function changeQuantity(id, delta) {
  const line = order.find((x) => x.id === id);
  if (line) line.qty += delta;
  else if (delta > 0) order.push({ id, qty: delta });
  order = order.filter((x) => x.qty > 0);
  setPref("narxozCupOrder", JSON.stringify(order));
  updateCount();
  if (orderWindow.open) renderOrder();
  else notifyDish(findDish(id).name + " added to your order");
}
// Prices in the catalogue already include the New Year discount.
function savings(item) {
  return Math.max(0, (item.oldPrice ?? item.price) - item.price);
}

function renderOrder() {
  const active = document.activeElement.dataset;
  let total = 0,
    saved = 0;
  orderLines.replaceChildren(
    ...order.map(({ id, qty }) => {
      const item = findDish(id);
      total += item.price * qty;
      saved += savings(item) * qty;
      const row = document.createElement("li");
      row.className = "order-line";
      row.innerHTML = `<img alt=""><strong></strong><div class="stepper">
      <button data-id="${id}" data-step="-1">−</button>${qty}<button data-id="${id}" data-step="1">+</button>
      </div><b>${formatPrice(qty * item.price)}</b>`;
      row.querySelector("img").src = item.image;
      row.querySelector("strong").textContent = item.name;
      row
        .querySelectorAll("button")
        .forEach((b, i) => (b.ariaLabel = (i ? "Add one " : "Remove one ") + item.name));
      return row;
    }),
  );
  document.querySelector("#order-note").textContent = total
    ? "Show this list at the counter and pay when you pick up."
    : "Your order is empty. Add a dish to get started.";
  document.querySelector("#order-total").textContent = total ? "Total · " + formatPrice(total) : "";
  const savingsLine = document.querySelector("#order-savings");
  savingsLine.hidden = !saved;
  savingsLine.textContent = "You save · " + formatPrice(saved);
  orderClear.hidden = !total;
  if (active.step)
    (
      orderLines.querySelector(`[data-id="${active.id}"][data-step="${active.step}"]`) ||
      document.querySelector("#order-close")
    ).focus();
}
orderButton.onclick = () => {
  renderOrder();
  orderWindow.showModal();
};
orderWindow.onclick = (e) => {
  const b = e.target.closest("button[data-step]");
  if (b) changeQuantity(Number(b.dataset.id), Number(b.dataset.step));
  if (e.target === orderWindow || e.target.closest("#order-close")) orderWindow.close();
};
orderClear.onclick = () => {
  order = [];
  setPref("narxozCupOrder", "[]");
  updateCount();
  renderOrder();
  document.querySelector("#order-close").focus();
};

function dishCard(item) {
  const li = document.createElement("li");
  li.className = "dish";
  li.innerHTML = `<article>
    <div class="dish-media"><img alt="" loading="lazy">
      ${savings(item) ? `<span class="discount">${icon("snowflake")}<span class="sr-only">Savings </span>−${formatPrice(savings(item))}</span>` : ""}
      <button class="save" data-save="${item.id}" aria-pressed="${savedDishes.includes(item.id)}">${icon("heart")}</button>
    </div>
    <div class="dish-body"><h3></h3><p></p>
      <div class="dish-actions"><span class="price">${formatPrice(item.price)}</span>
      ${savings(item) ? "<s>" + formatPrice(item.oldPrice) + "</s>" : ""}
      <button class="add" data-add="${item.id}">${icon("plus")}</button></div>
    </div></article>`;
  li.querySelector("h3").textContent = item.name;
  li.querySelector("p").textContent = item.description;
  li.querySelector("img").src = item.image;
  li.querySelector(".add").ariaLabel = "Add " + item.name + " to order";
  li.querySelector(".save").ariaLabel = "Save " + item.name;
  return li;
}
document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) changeQuantity(Number(add.dataset.add), 1);
  const save = e.target.closest("[data-save]");
  if (!save) return;
  const id = Number(save.dataset.save);
  const on = !savedDishes.includes(id);
  savedDishes = on ? [...savedDishes, id] : savedDishes.filter((x) => x !== id);
  save.setAttribute("aria-pressed", on);
  setPref("narxozSavedDishes", JSON.stringify(savedDishes));
  notifyDish(on ? "Saved to Menu → Saved" : "Removed from saved dishes");
  document.dispatchEvent(new Event("dishchange"));
});
async function loadDishes() {
  orderButton.disabled = true;
  try {
    const response = await fetch("data/menu.json");
    if (!response.ok) throw Error("Menu unavailable");
    dishes = await response.json();
    syncOrder();
    orderButton.disabled = false;
    document.dispatchEvent(new Event("menuready"));
  } catch {
    document.querySelectorAll("#menu-status,#popular-dishes").forEach((el) => {
      el.hidden = false;
      el.innerHTML = 'Cannot load the menu. <button class="link-btn">Retry</button>';
      el.querySelector("button").onclick = loadDishes;
    });
  }
}
window.addEventListener("storage", syncOrder);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) syncOrder();
});
document.addEventListener("DOMContentLoaded", loadDishes);
