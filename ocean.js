// The transparent loop supplies the arm stroke. Only the position, scale and
// bank of the whole swimmer follow the page, so scrolling never seeks the clip.
(() => {
  const video = document.querySelector("#octopus");
  const control = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const loader = typeof portfolioLoader === "undefined" ? null : portfolioLoader;
  const drawLandscapes = createLandscapes();
  const heroCopy = document.querySelector(".hero-copy");
  const track = document.querySelector(".dive-track");
  const ripple = document.querySelector("#skills .ripple");
  const sections = ["about", "experience", "projects", "education", "contact"]
    .map(id => document.getElementById(id));
  const dive = createDive(sections[0], video.parentElement);

  let swimmer = video;
  let paused = reduced.matches;
  let ready = false;
  let warmed = false;
  let route = [];
  let toolkit;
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
      y: rings.top + rings.height / 2 + scrollY,
      size: ripple.offsetWidth * 1.04,
      angle: -7, opacity: 1
    };
    waterline = about;
    dive.resize();
    const room = Math.max(160, heroCopy.offsetTop - 68);
    const heroWidth = phone ? Math.min(width * .96, room * 1.27) : Math.min(width * .52, height * 1.03);
    const heroY = phone ? (68 + room / 2) / height : .49;
    const footerWidth = Math.min(width * .69, height * .36);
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
      stop(Math.min(maxScroll - height * .23, contact - height * .05), .61, .25, footerWidth * 1.16, -7, .96),
      stop(maxScroll, .50, phone ? .19 : .22, footerWidth, 0, 1)
    ].sort((a, b) => a.scroll - b.scroll);
    if (!pose) pose = targetPose();
    requestFrame();
  }

  const channels = ["x", "y", "size", "angle", "opacity"];
  function targetPose() {
    let i = 1;
    while (i < route.length - 1 && route[i].scroll < scrollY) i++;
    const from = route[i - 1];
    const to = route[i];
    const t = ease(clamp((scrollY - from.scroll) / Math.max(1, to.scroll - from.scroll)));
    const result = {};
    for (const key of channels) result[key] = from[key] + (to[key] - from[key]) * t;
    return result;
  }

  function draw(now) {
    animationFrame = 0;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .1) : 0;
    lastFrame = now;
    const target = targetPose();
    const follow = paused ? 1 : 1 - Math.exp(-dt * 8);
    for (const key of channels) pose[key] += (target[key] - pose[key]) * follow;
    if (!paused) {
      time += dt;
      drawLandscapes(time);
      // Warm the video and water under the overlay, but save the slide-in
      // for the reveal so a slow connection cannot consume the entrance.
      if (!loader?.active()) entrance = Math.min(1, entrance + dt / 2.15);
    }

    // Follow the actual rings in page space, after the normal swim easing.
    // This keeps even fast scrolls and changes in project rows in sync.
    const ringY = toolkit.y - scrollY;
    const edge = Math.min(ringY, innerHeight - ringY);
    const approach = Math.min(innerHeight * .45, Math.max(innerHeight * .28, toolkit.size * .85));
    const dock = ease(clamp(1 + edge / approach));
    const mix = (a, b) => a + (b - a) * dock;
    const size = mix(pose.size, toolkit.size);
    const drift = size * (1 - dock);
    const arrival = mix(1 - Math.pow(1 - entrance, 3), 1);
    const slide = (1 - arrival) * (innerWidth - pose.x + size * .30);
    const x = mix(pose.x, toolkit.x) + slide + drift * .026 * Math.sin(time * .77);
    const y = mix(pose.y, ringY) + drift * (.028 * Math.sin(time * 1.05) - .10 * (1 - arrival));
    const tilt = mix(pose.angle, toolkit.angle) + 2.3 * Math.sin(time * .72) - 12 * (1 - arrival);
    const scale = size / 800 * (.78 + .22 * arrival);
    swimmer.style.transform =
      `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${scale})`;
    const opacity = mix(pose.opacity, toolkit.opacity) * ease(clamp(entrance * 3));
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
            entrance = 1;
            setPaused(true);
          }
        });
      } else video.pause();
    } else if (!document.hidden) {
      const src = paused ? "assets/prism-octopus.webp" : "assets/octopus-glide.webp";
      if (swimmer.getAttribute("src") !== src) swimmer.src = src;
    }
    lastFrame = 0;
    requestFrame();
  }

  function setPaused(value) {
    paused = value;
    control.textContent = paused ? "Play motion ▷" : "Pause motion Ⅱ";
    control.setAttribute("aria-pressed", String(paused));
    syncPlayback();
  }

  function showSwimmer() {
    if (scrollY > 80 || (loader && !loader.active())) entrance = 1;
    document.body.classList.add("live-ocean");
    ready = true;
    control.hidden = false;
    measure();
    setPaused(paused);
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
      control.hidden = true;
      ready = false;
      fallback.remove();
      loader?.sceneReady();
    };
    fallback.src = paused ? "assets/prism-octopus.webp" : "assets/octopus-glide.webp";
  }

  control.addEventListener("click", () => setPaused(!paused));
  reduced.addEventListener("change", () => setPaused(reduced.matches));
  document.addEventListener("visibilitychange", syncPlayback);
  window.addEventListener("scroll", requestFrame, {passive: true});
  const resize = new ResizeObserver(measure);
  resize.observe(document.body);
  resize.observe(heroCopy);
  resize.observe(document.querySelector("#cards"));
  resize.observe(ripple);
  resize.observe(video.parentElement);

  // WebKit can decode VP9 without its alpha channel. Use the same transparent
  // stroke in animated WebP there and when video playback is unavailable.
  if (navigator.vendor === "Apple Computer, Inc." || !video.canPlayType('video/webm; codecs="vp9"')) {
    useAnimatedImage();
  } else {
    video.addEventListener("error", useAnimatedImage, {once:true});
    video.addEventListener("canplay", showSwimmer, {once:true});
    video.preload = "auto";
    const source = "assets/octopus-glide.webm";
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
