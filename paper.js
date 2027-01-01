// Scripts for the newspaper-style pages (layout: default). Pages with layout: classic use script.js.
document.documentElement.classList.add("js");
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Dark mode. Light is the default; the system setting is not used. The choice is kept in localStorage
// under "theme", the key the classic pages use, and head.html applies it before first paint.
const themeToggle = document.querySelector("[data-theme-toggle]");
if (themeToggle) {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const isDark = () => root.dataset.theme === "dark";
  const render = () => {
    const label = isDark() ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
    themeToggle.querySelector("use").setAttribute("href", isDark() ? "#sun" : "#moon");
    if (themeColor) themeColor.content = isDark() ? "#121212" : "#ffffff";
  };
  themeToggle.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* storage off: the choice lasts for this page */ }
    render();
  });
  // Follow a choice made in another tab, or on another page before the Back button returned here.
  const follow = () => {
    try { root.dataset.theme = localStorage.getItem("theme") === "dark" ? "dark" : "light"; } catch (e) { return; }
    render();
  };
  window.addEventListener("storage", (e) => { if (e.key === "theme" || e.key === null) follow(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) follow(); });
  themeToggle.hidden = false;
  render();
}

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
