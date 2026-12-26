"use strict";
const data = window.PORTFOLIO;
const root = document.documentElement;
const $ = s => document.querySelector(s);
function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}
function readPref(key) { try { return localStorage.getItem(key); } catch { return null; } }
function writePref(key, value) { try { localStorage.setItem(key, value); } catch {} }
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");
let paused = reduced.matches || readPref("nr-motion") === "paused";
function applyTheme(value) {
  root.dataset.theme = value;
  $("#theme").setAttribute("aria-label", value === "dark" ? "Switch to light theme" : "Switch to dark theme");
}
applyTheme(readPref("nr-theme") === "light" ? "light" : "dark");
$("#theme").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next); writePref("nr-theme", next); if (paused) drawStars(0);
});
function closeMenu() {
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
}
$("#menu").addEventListener("click", () => {
  $("#menu").setAttribute("aria-expanded", String($("#nav").classList.toggle("open")));
});
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#nav").classList.contains("open")) { closeMenu(); $("#menu").focus(); }
});
$("#year").textContent = new Date().getFullYear();

// Only enable the resume and actual portrait when their paths are configured.
if (data.photo) {
  const portrait = $("#portrait");
  portrait.addEventListener("load", () => { portrait.hidden = false; $("#portrait-initials").hidden = true; });
  portrait.addEventListener("error", () => { portrait.hidden = true; $("#portrait-initials").hidden = false; });
  portrait.src = data.photo;
}
if (data.resume) {
  document.querySelectorAll(".resume-link").forEach(a => { a.href = data.resume; a.hidden = false; });
}

// Skill groups, using short textual technology marks rather than external icon libraries.
const marks = {"Python":"Py","Java":"Jv","JavaScript":"JS","HTML":"5","CSS":"CSS","SQL":"SQL","React":"Rx","Node.js":"N","Express.js":"Ex","Flask":"Fl","FastAPI":"FA","Django":"Dj","MySQL":"My","MongoDB":"Mg","DBMS":"DB","Machine Learning":"ML","Deep Learning":"DL","Pandas":"Pd","NumPy":"Np","TensorFlow":"TF","Scikit-learn":"Sk","AWS":"AWS","Cloud Computing":"CL","Git":"Git","GitHub":"GH","VS Code":"VS","Data Structures":"DS","Algorithms":"O(n)","OOP":"OO","Operating Systems":"OS","Computer Networks":"CN","System Design":"SD"};
for (const [category, items] of Object.entries(data.skills)) {
  const card = el("article", "glass skill-card reveal");
  card.append(el("h3", "", category));
  const list = el("ul", "skill-list");
  for (const skill of items) {
    const item = el("li");
    const mark = el("span", "skill-mark", marks[skill] || skill.slice(0, 2));
    mark.setAttribute("aria-hidden", "true");
    item.append(mark, el("span", "", skill)); list.append(item);
  }
  card.append(list); $("#skill-grid").append(card);
}

// Projects: update profile.js to add actual projects, tags and links.
for (const project of data.projects) {
  const card = el("article", "glass project reveal");
  const cover = el("div", "project-cover");
  cover.setAttribute("aria-hidden", "true");
  if (project.kind === "algorithm") {
    const visual = el("div", "code-visual", "PYTHON / ARRAY OPERATIONS");
    const array = el("div", "array");
    [10,25,5,40,15].forEach(n => array.append(el("span", "", String(n).padStart(2,"0"))));
    visual.append(array, el("span", "", "max(arr) → 40")); cover.append(visual);
  } else if (project.kind === "blackhole") { const image=el("img","mini-blackhole"); image.src="assets/blackhole.jpg"; image.alt=""; image.loading="lazy"; cover.append(image); }
  else cover.append(el("div", "code-visual", project.category));
  const body = el("div", "project-body");
  body.append(el("p","category",project.category), el("h3","",project.title), el("p","",project.description));
  const tags = el("div","tags");
  project.tags.forEach(tag => tags.append(el("span","",tag)));
  const link = el("a", "text-link", "View repository ↗"); link.href = project.url;
  body.append(tags, link); card.append(cover,body); $("#project-grid").append(card);
  card.addEventListener("pointermove", e => {
    if (paused || !finePointer.matches) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--ry", ((e.clientX-box.left)/box.width-.5)*10+"deg");
    card.style.setProperty("--rx", -((e.clientY-box.top)/box.height-.5)*10+"deg");
  });
  card.addEventListener("pointerleave", () => { card.style.setProperty("--rx","0deg"); card.style.setProperty("--ry","0deg"); });
}
data.timeline.forEach((entry,i) => {
  const item = el("details","glass reveal"); if (i===0) item.open = true;
  const summary = el("summary"); summary.append(el("time","",entry.date), el("span","",entry.title));
  item.append(summary,el("p","",entry.detail)); $("#timeline").append(item);
});

// Scroll entrances remain visible if animations are disabled.
let observer;
if ("IntersectionObserver" in window) {
  observer = new IntersectionObserver(entries => {
    entries.forEach(item => { if (item.isIntersecting) { item.target.classList.add("in-view"); observer.unobserve(item.target); } });
  }, {threshold:.08});
  document.querySelectorAll(".reveal").forEach(item => observer.observe(item));
} else document.querySelectorAll(".reveal").forEach(item => item.classList.add("in-view"));

// Public GitHub API, no token and no invented statistics.
let fetching = false;
async function loadStats() {
  if (fetching) return;
  fetching = true; $("#refresh-stats").disabled = true;
  $("#stats-status").textContent = "Loading public GitHub data…";
  try {
    const userUrl = "https://api.github.com/users/" + encodeURIComponent(data.username);
    const [userResponse, reposResponse] = await Promise.all([
      fetch(userUrl, {headers:{Accept:"application/vnd.github+json"}}),
      fetch(userUrl+"/repos?per_page=100&sort=updated", {headers:{Accept:"application/vnd.github+json"}})
    ]);
    if (!userResponse.ok || !reposResponse.ok) throw new Error("GitHub API unavailable");
    const user = await userResponse.json(), repos = await reposResponse.json();
    if (!Array.isArray(repos) || typeof user.public_repos !== "number" || typeof user.followers !== "number") throw new Error("Invalid data");
    $("#repos-stat").textContent = user.public_repos;
    $("#followers-stat").textContent = user.followers;
    $("#stars-stat").textContent = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
    const list = $("#repo-list"); list.replaceChildren();
    repos.slice(0,4).forEach(repo => {
      const row = el("a","repo-row"); row.href = repo.html_url;
      row.append(el("strong","",repo.name),el("span","","★ "+repo.stargazers_count)); list.append(row);
    });
    $("#stats-status").textContent = "Public data from GitHub" + (user.public_repos > 100 ? " · stars from latest 100 repositories." : " · updated just now.");
  } catch {
    $("#stats-status").textContent = "GitHub statistics are temporarily unavailable. Visit my GitHub profile or try refreshing.";
  } finally { fetching = false; $("#refresh-stats").disabled = false; }
}
async function loadActivity() {
  const grid=$("#activity-grid"),status=$("#activity-status");
  try {
    const response=await fetch("https://api.github.com/users/"+encodeURIComponent(data.username)+"/events/public?per_page=100",{headers:{Accept:"application/vnd.github+json"}});
    if(!response.ok) throw new Error("Activity unavailable");
    const events=await response.json();
    if(!Array.isArray(events)) throw new Error("Invalid activity");
    const days=Array.from({length:30},(_,i)=>{const day=new Date();day.setUTCDate(day.getUTCDate()-29+i);return day.toISOString().slice(0,10);});
    const counts=Object.fromEntries(days.map(day=>[day,0]));
    for(const event of events){const day=String(event.created_at||"").slice(0,10);if(Object.hasOwn(counts,day))counts[day]++;}
    grid.replaceChildren();
    days.forEach((day,i)=>{
      const count=counts[day],cell=el("div","activity-cell");
      cell.dataset.level=String(Math.min(4,count));
      cell.title=day+": "+count+" public event"+(count===1?"":"s");
      cell.setAttribute("aria-label",cell.title);
      cell.style.setProperty("--delay",(i*18)+"ms");grid.append(cell);
    });
    status.textContent="From up to 100 recent public events; not the complete contribution calendar.";
  }catch{status.textContent="Recent public activity is temporarily unavailable. View the full contribution history on GitHub.";grid.replaceChildren();}
}
$("#refresh-stats").addEventListener("click",()=>{loadStats();loadActivity();});
loadStats();loadActivity();

// Animated energy traces follow the accretion disk in the supplied artwork.
const accretionCanvas = $("#accretion"), accretionContext = accretionCanvas.getContext("2d");
let orbitWidth=0,orbitHeight=0,orbitDpr=1,orbitTime=0;
const energy=Array.from({length:72},(_,i)=>({
  phase:i*2.399963, radius:.88+(i%9)*.04, speed:.32+(i%7)*.071, size:.45+(i%3)*.28
}));
function resizeAccretion(){
  if(!accretionContext)return;
  const art=$(".blackhole-art"), b=art.getBoundingClientRect();
  orbitWidth=Math.max(1,b.width);orbitHeight=Math.max(1,b.height);
  orbitDpr=Math.min(window.devicePixelRatio||1,1.5);
  accretionCanvas.width=Math.round(orbitWidth*orbitDpr);accretionCanvas.height=Math.round(orbitHeight*orbitDpr);
  accretionContext.setTransform(orbitDpr,0,0,orbitDpr,0,0);
  drawAccretion(0);
}
function drawAccretion(delta){
  if(!accretionContext||!orbitWidth)return;
  orbitTime+=delta*.001;
  const c=accretionContext;
  c.clearRect(0,0,orbitWidth,orbitHeight);
  const cx=orbitWidth*.50,cy=orbitHeight*.505;
  const rx=orbitWidth*.45,ry=orbitHeight*.078,tilt=-.35;
  for(const p of energy){
    const a=p.phase+orbitTime*p.speed;
    const x=Math.cos(a)*rx*p.radius,y=Math.sin(a)*ry*p.radius;
    const px=cx+x*Math.cos(tilt)-y*Math.sin(tilt),py=cy+x*Math.sin(tilt)+y*Math.cos(tilt);
    // Keep the dark event horizon clear.
    if(Math.hypot(px-cx,py-cy)<orbitWidth*.137)continue;
    c.fillStyle="rgba(160,203,255,.75)";
    c.shadowBlur=8;c.shadowColor="#9abaff";
    c.beginPath();c.arc(px,py,p.size,0,Math.PI*2);c.fill();
  }
  c.shadowBlur=0;
}
window.addEventListener("resize",resizeAccretion);
resizeAccretion();

// Rotating holographic neural mesh using a real 3D projection.
const meshCanvas=$("#neural-mesh"),meshContext=meshCanvas.getContext("2d");
let meshWidth=0,meshHeight=0,meshTime=0;
const meshNodes=[];
const NU=28,NV=12;
for(let u=0;u<NU;u++)for(let v=0;v<NV;v++){
  const theta=u/NU*Math.PI*2,phi=v/NV*Math.PI*2,r=1+.4*Math.cos(phi);
  meshNodes.push([r*Math.cos(theta),.4*Math.sin(phi),r*Math.sin(theta)]);
}
function resizeMesh(){
  if(!meshContext)return;
  const b=$(".neural-visual").getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5);
  meshWidth=Math.max(1,b.width);meshHeight=Math.max(1,b.height);
  meshCanvas.width=Math.round(meshWidth*d);meshCanvas.height=Math.round(meshHeight*d);meshContext.setTransform(d,0,0,d,0,0);
  drawMesh(0);
}
function drawMesh(delta){
  if(!meshContext||!meshWidth)return;
  meshTime+=delta*.00022;
  const c=meshContext,cos=Math.cos(meshTime),sin=Math.sin(meshTime),tilt=.86;
  c.clearRect(0,0,meshWidth,meshHeight);
  const scl=Math.min(meshWidth*.31,meshHeight*.49);
  const projected=meshNodes.map(([x,y,z])=>{
    const a=x*cos-z*sin,b=x*sin+z*cos;
    const yy=y*Math.cos(tilt)-b*Math.sin(tilt),zz=y*Math.sin(tilt)+b*Math.cos(tilt);
    const depth=3.5/(3.5-zz);
    return [meshWidth*.5+a*scl*depth,meshHeight*.5+yy*scl*depth,zz];
  });
  const light=root.dataset.theme==="light";
  for(let u=0;u<NU;u++)for(let v=0;v<NV;v++){
    const i=u*NV+v,p=projected[i];
    for(const j of [((u+1)%NU)*NV+v,u*NV+(v+1)%NV,((u+1)%NU)*NV+(v+1)%NV]){
      const q=projected[j],alpha=.12+(p[2]+1.5)*.11;
      c.strokeStyle=light?"rgba(68,70,165,"+alpha+")":"rgba(129,167,255,"+alpha+")";
      c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();
    }
    c.fillStyle=light?"rgba(64,84,180,.7)":"rgba(165,211,255,.8)";
    c.beginPath();c.arc(p[0],p[1],p[2]>.5?1.65:.85,0,Math.PI*2);c.fill();
  }
}
window.addEventListener("resize",resizeMesh);resizeMesh();

// Animated starfield and subtle neural links. Cap pixel density and workload.
const starCanvas=$("#starfield"), ctx=starCanvas.getContext("2d");
let width=0,height=0,dpr=1,stars=[],frame=0,lastTime=0;
let pointer={x:-1000,y:-1000};
function resizeStars(){
  width=window.innerWidth;height=window.innerHeight;dpr=Math.min(window.devicePixelRatio||1,1.5);
  starCanvas.width=Math.round(width*dpr);starCanvas.height=Math.round(height*dpr);
  if(ctx)ctx.setTransform(dpr,0,0,dpr,0,0);
  const count=Math.min(120,Math.max(45,Math.round(width*height/14000)));
  stars=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,vx:(Math.random()-.5)*.22,vy:(Math.random()-.5)*.22,r:.55+Math.random()*1.45,phase:Math.random()*Math.PI*2}));
  drawStars(0);
}
function drawStars(delta){
  if(!ctx)return;ctx.clearRect(0,0,width,height);
  const light=root.dataset.theme==="light";
  for(let i=0;i<stars.length;i++){
    const a=stars[i];a.x=(a.x+a.vx*delta/16+width)%width;a.y=(a.y+a.vy*delta/16+height)%height;
    const near=Math.hypot(a.x-pointer.x,a.y-pointer.y)<110;
    ctx.fillStyle=light?"rgba(65,92,155,.25)":near?"rgba(190,219,255,.95)":"rgba(143,177,239,.43)";
    ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fill();
    for(let j=i+1;j<stars.length;j++){
      const b=stars[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;
      if(d2>7500)continue;
      ctx.strokeStyle=light?"rgba(70,110,180,.07)":"rgba(122,149,223,.09)";
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
  }
}
function animate(time){
  frame=0;if(paused||document.hidden)return;
  const delta=lastTime?Math.min(40,time-lastTime):16;lastTime=time;
  drawStars(delta);drawAccretion(delta);drawMesh(delta);frame=requestAnimationFrame(animate);
}
function startStars(){ if(!frame&&!paused&&!document.hidden){lastTime=0;frame=requestAnimationFrame(animate);} }
window.addEventListener("resize",resizeStars);
window.addEventListener("pointermove",e=>{
  if(paused||!finePointer.matches)return;
  pointer={x:e.clientX,y:e.clientY};
  root.style.setProperty("--mx",e.clientX+"px");root.style.setProperty("--my",e.clientY+"px");
  const scene=$(".blackhole-scene");
  scene.style.setProperty("--parallax-x",(e.clientX/window.innerWidth-.5)*15+"px");
  scene.style.setProperty("--parallax-y",(e.clientY/window.innerHeight-.5)*15+"px");
},{passive:true});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){cancelAnimationFrame(frame);frame=0;}else startStars();
});
const phrases=["Python Developer","Full Stack Explorer","AI & Cloud Computing","Algorithmic Problem Solver"];
let phrase=0,letter=phrases[0].length,erasing=true,typingTimer=0;
function typeNext(){
  if(paused)return;
  const word=phrases[phrase];letter+=erasing?-1:1;
  $("#typing").textContent=word.slice(0,Math.max(0,letter));
  let delay=erasing?42:75;
  if(letter<=0){phrase=(phrase+1)%phrases.length;erasing=false;delay=250;}
  else if(letter===word.length&&!erasing){erasing=true;delay=1800;}
  typingTimer=setTimeout(typeNext,delay);
}
function syncMotion(){
  root.classList.toggle("motion-off",paused);
  $("#motion").setAttribute("aria-pressed",String(paused));
  $("#motion").title=paused?"Resume animations":"Pause animations";
  $("#motion").setAttribute("aria-label",paused?"Resume animations":"Pause animations");
  clearTimeout(typingTimer);
  if(paused){
    cancelAnimationFrame(frame);frame=0; drawStars(0);drawAccretion(0);drawMesh(0);
    $("#typing").textContent="Python Developer";
    document.querySelectorAll(".project").forEach(card=>{card.style.setProperty("--rx","0deg");card.style.setProperty("--ry","0deg");});
    $(".blackhole-scene").style.setProperty("--parallax-x","0px");
    $(".blackhole-scene").style.setProperty("--parallax-y","0px");
  }else{
    phrase=0;letter=phrases[0].length;erasing=true;$("#typing").textContent=phrases[0];typingTimer=setTimeout(typeNext,1800);startStars();
  }
}
$("#motion").addEventListener("click",()=>{paused=!paused;writePref("nr-motion",paused?"paused":"playing");syncMotion();});
reduced.addEventListener("change",e=>{if(e.matches){paused=true;syncMotion();}});
resizeStars();syncMotion();
