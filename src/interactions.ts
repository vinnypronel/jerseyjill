import "./videos";
import { revealAnswer } from "./accordion";
import Lenis from "lenis";
const root = document.documentElement;
const get = (id: string) => document.getElementById(id)!;
const toggle = get("toggle"),
  menu = get("menu"),
  thumb = get("thumb"),
  progress = get("progress"),
  failure = get("failure");
const motion = matchMedia("(prefers-reduced-motion:reduce)");
const desktop = matchMedia("(min-width:901px)");
const pointer = matchMedia("(pointer:fine) and (forced-colors:none)");
let lenis: Lenis | undefined,
  opened = false,
  hideTimer: number,
  drag: number | undefined;
root.classList.add("js");

function showThumb() {
  thumb.classList.add("visible");
  clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => thumb.classList.remove("visible"), 2500);
}
function sizeThumb() {
  const max = root.scrollHeight - innerHeight;
  thumb.hidden = !root.classList.contains("custom") || max <= 0 || opened;
  if (thumb.hidden) return;
  const size = Math.max(44, innerHeight ** 2 / root.scrollHeight);
  thumb.style.height = size + "px";
  thumb.style.transform =
    "translateY(" + (scrollY / max) * (innerHeight - size) + "px)";
  thumb.setAttribute(
    "aria-valuenow",
    String(Math.round((scrollY / max) * 100)),
  );
}
function jump(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}
thumb.onpointerdown = (e) => {
  if (e.button !== 0) return;
  drag = e.clientY - thumb.getBoundingClientRect().top;
  thumb.setPointerCapture(e.pointerId);
  jump(scrollY);
};
thumb.onpointermove = (e) => {
  if (drag !== undefined)
    jump(
      ((e.clientY - drag) / (innerHeight - thumb.offsetHeight)) *
        (root.scrollHeight - innerHeight),
    );
};
thumb.onlostpointercapture = () => {
  drag = undefined;
  showThumb();
};
thumb.onkeydown = (e) => {
  const keys: Record<string, number> = {
    Home: 0,
    End: root.scrollHeight,
    ArrowDown: scrollY + 50,
    ArrowUp: scrollY - 50,
    PageDown: scrollY + innerHeight * 0.9,
    PageUp: scrollY - innerHeight * 0.9,
  };
  if (e.key in keys) {
    e.preventDefault();
    jump(keys[e.key]);
  }
};
window.addEventListener(
  "scroll",
  () => {
    sizeThumb();
    if (!thumb.hidden) showThumb();
  },
  { passive: true },
);
new ResizeObserver(sizeThumb).observe(document.body);
window.addEventListener("resize", sizeThumb);
function setup() {
  lenis?.destroy();
  lenis = undefined;
  root.classList.toggle("custom", pointer.matches && !motion.matches);
  sizeThumb();
  if (pointer.matches && !motion.matches && !opened) {
    try {
      lenis = new Lenis({
        duration: 0.8,
        autoRaf: true,
        syncTouch: false,
        allowNestedScroll: true,
      });
    } catch {
      root.classList.remove("custom");
      sizeThumb();
    }
  }
}
for (const q of [motion, pointer]) q.addEventListener("change", setup);
setup();
function setMenu(value: boolean) {
  if (value === opened) return;
  opened = value;
  root.classList.toggle("open", value);
  toggle.setAttribute("aria-expanded", String(value));
  toggle.setAttribute("aria-label", value ? "Close menu" : "Open menu");
  document
    .querySelectorAll<HTMLElement>("main,footer,.skip,header .logo,#failure")
    .forEach((el) => (el.inert = value));
  setup();
  toggle.focus({ preventScroll: true });
}
toggle.onclick = () => setMenu(!opened);
desktop.addEventListener("change", () => setMenu(false));
document.addEventListener("keydown", (e) => {
  if (!opened) return;
  if (e.key === "Escape") setMenu(false);
  const last = menu.lastElementChild as HTMLElement;
  if (
    e.key === "Tab" &&
    ((e.shiftKey && document.activeElement === toggle) ||
      (!e.shiftKey && document.activeElement === last))
  ) {
    e.preventDefault();
    (e.shiftKey ? last : toggle).focus();
  }
});

function scrollToAnswer() {
  if (!revealAnswer()) return;
  const entry = get(location.hash.slice(1));
  lenis?.resize();
  jump(
    scrollY +
      entry.getBoundingClientRect().top -
      document.querySelector("header")!.offsetHeight -
      6,
  );
}
window.addEventListener("hashchange", scrollToAnswer);
window.addEventListener("load", scrollToAnswer);
scrollToAnswer();
let currentPath = location.pathname;
let active: AbortController | undefined, startTimer: number, stopTimer: number;
function finish() {
  clearTimeout(startTimer);
  progress.classList.remove("running");
  clearTimeout(stopTimer);
  stopTimer = window.setTimeout(() => progress.classList.remove("moving"), 150);
  active = undefined;
}
function cancel() {
  active?.abort();
  finish();
  setMenu(false);
  failure.hidden = true;
}
function updateNav() {
  for (const a of menu.querySelectorAll("a")) {
    if (a.pathname === location.pathname)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}
async function visit(url: URL, restore?: number) {
  active?.abort();
  const request = (active = new AbortController());
  failure.hidden = true;
  clearTimeout(stopTimer);
  clearTimeout(startTimer);
  startTimer = window.setTimeout(
    () => progress.classList.add("running", "moving"),
    100,
  );
  const timeout = window.setTimeout(() => request.abort(), 10000);
  try {
    const res = await fetch(url, { signal: request.signal });
    if (!res.ok || res.redirected) throw Error();
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    const next = doc.querySelector("main");
    if (!next || request.signal.aborted) throw Error();
    if (request !== active) return;
    if (restore === undefined) {
      history.replaceState({ y: scrollY }, "");
      history.pushState({ y: 0 }, "", url);
    }
    get("main").replaceWith(next);
    currentPath = url.pathname;
    document.title = doc.title;
    updateNav();
    lenis?.resize();
    jump(restore ?? 0);
    if (restore === undefined) {
      next.classList.add("arrive");
      next.addEventListener(
        "animationend",
        () => next.classList.remove("arrive"),
        { once: true },
      );
      const heading = next.querySelector("h1") ?? next;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      if (url.hash && !revealAnswer())
        document.getElementById(url.hash.slice(1))?.scrollIntoView();
    }
    if (url.hash) requestAnimationFrame(scrollToAnswer);
    sizeThumb();
  } catch {
    if (active === request) {
      failure.querySelector("a")!.href = url.href;
      failure.hidden = false;
    }
  } finally {
    clearTimeout(timeout);
    if (active === request) finish();
  }
}
document.addEventListener("click", (e) => {
  const link = (e.target as Element).closest("a");
  if (
    !link ||
    e.defaultPrevented ||
    e.button ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.shiftKey ||
    link.target ||
    link.hasAttribute("download") ||
    link.hasAttribute("data-native")
  )
    return;
  const url = new URL(link.href);
  setMenu(false);
  if (
    url.origin !== location.origin ||
    url.pathname === location.pathname ||
    !Array.from(
      document.querySelectorAll<HTMLAnchorElement>("header nav a, footer a"),
    ).some((a) => a.pathname === url.pathname)
  ) {
    cancel();
    return;
  }
  e.preventDefault();
  visit(url);
});
history.scrollRestoration = "manual";
window.addEventListener("popstate", (e) => {
  cancel();
  if (currentPath === location.pathname) return;
  visit(new URL(location.href), e.state?.y ?? 0);
});
window.addEventListener("pageshow", cancel);
window.addEventListener("pagehide", cancel);
