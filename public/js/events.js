// Events page: event list, saved events, calendar, reservations and next-event ticket.
const $ = (s) => document.querySelector(s);
const FAV_KEY = "narxozCupFavourites";

const pad = (n) => String(n).padStart(2, "0");
const startOf = (e) => new Date(`${e.date}T${e.time}`);

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

let allEvents = [];
let favourites = read(FAV_KEY);

let savedOnly = false;
let festiveOnly = new URLSearchParams(location.search).get("season") === "newyear";
const festiveToggle = $("#festive-toggle");
function updateFestiveButton() {
  festiveToggle.classList.toggle("active", festiveOnly);
  festiveToggle.setAttribute("aria-pressed", String(festiveOnly));
}
festiveToggle.addEventListener("click", () => {
  festiveOnly = !festiveOnly;
  const url = new URL(location.href);
  if (festiveOnly) url.searchParams.set("season", "newyear");
  else url.searchParams.delete("season");
  history.replaceState(null, "", url);
  selectedDate = null;
  updateFestiveButton();
  renderEvents();
  renderCalendar();
});
updateFestiveButton();
let selectedDate = null;
let calYear = campusNow().getFullYear();
let calMonth = campusNow().getMonth();
let openedEvent = null;
let maxGuests = 10;

const eventList = $("#event-list");
const savedToggle = $("#saved-toggle");
const countText = $("#event-count");
const emptyMessage = $("#event-empty");
const statusBox = $("#event-status");
const clearDate = $("#clear-date");

async function loadEvents() {
  try {
    const response = await fetch("/api/events");
    if (!response.ok) throw new Error("Could not load events");
    allEvents = await response.json();
    const now = campusNow();
    allEvents.sort((a, b) => Number(startOf(a) <= now) - Number(startOf(b) <= now));
    favourites = favourites.filter((id) => allEvents.some((event) => event.id === id));
    statusBox.hidden = true;
  } catch (error) {
    console.error(error);
    statusBox.hidden = false;
    $(".ticket").hidden = true;
    statusBox.textContent = "Sorry, the events could not be loaded. Please try again later.";
    return;
  }
  init();
}

function seatsLeft(event) {
  return Math.max(0, event.capacity - event.booked);
}

function createSeats(event) {
  if (startOf(event) <= campusNow()) {
    const closed = document.createElement("small");
    closed.textContent = "Booking closed";
    return closed;
  }
  const left = seatsLeft(event);
  const wrap = document.createElement("div");
  wrap.className = left ? "seats" : "seats full";
  const bar = document.createElement("div");
  bar.className = "seats-bar";
  const fill = document.createElement("span");
  fill.style.setProperty("--filled", `${Math.round((1 - left / event.capacity) * 100)}%`);
  bar.append(fill);
  const label = document.createElement("small");
  label.textContent = left ? `${left} of ${event.capacity} seats left` : "Sold out";
  wrap.append(bar, label);
  return wrap;
}

function createCard(event) {
  const card = document.createElement("li");
  card.className = "event";
  card.dataset.id = event.id;

  const date = document.createElement("time");
  date.className = "event-date";
  date.dateTime = event.date;
  const day = document.createElement("strong");
  day.textContent = pad(startOf(event).getDate());
  date.append(day, startOf(event).toLocaleDateString("en-GB", { month: "short" }));

  const photo = document.createElement("img");
  photo.className = "event-photo";
  photo.onerror = () => {
    photo.onerror = null;
    photo.src = "img/hero.jpg";
  };
  photo.src = event.image;
  photo.alt = "";
  photo.loading = "lazy";

  const body = document.createElement("div");
  body.className = "event-body";
  const title = document.createElement("h3");
  title.textContent = event.title;
  const meta = document.createElement("p");
  meta.className = "event-meta";
  meta.textContent = `${event.time} · ${event.place}`;
  const description = document.createElement("p");
  description.textContent = event.description;
  if (event.is_new_year) {
    const tag = document.createElement("span");
    tag.className = "holiday-tag";
    tag.textContent = "New Year";
    body.append(tag);
  }
  body.append(title, meta, description, createSeats(event));

  const actions = document.createElement("div");
  actions.className = "event-actions";
  const fav = document.createElement("button");
  fav.type = "button";
  fav.className = "fav-btn";
  fav.dataset.action = "save";
  fav.setAttribute("aria-pressed", favourites.includes(event.id));
  fav.textContent = favourites.includes(event.id) ? "♥" : "♡";
  fav.setAttribute("aria-label", `Save ${event.title}`);
  const details = document.createElement("button");
  details.type = "button";
  details.className = "btn";
  details.dataset.action = "details";
  details.textContent = "Details";
  actions.append(fav, details);
  card.append(date, photo, body, actions);
  return card;
}

function renderEvents() {
  const query = $("#event-search").value.trim().toLowerCase();
  const category = $("#event-category").value;
  const visible = allEvents.filter(
    (e) =>
      `${e.title} ${e.description}`.toLowerCase().includes(query) &&
      (category === "all" || e.category === category) &&
      (!festiveOnly || e.is_new_year) &&
      (!savedOnly || favourites.includes(e.id)) &&
      (!selectedDate || e.date === selectedDate),
  );
  eventList.replaceChildren(...visible.map(createCard));
  emptyMessage.hidden = visible.length > 0;
  countText.textContent = `Showing ${visible.length} of ${allEvents.length} events`;
  clearDate.hidden = !selectedDate;
}

function updateSavedButton() {
  savedToggle.textContent = `♥ Saved (${favourites.length})`;
  savedToggle.classList.toggle("active", savedOnly);
  savedToggle.setAttribute("aria-pressed", String(savedOnly));
}

function toggleFavourite(id) {
  favourites = favourites.includes(id) ? favourites.filter((x) => x !== id) : [...favourites, id];
  write(FAV_KEY, favourites);
  updateSavedButton();
  renderEvents();
}

savedToggle.addEventListener("click", () => {
  savedOnly = !savedOnly;
  updateSavedButton();
  renderEvents();
});

eventList.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.closest(".event").dataset.id);
  if (button.dataset.action === "save") toggleFavourite(id);
  if (button.dataset.action === "details") openDialog(allEvents.find((x) => x.id === id));
});

const calTitle = $("#cal-title");
const calGrid = $("#cal-grid");

function renderCalendar() {
  const first = new Date(calYear, calMonth, 1);
  const total = new Date(calYear, calMonth + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const today = campusNow();
  calTitle.textContent = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(document.createElement("span"));
  for (let day = 1; day <= total; day++) {
    const iso = `${calYear}-${pad(calMonth + 1)}-${pad(day)}`;
    const count = allEvents.filter((e) => e.date === iso && (!festiveOnly || e.is_new_year)).length;
    const cell = document.createElement(count ? "button" : "span");
    cell.className = "cal-day";
    cell.textContent = day;
    if (today.getFullYear() === calYear && today.getMonth() === calMonth && today.getDate() === day)
      cell.classList.add("today");
    if (count) {
      cell.type = "button";
      cell.dataset.date = iso;
      cell.classList.add("has-event");
      cell.classList.toggle("selected", selectedDate === iso);
      cell.setAttribute("aria-pressed", String(selectedDate === iso));
      cell.setAttribute("aria-label", `${day}: ${count} events`);
    }
    cells.push(cell);
  }
  calGrid.replaceChildren(...cells);
}

$(".calendar").addEventListener("click", (e) => {
  const nav = e.target.closest("[data-step]");
  if (nav) {
    const date = new Date(calYear, calMonth + Number(nav.dataset.step), 1);
    calYear = date.getFullYear();
    calMonth = date.getMonth();
    renderCalendar();
    return;
  }
  const day = e.target.closest("button[data-date]");
  if (!day) return;
  selectedDate = selectedDate === day.dataset.date ? null : day.dataset.date;
  renderCalendar();
  renderEvents();
});

clearDate.addEventListener("click", () => {
  selectedDate = null;
  renderCalendar();
  renderEvents();
});

const dialog = $("#event-dialog");
const form = $("#reserve-form");
const successBox = $("#reserve-success");

function openDialog(event) {
  if (!event) return;
  openedEvent = event;
  const left = seatsLeft(event);
  maxGuests = Math.min(10, left);
  $("#dialog-photo").src = event.image;
  $("#dialog-title").textContent = event.title;
  $("#dialog-meta").textContent =
    `${startOf(event).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${event.time} · ${event.place}`;
  $("#dialog-text").textContent = event.description;
  $("#dialog-seats").textContent = left
    ? `${left} seats left. Maximum 10 guests per booking.`
    : "Sold out. Try another event.";
  form.reset();
  form.querySelectorAll(".field-error").forEach((x) => (x.textContent = ""));
  form.querySelectorAll("input").forEach((x) => x.classList.remove("invalid"));
  const closed = startOf(event) <= campusNow();
  if (closed) $("#dialog-seats").textContent = "Booking has closed for this event.";
  form.hidden = closed || !left;
  form.elements.guests.max = maxGuests;
  form.querySelector("button").disabled = false;
  successBox.hidden = true;
  dialog.showModal();
}

$("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});

function validateField(input) {
  input.setCustomValidity("");
  const value = input.value.trim();
  if (input.name === "name" && value.length < 2)
    input.setCustomValidity("Please enter your name (at least 2 letters).");
  else if (input.name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value))
    input.setCustomValidity("Enter a valid email address.");
  else if (input.name === "guests") {
    const n = Number(input.value);
    if (!Number.isInteger(n) || n < 1 || n > maxGuests)
      input.setCustomValidity(`Choose from 1 to ${maxGuests} guests.`);
  }
  const valid = input.checkValidity();
  $(`#err-${input.name}`).textContent = input.validationMessage;
  input.classList.toggle("invalid", !valid);
  return valid;
}

form.addEventListener("input", (e) => {
  if (e.target.name) validateField(e.target);
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const inputs = [...form.querySelectorAll("input")];
  const results = inputs.map(validateField);
  if (results.includes(false)) {
    inputs[results.indexOf(false)].focus();
    return;
  }
  const booking = {
    topic: "Event booking",
    eventId: openedEvent.id,
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    guests: Number(form.elements.guests.value),
  };
  const event = openedEvent;
  const submit = form.querySelector("button");
  submit.disabled = true;
  successBox.hidden = true;
  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    event.booked = result.booked;
    renderEvents();
    if (event !== openedEvent) return;
    form.hidden = true;
    successBox.textContent = `Thank you, ${booking.name}! Seats reserved for ${event.title} · ${booking.guests}.`;
    successBox.style.color = "";
    $("#dialog-seats").textContent = `${seatsLeft(event)} seats left.`;
  } catch (error) {
    if (event !== openedEvent) return;
    submit.disabled = false;
    successBox.style.color = "var(--red)";
    successBox.textContent = error.message || "Please try again.";
  }
  successBox.hidden = false;
});

function getNextEvent() {
  const now = campusNow();
  return allEvents.filter((e) => startOf(e) > now).sort((a, b) => startOf(a) - startOf(b))[0];
}

function updateCountdown() {
  const next = getNextEvent();
  $(".ticket-stub").hidden = !next;
  if (!next) {
    $("#ticket-title").textContent = "No upcoming events right now";
    $("#ticket-meta").textContent = "Check back soon.";
    $("#countdown").hidden = true;
    $("#ticket-details").hidden = true;
    return;
  }
  const start = startOf(next);
  const seconds = Math.max(0, Math.floor((start - campusNow()) / 1000));
  $("#ticket-day").textContent = pad(start.getDate());
  $("#ticket-month").textContent = start.toLocaleDateString("en-GB", { month: "long" });
  $("#ticket-title").textContent = next.title;
  $("#ticket-meta").textContent = `${next.time} · ${next.place}`;
  $("#cd-days").textContent = pad(Math.floor(seconds / 86400));
  $("#cd-hours").textContent = pad(Math.floor((seconds % 86400) / 3600));
  $("#cd-minutes").textContent = pad(Math.floor((seconds % 3600) / 60));
  $("#cd-seconds").textContent = pad(seconds % 60);
  $("#countdown").hidden = false;
  $("#ticket-details").hidden = false;
}

$("#ticket-details").addEventListener("click", () => openDialog(getNextEvent()));

function init() {
  const next = festiveOnly ? allEvents.find((event) => event.is_new_year) : getNextEvent();
  const base = next ? startOf(next) : campusNow();
  calYear = base.getFullYear();
  calMonth = base.getMonth();
  updateSavedButton();
  renderEvents();
  renderCalendar();
  updateCountdown();
  setInterval(updateCountdown, 1000);
}

$("#event-search").addEventListener("input", renderEvents);
$("#event-category").addEventListener("change", renderEvents);
loadEvents();
