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
  let target = 0;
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
    setTimeout(finish, reduced.matches ? 0 : 300);
  }

  function paint(now) {
    frame = 0;
    if (!active()) return;
    shown = reduced.matches ? target : Math.min(target, shown + Math.max(0, now - last) / 2);
    last = now;
    bar.style.transform = "scaleX(" + shown / 100 + ")";
    percent.textContent = Math.floor(shown) + "%";
    if (shown < target) frame = requestAnimationFrame(paint);
    else if (shown === 100) reveal();
  }

  function advance(value) {
    if (!active()) return;
    target += value;
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }

  // The first frame is enough to animate the entrance while the loop buffers.
  // Project covers, PDFs, and video playback never hold the dialog open.
  document.addEventListener("DOMContentLoaded", () => {
    advance(20);
    for (const [selector, weight] of [[".hero .landscape img", 55], ["#octopus", 25]]) {
      const image = document.querySelector(selector);
      if (image?.decode) image.decode().then(() => advance(weight), () => advance(weight));
      else advance(weight);
    }
  }, {once: true});

  // A stalled network must never lock out the text and navigation.
  const deadline = setTimeout(reveal, 2000);
  screen.addEventListener("close", () => {
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    screen.remove();
  }, {once: true});

  return {active};
})();
