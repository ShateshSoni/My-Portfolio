const filters = document.querySelector(".filters");
const levels = document.querySelector(".project-levels");
const projectCount = document.querySelector("#project-count");
const cards = document.querySelector("#cards");
const detail = document.querySelector("#detail");
const dialog = detail.closest("dialog");
const notes = document.querySelector("#case-notes");
const reader = createPdfReader(dialog);
// Only direct file previews need an embedded copy of the résumé.
if (location.protocol === "file:") {
  const resume = document.createElement("script");
  resume.src = "assets/local-resume.js";
  document.head.append(resume);
}
const socials = [["LinkedIn","https://www.linkedin.com/in/shateshsoni/"],["GitHub","https://github.com/ShateshSoni"]];
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(label, href) {
  const anchor = element("a", label);
  anchor.href = href;
  if (href.startsWith("http")) {anchor.target="_blank"; anchor.rel="noopener noreferrer";}
  return anchor;
}
document.querySelectorAll(".socials").forEach(box=>socials.forEach(([name,url])=>box.append(link(name+" ↗",url))));
document.querySelector(".hero-copy .socials").append(link("Email ↗", document.querySelector("#contact .email").href));
function openStudy(project) {
  const heading = element("h2", project.name);
  heading.id = "case-title";
  detail.replaceChildren(element("small", project.type), heading);
  const actions = element("div", "", "case-actions");
  const pdfs = [];
  for (const [text, url] of project.links) {
    const button = link(text, url);
    const isPdf = /\.pdf$/i.test(new URL(button.href).pathname);
    if (isPdf) {
      pdfs.push({label: text, url: button.href});
      button.target = "_blank";
      button.rel = "noopener noreferrer";
    }
    const arrow = element("span", button.target === "_blank" ? "↗" : "↓");
    arrow.setAttribute("aria-hidden", "true");
    button.append(arrow);
    actions.append(button);
  }
  if (actions.childElementCount) detail.append(actions);
  notes.replaceChildren(element("p", project.summary, "lede"));
  for (const [title, copy] of project.sections) {
    notes.append(element("h3", title), element("p", copy));
  }
  dialog.classList.toggle("has-pdf", pdfs.length > 0);
  dialog.showModal();
  dialog.scrollTop = 0;
  if (pdfs.length) reader.open(pdfs);
}
function projectCard(project) {
  const card=element("button","","card");
  const cover=element("span","","cover "+(project.visual||""));
  cover.setAttribute("aria-hidden","true");cover.style.setProperty("--cover",project.colors[0]);cover.style.setProperty("--light",project.colors[1]);
  cover.append(element("b",project.mark));
  if (project.cover) {
    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.fetchPriority = "low";
    img.alt = "";
    img.onerror = () => img.remove();
    img.src = "assets/" + project.cover;
    cover.prepend(img);
  }
  const body=element("span","","card-copy");
  body.append(element("small",project.type),element("strong",project.name),element("span",project.summary),element("span","Explore project ↗","open"));
  card.append(cover,body);card.onclick=()=>openStudy(project);return card;
}
// Keep filters instant while the browser loads only nearby covers.
const projectCards = projects.map(projectCard);
cards.append(...projectCards);
let selectedGroup = product;
let selectedLevel = "major";

function updateProjects() {
  const totals = { major: 0, minor: 0 };
  projects.forEach((project, i) => {
    const inGroup = project.group === selectedGroup;
    if (inGroup) totals[project.level]++;
    projectCards[i].hidden = !inGroup || project.level !== selectedLevel;
  });
  for (const button of filters.children) {
    button.setAttribute("aria-pressed", String(button.value === selectedGroup));
  }
  for (const button of levels.children) {
    button.setAttribute("aria-pressed", String(button.value === selectedLevel));
    button.querySelector("span").textContent = totals[button.value];
  }
  projectCount.textContent = selectedGroup + ", " + selectedLevel + ", " + totals[selectedLevel] + " shown.";
}

for (const group of [product, technical]) {
  const button = element("button", group);
  button.type = "button";
  button.value = group;
  button.setAttribute("aria-controls", "cards");
  button.onclick = () => { selectedGroup = group; updateProjects(); };
  filters.append(button);
}
for (const button of levels.children) {
  button.onclick = () => { selectedLevel = button.value; updateProjects(); };
}
updateProjects();
document.querySelector("#close").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
const menu = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
function setMenu(open) {
  primaryNav.classList.toggle("is-open",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.textContent=open?"Close":"Menu";
}
menu.onclick=()=>setMenu(menu.getAttribute("aria-expanded")!=="true");
primaryNav.addEventListener("click",()=>setMenu(false));
document.addEventListener("keydown",event=>{
  if(event.key==="Escape" && primaryNav.classList.contains("is-open")){setMenu(false);menu.focus();}
});
const navItems = [...primaryNav.querySelectorAll("a")];
const sections = [...document.querySelectorAll("section[id]")];
function updateNavigation() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? document.getElementById("contact")
    : sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .4).at(-1);
  navItems.forEach(item=>{
    if(current && item.hash==="#"+current.id)item.setAttribute("aria-current","location");
    else item.removeAttribute("aria-current");
  });
}
let navFrame=0;
window.addEventListener("scroll",()=>{
  if(!navFrame)navFrame=requestAnimationFrame(()=>{updateNavigation();navFrame=0;});
},{passive:true});
window.addEventListener("resize",updateNavigation);
updateNavigation();
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add("arriving");reveal.unobserve(entry.target);}
}),{threshold:.06});
sections.filter(s=>s.id!=="home").forEach(s=>reveal.observe(s));
