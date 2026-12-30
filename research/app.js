"use strict";
const D=window.RESEARCH_CATALOG, app=document.querySelector("#app");
const el=(tag,content,cls)=>{const e=document.createElement(tag);if(content!=null)e.textContent=content;if(cls)e.className=cls;return e};
const add=(parent,...children)=>{parent.append(...children);return parent};
const btn=(label,fn,active=false)=>{const b=el("button",label,active?"active":"");b.type="button";b.onclick=fn;return b};
const link=(label,url)=>{if(!/^https?:\/\//i.test(url||""))return el("span",label);let a=el("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const norm=s=>String(s??"").toLocaleLowerCase();
const match=(q,...v)=>v.flat(Infinity).some(x=>norm(x).includes(q));
const isBook=p=>/book|monograph|handbook|textbook/i.test(p.type);
if(!D){app.textContent="The catalogue could not be loaded."}else{
const site=D.site;
document.title=site.title||"Research hub";
add(document.querySelector("#heading"),el("h1",document.title));
document.querySelector("#context").textContent=site.description;
let maint=document.querySelector("#maintainer");
if(site.maintainer)maint.append(el("div","Maintained by "+site.maintainer));
if(site.email){const line=el("p","For corrections, suggestions, or mutual aid, ");let a=el("a","Contact me!");a.href="mailto:"+encodeURIComponent(site.email).replace(/%40/g,"@");line.append(a);maint.append(line)}
document.querySelector("#footer").textContent="Catalogue exported "+D.generated_at.slice(0,10);
let tab="Topics", selected=null, q="", filter="", topic=null, author=null, group=null;
const getP=()=>D.projects.find(p=>String(p.id)===decodeURIComponent(location.hash.slice(1)));
function reset(){tab="Topics";selected=null;q="";filter="";topic=null;author=null;group=null}
window.addEventListener("hashchange",()=>{reset();render()});
function render(){
 app.replaceChildren();
 const p=getP();
 const visible=p?[p]:D.projects;
 const stats=document.querySelector("#stats");stats.replaceChildren();
 for(const [label,count] of [["PUBLICATIONS",new Set(visible.flatMap(x=>x.papers.map(a=>a.id))).size],["TOPICS",visible.reduce((n,x)=>n+x.topics.length,0)],["GROUPS",new Set(visible.flatMap(x=>x.groups.map(g=>g.id))).size]]){
  const banner=el("div",null,"stat-banner");add(banner,el("div",count,"stat-number"),el("div",label,"stat-label"));stats.append(banner)
 }
 if(!p){
  const grid=el("div",null,"grid");
  for(const x of D.projects){const c=btn("",()=>{location.hash=String(x.id)});c.className="card project";add(c,el("h2",x.name),el("p",x.papers.filter(a=>!isBook(a)).length+" articles · "+x.papers.filter(isBook).length+" books"),el("p",x.authors.length+" authors · "+x.topics.length+" topics","muted"),el("small","Last updated "+(x.last_updated_at||x.created_at||"").slice(0,10)));grid.append(c)}
  add(app,el("h2","Research projects"),grid);return;
 }
 const projectHead=el("div",null,"project-head"),all=btn("Return to projects",()=>{location.hash=""});all.className="back-btn";add(projectHead,all,el("h2",p.name));app.append(projectHead);
 const workspace=el("section",null,"workspace");app.append(workspace);
 const tabs=el("nav",null,"tabs");tabs.setAttribute("aria-label","Research index");
 for(const t of ["Topics","Articles","Books","Notes","Q&A","Know Your Peers"])tabs.append(btn(t,()=>{tab=t;topic=null;author=null;group=null;filter="";q="";render()},t===tab));workspace.append(tabs);
 if(tab==="Know Your Peers"){
  const intro=el("section",null,"peers-intro");
  const quote=el("blockquote",null,"peer-quote");
  add(quote,el("p","“When I walk along with two others, both will be my teachers.”"),el("cite","— Confucius"));
  add(intro,el("h2","Know Your Peers"),quote,el("p","Explore the leading researchers and research groups working in this field, and discover their contributions through the indexed literature.","muted"));
  workspace.append(intro);
 }
 const toolbar=el("div",null,"toolbar"),search=el("input");search.type="search";search.placeholder=tab==="Know Your Peers"?"Search groups and authors…":"Search "+tab.toLowerCase()+"…";search.setAttribute("aria-label","Search catalogue");search.value=q;toolbar.append(search);
 if(["Articles","Books"].includes(tab)){const s=el("select");s.setAttribute("aria-label","Publication type");let types=[...new Set(p.papers.filter(a=>topic!==null||author!==null?true:tab==="Books"?isBook(a):!isBook(a)).map(x=>x.type))].sort();for(const v of ["",...types]){const o=el("option",v||"All types");o.value=v;s.append(o)}s.value=filter;s.onchange=()=>{filter=s.value;draw()};toolbar.append(s)}
 if(topic!==null||author!==null||group!==null){const back=btn(topic!==null?"Back to topics":author!==null?"Back to peers":"Show all authors",()=>{tab=topic!==null?"Topics":"Know Your Peers";topic=author=group=null;filter="";q="";render()});back.className="back-btn";toolbar.append(back)}
 workspace.append(toolbar);const results=el("div",null,"stack");workspace.append(results);
 search.oninput=()=>{q=search.value;draw()};
 const amap=new Map(p.authors.map(x=>[x.id,x])), tmap=new Map(p.topics.map(x=>[x.id,x]));
 const children=id=>p.topics.filter(t=>t.parent_id===id);
 const subtree=id=>{const set=new Set([id]),todo=[id];while(todo.length){for(const x of children(todo.pop()))if(!set.has(x.id)){set.add(x.id);todo.push(x.id)}}return set};
 function pickTopic(id){topic=id;author=group=null;tab="Articles";q="";filter="";render()}
 function pickAuthor(id){author=id;topic=group=null;tab="Articles";q="";filter="";render()}
 function pickGroup(id){group=id;topic=author=null;tab="Know Your Peers";q="";render();document.querySelector("#peer-authors")?.scrollIntoView({block:"start",behavior:"smooth"})}
 function paperCard(a){const c=el("article",null,"card");add(c,el("h3",a.title));const names=el("div",null,"row");a.authors.forEach(k=>{if(amap.has(k))names.append(btn(amap.get(k).name,()=>pickAuthor(k)))});c.append(names);add(c,el("p",[a.type,a.journal,a.publisher,a.publication_year,a.volume&&"Vol. "+a.volume,a.issue&&"No. "+a.issue,a.page_range,a.isbn&&"ISBN "+a.isbn].filter(Boolean).join(" · "),"muted"));if(a.doi){let doi=a.doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").replace(/^doi:\s*/i,"");if(/^10\.\d{4,9}\//.test(doi))c.append(link("DOI: "+doi,"https://doi.org/"+doi.split("/").map(encodeURIComponent).join("/")))}const tags=el("div",null,"pills");for(const id of a.topic_ids){if(tmap.has(id))tags.append(btn(tmap.get(id).name,()=>pickTopic(id)))}c.append(tags);return c}
 function noteBody(body){const wrap=el("div");const lines=String(body||"").split(/\r?\n/);let i=0;while(i<lines.length){let l=lines[i];if(l.includes("|")&&i+1<lines.length&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){const split=s=>s.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());let table=el("table"),thead=el("thead"),tr=el("tr");split(l).forEach(x=>tr.append(el("th",x)));thead.append(tr);table.append(thead);let tbody=el("tbody");i+=2;while(i<lines.length&&lines[i].includes("|")){let row=el("tr");split(lines[i++]).forEach(x=>row.append(el("td",x)));tbody.append(row)}table.append(tbody);wrap.append(add(el("div",null,"tablewrap"),table));continue}if(/^#{1,4} /.test(l))wrap.append(el("h3",l.replace(/^#+ /,"")));else wrap.append(el("div",l||"\u00a0","note"));i++}return wrap}
 function draw(){results.replaceChildren();const query=norm(q.trim());
  if(tab==="Topics"){
    const info=t=>{const ids=subtree(t.id);return {papers:p.papers.filter(a=>a.topic_ids.some(i=>ids.has(i))),notes:p.notes.filter(a=>a.topic_ids.some(i=>ids.has(i))),questions:(p.questions||[]).filter(a=>a.topic_ids.some(i=>ids.has(i))),names:[...ids].map(i=>tmap.get(i)?.name)}};
    const matches=t=>{const x=info(t);return !query||match(query,t.name,x.names,x.papers.map(a=>a.title),x.notes.map(a=>a.title),x.questions.map(a=>a.question))};
    const roots=p.topics.filter(t=>(t.parent_id===null||!tmap.has(t.parent_id))&&matches(t));
    if(roots.length){
      if(!roots.some(t=>t.id===selected))selected=roots[0].id;
      const shell=el("div",null,"topic-shell"),rail=el("div",null,"high-tag-rail"),board=el("div",null,"topic-board");
      for(const t of roots){const b=btn(t.name,()=>{selected=t.id;draw()},t.id===selected);b.className="high-tab"+(t.id===selected?" active":"");b.setAttribute("aria-pressed",String(t.id===selected));rail.append(b)}
      const root=tmap.get(selected),rootInfo=info(root);
      board.append(el("h3",root.name,"topic-heading"));
      const actions=el("div",null,"row topic-actions");
      if(rootInfo.papers.length)actions.append(btn("All "+rootInfo.papers.length+" publications",()=>pickTopic(root.id)));
      const noteButton=(t,n)=>btn("Notes ("+n+")",()=>{tab="Notes";topic=t.id;author=group=null;q="";render()});
      const qaButton=(t,n)=>btn("Q&A ("+n+")",()=>{tab="Q&A";topic=t.id;author=group=null;q="";render()});
      if(rootInfo.notes.length)actions.append(noteButton(root,rootInfo.notes.length));
      if(rootInfo.questions.length)actions.append(qaButton(root,rootInfo.questions.length));board.append(actions);
      const middle=el("div");
      const rootMatch=match(query,root.name);
      for(const mid of children(root.id).filter(t=>rootMatch||matches(t))){
        const mInfo=info(mid),row=el("section",null,"mid-row"),heading=el("div",null,"mid-heading");
        const midActions=el("div",null,"row topic-actions");
        midActions.append(btn("All "+mInfo.papers.length,()=>pickTopic(mid.id)));
        if(mInfo.notes.length)midActions.append(noteButton(mid,mInfo.notes.length));
        if(mInfo.questions.length)midActions.append(qaButton(mid,mInfo.questions.length));
        add(heading,el("h3",mid.name),midActions);row.append(heading);
        const leaves=children(mid.id).filter(t=>rootMatch||match(query,mid.name)||matches(t));
        const cards=el("div",null,"low-box-row");
        for(const leaf of leaves){
          const f=info(leaf),unit=el("div",null,"low-unit"),b=btn("",()=>pickTopic(leaf.id));
          b.className="low-box";add(b,el("strong",leaf.name),el("small",f.papers.length+" publication"+(f.papers.length===1?"":"s")));unit.append(b);
          if(f.notes.length){const nb=noteButton(leaf,f.notes.length);nb.className="low-note";unit.append(nb)}
          if(f.questions.length){const qb=qaButton(leaf,f.questions.length);qb.className="low-note";unit.append(qb)}
          cards.append(unit)
        }
        if(leaves.length)row.append(cards);middle.append(row)
      }
      if(!middle.children.length&&!rootInfo.papers.length&&!rootInfo.notes.length&&!rootInfo.questions.length)board.append(el("p","No publications or subtopics assigned yet.","muted"));board.append(middle);add(shell,rail,board);results.append(shell)
    }
  }else if(tab==="Articles"||tab==="Books"){const ids=topic===null?null:subtree(topic);let items=p.papers.filter(a=>(topic!==null||author!==null?true:tab==="Books"?isBook(a):!isBook(a))&&(!filter||a.type===filter)&&(!ids||a.topic_ids.some(i=>ids.has(i)))&&(!author||a.authors.includes(author))&&match(query,a.title,a.doi,a.journal,a.publisher,a.publication_year,a.type,a.authors.map(k=>amap.get(k)?.name),a.topic_ids.map(i=>tmap.get(i)?.name)));if(topic!==null)results.append(el("h3","Topic: "+tmap.get(topic)?.name));if(author!==null)results.append(el("h3","Author: "+amap.get(author)?.name));items.sort((a,b)=>b.publication_year.localeCompare(a.publication_year)||a.title.localeCompare(b.title));results.append(el("small",items.length+" records"));items.forEach(a=>results.append(paperCard(a)))
  }else if(tab==="Know Your Peers"){
    const groupsSection=el("section",null,"peer-section");
    groupsSection.append(el("h3","Research Groups","peer-section-title"));
    const groupGrid=el("div",null,"peer-grid");
    for(const g of p.groups.filter(g=>match(query,g.name,g.institution,g.author_ids.map(k=>amap.get(k)?.name)))){
      const c=el("article",null,"card peer-card");
      add(c,el("h3",g.name||g.institution),el("p",g.name?g.institution:"","muted"),
        btn(g.author_ids.length+" "+(g.author_ids.length===1?"author":"authors"),()=>pickGroup(g.id),group===g.id));
      if(g.url)c.append(" · ",link("Group website",g.url));
      groupGrid.append(c)
    }
    if(!groupGrid.children.length)groupGrid.append(el("p",query?"No matching research groups.":"No research groups indexed yet.","muted"));
    groupsSection.append(groupGrid);results.append(groupsSection);
    const authorSection=el("section",null,"peer-section");authorSection.id="peer-authors";
    const selectedGroup=p.groups.find(g=>g.id===group);
    authorSection.append(el("h3",selectedGroup?"Authors · "+(selectedGroup.name||selectedGroup.institution):"Authors","peer-section-title"));
    const authorGrid=el("div",null,"peer-grid");
    for(const a of p.authors.filter(a=>(group===null||a.group_ids.includes(group))&&match(query,a.name,p.groups.filter(g=>a.group_ids.includes(g.id)).map(g=>g.name+" "+g.institution)))){
      const c=el("article",null,"card peer-card");
      add(c,el("h3",a.name),el("p",a.paper_ids.length+" "+(a.paper_ids.length===1?"publication":"publications"),"muted"),btn("View publications",()=>pickAuthor(a.id)));
      if(a.url)c.append(" · ",link("Profile",a.url));
      for(const g of p.groups.filter(g=>a.group_ids.includes(g.id)))c.append(el("p",[g.name,g.institution].filter(Boolean).join(" · "),"muted"));
      authorGrid.append(c)
    }
    if(!authorGrid.children.length)authorGrid.append(el("p",query?"No matching authors.":"No authors indexed in this selection.","muted"));
    authorSection.append(authorGrid);results.append(authorSection);
  }else if(tab==="Q&A"){
    const ids=topic===null?null:subtree(topic);
    if(topic!==null)results.append(el("h3","Topic: "+tmap.get(topic)?.name));
    const items=(p.questions||[]).filter(n=>(!ids||n.topic_ids.some(i=>ids.has(i)))&&match(query,n.question,n.answer,n.topic_ids.map(i=>tmap.get(i)?.name)));
    for(const n of items){
      const c=el("article",null,"card");add(c,el("h3",n.question));
      if(n.answer)add(c,noteBody(n.answer));else c.append(el("p","No answer yet.","muted"));
      for(const id of n.paper_ids){const a=p.papers.find(x=>x.id===id);if(a)c.append(el("p","Reference: "+a.title,"muted"))}
      const tags=el("div",null,"pills");for(const id of n.topic_ids){if(tmap.has(id))tags.append(btn(tmap.get(id).name,()=>pickTopic(id)))}c.append(tags);
      results.append(c)
    }
    if(!items.length)results.append(el("p",query?"No matching questions.":"No published Q&A yet.","muted"));
  }else{let ids=topic===null?null:subtree(topic);for(const n of p.notes.filter(n=>(!ids||n.topic_ids.some(i=>ids.has(i)))&&match(query,n.title,n.body,n.section,n.equations))){const c=el("article",null,"card");add(c,el("h3",n.title),el("small",n.section||""),noteBody(n.body));for(const eq of n.equations)c.append(el("div","\\["+eq+"\\]","eq"));for(const id of n.paper_ids){const a=p.papers.find(x=>x.id===id);if(a)c.append(el("p","Reference: "+a.title,"muted"))}results.append(c)}}
 if(!results.children.length)results.append(el("p","No matching records.","muted"));if(window.MathJax?.typesetPromise)window.MathJax.typesetPromise([results]).catch(()=>{});
 }
 draw();
}
render();
}
