// Seasonal decoration is independent of the colour theme, prices and event data.
const seasonButton = document.querySelector("#snow-toggle");
const hero = document.querySelector(".hero");
const scene = document.querySelector(".holiday-scene");
const topSection = hero || document.querySelector("main > section");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const seasonKey = "winterLights";

document.addEventListener("menuready", () => {
  const label = document.querySelector("#max-saving");
  const max = Math.max(0, ...dishes.map(savings));
  if (label && max) {
    label.textContent = "Save up to " + formatPrice(max);
    label.hidden = false;
  }
});

function decoration(parent, className) {
  const element = document.createElement("div");
  element.className = className;
  element.setAttribute("aria-hidden", "true");
  parent.append(element);
  return element;
}

// Four arcs of lights, with hanging glass ornaments and warm star pendants.
function hangLights(parent) {
  const trim = decoration(parent, "garland");
  for (let i = 0; i < 4; i++) {
    const arc = decoration(trim, "festoon");
    for (let j = 0; j < 12; j++) {
      const x = (j + 0.5) / 12;
      const light = decoration(arc, "bulb");
      light.style.left = x * 100 + "%";
      light.style.top = Math.sqrt(1 - (2 * x - 1) ** 2) * 100 + "%";
      light.style.animationDelay = -(j + i * 3) * 0.57 + "s";
    }
  }
  for (const [x, drop, type] of [
    [3, 170, "red"],
    [6, 113, "star"],
    [27, 67, "star"],
    [36, 85, "gold"],
    [43, 143, "star"],
    [47, 87, "red"],
    [57, 58, "star"],
    [75, 55, "gold"],
    [92, 94, "red"],
    [97, 164, "star"],
  ]) {
    const strand = decoration(trim, "pendant " + type);
    strand.style.left = x + "%";
    strand.style.setProperty("--drop", drop + "px");
    strand.style.setProperty("--phase", -x / 8 + "s");
    decoration(strand, "ornament");
  }
}

function addStars(parent, count) {
  const sky = decoration(parent, "stars");
  for (let i = 0; i < count; i++) {
    const star = decoration(sky, "glint");
    star.style.left = ((i * 73.3 + 2) % 99) + "%";
    star.style.top = ((i * 39.7 + 5) % 97) + "%";
    star.style.animationDelay = -i * 0.69 + "s";
  }
}

function addFireworks() {
  for (const side of ["left", "right"]) {
    const burst = decoration(scene, "firework " + side);
    for (let i = 0; i < 36; i++) {
      const ray = decoration(burst, "trail");
      ray.style.transform = "rotate(" + i * 10 + "deg)";
      ray.style.height = 30 + ((i * 13) % 21) + "%";
    }
  }
}

let snowfall;
function updateMotion() {
  const active = document.body.classList.contains("winter");
  if (!active || motionPreference.matches) {
    snowfall?.remove();
    snowfall = null;
    return;
  }
  if (snowfall) return;
  snowfall = decoration(document.body, "snowfall");
  for (let i = 0; i < 48; i++) {
    const flake = decoration(snowfall, "flake");
    flake.style.left = Math.random() * 100 + "%";
    flake.style.animationDelay = -Math.random() * 19 + "s";
    flake.style.animationDuration = 9 + Math.random() * 10 + "s";
  }
}

function setSeason(on) {
  if (on && !topSection.querySelector(".garland")) {
    topSection.classList.add("season-top");
    hangLights(topSection);
    if (hero) addStars(hero, 26);
    addStars(scene, 36);
    addFireworks();
  }
  document.body.classList.toggle("winter", on);
  seasonButton.setAttribute("aria-pressed", String(on));
  seasonButton.title = on ? "Switch to the regular look" : "Turn on New Year decorations";
  scene.hidden = !on;
  updateMotion();
}
seasonButton.addEventListener("click", () => {
  const on = !document.body.classList.contains("winter");
  setPref(seasonKey, String(on));
  setSeason(on);
});
motionPreference.addEventListener("change", updateMotion);
window.addEventListener("storage", (event) => {
  if (event.key === seasonKey) setSeason(event.newValue !== "false");
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) setSeason(getPref(seasonKey) !== "false");
});
setSeason(getPref(seasonKey) !== "false");
