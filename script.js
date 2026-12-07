/* Add the official store addresses here. Both download buttons on the page turn into links. */
const STORE_LINKS = {
  googlePlay: "",
  appStore: ""
};

document.querySelectorAll("[data-store]").forEach(el => {
  const url = STORE_LINKS[el.dataset.store];
  if (!url) return;
  const a = document.createElement("a");
  a.className = el.className;
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  a.innerHTML = el.innerHTML;
  const s = a.querySelector("small");
  if (s && s.dataset.ready) s.textContent = s.dataset.ready;
  el.replaceWith(a);
});

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Header: solid on scroll, mobile menu ---------- */
const header = document.querySelector(".site-header");
const menu = document.querySelector(".menu-btn");
const onScroll = () => header.classList.toggle("solid", scrollY > 24);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
const setMenu = open => { header.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
menu.addEventListener("click", () => setMenu(!header.classList.contains("open")));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
matchMedia("(min-width: 921px)").addEventListener("change", e => { if (e.matches) setMenu(false); });   /* rotated / resized: never leave the mobile menu stuck open */

/* ---------- Hero: looping ocean video + rotating tagline / phone screens ---------- */
const hero = document.querySelector(".hero");
const phrases = hero.querySelectorAll(".phrase");
const screens = hero.querySelectorAll(".swap img");
const ticks = hero.querySelectorAll(".rotor i");
const video = hero.querySelector(".bg-video");

const SLIDE_MS = 7000;
const COUNT = phrases.length || 3;
const smallScreen = matchMedia("(max-width: 760px)");

hero.style.setProperty("--slide-ms", SLIDE_MS + "ms");

let index = 0, timer, heroVisible = true, loadedSrc = "";

/* Text phrases and phone screens rotate automatically, always together. The progress ticks restart with each change. */
function show(n) {
  index = (n + COUNT) % COUNT;
  [phrases, screens].forEach(list => list.forEach((el, i) => el.classList.toggle("is-active", i === index)));
  ticks.forEach(t => t.classList.remove("is-active"));
  void hero.offsetWidth;                       /* restart the CSS fill animation */
  if (ticks[index]) ticks[index].classList.add("is-active");
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(() => show(index + 1), SLIDE_MS);
}

/* Video: only ONE file is ever requested: mobile file on small screens, desktop file otherwise. */
function loadVideo() {
  if (!video) return;
  const src = smallScreen.matches ? video.dataset.srcMobile : video.dataset.srcDesktop;
  if (!src || src === loadedSrc) return;
  loadedSrc = src;
  video.classList.remove("is-ready");
  video.muted = true;                        /* must be set in JS too, or some browsers refuse autoplay */
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  video.src = src;                           /* the autoplay attribute starts it as soon as it can */
}

/* If a browser still blocks autoplay (battery saver, strict settings), start on the first touch, click, key or scroll. */
const RETRY_EVENTS = ["pointerdown", "touchstart", "keydown", "scroll"];
function retryOnInteraction() {
  RETRY_EVENTS.forEach(ev => removeEventListener(ev, retryOnInteraction));
  playVideo();
}
function armRetry() {
  RETRY_EVENTS.forEach(ev => addEventListener(ev, retryOnInteraction, { passive: true }));
}

function playVideo() {
  if (!video) return;
  if (!heroVisible || document.hidden) { video.pause(); return; }   /* saves battery and data while out of view */
  loadVideo();
  const p = video.play();
  if (p && p.catch) p.catch(err => { console.warn("MvuviApp hero video play blocked:", err && err.name); armRetry(); });       /* blocked: the still photo stays until the first interaction */
}

/* When the tab comes back, restart the rotation from the current slide so text, screens and ticks stay in step. */
const onVisibility = () => { document.hidden ? schedule() : show(index); };

if (video) {
  video.addEventListener("playing", () => video.classList.add("is-ready"));
  video.addEventListener("error", () => {
    video.classList.remove("is-ready");
    console.warn("MvuviApp hero video failed to load:", video.currentSrc || loadedSrc, "error code", video.error && video.error.code);
  });   /* on any problem the still photo simply stays */
  video.addEventListener("loadeddata", playVideo);
  smallScreen.addEventListener("change", playVideo);                           /* rotated phone / resized window: swap to the right file */
  document.addEventListener("visibilitychange", () => { onVisibility(); playVideo(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; playVideo(); }, { threshold: 0.05 }).observe(hero);
  }
  playVideo();
} else {
  document.addEventListener("visibilitychange", onVisibility);
}
schedule();

/* Gentle pointer parallax on the hero composition (mouse / trackpad only, never with reduced motion). */
const heroVisual = hero.querySelector(".hero-visual");
if (heroVisual && matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion.matches) {
  let raf = 0;
  hero.addEventListener("pointermove", e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = hero.getBoundingClientRect();
      heroVisual.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      heroVisual.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    heroVisual.style.setProperty("--px", 0);
    heroVisual.style.setProperty("--py", 0);
  });
}

/* ---------- Pause decorative animations while they are off-screen ---------- */
const animated = document.querySelectorAll(".hero-visual, .stage, .cta-visual");
animated.forEach(el => el.classList.add("anim"));
if ("IntersectionObserver" in window) {
  const live = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle("live", e.isIntersecting)), { rootMargin: "80px" });
  animated.forEach(el => live.observe(el));
} else animated.forEach(el => el.classList.add("live"));

/* ---------- Scroll reveals ---------- */
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.08 });
  reveals.forEach(el => io.observe(el));
} else reveals.forEach(el => el.classList.add("in"));

/* ---------- Highlight the current section in the menu ---------- */
if ("IntersectionObserver" in window) {
  const links = document.querySelectorAll("#nav ul a");
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.id === "safety" ? "safety" : e.target.closest("#how-it-works") ? "how-it-works" : e.target.id;
    links.forEach(a => a.setAttribute("aria-current", a.hash === "#" + id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("#top, #about, .how-head, .tutorial, #download").forEach(s => {
    if (s.classList.contains("how-head")) s = s.parentElement;
    if (s.id !== "how-it-works") spy.observe(s);
  });
}

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();