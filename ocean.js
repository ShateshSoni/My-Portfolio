// The transparent loop supplies the arm stroke. Only the position, scale and
// bank of the whole swimmer follow the page, so scrolling never seeks the clip.
(() => {
  const video = document.querySelector("#octopus");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const loader = typeof portfolioLoader === "undefined" ? null : portfolioLoader;
  const drawLandscapes = createLandscapes();
  const heroCopy = document.querySelector(".hero-copy");
  const track = document.querySelector(".dive-track");
  const ripple = document.querySelector("#skills .ripple");
  const closingSwim = document.querySelector(".closing-swim");
  const sections = ["about", "experience", "projects", "education", "contact"]
    .map(id => document.getElementById(id));
  const dive = createDive(sections[0], video.parentElement);
  const version = location.protocol === "file:" ? "" : "?v=satin1";
  const stillSource = "assets/octopus-still.webp";
  const fallbackSource = "assets/octopus-glide.webp" + version;

  let swimmer = video;
  let paused = reduced.matches;
  let ready = false;
  let warmed = false;
  let route = [];
  let toolkit;
  let ringOffset = 0;
  let waterline = 0;
  let pose;
  let time = 0;
  let lastFrame = 0;
  let animationFrame = 0;
  let entrance = paused || scrollY > 80 ? 1 : 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = t => t * t * (3 - 2 * t);

  // Use the rendered section positions. The project filters, mobile menu and
  // viewport can all change the distance between the hero and the footer.
  function measure() {
    const width = innerWidth;
    const height = innerHeight;
    const phone = width <= 600;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
    const [about, experience, projects, education, contact] =
      sections.map(section => section.getBoundingClientRect().top + scrollY);
    const rings = ripple.getBoundingClientRect();
    toolkit = {
      x: rings.left + rings.width / 2,
      y: rings.top + rings.height / 2 + scrollY - ringOffset,
      size: ripple.offsetWidth * 1.04,
      angle: -7, opacity: 1
    };
    waterline = about;
    dive.resize();
    const room = Math.max(160, heroCopy.offsetTop - 68);
    const heroWidth = phone ? Math.min(width * .96, room * 1.27) : Math.min(width * .52, height * 1.03);
    const heroY = phone ? (68 + room / 2) / height : .49;
    // Aim for the empty space between the fixed navigation and Contact.
    // In short landscape windows this space sits beside the text instead.
    const slot = closingSwim.getBoundingClientRect();
    const footerX = (slot.left + slot.width / 2) / width;
    const footerY = (slot.top + scrollY - maxScroll + slot.height / 2) / height;
    const footerWidth = Math.min(slot.width * .90, slot.height * 1.09, height * .52);
    const stop = (scroll, x, y, size, angle, opacity) => ({
      scroll, x: x * width, y: y * height, size, angle, opacity
    });
    const middle = Math.min(width * .41, height * .69);
    route = [
      stop(0, phone ? .50 : .71, heroY, heroWidth, -2, 1),
      stop(track.offsetHeight * .35, .76, phone ? .23 : .54, middle, 12, phone ? .38 : .98),
      stop(about - height * .45, .79, phone ? .41 : .59, middle * .96, 40, phone ? .68 : .94),
      stop(about - height * .10, .84, .43, middle * .80, 10, .72),
      stop(experience - height * .36, .79, .33, middle, -8, .80),
      stop(projects - height * .58, .30, .62, middle * .90, 12, .50),
      stop(projects + height * .05, .79, .31, middle * .92, -6, .82),
      {...toolkit, scroll: toolkit.y - height / 2, y: height / 2},
      stop(education - height * .48, .29, .56, middle * .84, 11, .52),
      stop(education + height * .03, .22, .46, middle * .72, 6, .25),
      stop(Math.min(contact - height * .48, maxScroll - height * .55), .83, .33, middle * .76, 4, .54),
      stop(Math.min(maxScroll - height * .23, contact - height * .05), footerX + .11, footerY + .04, footerWidth, -7, .96),
      stop(maxScroll, footerX, footerY, footerWidth, 0, 1)
    ].sort((a, b) => a.scroll - b.scroll);
    if (!pose) pose = targetPose();
    requestFrame();
  }

  const channels = ["x", "y", "size", "angle", "opacity"];
  const velocity = {x: 0, y: 0, size: 0, angle: 0, opacity: 0, dock: 0};

  // Match the speed on both sides of each waypoint. Slow to a stop only
  // when reversing direction, and never overshoot the neighboring poses.
  function slope(index, key) {
    const before = route[index - 1], here = route[index], after = route[index + 1];
    if (!before || !after) return 0;
    const a = (here[key] - before[key]) / Math.max(1, here.scroll - before.scroll);
    const b = (after[key] - here[key]) / Math.max(1, after.scroll - here.scroll);
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  }

  function targetPose() {
    let i = 1;
    while (i < route.length - 1 && route[i].scroll < scrollY) i++;
    const from = route[i - 1];
    const to = route[i];
    const distance = Math.max(1, to.scroll - from.scroll);
    const t = clamp((scrollY - from.scroll) / distance);
    const ringY = toolkit.y - scrollY;
    const edge = Math.min(ringY, innerHeight - ringY);
    const approach = Math.min(innerHeight * .55, Math.max(innerHeight * .36, toolkit.size));
    const dock = ease(clamp(1 + edge / approach));
    const result = {dock};
    for (const key of channels) {
      const tangent = (1 - t) * slope(i - 1, key) - t * slope(i, key);
      const value = from[key] + (to[key] - from[key]) * ease(t)
        + distance * t * (1 - t) * tangent;
      const anchor = key === "y" ? ringY : toolkit[key];
      result[key] = value + (anchor - value) * dock;
    }
    return result;
  }

  // A critically damped spring carries velocity through wheel steps and
  // reversals. Its exact time step keeps the response consistent at any Hz.
  function follow(target, dt) {
    // Ease the scroll response independently of the tentacle loop. Keep
    // a little extra responsiveness when following the Skills spiral.
    const rate = 11 + 7 * target.dock;
    const decay = Math.exp(-rate * dt);
    for (const key in velocity) {
      const delta = pose[key] - target[key];
      const change = (velocity[key] + rate * delta) * dt;
      velocity[key] = paused ? 0 : (velocity[key] - rate * change) * decay;
      pose[key] = paused ? target[key] : target[key] + (delta + change) * decay;
    }
  }

  function draw(now) {
    animationFrame = 0;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 0;
    lastFrame = now;
    const target = targetPose();
    follow(target, dt);
    if (!paused) {
      time += dt;
      drawLandscapes(time);
      // Warm the video and water under the overlay, but save the slide-in
      // for the reveal so a slow connection cannot consume the entrance.
      if (!loader?.active()) entrance = Math.min(1, entrance + dt / 2.15);
    }

    // Let the rings share the swimmer's small vertical lag during scrolling.
    // Limit travel on large anchor jumps so the rings stay in their section.
    const {size, dock} = pose;
    const lag = pose.y - (toolkit.y - scrollY);
    const limit = Math.min(64, toolkit.size * .16);
    const offset = Math.max(-limit, Math.min(limit, lag)) * dock * target.dock;
    if (Math.abs(offset - ringOffset) > .01 || (ringOffset && Math.abs(offset) < .01)) {
      ringOffset = Math.abs(offset) < .01 ? 0 : offset;
      ripple.style.translate = ringOffset ? "0 " + ringOffset + "px" : "";
    }
    const drift = size * (1 - dock);
    const arrival = 1 - Math.pow(1 - entrance, 3) * (1 - dock);
    const slide = (1 - arrival) * (innerWidth - pose.x + size * .30);
    const x = pose.x + slide + drift * .026 * Math.sin(time * .77);
    const y = pose.y + drift * (.028 * Math.sin(time * 1.05) - .10 * (1 - arrival));
    const tilt = pose.angle + 2.3 * Math.sin(time * .72) - 12 * (1 - arrival);
    const scale = size / 800 * (.78 + .22 * arrival);
    swimmer.style.transform =
      `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${scale})`;
    const opacity = pose.opacity * ease(clamp(entrance * 3));
    swimmer.style.opacity = opacity;
    dive.draw({swimmer, time, level: waterline - scrollY, x, y, scale, tilt, opacity, paused});
    if (!warmed && (paused || swimmer !== video || video.currentTime > 0)) {
      warmed = true;
      loader?.sceneReady();
    }
    if (!paused) requestFrame();
  }

  function requestFrame() {
    if (ready && !document.hidden && !animationFrame) animationFrame = requestAnimationFrame(draw);
  }

  function syncPlayback() {
    if (!ready) return;
    const running = !paused && !document.hidden;
    if (swimmer === video) {
      if (running) {
        video.play().catch(error => {
          if (error.name === "NotAllowedError") {
            setPaused(true);
          }
        });
      } else video.pause();
    } else if (!document.hidden) {
      const src = paused ? stillSource : fallbackSource;
      if (swimmer.getAttribute("src") !== src) swimmer.src = src;
    }
    lastFrame = 0;
    requestFrame();
  }

  function setPaused(value) {
    paused = value;
    if (paused) entrance = 1;
    syncPlayback();
  }

  function showSwimmer() {
    if (scrollY > 80 || (loader && !loader.active())) entrance = 1;
    document.body.classList.add("live-ocean");
    ready = true;
    measure();
    syncPlayback();
  }

  function useAnimatedImage() {
    if (swimmer !== video) return;
    const fallback = new Image();
    fallback.alt = "";
    fallback.id = "octopus";
    swimmer = fallback;
    video.replaceWith(fallback);
    fallback.addEventListener("load", showSwimmer, {once:true});
    fallback.onerror = () => {
      document.body.classList.remove("live-ocean");
      ready = false;
      fallback.remove();
      loader?.sceneReady();
    };
    fallback.src = paused ? stillSource : fallbackSource;
  }

  reduced.addEventListener("change", () => setPaused(reduced.matches));
  document.addEventListener("visibilitychange", syncPlayback);
  window.addEventListener("scroll", requestFrame, {passive: true});
  const resize = new ResizeObserver(measure);
  resize.observe(document.body);
  resize.observe(heroCopy);
  resize.observe(document.querySelector("#cards"));
  resize.observe(ripple);
  resize.observe(closingSwim);
  resize.observe(video.parentElement);

  // WebKit can decode VP9 without its alpha channel. Use the same transparent
  // stroke in animated WebP there and when video playback is unavailable.
  if (navigator.vendor === "Apple Computer, Inc." || !video.canPlayType('video/webm; codecs="vp9"')) {
    useAnimatedImage();
  } else {
    video.addEventListener("error", useAnimatedImage, {once:true});
    video.addEventListener("canplay", showSwimmer, {once:true});
    video.preload = "auto";
    const source = "assets/octopus-glide.webm" + version;
    if (location.protocol === "file:") {
      // Local files are already on disk and may not permit XHR.
      video.src = source;
    } else {
      // Download the entire transparent loop once. A streaming video can
      // signal canplay with only its opening frames in the buffer.
      const request = new XMLHttpRequest();
      request.open("GET", source);
      request.responseType = "blob";
      request.onprogress = event => loader?.download(event.total ? event.loaded / event.total : 0);
      request.onerror = useAnimatedImage;
      request.onload = () => {
        if (request.status !== 200 || !request.response?.size) return useAnimatedImage();
        loader?.download(1);
        video.src = URL.createObjectURL(request.response);
      };
      request.send();
    }
  }
})();
