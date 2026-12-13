// Scripts for the newspaper-style pages (layout: default). Pages with layout: classic use script.js.
document.documentElement.classList.add("js");
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Papers & Projects: filter buttons, search, and empty state
document.querySelectorAll("[data-collection]").forEach((grid) => {
  const scope = grid.closest("main") || document;
  const buttons = [...scope.querySelectorAll(".filter")];
  const search = scope.querySelector("[data-search-input]");
  const empty = grid.parentElement.querySelector(".empty");
  const cards = [...grid.querySelectorAll("[data-category]")];
  let filter = "all";

  const apply = () => {
    const q = search ? search.value.trim().toLowerCase() : "";
    let shown = 0;
    cards.forEach((card) => {
      const okCat = filter === "all" || card.dataset.category === filter;
      const okText = !q || (card.dataset.search || "").includes(q);
      card.hidden = !(okCat && okText);
      if (!card.hidden) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  };

  buttons.forEach((b) => b.addEventListener("click", () => {
    filter = b.dataset.filter;
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    apply();
  }));
  if (search) search.addEventListener("input", apply);

  // A link such as /items/#paper opens the page with that filter on.
  const fromHash = location.hash.slice(1);
  const start = buttons.find((b) => b.dataset.filter === fromHash);
  if (start) start.click();
});

// Item page carousel
document.querySelectorAll("[data-carousel]").forEach((car) => {
  const track = car.querySelector(".carousel-track");
  const slides = [...track.children];
  const dots = car.querySelector(".dots");
  if (slides.length < 2 || !dots) return;

  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = (i) => {
    const n = (i + slides.length) % slides.length;
    track.scrollTo({ left: n * track.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };

  const dotEls = slides.map((_, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.setAttribute("aria-label", `Show image ${i + 1}`);
    d.addEventListener("click", () => go(i));
    dots.appendChild(d);
    return d;
  });
  dots.removeAttribute("aria-hidden");
  const mark = () => dotEls.forEach((d, i) => d.setAttribute("aria-current", String(i === current())));
  mark();

  car.querySelector(".prev").addEventListener("click", () => go(current() - 1));
  car.querySelector(".next").addEventListener("click", () => go(current() + 1));
  track.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
  });
});

// Citation: add today's date as the access date
document.querySelectorAll("[data-accessed]").forEach((el) => {
  const d = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  el.textContent = `, accessed ${d}`;
});

// Home page timeline: one button opens or closes the details of every entry.
document.querySelectorAll("[data-timeline-toggle]").forEach((button) => {
  const all = [...document.querySelectorAll(".tl details")];
  if (!all.length) return;
  const sync = () => {
    const open = all.every((d) => d.open);
    button.setAttribute("aria-pressed", String(open));
    button.textContent = open ? "Hide details" : "Show details";
  };
  button.addEventListener("click", () => {
    const open = !all.every((d) => d.open);
    all.forEach((d) => { d.open = open; });
    sync();
  });
  all.forEach((d) => d.addEventListener("toggle", sync));
  button.hidden = false;
  sync();
});
