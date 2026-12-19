const filters = document.querySelector(".filters");
const cards = document.querySelector("#cards");
const detail = document.querySelector("#detail");
const dialog = detail.closest("dialog");
const socials = [["LinkedIn","https://www.linkedin.com/in/shateshsoni/"],["GitHub","https://github.com/ShateshSoni"],["Email","mailto:sonishatesh08@gmail.com"]];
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
function openStudy(project) {
  detail.replaceChildren(element("small",project.type));
  const heading=element("h2",project.name);
  heading.id="case-title"; detail.append(heading,element("p",project.summary,"lede"));
  for(const [title,copy] of project.sections) detail.append(element("h3",title),element("p",copy));
  const actions=element("div","","actions");
  project.links.forEach(([text,url])=>actions.append(link(text+" ↗",url)));
  detail.append(actions); dialog.showModal(); dialog.scrollTop=0;
}
function projectCard(project) {
  const card=element("button","","card");
  const cover=element("span","","cover "+(project.visual||""));
  cover.setAttribute("aria-hidden","true");cover.style.setProperty("--cover",project.colors[0]);cover.style.setProperty("--light",project.colors[1]);
  cover.append(element("b",project.mark));
  if(project.cover){const img=document.createElement("img");img.src="assets/"+project.cover+".jpg";img.alt="";img.onerror=()=>img.remove();cover.prepend(img);}
  const body=element("span","","card-copy");
  body.append(element("small",project.type),element("strong",project.name),element("span",project.summary),element("span","Explore project ↗","open"));
  card.append(cover,body);card.onclick=()=>openStudy(project);return card;
}
// Build all covers during startup so switching filters never needs a download.
const projectCards = projects.map(projectCard);
cards.append(...projectCards);
function filterBy(group){
  for(const btn of filters.children)btn.setAttribute("aria-pressed",String(btn.textContent===group));
  projects.forEach((project, i) => {
    projectCards[i].hidden = group === mini ? !project.mini : project.group !== group;
  });
}
for(const group of [product,technical,mini]){
  if (group === mini && !projects.some(project => project.mini)) continue;
  const btn=element("button",group);btn.onclick=()=>filterBy(group);filters.append(btn);
}
filterBy(product);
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
  const current=sections.filter(section=>section.getBoundingClientRect().top<=innerHeight*.4).at(-1);
  navItems.forEach(item=>{
    if(current && item.hash==="#"+current.id)item.setAttribute("aria-current","location");
    else item.removeAttribute("aria-current");
  });
}
let navFrame=0;
window.addEventListener("scroll",()=>{
  if(!navFrame)navFrame=requestAnimationFrame(()=>{updateNavigation();navFrame=0;});
},{passive:true});
updateNavigation();
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add("arriving");reveal.unobserve(entry.target);}
}),{threshold:.06});
sections.filter(s=>s.id!=="home").forEach(s=>reveal.observe(s));
