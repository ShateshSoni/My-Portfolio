// PDF.js and its worker are fetched only when the first case study is opened.
function createPdfReader(dialog) {
  const root = dialog.querySelector("#pdf-preview");
  const find = name => root.querySelector(".pdf-" + name);
  const pane = find("window");
  const message = find("message");
  const selector = find("select");
  const count = find("count");
  const prev = find("prev");
  const next = find("next");
  const expand = find("expand");
  const zoomLevels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
  const library = new URL("assets/pdfjs/", document.baseURI);
  let files = [];
  let loading, pdf, renderTask, canvas;
  let request = 0, pageNumber = 1, zoom = 0;

  function updateControls() {
    // A disabled button loses focus. Keep arrow keys working at either end.
    if (pdf && ((pageNumber === 1 && document.activeElement === prev) ||
      (pageNumber === pdf.numPages && document.activeElement === next))) {
      pane.focus({preventScroll: true});
    }
    prev.disabled = !pdf || pageNumber <= 1;
    next.disabled = !pdf || pageNumber >= pdf.numPages;
    count.textContent = pdf ? pageNumber + " / " + pdf.numPages : "";
    count.setAttribute("aria-label", pdf ? "Page " + pageNumber + " of " + pdf.numPages : "Page");
    find("minus").disabled = !canvas || zoom === 0;
    find("plus").disabled = !canvas || zoom === zoomLevels.length - 1;
    find("zoom").textContent = zoomLevels[zoom] * 100 + "%";
  }

  // Scale the rendered page to fit either orientation. Zooming leaves the
  // toolbar in place and allows native panning within the document only.
  function fitPage() {
    if (!canvas) return;
    const scale = Math.min(pane.clientWidth / canvas.width,
      pane.clientHeight / canvas.height) * zoomLevels[zoom];
    canvas.style.width = Math.floor(canvas.width * scale) + "px";
    canvas.style.height = Math.floor(canvas.height * scale) + "px";
  }
  const observer = new ResizeObserver(fitPage);
  observer.observe(pane);
  const heading = dialog.querySelector("#detail");
  new ResizeObserver(() => {
    if (heading.offsetHeight) root.style.setProperty("--head-height", heading.offsetHeight + "px");
  }).observe(heading);
  function setZoom(index) {
    const x = (pane.scrollLeft + pane.clientWidth / 2) / pane.scrollWidth;
    const y = (pane.scrollTop + pane.clientHeight / 2) / pane.scrollHeight;
    zoom = index;
    fitPage();
    pane.scrollLeft = x * pane.scrollWidth - pane.clientWidth / 2;
    pane.scrollTop = y * pane.scrollHeight - pane.clientHeight / 2;
    updateControls();
  }

  function clearDocument() {
    ++request;
    renderTask?.cancel();
    loading?.destroy().catch(() => {});
    renderTask = loading = pdf = canvas = null;
    pane.replaceChildren();
    message.replaceChildren();
    zoom = 0;
    pageNumber = 1;
    updateControls();
  }

  function unavailable() {
    const fallback = document.createElement("a");
    fallback.href = files[selector.selectedIndex].url;
    fallback.target = "_blank";
    fallback.rel = "noopener noreferrer";
    fallback.textContent = "Open PDF ↗";
    pane.replaceChildren();
    canvas = null;
    message.replaceChildren("Preview unavailable. ", fallback);
    updateControls();
  }

  async function showPage(number) {
    if (!pdf || number < 1 || number > pdf.numPages) return;
    const id = ++request;
    renderTask?.cancel();
    pageNumber = number;
    updateControls();
    if (!canvas) message.textContent = "Loading page…";
    try {
      const page = await pdf.getPage(number);
      if (request !== id) return;
      const base = page.getViewport({scale: 1});
      const longestEdge = Math.min(3000, Math.max(1800, window.innerWidth * 2));
      const viewport = page.getViewport({scale: longestEdge / Math.max(base.width, base.height)});
      const frame = document.createElement("canvas");
      frame.width = Math.ceil(viewport.width);
      frame.height = Math.ceil(viewport.height);
      frame.setAttribute("role", "img");
      frame.setAttribute("aria-label", files[selector.selectedIndex].label + ", page " + number);
      renderTask = page.render({canvas: frame, viewport});
      await renderTask.promise;
      if (request !== id) return;
      // Swap only completed frames, including on rapid arrow presses.
      canvas = frame;
      root.classList.toggle("portrait", frame.height > frame.width);
      fitPage();
      pane.replaceChildren(canvas);
      pane.scrollTo(0, 0);
      message.replaceChildren();
      updateControls();
    } catch (error) {
      if (request === id) unavailable();
    }
  }

  async function loadSelected() {
    clearDocument();
    const id = request;
    const file = files[selector.selectedIndex];
    root.classList.toggle("native-pdf", location.protocol === "file:");
    // A file opened directly from disk cannot fetch sibling PDFs via JS.
    if (location.protocol === "file:") {
      const embedded = document.createElement("iframe");
      embedded.title = file.label;
      embedded.src = file.url;
      pane.append(embedded);
      return;
    }
    message.textContent = "Loading PDF…";
    try {
      const pdfjs = await import("./assets/pdfjs/pdf.min.mjs");
      if (id !== request) return;
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", library).href;
      loading = pdfjs.getDocument({url: file.url, wasmUrl: library.href});
      const documentProxy = await loading.promise;
      if (request !== id) return;
      pdf = documentProxy;
      showPage(1);
    } catch (error) {
      if (id === request) unavailable();
    }
  }

  function setExpanded(value) {
    dialog.classList.toggle("reading", value);
    expand.setAttribute("aria-pressed", String(value));
    expand.title = value ? "Restore reader" : "Expand reader";
    expand.setAttribute("aria-label", expand.title);
    dialog.scrollTop = 0;
  }
  expand.onclick = () => setExpanded(!dialog.classList.contains("reading"));
  selector.onchange = loadSelected;
  prev.onclick = () => showPage(pageNumber - 1);
  next.onclick = () => showPage(pageNumber + 1);
  find("minus").onclick = () => setZoom(zoom - 1);
  find("plus").onclick = () => setZoom(zoom + 1);
  find("zoom").onclick = () => setZoom(0);
  dialog.addEventListener("keydown", event => {
    if (root.hidden || event.target === selector || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showPage(pageNumber + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  let touchStart;
  pane.addEventListener("touchstart", event => {
    touchStart = !zoom && event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  pane.addEventListener("touchend", event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) showPage(pageNumber + (dx < 0 ? 1 : -1));
  }, {passive:true});
  dialog.addEventListener("cancel", event => {
    if (dialog.classList.contains("reading")) {
      event.preventDefault();
      setExpanded(false);
    }
  });
  dialog.addEventListener("close", () => {
    if (dialog.open || root.hidden) return;
    setExpanded(false);
    root.hidden = true;
    root.classList.remove("portrait");
    clearDocument();
    files = [];
  });
  return {
    open(documents) {
      files = documents;
      selector.replaceChildren(...files.map(file => new Option(file.label)));
      selector.hidden = files.length === 1;
      root.hidden = false;
      loadSelected();
    }
  };
}
