"use strict";
const home=document.body.dataset.page==="home", root=home?"":"../";
const app=document.querySelector("#app");
const types={card:"Card",map:"Map",flowchart:"Flowchart",genealogy:"Genealogy",timeline:"Timeline",article:"Article",book:"Book",library:"Library"};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
function link(text,url,cls){const n=el("a",text,cls);n.href=url;return n}
function safeURL(value){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:""}catch{return ""}}
function asset(path){return root+String(path).split("/").map(encodeURIComponent).join("/")}
function image(path,alt,cls){const n=el("img",undefined,cls);n.src=asset(path);n.alt=alt||"";return n}
function button(text,fn,cls){const n=el("button",text,cls);n.type="button";n.addEventListener("click",fn);return n}
function date(s){if(!s)return "";const d=new Date(s+"T12:00:00");return Number.isNaN(d.valueOf())?s:d.toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}
async function load(path){const r=await fetch(path,{cache:"no-cache"});if(!r.ok)throw new Error("Could not load "+path);return r.json()}
function addIcon(h){if(h.favicon){const n=el("link");n.rel="icon";n.href=asset(h.favicon);document.head.append(n)}}
function tile(n,href,callback){
 const cover=n.image||(n.view==="map"?n.content?.image:"");
 const a=href?link("",href,"tile"):button("",callback,"tile");
 if(cover){const media=el("div",undefined,"tile-media");const im=image(cover,"");im.loading="lazy";media.append(im);a.append(media)}else a.classList.add("no-image");
 const t=el("div",undefined,"tile-text");t.append(el("strong",n.title));
 if(n.kind==="entry"&&n.view!=="card")t.append(el("small",types[n.view]||n.view));
 if(n.description)t.append(el("p",n.description,"tile-description"));
 a.append(t);return a
}
function renderHome(h){
 document.title=h.title;addIcon(h);app.replaceChildren();
 const tally=el("div",undefined,"tallies");for(const item of h.tallies){const t=el("div",undefined,"tally");t.append(el("strong",item.count),el("span",item.label));tally.append(t)}
 const hero=el("header",undefined,"hero");if(h.banner)hero.append(image(h.banner,""));const ar=el("div",h.subtitle,"arabic");ar.lang="ar";ar.dir="rtl";hero.append(ar,el("h1",h.title),el("p",h.description));if(h.last_updated)hero.append(el("p","Last updated: "+date(h.last_updated),"date"));
 const actions=el("div",undefined,"actions");if(safeURL(h.portfolioUrl))actions.append(link("Back to portfolio",safeURL(h.portfolioUrl),"button"));if(h.contactEmail&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h.contactEmail))actions.append(link("Contact me","mailto:"+h.contactEmail,"button"));hero.append(actions);
 const grid=el("div",undefined,"grid");for(const p of h.projects)grid.append(tile(p,p.href));app.append(tally,hero,el("h2","Scholars’ Chambers"),grid);
 app.append(el("footer","The House of Wisdom","footer"));
}
let dialog, activeCleanup=null, currentProjectSlug="";
let entryGroups=new Map(), activeGroup=null, activeIndex=0;
function youtubeURL(value){try{const u=new URL(value);return u.protocol==="https:"&&["youtube.com","www.youtube.com","m.youtube.com","youtu.be"].includes(u.hostname)&&!u.username&&!u.password&&(!u.port||u.port==="443")?u.href:""}catch{return ""}}
function renderProject(p,h){
 currentProjectSlug=p.slug;entryGroups=new Map();
 document.title=p.title+" · "+h.title;addIcon(h);app.replaceChildren();
 const header=el("header",undefined,"project-header"),intro=el("div",undefined,"project-intro");
 const bc=el("nav",undefined,"breadcrumb");bc.append(link("‹ House of Wisdom","../house_of_wisdom.html","button"));if(safeURL(h.portfolioUrl))bc.append(link("Portfolio",safeURL(h.portfolioUrl),"button"));
 intro.append(bc,el("h1",p.title));if(p.description)intro.append(el("p",p.description));header.append(intro);
 if(p.image){const art=el("div",undefined,"project-art");art.append(image(p.image,""));header.append(art)}else header.classList.add("no-cover");
 app.append(header);
 renderChildren(p,app);app.append(el("footer",h.title,"footer"));
 dialog=document.querySelector("#entry-dialog");
 document.querySelector("#close-entry").onclick=()=>dialog.close();
 document.querySelector("#prev-entry").onclick=()=>stepEntry(-1);
 document.querySelector("#next-entry").onclick=()=>stepEntry(1);
 dialog.addEventListener("close",()=>{if(activeCleanup)activeCleanup();activeCleanup=null;document.body.classList.remove("entry-open");activeGroup=null;try{if(location.hash)history.replaceState(null,"",location.pathname+location.search)}catch{}});
 dialog.addEventListener("click",e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 document.addEventListener("keydown",e=>{
   if(!dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.(".interactive,input,textarea,select"))return;
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();stepEntry(e.key==="ArrowLeft"?-1:1)}
 });
 let touch=null;const content=document.querySelector("#entry-content");
 content.addEventListener("touchstart",e=>{if(e.touches.length!==1||e.target.closest(".interactive,button,a,canvas")){touch=null;return}touch=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
 content.addEventListener("touchend",e=>{if(!touch)return;const x=e.changedTouches[0].clientX-touch[0],y=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.abs(x)>65&&Math.abs(x)>1.7*Math.abs(y))stepEntry(x<0?1:-1)},{passive:true});
 content.addEventListener("touchcancel",()=>{touch=null},{passive:true});
 let id="";try{id=decodeURIComponent(location.hash.slice(1))}catch{}if(id){const group=entryGroups.get(id);const found=group?.entries.find(e=>e.id===id);if(found)openEntry(found)}
}
function renderChildren(n,parent){
 // Direct terminal siblings form a separate navigation group. Never flatten categories.
 const entries=(n.children||[]).filter(c=>c.kind==="entry"), categories=(n.children||[]).filter(c=>c.kind==="category");
 if(entries.length){const group={title:n.title,entries};for(const e of entries)entryGroups.set(e.id,group);const grid=el("div",undefined,"grid");for(const e of entries)grid.append(tile(e,null,()=>openEntry(e)));parent.append(grid)}
 for(const c of categories){const section=el("section",undefined,"category");section.id="category-"+c.id;const title=el("div",undefined,"category-title");if(c.image)title.append(image(c.image,""));title.append(el("h2",c.title));section.append(title);if(c.description)section.append(el("p",c.description));renderChildren(c,section);parent.append(section)}
 if(!entries.length&&!categories.length)parent.append(el("p",n.kind==="category"?"No entries in this category yet.":"This chamber is still being developed.","empty"));
}
function stepEntry(delta){
 if(!activeGroup||activeGroup.entries.length<2)return;
 const count=activeGroup.entries.length;
 openEntry(activeGroup.entries[(activeIndex+delta+count)%count]);
}
function source(parent,reference){if(reference)parent.append(el("p","Source: "+reference,"source"))}
function openEntry(n){
 if(activeCleanup)activeCleanup();activeCleanup=null;
 activeGroup=entryGroups.get(n.id)||{title:"",entries:[n]};
 activeIndex=activeGroup.entries.findIndex(e=>e.id===n.id);
 document.querySelector("#entry-title").textContent=n.title;
 document.querySelector("#entry-category").textContent=activeGroup.title;
 document.querySelector("#entry-count").textContent=(activeIndex+1)+" / "+activeGroup.entries.length;
 for(const id of ["#prev-entry","#next-entry"])document.querySelector(id).disabled=activeGroup.entries.length<2;
 const body=document.querySelector("#entry-content");body.replaceChildren();body.scrollTop=0;const c=n.content||{};
 const summary=el("div",undefined,"entry-intro"),text=el("div",undefined,"entry-copy");
 const showCover=!!n.image&&!(n.view==="map"&&c.image===n.image);
 if(showCover){const frame=el("figure",undefined,"entry-figure");frame.append(image(n.image,n.title,"entry-image"));summary.append(frame)}else summary.classList.add("text-only");
 if(n.classification){const label={literature:"Literature",personalities:"Personalities",cartography:"Cartography",language_duas:"Language & Duas",aqeedah:"Aqeedah",history_heritage:"History & Heritage"}[n.classification];if(label)text.append(el("p",label,"entry-meta"))}
 if(n.description&&!(n.view==="article"&&n.description===c.body))text.append(el("p",n.description,"entry-summary"));source(text,n.reference);
 const video=youtubeURL(n.youtubeUrl),videoActions=el("div",undefined,"entry-video-actions");
 const target=video||("../coming-soon.html?"+new URLSearchParams({project:currentProjectSlug,entry:n.id}).toString());
 const watch=link("Watch on YouTube",target,"button");
 if(video){watch.target="_blank";watch.rel="noopener noreferrer"}
 videoActions.append(watch);text.append(videoActions);summary.append(text);body.append(summary);
  if(n.view==="map"&&c.image){activeCleanup=mapView(body,c)}
 else if(n.view==="flowchart"||n.view==="genealogy"){activeCleanup=graphView(body,c)}
 else if(n.view==="timeline"){const list=el("ol",undefined,"timeline");for(const e of c.events||[]){const li=el("li");li.append(el("time",e.date||"Undated"),el("h3",e.title));if(e.text)li.append(el("p",e.text,"entry-summary"));source(li,e.reference);list.append(li)}if(list.children.length)body.append(list);else body.append(el("p","No events recorded yet."))}
 else if(n.view==="article"){if(c.body)body.append(el("div",c.body,"reading"))}
 else if(n.view==="book"){const dl=el("dl",undefined,"book-fields");for(const [k,label] of [["author","Author / editor"],["year","Year"],["language","Language"],["edition","Edition / publisher"]])if(c[k])dl.append(el("dt",label),el("dd",c[k]));body.append(dl);const actions=el("div",undefined,"actions");if(safeURL(c.link))actions.append(link("Reference / official link",safeURL(c.link),"button"));if(c.pdf)actions.append(link("Read PDF",asset(c.pdf),"button"));body.append(actions)}
 if(!dialog.open){dialog.showModal();document.body.classList.add("entry-open")}
 body.scrollTop=0;
 try{history.replaceState(null,"",location.pathname+location.search+"#"+encodeURIComponent(n.id))}catch{}
}
function surface(parent,w,h){
 const box=el("section",undefined,"interactive"), tools=el("div",undefined,"view-tools"), visual=el("div",undefined,"visual"), viewport=el("div",undefined,"viewport"), world=el("div",undefined,"world"), side=el("div",undefined,"visual-side");
 world.style.width=w+"px";world.style.height=h+"px";viewport.append(world);visual.append(viewport,side);box.append(tools,visual);parent.append(box);
 let scale=1,min=.1,x=0,y=0,drag=null;let updates=()=>{};
 function paint(){world.style.transform="translate("+x+"px,"+y+"px) scale("+scale+")";updates(scale)}
 function fit(){const a=viewport.clientWidth,b=viewport.clientHeight;if(!a||!b)return;min=Math.min((a-24)/w,(b-24)/h);scale=min;x=(a-w*scale)/2;y=(b-h*scale)/2;paint()}
 function zoom(f,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2){const next=Math.min(Math.max(min*16,1),Math.max(min,scale*f));x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;paint()}
 tools.append(button("＋",()=>zoom(1.3)),button("−",()=>zoom(1/1.3)),button("Fit",fit),el("span","Drag to pan · Zoom with + / − or mouse wheel"));
 viewport.addEventListener("wheel",e=>{e.preventDefault();const rect=viewport.getBoundingClientRect();zoom(e.deltaY<0?1.2:1/1.2,e.clientX-rect.left,e.clientY-rect.top)},{passive:false});
 viewport.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};viewport.setPointerCapture(e.pointerId);viewport.classList.add("dragging")});
 viewport.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;x+=e.clientX-drag.x;y+=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;paint()});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])viewport.addEventListener(event,()=>{drag=null;viewport.classList.remove("dragging")});
 const ro=new ResizeObserver(fit);ro.observe(viewport);
 function focus(px,py){x=viewport.clientWidth/2-px*scale;y=viewport.clientHeight/2-py*scale;paint()}
 requestAnimationFrame(fit);
 return {world,side,box,fit,focus,onPaint:f=>{updates=f;paint()},cleanup:()=>ro.disconnect()};
}
function details(side,items,onSelect){
 const list=el("div",undefined,"visual-side"), panel=el("div","Select a marker or node to read its notes.","detail");side.append(list,panel);const buttons=[];
 function select(item,center){for(let i=0;i<items.length;i++)buttons[i].classList.toggle("selected",items[i]===item);panel.replaceChildren(el("strong",item.title));if(item.text)panel.append(el("p",item.text,"entry-summary"));source(panel,item.reference);onSelect(item,center)}
 for(const item of items){const b=button(item.title,()=>select(item,true));list.append(b);buttons.push(b)}return select
}
function mapView(parent,c){
 const placeholder=el("p","Loading map…");parent.append(placeholder);const im=image(c.image,"Map");let cleanup=()=>{};let cancelled=false,loaded=false;
 im.onload=()=>{if(cancelled||loaded)return;loaded=true;placeholder.remove();const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return;const s=surface(parent,w,h);cleanup=s.cleanup;s.world.append(im);const pins=c.pins||[],markers=[];
 const select=details(s.side,pins,(p,center)=>{markers.forEach((m,i)=>m.classList.toggle("selected",pins[i]===p));if(center)s.focus(p.x*w,p.y*h)});
 pins.forEach((p,i)=>{const m=button("",()=>select(p,false),"marker");m.append(el("span",String(i+1)));m.title=p.title;m.setAttribute("aria-label",p.title);m.style.left=p.x*w+"px";m.style.top=p.y*h+"px";s.world.append(m);markers.push(m)});
 s.onPaint(scale=>{for(const m of markers){m.style.setProperty("--pin-scale",String(1/scale))}});
 if(!pins.length)s.side.replaceChildren(el("p","No pins recorded yet."));
 };
 im.onerror=()=>{placeholder.textContent="Map image could not be loaded."};
 if(im.complete&&im.naturalWidth)im.onload();
 return ()=>{cancelled=true;cleanup()};
}
function graphView(parent,c){
 const nodes=c.nodes||[],edges=c.edges||[];if(!nodes.length){parent.append(el("p","No nodes recorded yet."));return ()=>{}}
 const w=1000,h=700,s=surface(parent,w,h),canvas=el("canvas",undefined,"graph-canvas");canvas.width=w*2;canvas.height=h*2;canvas.style.width=w+"px";canvas.style.height=h+"px";s.world.append(canvas);
 const ctx=canvas.getContext("2d");ctx.scale(2,2);const lookup=new Map(nodes.map(n=>[n.id,n]));
 const markers=[];const select=details(s.side,nodes,(n,center)=>{markers.forEach((m,i)=>m.classList.toggle("selected",nodes[i]===n));if(center)s.focus(n.x*w,n.y*h)});
 nodes.forEach(n=>{const m=button(n.title,()=>select(n,false),"graph-node");m.style.left=n.x*w+"px";m.style.top=n.y*h+"px";s.world.append(m);markers.push(m)});
 ctx.strokeStyle="#c4ab73";ctx.fillStyle="#e4ce94";ctx.lineWidth=2;ctx.font="14px Georgia";ctx.textAlign="center";
 for(const e of edges){const a=lookup.get(e.from),b=lookup.get(e.to);if(!a||!b)continue;const x=a.x*w,y=a.y*h,X=b.x*w,Y=b.y*h,dx=X-x,dy=Y-y,len=Math.hypot(dx,dy);if(len<1)continue;const f=1/Math.max(Math.abs(dx)/75,Math.abs(dy)/25);if(f>=.48)continue;const bx=X-dx*f,by=Y-dy*f;ctx.beginPath();ctx.moveTo(x+dx*f,y+dy*f);ctx.lineTo(bx,by);ctx.stroke();const t=Math.atan2(dy,dx);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-13*Math.cos(t-.5),by-13*Math.sin(t-.5));ctx.lineTo(bx-13*Math.cos(t+.5),by-13*Math.sin(t+.5));ctx.closePath();ctx.fill();if(e.label)ctx.fillText(e.label,(x+X)/2,(y+Y)/2-8)}
 return s.cleanup;
}
(async()=>{try{if(home)renderHome(await load("homepage.json"));else{const [p,h]=await Promise.all([load("project.json"),load("../homepage.json")]);renderProject(p,h)}}catch(e){app.replaceChildren(el("h1","Unable to load this page"),el("p",e.message),el("p","If previewing locally, use a local HTTP server rather than opening the HTML file directly."));if(!home)app.append(link("Return to House of Wisdom","../house_of_wisdom.html","button"))}})();
