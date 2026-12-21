// Both landscapes use the swimmer's clock, including pause and reduced motion.
function createLandscapes() {
  const random = (min, max) => min + Math.random() * (max - min);
  const turn = 2 * Math.PI;
  const scenes = new Map();
  let time = 0;

  // Reuse a small, round glow. The bright core is only a few pixels across.
  function glow(color, luminous) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 48;
    const ctx = tile.getContext("2d");
    const light = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    light.addColorStop(0, "#fff");
    light.addColorStop(.12, color);
    light.addColorStop(.2, color + (luminous ? "9a" : "55"));
    light.addColorStop(.45, color + (luminous ? "39" : "0f"));
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 48, 48);
    return tile;
  }

  const embers = ["#38edff", "#ff4ca5", "#b487ff", "#ff7865", "#64cbff"].map(c => glow(c, true));
  const stars = ["#d8d4ff", "#b5dfff", "#eee2ff"].map(c => glow(c, false));

  function makeLight() {
    const bright = Math.random() < .17;
    const palette = bright ? embers : stars;
    return {
      sprite: palette[Math.floor(Math.random() * palette.length)],
      size: bright ? random(15, 23) : random(5, 11),
      strength: bright ? random(.84, 1) : random(.36, .82),
      x: Math.random(), age: Math.random(), phase: random(0, turn),
      lifetime: random(75, 155), pulse: random(.8, 2.2),
      sway: random(5, 16), drift: random(.1, .22)
    };
  }

  function paintSky(ctx, lights, width, height) {
    for (const light of lights) {
      const age = (light.age + time / light.lifetime) % 1;
      const phase = light.phase + time * light.drift;
      const x = light.x * width + light.sway * (Math.sin(phase) + .4 * Math.cos(phase * 1.73));
      const y = (1 - age) * height;
      const fade = Math.min(1, age * 7, (1 - age) * 9);
      ctx.globalAlpha = light.strength * fade * (.69 + .31 * Math.sin(light.phase + time * light.pulse));
      const size = light.size;
      ctx.drawImage(light.sprite, x - size / 2, y - size / 2, size, size);
    }
  }

  // Project a rolling surface from the distant crests toward the lake.
  // Each cross-section rises and advances on the swell, then settles back.
  // The first and last sections stay fixed against the sky and shoreline.
  function paintRidges(ctx, image, span, edge) {
    const bottom = ctx.canvas.height;
    const top = Math.floor(bottom * .46);
    const height = bottom - top;
    const line = 918 / bottom;
    const arrival = .5 - .5 * Math.cos(Math.PI * Math.min(1, time / 2));
    let lastY = top;
    let lastScale = 1;
    let row = top;
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha = 1;

    for (let i = 1; i <= height; i++) {
      const t = i / height;
      const distance = 1 / (.6 + .4 * t);
      const depth = (1 - .6 * distance) / .4;
      const swell = turn * (depth - time / 16);
      const ripple = turn * (1.6 * depth - time / 12);
      const ramp = Math.min(1, t * 3, (1 - t) * 3);
      const strength = arrival * ramp * (2 - ramp);
      const lift = strength * (.039 * Math.sin(swell) + .013 * Math.sin(ripple));
      const advance = strength * (.029 + .021 * Math.cos(swell) + .008 * Math.cos(ripple));
      const scale = distance / (distance - advance);
      const y = top + height * (t * scale - lift / (distance - advance));

      // Sample once per screen row so subpixel motion leaves no gaps.
      while (row + .5 < y && row < bottom) {
        const fraction = (row + .5 - lastY) / (y - lastY);
        const sourceY = (top + i - 1 + fraction - .5) * line;
        const width = span * (lastScale + fraction * (scale - lastScale));
        ctx.drawImage(image, 0, sourceY, 2720, line,
          edge + (span - width) / 2, row, width, 1);
        row++;
      }
      lastY = y;
      lastScale = scale;
    }
    ctx.restore();
  }

  // Trace the edge of the lake in the original 2720 × 1530 artwork.
  // The lower canvas starts at y = 918. Keep the banks and skyline still.
  const shore = [
    [0, 1038], [460, 1006], [800, 1000], [1144, 965], [1144, 922],
    [1400, 922], [1400, 941], [1660, 955], [1660, 980], [2180, 1010],
    [2400, 1030], [2720, 1038],
    // Keep the masked corner clear when the current stretches the water.
    [2720, 1370], [2530, 1370], [2530, 1530], [0, 1530]
  ];

  function paintLake(ctx, image, span, edge) {
    const {width, height} = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const line = 612 / height;

    for (let row = 0; row < height; row++) {
      const depth = row / height;
      // The banks end a fifth of the way down the water canvas. Let the
      // current pick up speed and fan out as it approaches the viewer.
      const near = Math.max(0, (depth - .2) / .8);
      const drift = 68 * near;
      const spread = span * .045 * near;
      const phase = Math.log1p(4 * depth) * 35;
      const wave = Math.sin(phase - time * 1.4);
      const ripple = Math.sin(phase * 2.3 - time * 2.15);
      const strength = Math.min(1, depth * 5);
      // Leave a narrow sampling margin at the sides and bottom for ripples.
      const margin = strength * span / 2720;
      const x = edge + margin * (4 * wave + 2 * ripple - 10);
      const w = span + margin * (20 + 4 * Math.cos(phase * 1.2 - time));
      const y = 918 + row * line + strength * (1.2 * wave + .4 * ripple - 1.6);

      // Two overlapping passes sample progressively higher rows. Stagger
      // the fades by depth so each pass rewinds only while invisible.
      const age = (time / 5.4 + 1.25 * (1 - depth)) % 1;
      ctx.drawImage(image, 0, y - drift * age, 2720, line,
        x - spread * age / 2, row, w + spread * age, 1);
      if (near === 0) continue;
      const next = (age + .5) % 1;
      const fade = .5 + .5 * Math.cos(turn * age);
      ctx.globalAlpha = fade * fade * (3 - 2 * fade);
      ctx.drawImage(image, 0, y - drift * next, 2720, line,
        x - spread * next / 2, row, w + spread * next, 1);
      ctx.globalAlpha = 1;
    }
  }

  function setup(layer) {
    const image = layer.querySelector("img");
    const canvas = name => {
      const el = document.createElement("canvas");
      el.className = name;
      layer.append(el);
      return el.getContext("2d");
    };
    const sky = canvas("sky");
    const lake = canvas("lake");
    const lights = [];
    let width, height, span, edge;

    function resize() {
      const ratio = Math.min(devicePixelRatio, 1.5);
      width = layer.clientWidth;
      height = layer.clientHeight * .6;
      sky.canvas.width = Math.round(width * ratio);
      sky.canvas.height = Math.round(height * ratio);
      sky.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(320, Math.ceil(width * height / 3850));
      while (lights.length < count) lights.push(makeLight());
      lights.length = count;

      lake.canvas.width = sky.canvas.width;
      lake.canvas.height = Math.round(layer.clientHeight * .4 * ratio);
      const bounds = image.getBoundingClientRect();
      span = bounds.width * ratio;
      edge = (bounds.left - layer.getBoundingClientRect().left) * ratio;
      lake.beginPath();
      for (const [x, y] of shore) {
        lake.lineTo(edge + x * span / 2720, (y - 918) * lake.canvas.height / 612);
      }
      lake.clip();
      render();
    }

    function render() {
      sky.clearRect(0, 0, width, height);
      if (image.naturalWidth && time > 0) paintRidges(sky, image, span, edge);
      paintSky(sky, lights, width, height);
      if (image.naturalWidth) paintLake(lake, image, span, edge);
    }

    new ResizeObserver(resize).observe(layer);
    image.addEventListener("load", resize, {once: true});
    return {render, visible: false};
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) scenes.get(entry.target).visible = entry.isIntersecting;
  });
  for (const layer of document.querySelectorAll(".landscape")) {
    scenes.set(layer, setup(layer));
    visibility.observe(layer);
  }

  return seconds => {
    if (seconds - time < 1 / 30 - .002) return;
    time = seconds;
    for (const scene of scenes.values()) if (scene.visible) scene.render();
  };
}

// The split view scrolls with the top of About. Its upper 34px overlap the lake.
function createDive(about, ocean) {
  function overlay(name) {
    const layer = document.createElement("canvas");
    layer.className = name;
    layer.setAttribute("aria-hidden", "true");
    return layer.getContext("2d");
  }
  const ctx = overlay("submersion");
  const glass = overlay("refraction");
  const canvas = ctx.canvas;
  about.prepend(glass.canvas, canvas);
  const lake = document.querySelector(".hero .lake");
  const waterline = getComputedStyle(about).getPropertyValue("--waterline").trim();
  const surface = document.createElement("canvas").getContext("2d");
  const lens = document.createElement("canvas").getContext("2d");
  const clamp = n => Math.max(0, Math.min(1, n));
  const sin = Math.sin;
  const bubbles = Array.from({length: 19}, () => ({
    dx: Math.random() - .5, rise: 22 + 33 * Math.random(),
    size: .65 + Math.random() ** 2 * 2.7, phase: Math.random() * 6.28
  }));
  const silt = Array.from({length: 110}, () => ({
    x: Math.random(), y: Math.random(), radius: .35 + Math.random() ** 3,
    speed: 1 + 3 * Math.random(), phase: Math.random() * 6.28
  }));
  let w, h, ratio, lensRatio, lastPaint = -1, previousGap, entry;

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 34 * ratio);
    // Keep the thin strip of refracted video at display resolution, even
    // when the larger background canvases render at a lower density.
    lensRatio = Math.min(devicePixelRatio, 2);
    glass.canvas.width = Math.round(w * lensRatio);
    glass.canvas.height = Math.round(54 * lensRatio);
    surface.canvas.width = Math.min(w, 1600);
    surface.canvas.height = 102;
    lens.canvas.width = glass.canvas.width;
    lens.canvas.height = Math.ceil(72 * lensRatio);
    lens.setTransform(lensRatio, 0, 0, lensRatio, 0, 0);
    lens.imageSmoothingQuality = "medium";
    lastPaint = -1;
    previousGap = entry = null;
  }

  // Scattered light from the surface spreads out and falls away with depth.
  function sunlight(t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 23; i++) {
      const p = (i * .618) % 1;
      const x = w * (p + .025 * sin(i + t * .14));
      const width = w * (.009 + .044 * (.5 + .5 * sin(i * 7)));
      const light = ctx.createLinearGradient(x - width, 0, x + width, 0);
      light.addColorStop(0, "transparent");
      light.addColorStop(.5, p > .58 && p < .82 ? "#e192f1" : "#95a7ff");
      light.addColorStop(1, "transparent");
      ctx.setTransform(ratio, 0, ratio * ((p - .78) * .45 - .22), ratio, 0, 34 * ratio);
      ctx.fillStyle = light;
      ctx.globalAlpha = (.053 + .035 * sin(i * 3 + t * .37)) * (.45 + p);
      ctx.fillRect(x - width, 0, width * 2, h);
    }
    ctx.restore();
    // A few suspended flecks pick up the light from above.
    ctx.fillStyle = "#d8ceff";
    for (const fleck of silt) {
      const x = fleck.x * w + 8 * sin(t * .28 + fleck.phase);
      const y = (fleck.y * h + t * fleck.speed) % h;
      ctx.globalAlpha = .19 + .13 * sin(fleck.phase + t * .65);
      ctx.beginPath();
      ctx.arc(x, y, fleck.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0, 0, 0, h - 34);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(.09, "#fff");
    fade.addColorStop(.42, "#ffffff50");
    fade.addColorStop(1, "transparent");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    const haze = ctx.createLinearGradient(0, 0, 0, h * .62);
    haze.addColorStop(0, "#34206900");
    haze.addColorStop(.16, "#34206924");
    haze.addColorStop(1, "#34206900");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h * .62);
  }

  // Look up at the underside of the same ripples that are visible from above.
  function reflections(t, wave) {
    const width = surface.canvas.width;
    const height = surface.canvas.height;
    const wash = surface.createLinearGradient(0, 0, 0, height);
    wash.addColorStop(0, waterline);
    wash.addColorStop(.24, "#130e30");
    wash.addColorStop(1, "#100e2b");
    surface.fillStyle = wash;
    surface.fillRect(0, 0, width, height);
    surface.globalCompositeOperation = "lighter";
    // Reuse the moving lake so the colored highlights line up on both
    // sides of the waterline, including when the image is cropped on phones.
    if (lake.width && lake.height) {
      for (let j = 0; j < height; j++) {
        const depth = j / height;
        const offset = sin(.9 * t + 17 * Math.log(1 + 6 * depth));
        const sy = lake.height * (.57 - .35 * Math.sqrt(depth) + .008 * offset);
        const inset = lake.width * (.009 + .036 * depth);
        surface.globalAlpha = .14 + .43 * clamp(depth * 6);
        surface.drawImage(lake, inset + lake.width * .008 * offset, sy,
          lake.width - 2 * inset, 2, 0, j, width, 1);
      }
    }
    surface.globalAlpha = 1;
    surface.globalCompositeOperation = "destination-in";
    const fade = surface.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, "#ffffffbb");
    fade.addColorStop(.09, "#ffffff85");
    fade.addColorStop(.36, "#ffffff55");
    fade.addColorStop(1, "transparent");
    surface.fillStyle = fade;
    surface.fillRect(0, 0, width, height);
    surface.globalCompositeOperation = "source-over";
    // Bend the reflection along the waterline, keeping its edges continuous.
    for (let i = 0; i < canvas.width; i += 4) {
      const x = i / ratio;
      ctx.drawImage(surface.canvas, i * width / canvas.width, 0, 4 * width / canvas.width,
        height, x, wave(x), 4 / ratio, height);
    }
    const glint = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 48; i++) {
      const a = .04 + .35 * (.5 + .5 * sin(i * 1.7 + sin(i + t) + t * .54)) ** 3;
      glint.addColorStop(i / 48, "rgba(198,180,255," + a + ")");
    }
    ctx.beginPath();
    for (let x = 0; x <= w + 2; x += 2) ctx.lineTo(x, wave(x) + .8);
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = glint;
    ctx.stroke();
  }

  // Refract a narrow slice of the current transparent video frame. The
  // original video remains in continuous playback on either side of the slice.
  function clearLens() {
    if (ocean.style.maskImage) {
      ocean.style.maskImage = "";
      glass.clearRect(0, 0, glass.canvas.width, glass.canvas.height);
    }
  }

  function refract({swimmer, x, y, level, scale, tilt, time, opacity}) {
    const crossing = Math.abs(y - level) < 540 * scale + 44;
    if (!crossing || !swimmer.videoWidth || swimmer.readyState < 2) return clearLens();
    ocean.style.maskImage = "linear-gradient(#000 " + (level - 10) + "px, transparent " +
      level + "px, transparent " + (level + 25) + "px, #000 " + (level + 44) + "px)";
    lens.clearRect(0, 0, w, 72);
    lens.save();
    lens.translate(x, y - level + 16);
    lens.rotate(tilt * Math.PI / 180);
    lens.scale(scale, scale);
    lens.drawImage(swimmer, -400, -360, 800, 720);
    lens.restore();
    glass.clearRect(0, 0, glass.canvas.width, glass.canvas.height);
    for (let row = 0; row < glass.canvas.height; row++) {
      const j = row / lensRatio - 10;
      const fade = clamp((j + 10) / 10) * clamp((44 - j) / 19);
      const bend = Math.exp(-Math.abs(j) / 13);
      const shift = bend * (7 * sin(j * .36 - time * 2) + 3 * sin(j * .91 + time));
      glass.globalAlpha = opacity * fade;
      const sourceY = (16 + j + 3 * bend * sin(j * .22 + time)) * lensRatio;
      glass.drawImage(lens.canvas, 0, sourceY, lens.canvas.width, 1,
        shift * lensRatio, row, glass.canvas.width, 1);
    }
  }

  function draw(frame) {
    const {time, level, x, y, scale, paused} = frame;
    if (level > innerHeight + 34 || level < -h) {
      clearLens();
      previousGap = entry = null;
      return;
    }
    const gap = y - level + 96 * scale;
    if (!paused && previousGap != null && previousGap < 0 && gap >= 0 && gap < 160) {
      entry = {time, x, size: 800 * scale};
    }
    previousGap = gap;
    // Match the video every frame during contact. Light and water move more
    // slowly and can share the lake's 30 fps cadence.
    refract(frame);
    if (time - lastPaint < 1 / 30 - .002) return;
    ctx.clearRect(0, -34, w, h);
    sunlight(time);
    const age = entry ? time - entry.time : 10;
    function wave(px) {
      let height = -6 + 3.6 * sin(px * .012 - time * .8) + 2 * sin(px * .026 + time * .63)
        + .85 * sin(px * .057 - time * 1.4) + .42 * sin(px * .12 + time);
      if (age < 3) {
        const d = Math.abs(px - entry.x);
        const crest = (d - age * entry.size * .31) / (entry.size * .23);
        height += 7 * sin(7 * age - .042 * d) * Math.exp(-crest * crest - age * 1.2);
      }
      return height;
    }
    if (level > -surface.canvas.height - 16) reflections(time, wave);
    if (age < 4) {
      for (const b of bubbles) {
        const life = age - b.phase * .125;
        const by = 12 + Math.min(entry.size * .24, 118) * (.6 + b.phase * .08) - b.rise * life;
        if (life <= 0 || by < 8) continue;
        const bx = entry.x + b.dx * entry.size * .54 + 6 * sin(b.phase + 3 * age);
        ctx.globalAlpha = clamp(life * 3) * clamp((by - 8) / 28) * .65;
        ctx.strokeStyle = "#b1edff88";
        ctx.lineWidth = .7;
        ctx.beginPath();
        ctx.arc(bx, by, b.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#e8faff";
        ctx.beginPath();
        ctx.arc(bx - b.size * .32, by - b.size * .47, b.size * .31, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    lastPaint = time;
  }

  return {resize, draw};
}
