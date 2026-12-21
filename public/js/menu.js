const search = document.querySelector("#menu-search");
const limit = document.querySelector("#menu-max");
const sort = document.querySelector("#menu-sort");
const filters = document.querySelector("#menu-filters");
let category = "all";
const sorters = {
  default: (a, b) => a.id - b.id,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};
function renderMenu() {
  const query = search.value.trim().toLowerCase();
  const visible = dishes
    .filter(
      (item) =>
        (category === "all" ||
          category === item.category ||
          (category === "saved" && savedDishes.includes(item.id))) &&
        item.price <= Number(limit.value) &&
        (item.name + " " + item.description).toLowerCase().includes(query),
    )
    .sort(sorters[sort.value]);
  document.querySelector("#menu-max-output").textContent = formatPrice(limit.value);
  document.querySelector("#menu-board").replaceChildren(...visible.map(dishCard));
  document.querySelector("#menu-empty").hidden = visible.length > 0;
  document.querySelector("#menu-status").hidden = true;
}
function changeCategory() {
  const key = location.hash.slice(1);
  filters.querySelectorAll("button").forEach((b) => {
    const active = b.dataset.category === (key === "combos" ? "combo" : key || "all");
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", active);
  });
  category = filters.querySelector(".active")?.dataset.category || "all";
  renderMenu();
}
filters.onclick = (e) => {
  const button = e.target.closest("[data-category]");
  if (button) location.hash = button.dataset.category === "combo" ? "combos" : button.dataset.category;
};
document.querySelector("#reset-menu").onclick = () => {
  search.value = "";
  limit.value = limit.max;
  sort.value = "default";
  history.replaceState(null, "", location.pathname);
  changeCategory();
};
search.oninput = limit.oninput = sort.onchange = renderMenu;
window.addEventListener("hashchange", changeCategory);
document.addEventListener("menuready", changeCategory);
document.addEventListener("dishchange", () => {
  if (category === "saved") renderMenu();
});
