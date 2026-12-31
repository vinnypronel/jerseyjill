// Main content is swapped during navigation. The original links also work without JS.
document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>(
    "a[data-video]",
  );
  if (
    !link ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  const dialog = document.querySelector<HTMLDialogElement>("#player");
  if (!dialog?.showModal) return;
  event.preventDefault();
  const list = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("a[data-video]"),
  );
  const screen = dialog.querySelector(".screen")!;
  const next = dialog.querySelector<HTMLButtonElement>(".film-links button")!;
  const end = dialog.querySelector<HTMLAnchorElement>(".film-end")!;
  end.onclick = () => dialog.close();
  function play(index: number) {
    const item = list[index];
    const frame = document.createElement("iframe");
    frame.title = item.querySelector("strong")!.textContent!;
    frame.src =
      "https://player.mediadelivery.net/embed/700474/" +
      item.dataset.video +
      "?autoplay=true&responsive=true";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    dialog!.querySelector("h2")!.textContent =
      index + 1 + " / " + list.length + " · " + frame.title;
    dialog!.querySelector("a")!.href = item.href;
    const last = index === list.length - 1;
    next.hidden = last;
    end.hidden = !last;
    next.onclick = () => play(index + 1);
    screen.replaceChildren(frame);
    if (last && dialog!.open) end.focus();
  }
  dialog.onclose = () => screen.replaceChildren();
  play(list.indexOf(link));
  dialog.showModal();
});
