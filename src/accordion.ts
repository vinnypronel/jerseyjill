const transitions = new WeakMap<HTMLDetailsElement, Animation>();
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

export function revealAnswer() {
  const entry = document.getElementById(location.hash.slice(1));
  if (!(entry instanceof HTMLDetailsElement)) return false;
  transitions.get(entry)?.cancel();
  transitions.delete(entry);
  entry.removeAttribute("data-closing");
  entry.open = true;
  return true;
}

// Delegate once so FAQs also work in the new main after a route change.
document.addEventListener("click", (event) => {
  const summary = (event.target as Element).closest(".faq summary");
  const entry = summary?.parentElement;
  if (!(entry instanceof HTMLDetailsElement) || event.defaultPrevented) return;
  const answer = entry.querySelector<HTMLElement>(".faq-answer");
  const previous = transitions.get(entry);
  if (!answer?.animate || (!previous && reduce.matches)) return;
  event.preventDefault();
  const expand = !entry.open || entry.hasAttribute("data-closing");
  const height = entry.open ? answer.getBoundingClientRect().height : 0;
  const opacity = entry.open ? getComputedStyle(answer).opacity : "0";
  previous?.cancel();
  entry.open = true;
  entry.toggleAttribute("data-closing", !expand);
  const tween = answer.animate(
    [
      { height: height + "px", opacity },
      {
        height: (expand ? answer.scrollHeight : 0) + "px",
        opacity: expand ? 1 : 0,
      },
    ],
    { duration: expand ? 360 : 280, easing: "cubic-bezier(.25,.8,.25,1)" },
  );
  transitions.set(entry, tween);
  tween.onfinish = () => {
    if (transitions.get(entry) !== tween) return;
    entry.open = expand;
    entry.removeAttribute("data-closing");
    transitions.delete(entry);
  };
});
