// About page: number counters, photo gallery (slider) and today's row in the opening hours table.

/* ===== Counters: count up from 0 when the number scrolls into view ===== */
const counterNumbers = document.querySelectorAll("[data-target]");
const reduceMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

function runCounter(element) {
  const target = Number(element.dataset.target);
  if (reduceMotion) {
    element.textContent = target;
    return;
  }
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 40));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    element.textContent = current;
    if (current === target) clearInterval(timer);
  }, 30);
}

if ("IntersectionObserver" in window) {
  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 },
  );
  counterNumbers.forEach((element) => counterObserver.observe(element));
} else {
  counterNumbers.forEach(runCounter);
}

/* ===== Gallery: previous / next buttons, thumbnails and arrow keys. It loops at the end ===== */
const slides = [
  { src: "img/hero.jpg", alt: "Cafe interior with a brick wall, lamps and tables", caption: "The dining hall" },
  { src: "img/about.jpg", alt: "Narxoz University sign at the campus entrance", caption: "Our campus" },
  { src: "img/dish-1.jpg", alt: "Bowl of beef plov with herbs", caption: "Beef plov" },
  { src: "img/dish-2.jpg", alt: "Bowl of lagman with vegetables and herbs", caption: "Lagman" },
  { src: "img/dish-3.jpg", alt: "Plate of steamed manty", caption: "Manty" },
  { src: "img/dish-4.jpg", alt: "Chicken burger with salad", caption: "Chicken burger" },
  { src: "img/dish-5.jpg", alt: "Glass of latte with foam", caption: "Latte" },
  { src: "img/combo-3.jpg", alt: "Cup of coffee with a slice of cheesecake", caption: "Coffee break" },
];
const gallery = document.querySelector("#gallery");
const galleryPhoto = document.querySelector("#gallery-photo");
const galleryCaption = document.querySelector("#gallery-caption");
const galleryThumbs = document.querySelector("#gallery-thumbs");
let slideIndex = 0;

function showSlide(index) {
  slideIndex = (index + slides.length) % slides.length; // loops: after the last comes the first
  const slide = slides[slideIndex];
  galleryPhoto.src = slide.src;
  galleryPhoto.alt = slide.alt;
  galleryCaption.textContent = `${slideIndex + 1} / ${slides.length} · ${slide.caption}`;
  galleryThumbs.querySelectorAll("button").forEach((button, i) => {
    button.classList.toggle("active", i === slideIndex);
    button.setAttribute("aria-current", String(i === slideIndex));
  });
}

slides.forEach((slide, i) => {
  const thumb = document.createElement("img");
  thumb.src = slide.src;
  thumb.alt = "";
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.index = i;
  button.setAttribute("aria-label", `Show photo ${i + 1}: ${slide.caption}`);
  button.append(thumb);
  const li = document.createElement("li");
  li.append(button);
  galleryThumbs.append(li);
});

document.querySelector("#gallery-prev").addEventListener("click", () => showSlide(slideIndex - 1));
document.querySelector("#gallery-next").addEventListener("click", () => showSlide(slideIndex + 1));
galleryThumbs.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-index]");
  if (button) showSlide(Number(button.dataset.index));
});
gallery.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showSlide(slideIndex - 1);
  if (e.key === "ArrowRight") showSlide(slideIndex + 1);
});
showSlide(0);

/* ===== Opening hours table: highlight the row of today ===== */
const todayNumber = campusNow().getDay();
document.querySelectorAll(".hours tbody tr").forEach((row) => {
  const days = row.dataset.days.split(",").map(Number);
  const isToday = days.includes(todayNumber);
  row.classList.toggle("today", isToday);
  if (isToday) row.setAttribute("aria-current", "date");
});
