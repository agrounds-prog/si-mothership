/* SI Mothership • Activity Library V2.
   Presentation-only enhancement: keeps the existing cards and event handlers,
   applies one consistent illustration well, and paginates DOM nodes in place.
   No classroom state, favorite slot, library data, or saved set mutations. */
(()=>{
 "use strict";
 let currentPage=0, priorSignature="", extrasOpen=false, scheduled=false, observer=null;
 // Short, user-facing descriptors only. Full app descriptions stay in
 // APP_REGISTRY/search and are exposed to assistive technologies below.
 // This prevents clipped subtitles while preserving the current card layout.
 const compactSubtitles={
   "dominoes":"Draw • Match • Connect",
   "word-grid":"Word Tiles • Team Play",
   "si-plus":"Slides • Questions • Polls",
   "cosmic-cards":"Color Cards • Private Hands",
   "minefield":"Choose Safely • Team Play",
   "vector":"Pin • Lock • Reveal",
   "board":"Write • Draw • Share",
   "sketch":"Draw • Guess • Rotate",
   "orbit":"Ask • Respond • Share",
   "pixel":"Hide • Guess • Reveal",
   "starwheel":"Spin • Solve • Team Play",
   "crew-survey":"Buzz • Reveal • Score",
   "million":"Trivia • Lifelines • Climb",
   "match":"Flip • Remember • Match",
   "spotlight":"Highlight • Dim • Focus",
   "bingo":"Call • Mark • Verify",
   "scientific-calculator":"Calculate • Share",
   "aac-plus":"Communicate • Speak",
   "randomizer":"Wheel • Slots • Lottery",
   "four-in-line":"Drop • Connect Four",
   "signal-sequence":"Watch • Repeat • Remember"
 };
 const root=()=>document.getElementById("activitiesPanel");
 const activityGrid=()=>document.getElementById("activityGrid");
 const pageSize=()=>window.innerWidth>=1240?15:window.innerWidth>=970?12:window.innerWidth>=680?9:6;
 function schedule(){
   if(scheduled)return;
   scheduled=true;
   requestAnimationFrame(()=>{scheduled=false;apply()});
 }
 function apply(){
   const panel=root(),grid=activityGrid();
   if(!panel||!grid||!document.body.classList.contains("si-v80-dashboard"))return;
   const toolbar=grid.querySelector(".activity-library-toolbar");
   const catalog=grid.querySelector(".activity-catalog");
   const cardGrid=catalog?.querySelector(".activity-catalog-grid");
   const browsing=!!(toolbar&&catalog&&cardGrid);
   panel.classList.toggle("si-v2-library",browsing);
   if(!browsing){
     currentPage=0;priorSignature="";
     return;
   }
   const cards=[...cardGrid.querySelectorAll(".real-app-card")];
   const signature=cards.map(card=>card.querySelector("[data-open-app]")?.getAttribute("data-open-app")||"").join("|");
   if(signature!==priorSignature){currentPage=0;priorSignature=signature;}
   const recent=grid.querySelector(".activity-library-shelves");
   panel.classList.toggle("si-v2-show-extras",extrasOpen);
   if(recent)recent.setAttribute("aria-label","Recent activities and saved presets");
   let extras=toolbar.querySelector(".si-v2-extras-toggle");
   if(!extras){
     extras=document.createElement("button");
     extras.type="button";
     extras.className="si-v2-extras-toggle";
     extras.title="Show or hide recent activities and saved presets";
     extras.addEventListener("click",()=>{
       extrasOpen=!extrasOpen;
       panel.classList.toggle("si-v2-show-extras",extrasOpen);
       extras.setAttribute("aria-expanded",String(extrasOpen));
     });
     toolbar.appendChild(extras);
   }
   extras.textContent="▤ Recent & Saved";
   extras.setAttribute("aria-expanded",String(extrasOpen));
   for(const card of cards){
     const open=card.querySelector("[data-open-app]");
     const app=open?.dataset.openApp;
     // Keep the full accessible app name; shorten only the long visible CTA.
     if(app==="scientific-calculator"&&open?.textContent.trim()!=="Open Calculator"){
       open.setAttribute("aria-label","Open Scientific Calculator");
       open.textContent="Open Calculator";
     }
     const details=card.querySelector("p")?.textContent.trim();
     // The previous title attribute produced an oversized native browser
     // tooltip which obscured the row underneath on mouse hover.
     card.removeAttribute("title");
     if(details){
       card.setAttribute("aria-description",details);
       if(open)open.setAttribute("aria-description",details);
     }
     const subtitle=card.querySelector(".app-meta");
     if(subtitle&&compactSubtitles[app]){
       if(!subtitle.dataset.siV2Original)subtitle.dataset.siV2Original=subtitle.textContent.trim();
       subtitle.textContent=compactSubtitles[app];
       subtitle.setAttribute("aria-label",subtitle.dataset.siV2Original);
     }
     const shortcut=card.querySelector("[data-add-app],[data-manage-shortcut],[data-assign-app]");
     if(shortcut){
       shortcut.title=shortcut.textContent.trim();
       shortcut.setAttribute("aria-label",shortcut.textContent.trim());
     }
     // Standalone V3 illustrations are real SVG assets. Overlay after the older
     // V2 artwork loads so missing files safely fall back to existing graphics.
     // No card buttons, registry metadata or teacher/game state are replaced.
     const artSlug=({sketch:"sketch-signal",pixel:"pixel-reveal"})[app]||app;
     const well=card.querySelector(".act-icon");
     if(well&&artSlug&&!well.dataset.siV3Artwork){
       well.dataset.siV3Artwork=artSlug;
       const picture=document.createElement("img");
       picture.className="si-v3-illustration";
       picture.alt="";
       picture.decoding="async";
       picture.loading="eager";
       picture.onload=()=>{
         if(picture.isConnected&&picture.naturalWidth>0)well.classList.add("si-v3-art-ready");
       };
       picture.onerror=()=>{
         well.classList.remove("si-v3-art-ready");
         picture.remove();well.dataset.siV3Artwork="";
       };
       picture.src="/activity-library-v3-art/"+artSlug+".svg";
       well.appendChild(picture);
     }
     if(app==="board"&&!card.querySelector(".si-v2-board-image")){
       const well=card.querySelector(".act-icon");
       if(well){
         const img=document.createElement("img");
         img.className="si-v2-board-image";
         img.src="/activity-library-v2-art/board-whiteboard.svg";
         img.alt="Shared whiteboard with drawing and marker";
         img.loading="lazy";
         img.decoding="async";
         well.appendChild(img);
       }
     }
   }
   const perPage=pageSize(),pageCount=Math.max(1,Math.ceil(cards.length/perPage));
   currentPage=Math.max(0,Math.min(currentPage,pageCount-1));
   cards.forEach((card,index)=>{
     const hidden=index<currentPage*perPage||index>=(currentPage+1)*perPage;
     card.classList.toggle("si-v2-page-hidden",hidden);
     card.setAttribute("aria-hidden",String(hidden));
     if("inert" in card)card.inert=hidden;
   });
   const visibleCount=Math.max(0,Math.min(perPage,cards.length-currentPage*perPage));
   cardGrid.classList.toggle("si-v2-second-page",pageCount>1&&visibleCount<=6&&currentPage>0&&window.innerWidth>=970);
   let pager=catalog.querySelector(".si-v2-pagination");
   if(!pager){
     pager=document.createElement("nav");
     pager.className="si-v2-pagination";
     pager.setAttribute("aria-label","Activity Library pages");
     pager.innerHTML='<button type="button" class="si-v2-prev" aria-label="Previous activity page">‹</button><span class="si-v2-page-label"></span><button type="button" class="si-v2-next" aria-label="Next activity page">›</button><span class="si-v2-page-count"></span>';
     pager.querySelector(".si-v2-prev").addEventListener("click",()=>turn(-1));
     pager.querySelector(".si-v2-next").addEventListener("click",()=>turn(1));
     catalog.appendChild(pager);
   }
   pager.hidden=pageCount<2;
   pager.querySelector(".si-v2-prev").disabled=currentPage===0;
   pager.querySelector(".si-v2-next").disabled=currentPage>=pageCount-1;
   pager.querySelector(".si-v2-page-label").textContent="Page "+(currentPage+1)+" of "+pageCount;
   pager.querySelector(".si-v2-page-count").textContent=cards.length+" activities";
   const count=catalog.querySelector(".activity-catalog-head > span");
   if(count)count.textContent=cards.length?("Showing "+(currentPage*perPage+1)+"–"+Math.min((currentPage+1)*perPage,cards.length)+" of "+cards.length):"No activities match";
 }
 function turn(delta){
   const panel=root();
   if(!panel?.classList.contains("si-v2-library"))return;
   currentPage+=delta;
   apply();
   const cat=activityGrid()?.querySelector(".activity-catalog");
   if(cat&&panel.scrollTop>cat.offsetTop-180)panel.scrollTop=Math.max(0,cat.offsetTop-180);
 }
 function start(){
   const grid=activityGrid(),panel=root();
   if(!grid||!panel)return;
   observer=new MutationObserver(schedule);
   observer.observe(grid,{childList:true});
   observer.observe(panel,{attributes:true,attributeFilter:["class"]});
   window.addEventListener("resize",schedule,{passive:true});
   schedule();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
 else start();
})();


/* Review 41: one teacher-side Activity Library navigation pattern.
   Keep native launch, save, finish, and SI+ activity-break behavior intact. */
(()=>{
 "use strict";
 function start(){
  if(typeof SESSION_ROLE==="undefined"||SESSION_ROLE!=="teacher"||typeof state==="undefined"||typeof openApp!=="function")return;
  if(window.__siReview41Navigation)return;
  const label="Return to Activity Library",panel=document.getElementById("activitiesPanel"),head=document.getElementById("activitiesHeaderActions");
  if(!panel||!head)return;
  const get=id=>document.getElementById(id);
  const drafts=new Map();
  const bridgeApps=new Set(["four-in-line","signal-sequence"]);
  function rememberBridge(){
   const id=state.activeApp;if(!bridgeApps.has(id))return;
   const fields=[...get("activityGrid").querySelectorAll("input:not([type=file]),select,textarea")];
   drafts.set(id,fields.map(el=>({id:el.id,name:el.name,value:el.value,checked:el.checked,seat:el.dataset.filSeat??null,member:el.dataset.ssMember??null})));
  }
  function restoreBridge(id){
   if(!drafts.has(id))return;
   const fields=[...get("activityGrid").querySelectorAll("input:not([type=file]),select,textarea")];
   for(const record of drafts.get(id)){
    const el=fields.find(e=>record.id?e.id===record.id:record.seat!==null?e.dataset.filSeat===record.seat:record.member!==null?e.dataset.ssMember===record.member:record.name&&e.name===record.name&&e.value===record.value);
    if(!el)continue;
    if(el.type==="radio"||el.type==="checkbox")el.checked=record.checked;
    else el.value=record.value;
    if(el.tagName==="SELECT"||el.type==="radio"||el.type==="checkbox")el.dispatchEvent(new Event("change",{bubbles:true}));
   }
  }
  function showLibrary(){
   if(state.ended||state.activityRun)return false;
   rememberBridge();
   state.screen="activities";state.customRosterOpen=false;
   // Return is a predictable home action: discard the old search/category,
   // including a filter that only contained the just-closed overlay app.
   if(typeof activityLibraryQuery!=="undefined")activityLibraryQuery="";
   if(typeof activityLibraryCategory!=="undefined")activityLibraryCategory="all";
   backToAppLibrary();
   panel.scrollTop=0;
   return true;
  }
  let leavingEditor=false;
  async function leave(){
   if(state.ended)return;
   if(state.activityRun){
    if(!window.confirm("Finish the current activity and return to the Activity Library? Students will leave this activity."))return;
    returnToClassroom("normal");
    // Native SI+ break completion can resume a suspended lesson instead.
    if(state.activityRun)return;
   }
   if(state.presentationEditor){
    if(leavingEditor)return;
    leavingEditor=true;
    try{
     const editor=state.presentationEditor;
     const backup=await window.SIPlusDraftRecovery?.flush?.();
     if(state.presentationEditor!==editor)return;
     const current=backup&&JSON.stringify(backup.draft)===JSON.stringify(editor.draft);
     if(!current&&!window.confirm("The presentation draft has not been backed up. Return without saving? Cancel to save your presentation first."))return;
    }catch(e){
     if(!window.confirm("Draft backup is unavailable. Return without saving? Cancel to save first."))return;
    }finally{leavingEditor=false;}
   }
   showLibrary();
  }
  function decorate(button,handler){
   if(!button)return;
   button.classList.add("si-r41-return");
   if(button.dataset.siR41Return==="1")return;
   button.dataset.siR41Return="1";button.type="button";
   button.setAttribute("aria-label",label);
   button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10 6-6 6 6 6M4 12h8"/><rect x="14" y="4" width="7" height="7" rx="1.4"/><rect x="14" y="13" width="7" height="7" rx="1.4"/></svg><span>Return to Activity Library</span>';
   button.onclick=handler||(()=>{void leave()});
  }
  function makeButton(host){
   let b=host.querySelector(":scope > .si-r41-return");
   if(!b){b=document.createElement("button");host.appendChild(b);}
   decorate(b);return b;
  }
  function overlayReturn(overlay,selector){
   if(!overlay)return;
   let button=overlay.querySelector(selector);if(!button)return;
   if(!button.dataset.siR41Return){
    // Spotlight's original button uses addEventListener; replace just this
    // navigation node, leaving the iframe and all of its draft state alive.
    const replacement=button.cloneNode(false);button.replaceWith(replacement);button=replacement;
   }
   decorate(button,()=>{
    if(state.activityRun){if(!window.confirm("Finish the current classroom activity and return to the Activity Library?"))return;returnToClassroom("normal");if(state.activityRun)return;}
    overlay.style.display="none";showLibrary();
   });
  }
  function refresh(){
   const active=state.activeApp&&!state.activityRun&&state.assigningSlot==null&&state.screen==="activities";
   const setup=!!active;
   panel.classList.toggle("si-r41-workspace",setup);
   if(setup){
    const app=(typeof appById==="function"?appById(state.activeApp):null)||({"four-in-line":{id:"four-in-line",name:"FOUR IN LINE",subtitle:"Cosmic strategy · Two players or teams"},"signal-sequence":{id:"signal-sequence",name:"SIGNAL SEQUENCE",subtitle:"Watch · Remember · Repeat"}})[state.activeApp];
    const button=head.querySelector("#backToAppsBtn,#filBackToLibrary,#ssBack,.si-r41-return");
    if(button)decorate(button);else makeButton(head);
    const title=get("activitiesTitle"),sub=get("activitiesSubtitle");
    if(app&&title&&title.textContent!==app.name)title.textContent=app.name;
    if(app&&sub&&["four-in-line","signal-sequence"].includes(app.id)&&sub.textContent!==app.subtitle)sub.textContent=app.subtitle;
    const titleGroup=title?.parentElement;
    if(titleGroup&&app){
     const slug=({sketch:"sketch-signal",pixel:"pixel-reveal"})[app.id]||app.id;
     let art=titleGroup.querySelector(".si-r41-app-art");
     if(!art){art=document.createElement("img");art.className="si-r41-app-art";art.alt="";art.decoding="async";art.onerror=()=>{art.hidden=true};titleGroup.prepend(art);}
     const src="/activity-library-v3-art/"+slug+".svg";
     if(titleGroup.querySelector(".si-r424-header-art")){art.hidden=true;}
     if(art.getAttribute("src")!==src){art.hidden=false;art.src=src;}
    }
   }else {
    panel.querySelector(".si-r41-app-art")?.remove();
    for(const button of panel.querySelectorAll(".fil-open,.ss-open")){
     if(button.dataset.siR41Open==="1")continue;
     button.dataset.siR41Open="1";button.onclick=()=>openApp(button.dataset.openApp);
    }
   }
   const editor=get("presentationBuilderPanel");
   if(state.presentationEditor&&editor&&!editor.classList.contains("hidden")){
    const host=editor.querySelector(".builder-top-actions");
    if(host){const old=host.querySelector("#cancelPresentationEdit");if(old)decorate(old);else makeButton(host);}
   }
   const controller=get("activityControllerPanel");
   if(state.activityRun&&controller&&!controller.classList.contains("hidden")){
    let row=controller.querySelector(":scope > .si-r41-live-nav");
    if(!row){row=document.createElement("div");row.className="si-r41-live-nav";controller.prepend(row);}
    makeButton(row);
   }
   overlayReturn(get("spotlightWorkspaceOverlay"),"[data-spotlight-close]");
   overlayReturn(get("scenarioBuilderWorkspace"),"[data-sb-close]");
  }
  const originalOpen=openApp;
  openApp=function(id){
   if(["aac-plus","randomizer"].includes(id)&&!state.activityRun&&!state.ended)showLibrary();
   let value;
   if(bridgeApps.has(id)&&!state.activityRun&&!state.ended){
    state.activeApp=id;state.assigningSlot=null;state.presentationLibraryOpen=false;state.presentationEditor=null;state.screen="activities";render();
   }else value=originalOpen.apply(this,arguments);
   if(id==="spotlight"){const overlay=get("spotlightWorkspaceOverlay");if(overlay)overlay.style.display="flex";}
   if(bridgeApps.has(id))restoreBridge(id);
   refresh();return value;
  };
  let queued=false;
  const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()});};
  const observer=new MutationObserver(schedule);
  for(const node of [panel,get("presentationBuilderPanel"),get("activityControllerPanel")])if(node)observer.observe(node,{childList:true,subtree:true});
  new MutationObserver(schedule).observe(document.body,{childList:true});
  window.__siReview41Navigation={version:41,refresh};
  if(new URLSearchParams(location.search).get("activityLibrary")==="1"&&!state.activityRun&&!state.ended)showLibrary();
  refresh();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Review 42.4: load the committed Review 28 illustrated asset pack, not missing SVG paths. */
(()=>{
 let artwork=null;
 const panel=()=>document.getElementById("activitiesPanel");
 function apply(){
  const p=panel();if(!p||!artwork)return;
  const slug=id=>({sketch:"sketch-signal",pixel:"pixel-reveal"})[id]||id;
  for(const card of p.querySelectorAll(".real-app-card")){
   const id=card.querySelector("[data-open-app]")?.dataset.openApp;
   const well=card.querySelector(".act-icon"),src=artwork[slug(id)]||artwork[id];
   if(!well||!src)continue;
   if(well.classList.contains("si-r28-art-ready")){well.querySelector(".si-r424-art")?.remove();continue;}
   let img=well.querySelector(".si-r424-art");
   if(!img){img=document.createElement("img");img.className="si-r424-art";img.alt="";well.append(img);}
   if(img.getAttribute("src")!==src)img.src=src;
  }
  if(!p.classList.contains("si-r41-workspace"))p.querySelectorAll(".si-r424-header-art").forEach(n=>n.remove());
  const art=p.querySelector(".si-r41-app-art");
  if(art&&typeof state!=="undefined"){
   const src=artwork[slug(state.activeApp)]||artwork[state.activeApp];
   if(!src)art.parentElement.querySelector(".si-r424-header-art")?.remove();
   if(src){let img=art.parentElement.querySelector(".si-r424-header-art");if(!img){img=document.createElement("img");img.className="si-r424-header-art";img.alt="";art.after(img);}if(img.getAttribute("src")!==src)img.src=src;}
  }
 }
 function start(){const p=panel();if(!p)return;fetch("/mission-review-art/activity-art.json").then(r=>{if(!r.ok)throw Error("Artwork unavailable");return r.json()}).then(a=>{artwork=a;apply();new MutationObserver(apply).observe(p,{childList:true,subtree:true});}).catch(()=>{});}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Review 43.1: illustrated live teacher navigation, independent of game board. */
(()=>{
 function start(){
  const host=document.getElementById("activityControllerPanel");if(!host)return;
  fetch("/mission-review-art/activity-art.json").then(r=>{if(!r.ok)throw Error("Artwork unavailable");return r.json()}).then(art=>{
   function refresh(){
    const nav=host.querySelector(".si-r41-live-nav");
    if(!nav||typeof state==="undefined"||!state.activityRun)return;
    const id=String(state.activityRun.activityId||state.activityRun.appId||state.activityRun.app||state.activeApp||"").replace(/-game$/,"");
    const key=({sketch:"sketch-signal",pixel:"pixel-reveal"})[id]||id;
    const src=art[key];
    let img=nav.querySelector(".si-r43-live-art");
    if(!src){img?.remove();return;}
    if(!img){img=document.createElement("img");img.className="si-r43-live-art";img.alt="";nav.prepend(img);}
    if(img.getAttribute("src")!==src)img.src=src;
   }
   let pending=false;
   const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh()})};
   new MutationObserver(schedule).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
   refresh();
  }).catch(()=>{});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Review 43.2: decorative artwork on actual game surfaces; no cell or event changes. */
(()=>{
 function start(){
  fetch("/mission-review-art/activity-art.json").then(r=>{if(!r.ok)throw Error("Artwork unavailable");return r.json()}).then(art=>{
   const targets=[[".wg-public-side","word-grid"],[".ss-broadcast-side","signal-sequence"],[".fil-board-wrap","four-in-line"],[".dm-board-shell","dominoes"],[".dm-banner","dominoes"],[".dm-device","dominoes"],[".wg-heading","word-grid"],[".wg-student","word-grid"],[".fil-title","four-in-line"],[".fil-student","four-in-line"],[".ss-heading","signal-sequence"],[".ss-student","signal-sequence"],[".cc-table-head","cosmic-cards"],[".cc-device:not(.cc-spectator)","cosmic-cards"],[".million-stage","million"],[".minefield-public","minefield"],[".student-game-card:has(.bingo-student-board)","bingo"],[".foundation-public:has(.match-public-status)","match"]];
   function apply(){
    for(const [selector,key] of targets)for(const node of document.querySelectorAll(selector)){
     if(!art[key]||node.dataset.siR432===key)continue;
     node.dataset.siR432=key;
     node.style.setProperty("--si-r432-art",'url("'+art[key]+'")');
     if(node.matches(".cc-table-head,.dm-banner,.wg-heading,.fil-title,.ss-heading")){
      const img=document.createElement("img");img.className="si-r443-game-illustration";img.alt="";img.decoding="async";img.src=art[key];node.append(img);
     }
    }
   }
   let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;apply()})};
   new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});apply();
  }).catch(()=>{});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Review 43.4: illustrated game identity on the existing student action panel.
   No private cards, turn state, or gameplay handlers are modified. */
(()=>{
 const games=new Set(["cosmic-cards","word-grid","dominoes","four-in-line","signal-sequence"]);
 function start(){
  if(typeof SESSION_ROLE==="undefined"||SESSION_ROLE!=="student")return;
  fetch("/mission-review-art/activity-art.json").then(r=>{if(!r.ok)throw Error("Artwork unavailable");return r.json()}).then(art=>{
   function refresh(){
    const id=typeof state!=="undefined"?String(state.activityRun?.activityId||"").replace(/-game$/,""):"";
    const root=document.getElementById("student");
    if(!root)return;
    const zone=root.querySelector(".student-actions");
    const host=zone?.parentElement;
    for(const old of root.querySelectorAll(".si-r434-student-art"))if(!games.has(id)||old.dataset.game!==id||old.parentElement!==host)old.remove();
    if(!host||!games.has(id)||!art[id]||host.querySelector(".si-r434-student-art"))return;
    const img=document.createElement("img");img.className="si-r434-student-art";img.dataset.game=id;img.alt="";img.src=art[id];host.prepend(img);
   }
   let pending=false;const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh()})};
   new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});refresh();
  }).catch(()=>{});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Review 45.2: actual Dec 14 artwork, embedded to avoid static route dependency. */
(()=>{function apply(){const mark=document.querySelector("body.mission-review-console:not(.role-student):not(.role-shared) .topbar .brand-mark");if(!mark)return;mark.style.setProperty("background-image","url(\"data:image/webp;base64,UklGRrQFAABXRUJQVlA4IKgFAAAwGgCdASp4ADMAPv1mpk6rJSMiMPtMQWAfiWYAxfwwFLCTbuZ+vn//P/vpKvTMY/PX7flUk4b/8tl8J5r6T6a15ZLLe1NhlW7/+JxDnyrrnThKvVQ3zDZZOIqjlH7L4PV5udCX1SsaK5KAC3p8Z8Sbz2Is0iXnZlinHNpJwFEir03x+KrubCT08p30EV+E/TK8L9H3fQSorVRJqMtQyaEvJ2o4q1dCQzjfuL5puP9H5GDSJ3566pjJPaf0sxgtgDv89W4u8cVjtPdCyH1mggRz54VWjE+AfwasAAD+966OWyzrqLS+gFoI8hA7zuo6+2KPhAxttR15jT58+XwyUkxvozx8vZjnwghwv/dfX7uj+5QAtJCYg36f7bDSULOx1U+zPyCNAx2a4JA78LQ3Wa7TIpHL+0iflvEHStkcCQtKNTPa2DvkaWa2PhlsYozJdVhZDEuOdtuKIIbayVwhuHP412TO0jqpY4DYk7924VeKVKK257dlG1ON64B84g9uiiOYxbDoXFx+skCOwx0WJXXgiC0FQIdxvAilr08viLOuqAZxjPvSPp5h3wlJr0nrkJ2FZgvqy9YmJZWfLuirV0+RfnnaVFdYMsdTi7gU8koaZbLqDYiL2YVlOR/3eTr+8JdgNyAZhoLYyzQTdftvK41mn5owzwuVZBLKwXCO3AHDwbZnhHv6PxaAHfsYQmrQ4KbAtlTPpH3Q3S98N7R7Mx2aWzCQVFi+T18VZSlsNq9V30AG2WTdfKDvVC9wtstlrCJOWJ2YApveZIjYxyDUrB2k8MKEX403eR7eywBX5Fnz/CjBfWPL13/kGQo266V/86iGLJce9aD1pBHRxywihY8JT+qutkpbOz8blCWSOMAHTQb9LZjP7EP9Jt0EB6VlFpzMIuwKKWofP8n/VpggQJu2mYMyatDXYeC4O89P4WxodPuRKEyDHfp2QzJScXqYUR1xotdLrvOF2z49KQWe8IZ9/9OnzRnFncYZ0tLaSQ+9HgVx8r+kK/yH/R9EF35FSMMnSjytpK/jmOarmGTxMQDYsTZxh0goUIZ12TcOWZ3q/uZbeB4iEDfp0hQQsI8aAtOQOQb2c5eO9dSGsLi2mBDaVcWds+XgUEqV+lMdZ0ySORbMtnBupN2T+zocGCnQ6N1VvS9R2XbK2ZgRCborpqw2L4muycabhMO6SxapW4NHgae+F2geTDt/jJcZOaqV6TD8rGfTU1HpEf21s72VYM2QN+7UWlmkqqy4fXMbwprhCrhOsdSObcaoj24w/Z1Rv2wgdtC2Ll48CKj1wmS2cCcYHolCmQhMCOfc6DZJ8FssAb/0W6PQ5zDncQjspmubyyK22c1ce4pqGCWpvWF8/D10X3fpIUQ+ueLlT2DsdMr01p7vxaPZzO/sPtwNAb+kMjaC6gWeZOoOFQv1GLhud3/BV+g0TiDpiJ0rgPmXXdFktfZRkNvdMjMOghvMlY+R4ov3CQHjxHRCI2rEnILgn/hWKmitE3hAYNat0HmjeNPj92P5uPXglRsgIAAl0CNdqrJsqa2YhqA7aFIxx4atG/RXVjFY7ylSGa1WEygyPGzPs8toNWRKLkqBm4X9XmNGCz9okLo92+P0b+i5ODI2HE1Kd5Ts/ZhRQ+ZEXfqFwiu7c3a3T8D+AYZl2jBNcyPXAGunLfBsLxucB8wHcqTOlcLbxRlCSFyMRpdideXySdFJsg8JpbFmq8hyoFXbEtCEGWPr2lZYRTVZ5M6AQull8AXTDHdDBRSK8xyfvSJBr1ibMSQmt0yvPJygqVz7EgyjKiPgbqNNWipMHqkYWJEp7f1mJzedeRmlMyqlYlcc594CZXErXcy2rAw1GFikECwNVjEKZzz5LBjsKMR6YiVM8Q1OzJntqmNITzgdVRTextX1os/VHynWqMVJxf6DeME09mX+PY/wQSgAAA==\")","important");mark.style.setProperty("background-size","contain","important");mark.style.setProperty("background-repeat","no-repeat","important");mark.style.setProperty("background-position","center","important");}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply,{once:true});else apply();window.addEventListener("load",apply,{once:true});})();

/* Review 46: explain Starwheel readiness in the real setup screen.
   Preserve the native launch guard and classroom state. */
(()=>{
 "use strict";
 function start(){
  if(typeof SESSION_ROLE==="undefined"||SESSION_ROLE!=="teacher")return;
  const grid=document.getElementById("activityGrid");if(!grid)return;
  let pending=false;
  function refresh(){
   const launch=grid.querySelector("#launchStarwheelBtn");
   if(!launch)return;
   const answer=grid.querySelector("#starwheelAnswer");
   const crew=typeof connectedStudents==="function"?connectedStudents().length:0;
   const valid=!!answer&&/[A-Z]/.test(starwheelAnswer(answer.value));
   let status=grid.querySelector("#siReviewStarwheelReadiness");
   if(!status){
    status=document.createElement("p");status.id="siReviewStarwheelReadiness";
    status.setAttribute("role","status");status.className="si-r46-readiness";
    launch.parentElement.before(status);
   }
   const ready=crew>0&&valid;
   const message=crew===0
    ?"Waiting for a student to join. Starwheel needs at least one connected student before loading."
    :!valid?"Enter a puzzle answer before loading Starwheel."
    :crew+" connected "+(crew===1?"student":"students")+" · Ready to load Starwheel.";
   if(status.textContent!==message)status.textContent=message;
   if(status.dataset.ready!==String(ready))status.dataset.ready=String(ready);
   if(launch.getAttribute("aria-describedby")!==status.id)launch.setAttribute("aria-describedby",status.id);
  }
  function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh()});}
  new MutationObserver(schedule).observe(grid,{childList:true,subtree:true});
  grid.addEventListener("input",e=>{if(e.target.id==="starwheelAnswer")refresh();});
  refresh();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
