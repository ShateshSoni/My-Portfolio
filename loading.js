// A modal keeps the portfolio out of the tab order while it renders behind it.
// With scripting disabled the dialog stays closed and the page is usable.
const portfolioLoader = (() => {
  const screen = document.querySelector("#loading");
  const percent = screen.querySelector(".loading-label span");
  const bar = screen.querySelector(".loading-track i");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  screen.showModal?.();

  let shown = 0;
  let frame = 0;
  let last = performance.now();
  let leaving = false;
  // Give the two large assets most of the bar. The last part belongs to
  // playback and the first canvas frame, even when everything was cached.
  const progress = {page: 0, images: 0, media: 0, scene: 0};
  const active = () => screen.open && !leaving;

  function reveal() {
    if (!active()) return;
    leaving = true;
    screen.classList.add("leaving");
    const finish = () => {
      if (screen.open) screen.close();
    };
    screen.addEventListener("transitionend", finish, {once: true});
    // Transition events can be skipped when the tab is in the background.
    setTimeout(finish, reduced.matches ? 0 : 550);
  }

  function paint(now) {
    frame = 0;
    if (!active()) return;
    const target = progress.page + progress.images + progress.media + progress.scene;
    // Smooth jumps between real milestones without overtaking the downloads.
    shown = reduced.matches ? target : Math.min(target, shown + Math.max(0, now - last) / 8);
    last = now;
    bar.style.transform = "scaleX(" + shown / 100 + ")";
    percent.textContent = Math.floor(shown) + "%";
    if (shown < target) frame = requestAnimationFrame(paint);
    else if (shown === 100) setTimeout(reveal, reduced.matches ? 0 : 120);
  }

  function report(key, value) {
    if (!active()) return;
    // A slow transfer may take longer than the timeout. Only give up if
    // nothing has advanced for 20 seconds.
    clearTimeout(deadline);
    deadline = setTimeout(reveal, 20000);
    progress[key] = value;
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    // Include the footer and covers in inactive filters. A broken image
    // should fall back to its CSS treatment without blocking the entrance.
    await Promise.allSettled(Array.from(document.images, image => image.decode()));
    report("images", 40);
  }, {once: true});
  window.addEventListener("load", async () => {
    await document.fonts?.ready;
    report("page", 5);
  }, {once: true});

  // A stalled network must never lock out the text and navigation.
  let deadline = setTimeout(reveal, 20000);
  screen.addEventListener("close", () => {
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    screen.remove();
  }, {once: true});

  return {
    active,
    download: fraction => report("media", 50 * Math.min(1, fraction)),
    sceneReady() {
      report("media", 50);
      report("scene", 5);
    }
  };
})();
