const paths = {
  snowflake:
    "M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4 10.5 7.5 9.4 6.7 6M17.3 18 16.5 14.6 20 13.5M4 13.5l3.5 1.1L6.7 18M17.3 6l-.8 3.4 3.5 1.1",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  bag: "M4 7.5h16l1 12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm4 2V6a4 4 0 0 1 8 0v3.5",
  moon: "M21 14a9.5 9.5 0 0 1-11-11A9.5 9.5 0 1 0 21 14Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  right: "M4 12H20m-7-7 7 7-7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  up: "M12 20V4m-7 7 7-7 7 7",
  heart: "M12 21S2 15 2 8.5C2 3 9 1 12 6.5 15 1 22 3 22 8.5 22 15 12 21 12 21Z",
  plus: "M4 12h16M12 4v16",
  close: "M5 5l14 14M19 5 5 19",
};
function icon(name) {
  return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
function getPref(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function setPref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* session only */
  }
}
const themeButton = document.querySelector("#theme-toggle");
function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  themeButton.innerHTML = icon(dark ? "sun" : "moon");
  themeButton.setAttribute("aria-label", dark ? "Use light theme" : "Use dark theme");
}
applyTheme(getPref("narxozCupTheme") === "dark");
themeButton.onclick = () => {
  const dark = !document.body.classList.contains("dark");
  applyTheme(dark);
  setPref("narxozCupTheme", dark ? "dark" : "light");
};
const toTop = document.querySelector("#to-top");
window.addEventListener("scroll", () => toTop.classList.toggle("visible", scrollY > 500));
toTop.onclick = () => window.scrollTo({ top: 0 });
const burger = document.querySelector("#burger");
const mainNav = document.querySelector("#main-nav");
function setMenuOpen(isOpen) {
  mainNav.classList.toggle("open", isOpen);
  burger.classList.toggle("open", isOpen);
  burger.setAttribute("aria-expanded", isOpen);
}
burger.onclick = () => setMenuOpen(!mainNav.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!burger.contains(e.target)) setMenuOpen(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mainNav.classList.contains("open")) {
    setMenuOpen(false);
    burger.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!mainNav.contains(e.target) && !burger.contains(e.target)) setMenuOpen(false);
});

// Use the campus clock even for visitors in other time zones.
const campusClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Almaty",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
});
function campusNow() {
  const parts = Object.fromEntries(
    campusClock.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)]),
  );
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}
function updateOpenStatus() {
  const now = campusNow();
  const day = now.getDay(),
    hour = now.getHours();
  const open = day === 6 ? 9 : 8,
    close = day === 6 ? 15 : 19;
  const isOpen = day !== 0 && hour >= open && hour < close;
  const next = !day
    ? "tomorrow at 08:00"
    : hour < open
      ? `today at 0${open}:00`
      : day === 6
        ? "Monday at 08:00"
        : day === 5
          ? "tomorrow at 09:00"
          : "tomorrow at 08:00";
  document.querySelectorAll("[data-open-status]").forEach((el) => {
    el.classList.toggle("is-open", isOpen);
    el.innerHTML = isOpen ? `<b>Open now</b> · Until ${close}:00` : `<b>Closed</b> · Opens ${next}`;
  });
}
updateOpenStatus();
setInterval(updateOpenStatus, 60000);
