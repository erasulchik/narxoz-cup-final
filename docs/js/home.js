const popularDishes = document.querySelector("#popular-dishes");
const budget = document.querySelector("#picker-budget");
const category = document.querySelector("#picker-category");
const pickerAdd = document.querySelector("#pick-add");
const pickerPhoto = document.querySelector("#picker-photo");
let lastChoice;
function pickDish() {
  let matches = dishes.filter(
    (item) => item.price <= Number(budget.value) && (category.value === "any" || category.value === item.category),
  );
  if (matches.length > 1) matches = matches.filter((x) => x !== lastChoice);
  const item = matches[Math.floor(Math.random() * matches.length)];
  lastChoice = item;
  pickerPhoto.hidden = pickerAdd.hidden = !item;
  document.querySelector("#picker-name").textContent = item ? item.name : "No matches";
  document.querySelector("#picker-text").textContent = item
    ? item.description
    : "Try a higher budget or a different category.";
  document.querySelector("#picker-price").textContent = item ? formatPrice(item.price) : "";
  if (item) {
    pickerPhoto.src = item.image;
    pickerPhoto.alt = item.name;
    pickerAdd.dataset.add = item.id;
  }
}
budget.oninput = () => {
  document.querySelector("#picker-output").textContent = formatPrice(budget.value);
  if (lastChoice && lastChoice.price > Number(budget.value)) pickDish();
};
category.onchange = pickDish;
document.querySelector("#picker-form").onsubmit = (e) => {
  e.preventDefault();
  pickDish();
};
document.querySelector("#picker-button").disabled = true;
document.addEventListener("menuready", () => {
  popularDishes.replaceChildren(
    ...[1, 2, 3, 4, 5, 7, 9, 10]
      .map((id) => findDish(id))
      .filter(Boolean)
      .map(dishCard),
  );
  document.querySelector("#picker-button").disabled = false;
  pickDish();
});
