/* SI Mothership Dashboard v80 — progressive teacher-only presentation layer.
   Preserve original button nodes and ID handlers; never change classroom state. */
(()=>{
"use strict";
if(window.__siV80DashboardInstalled)return;
window.__siV80DashboardInstalled=true;
const $=s=>document.querySelector(s);
const originalReviewArt={
 "SI+":"si-plus","STARWHEEL":"star-wheel","STAR WHEEL":"star-wheel","BINGO":"bingo",
 "BOARD":"board","CREW SURVEY":"crew-survey","COSMIC CARDS":"cosmic-cards",
 "SKETCH SIGNAL":"signal","SIGNAL":"signal","MATCH":"match","PIXEL REVEAL":"pixel-reveal"
};
const reviewArtURL=name=>"/mission-review-art/"+name+".png";
const isReview=()=>document.body.classList.contains("mission-review-console");

/* Review 18: use the existing raster console art as actual module surfaces.
   Keep every classroom control, state listener, QR code and roster node intact. */

/* Review 19: reuse the actual illustrated bridge and original wordmark in
   both the teacher preview and the projector. Keep the old illustration as
   an independent fallback and never replace the live join elements. */
function installReview19Welcome(){
 if(!isReview()||document.body.classList.contains('role-student'))return;
 const style=document.createElement('style');
 style.id='mission-review-19-welcome-art';
 style.textContent=`
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-stage::before{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,#05132328,#05132305 55%,#05132322),url('/mission-review-art/bridge.webp') center/cover no-repeat;
 }
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-stage{
  border:0;gap:1%;grid-template-columns:minmax(0,1fr) minmax(110px,32%);
 }
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-stage.concept-classroom-stage{grid-template-columns:1fr}
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-copy{
  position:relative;z-index:1;justify-content:center;gap:clamp(8px,2.5vh,26px);padding:5% 6%;
 }
 body.mission-review-console.si-welcome-logo-ready .concept-welcome-copy .concept-wordmark{
  width:min(100%,430px);aspect-ratio:423/90;min-height:0;
  background:url('/mission-review-art/header-logo.png') center/contain no-repeat;
 }
 body.mission-review-console.si-welcome-logo-ready .concept-welcome-copy .concept-wordmark>span{opacity:0}
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-title{
  letter-spacing:.045em;text-shadow:0 2px 4px #000,0 0 20px #04101d;
 }
 body.mission-review-console.si-welcome-bridge-ready .concept-welcome-tag{
  border:0;background:transparent;color:#b9f3ff;letter-spacing:.2em;padding:0;margin-top:8px;
 }
 body.mission-review-console.si-welcome-bridge-ready .concept-join-panel{
  position:relative;z-index:1;margin-right:8%;padding:5%;clip-path:none;
  background:#061724e8;border:1px solid #75c9df;border-radius:7px;
  box-shadow:0 4px 16px #000b;
 }
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-welcome-stage:not(.concept-classroom-stage){
  grid-template-columns:minmax(0,1fr) minmax(160px,31%);
 }
 body.mission-review-console.role-shared.si-welcome-logo-ready .concept-welcome-copy .concept-wordmark{width:min(88%,680px)}
 body.mission-review-console.si-welcome-bridge-ready .concept-classroom-stage .concept-welcome-copy{padding:5%}
 @media(max-width:700px){
  body.mission-review-console.si-welcome-bridge-ready .concept-welcome-stage:not(.concept-classroom-stage){grid-template-columns:minmax(0,1fr) minmax(88px,38%)}
  body.mission-review-console.si-welcome-bridge-ready .concept-join-panel{padding:4%;margin-right:4%}
  body.mission-review-console.si-welcome-bridge-ready .concept-welcome-copy{gap:8px;padding:3%}
 }
 `;
 document.body.appendChild(style);
 for(const [url,ready] of [['/mission-review-art/bridge.webp','si-welcome-bridge-ready'],[reviewArtURL('header-logo'),'si-welcome-logo-ready']]){
  const img=new Image();img.onload=()=>document.body.classList.add(ready);img.src=url;
 }
}

function installReview18ConsoleArt(){
 if(!isReview())return;
 const style=document.createElement("style");
 style.id="mission-review-18-console-art";
 style.textContent=`
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 19"!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar{
   background:linear-gradient(180deg,#07131b33,#07131b80),url('/command-deck-raster/deck-trim.png') center/100% 100% no-repeat!important;
   border-bottom:1px solid #7195a9!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel{
   background:linear-gradient(180deg,#091923c9 0%,#09192360 40%,#07131d90 100%),url('/command-deck-raster/roster-scanner.png') center bottom/100% 100% no-repeat!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel .roster-stage{
   background:transparent!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel .review-crew-telemetry{
   background:linear-gradient(90deg,#061722eb,#12313cd9)!important;border-color:#6998ac!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack{
   background:linear-gradient(180deg,#061722a0,#09182255),url('/command-deck-raster/alerts-platform.png') center bottom/100% 100% no-repeat!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel{
   background:linear-gradient(180deg,#0a1924e8,#0a19248c),url('/command-deck-raster/deck-trim.png') center bottom/100% 100% no-repeat!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .single-mission-controls .control .ico.si-approved-art-loaded{
   position:relative!important;overflow:visible!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .single-mission-controls .control .ico.si-approved-art-loaded img.si-approved-dashboard-art{
   display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:contain!important;opacity:1!important;pointer-events:none!important;z-index:2!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel :is(.roster-head,.roster-head-actions) button:focus-visible,
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger:focus-visible{
   outline:2px solid #c5faff!important;outline-offset:2px!important;
 }
 `;
 // Insert after the legacy inline styles so the review marker and raster modules win the cascade.
 document.body.appendChild(style);
}


/* Review 20: screenshot-led cleanup. Keep the approved raster chassis and
   native button artwork, without stacking legacy icons or stretching trim. */
function installReview20Finish(){
 if(!isReview())return;
 const style=document.createElement('style');
 style.id='mission-review-20-finish';
 style.textContent=`
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 20"!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar{
  background:linear-gradient(180deg,#132b3b,#091923 72%,#112b39)!important;
  border:1px solid #41677a!important;border-bottom:2px solid #2c93b0!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel{
  background:linear-gradient(180deg,#122a37,#081925 78%,#112a38)!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel.si-original-chassis-ready{
  padding-bottom:clamp(16px,2vw,32px)!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel>.si-original-chassis-bottom{
  object-fit:contain!important;object-position:center bottom!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .single-mission-controls .control .ico>img.si-approved-dashboard-art{
  display:none!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger{
  display:grid!important;grid-template-columns:28px minmax(0,1fr) auto!important;
  align-items:center!important;gap:6px!important;padding:5px 7px!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger .review-signal-art{
  display:grid!important;place-items:center!important;width:28px!important;height:28px!important;
  min-width:28px!important;opacity:1!important;visibility:visible!important;
  background:none!important;color:#81e9ff!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger .review-signal-art svg{
  display:block!important;width:23px!important;height:23px!important;opacity:1!important;
  visibility:visible!important;filter:drop-shadow(0 0 3px #4acfe488)!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger>span:not(.review-signal-art){
  min-width:0!important;text-align:left!important;overflow-wrap:normal!important;font-size:clamp(10px,.88vw,13px)!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger>b{
  justify-self:end!important;font-variant-numeric:tabular-nums;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #siV85AlertStack .review-alert-trigger[data-pending="true"] .review-signal-art{color:#ffd28a!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel .review-crew-telemetry{
  flex-wrap:wrap!important;gap:4px 8px!important;
 }
 `;
 document.body.appendChild(style);
}


/* Review 21: use one clean thumbnail surface per activity, and retain
   visible roster names and live status without overlapping scanner art. */
function installReview21Artwork(){
 if(!isReview())return;
 const style=document.createElement('style');
 style.id='mission-review-21-artwork';
 style.textContent=`
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 21"!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel .roster-inner{
  background-image:none!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel #avatarLine .crew{
  background:linear-gradient(155deg,#162f40f2,#091722f5)!important;
  border-radius:5px!important;box-shadow:inset 0 1px 0 #9ad9ee22,0 2px 5px #0007!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel #avatarLine .crew>b{
  color:#f1f9ff!important;line-height:1.3!important;font-weight:750!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel #avatarLine .crew>small{
  font-size:10px!important;line-height:1.25!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel #avatarLine .crew.offline{
  opacity:1!important;background:linear-gradient(155deg,#3b3025,#14232b)!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #lobbyPanel #avatarLine .crew.ready-glow{
  box-shadow:inset 0 0 0 1px #75e0ae55,0 0 7px #75e0ae25!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon{
  position:relative!important;isolation:isolate!important;overflow:hidden!important;
  width:100%!important;max-width:100%!important;height:108px!important;
  min-height:108px!important;max-height:108px!important;padding:0!important;
  border-radius:4px!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #activitiesPanel :is(.act-icon,.recent-app-icon,.preset-card-icon,.shortcut-manage-icon).si-review-original-photo{
  position:relative!important;isolation:isolate!important;overflow:hidden!important;
  background:none!important;border:0!important;box-shadow:none!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #activitiesPanel :is(.act-icon,.recent-app-icon,.preset-card-icon,.shortcut-manage-icon).si-review-original-photo> :not(img.si-v88-library-photo){
  display:none!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #activitiesPanel :is(.act-icon,.recent-app-icon,.preset-card-icon,.shortcut-manage-icon).si-review-original-photo>img.si-v88-library-photo{
  position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;
  max-width:none!important;max-height:none!important;object-fit:contain!important;padding:0!important;
  border:0!important;box-shadow:none!important;pointer-events:none!important;
 }
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon:not(.si-review-original-photo)>svg.si-v90-graphic{
  width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;
 }
 `;
 document.body.appendChild(style);
}


/* Review 22: rebuild the composition as a single cockpit. The existing
   classroom modules remain mounted with their original IDs and handlers.
   Desktop uses an upper command shelf, three instrument stations and a lower activity dock.
   Compact windows retain their existing natural scrolling flow. */
function installReview22Bridge(){
 if(!isReview())return;
 const grid=$('#teacher .mission-grid');
 if(!grid)return;
 grid.classList.add('si-bridge-rebuild');
 const scope='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher';
 const style=document.createElement('style');
 style.id='mission-review-22-bridge-layout';
 style.textContent=`
 ${scope} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 24"!important}
 ${scope} .mission-grid.si-bridge-rebuild{
   position:relative!important;isolation:isolate;box-sizing:border-box!important;
   background:linear-gradient(180deg,#06121b33,#05131d90),url('/mission-review-art/bridge.webp') center/cover no-repeat!important;
   border:12px solid transparent!important;border-image:url('/mission-review-art/chassis.png') 190 135 190 135 stretch!important;
   padding:10px!important;gap:10px!important;max-width:1780px!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild :is(#lobbyPanel,.screen-dock,#siV85AlertStack,#appShortcutsPanel){
   background-color:#091924!important;border-width:8px!important;
   margin:0!important;min-width:0!important;min-height:0!important;
   box-shadow:none!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild #lobbyPanel .roster-head,
 ${scope} .mission-grid.si-bridge-rebuild .screen-dock .screen-dock-head{
   background:#0b2230!important;border-bottom:1px solid #498da2!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild #lobbyPanel .roster-inner{min-height:0!important;height:auto!important}
 ${scope} .mission-grid.si-bridge-rebuild #lobbyPanel .roster-stage{min-height:0!important;height:auto!important}
 ${scope} .mission-grid.si-bridge-rebuild #lobbyPanel #avatarLine{min-height:0!important}
 ${scope} .mission-grid.si-bridge-rebuild #siV85AlertStack{justify-content:flex-start!important;gap:7px!important}
 ${scope} .mission-grid.si-bridge-rebuild #siV85AlertStack .review-alert-trigger{min-height:48px!important;border-width:5px!important}
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel .app-shortcuts-head{padding:2px 8px 5px!important;margin:0 0 4px!important}
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid{
   grid-auto-rows:auto!important;align-items:start!important;justify-items:center!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty) .app-shortcut-icon{
   max-width:88px!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut-label{font-size:12px!important;line-height:1.15!important}
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel.si-original-chassis-ready{padding-bottom:14px!important}
 ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel>.si-original-chassis-bottom{height:12px!important}
 ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-screen{
   display:flex!important;flex-direction:column!important;justify-content:flex-start!important;
   aspect-ratio:auto!important;height:auto!important;min-height:0!important;
   max-height:none!important;margin:0 auto!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild .screen-dock #mirrorContent{
   flex:0 0 auto!important;width:100%!important;aspect-ratio:16/9!important;
   min-height:0!important;height:auto!important;max-height:none!important;
 }
 ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-top,
 ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-footer{flex:0 0 auto!important}
 @media(min-width:1220px){
  ${scope} .workspace{padding:8px 12px 12px!important}
  ${scope} .mission-grid.si-bridge-rebuild{
   display:grid!important;grid-template-columns:minmax(204px,.8fr) minmax(460px,2.5fr) minmax(178px,.68fr)!important;
   grid-template-rows:auto auto auto!important;align-items:start!important;align-content:start!important;
   min-height:0!important;height:auto!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck,
  ${scope} .mission-grid.si-bridge-rebuild>.right-rail{display:contents!important}
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck>#lobbyPanel{
   grid-column:1!important;grid-row:2!important;align-self:start!important;height:auto!important;
   max-height:clamp(330px,calc(100dvh - 315px),550px)!important;overflow:auto!important;
   padding:6px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.right-rail>.screen-dock{
   grid-column:2!important;grid-row:2!important;align-self:start!important;
   grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)!important;
   grid-template-rows:auto auto!important;align-items:start!important;gap:5px!important;
   height:auto!important;min-height:0!important;padding:6px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.right-rail>#siV85AlertStack{
   grid-column:3!important;grid-row:2!important;align-self:start!important;height:auto!important;
   max-height:clamp(330px,calc(100dvh - 315px),550px)!important;overflow:auto!important;padding:7px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-screen{
   grid-column:1/-1!important;grid-row:2!important;align-self:start!important;
   width:min(100%,calc(max(270px,100dvh - 535px) * 16 / 9))!important;max-width:100%!important;
   min-width:0!important;border-width:6px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck>#teacherControlBar{
   grid-column:1/-1!important;grid-row:1!important;min-height:0!important;height:auto!important;
   display:flex!important;align-items:center!important;justify-content:space-between!important;
   gap:8px!important;padding:6px 10px!important;margin:0!important;
   border:6px solid transparent!important;border-image:url('/mission-review-art/chassis.png') 190 135 190 135 stretch!important;
   background:#0b1b29e8!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .single-mission-controls{
   flex:1 1 auto!important;justify-content:space-evenly!important;gap:8px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .single-mission-controls>.control:not(.hidden):not([data-control="agenda"]){
   min-height:48px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck>#dashboardToolsRow{
   grid-column:1/-1!important;grid-row:3!important;margin:0!important;align-self:start!important;
  }
 }

 @media(min-width:1220px){
  /* Leave space for the actual measured header, control shelf and launcher.
     Preserve the preview's 16:9 aspect instead of stretching the live display. */
  ${scope} .mission-grid.si-bridge-rebuild{
   gap:6px!important;padding:5px!important;border-width:7px!important;
   background-position:center 40%!important;
  }
  ${scope} .workspace{padding:5px 10px 6px!important}
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck>#lobbyPanel,
  ${scope} .mission-grid.si-bridge-rebuild>.right-rail>#siV85AlertStack{
   max-height:max(280px,calc(100dvh - 440px))!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.right-rail>.screen-dock{
   border-width:6px!important;padding:4px!important;gap:4px!important;
   background:linear-gradient(90deg,#0a1c28d9,#071624e8 30%,#071624e8 70%,#0a1c28d9)!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock #mirrorContent{
   flex:0 0 auto!important;min-height:0!important;max-height:none!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock #mirrorContent .concept-welcome-title{
   font-size:clamp(14px,1.45vw,25px)!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock #mirrorContent .concept-welcome-copy{
   padding:3%!important;gap:7px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild>.command-deck>#teacherControlBar{
   border-width:4px!important;padding:3px 8px!important;gap:5px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .single-mission-status{
   padding:0 6px 0 0!important;min-height:0!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .single-mission-controls{
   justify-content:space-around!important;gap:6px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel{
   border-width:6px!important;padding:3px 6px 12px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid{
   grid-auto-rows:auto!important;gap:3px!important;padding:0!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut{
   display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;
   min-height:0!important;height:auto!important;aspect-ratio:auto!important;gap:3px!important;padding:2px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut .app-shortcut-icon{
   width:66px!important;height:60px!important;max-width:66px!important;max-height:60px!important;min-height:0!important;aspect-ratio:auto!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut-label{
   min-height:0!important;margin:0!important;padding:0!important;
  }
 }

 @media(min-width:1220px){
  body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar{
   min-height:68px!important;height:auto!important;border-width:7px!important;padding:3px 9px!important;
  }
  body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar .brand .si-original-header-logo{
   max-height:48px!important;width:clamp(180px,21vw,330px)!important;
  }
  body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar :is(.si-v80-information,.top-actions){
   padding-block:3px!important;min-height:0!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock{
   background:linear-gradient(90deg,#061522af,#071722e8 29%,#071722e8 71%,#061522af),url('/mission-review-art/bridge.webp') center/cover no-repeat!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .mission-context-title{
   margin:0!important;min-height:0!important;gap:4px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .mission-state-pill{
   min-height:18px!important;padding:2px 5px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .students-see{
   line-height:1.2!important;gap:3px!important;margin:0!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel .app-shortcuts-head{
   padding:0 6px 3px!important;margin:0 0 2px!important;min-height:0!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel #homeAppGrid .app-shortcut .app-shortcut-icon{
   width:62px!important;height:52px!important;max-width:62px!important;max-height:52px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel.si-original-chassis-ready{
   padding-bottom:9px!important;
  }
  ${scope} .mission-grid.si-bridge-rebuild #appShortcutsPanel>.si-original-chassis-bottom{height:8px!important}
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-screen{
   width:min(100%,var(--si-bridge-preview-width,calc(max(270px,100dvh - 535px) * 16 / 9)))!important;
  }
 }
 @media(max-width:1219px){
  ${scope} .mission-grid.si-bridge-rebuild{border-width:8px!important;padding:7px!important}
  ${scope} .mission-grid.si-bridge-rebuild .screen-dock .mirror-screen{width:min(100%,720px)!important;max-width:100%!important}
 }
 `;
 document.body.appendChild(style);
 // Size the preview from the real layout rather than assuming a fixed header
 // height. Never hide controls or force a clipped viewport on short windows.
 const mirror=grid.querySelector('.screen-dock .mirror-screen');
 const dock=grid.querySelector('#appShortcutsPanel');
 const station=grid.querySelector('.screen-dock');
 const controls=grid.querySelector('#teacherControlBar');
 const topbar=document.querySelector('.topbar.si-v80-topbar');
 if(mirror&&dock&&station&&controls){
  let frame=0;
  const fit=()=>{
   frame=0;
   if(innerWidth<1220){grid.style.removeProperty('--si-bridge-preview-width');return;}
   const stationRect=station.getBoundingClientRect(),mirrorRect=mirror.getBoundingClientRect(),dockRect=dock.getBoundingClientRect();
   if(!mirrorRect.width||!dockRect.height)return;
   const tail=Math.max(0,dockRect.bottom-stationRect.bottom);
   const chrome=Math.max(0,stationRect.height-mirrorRect.height);
   const available=innerHeight-stationRect.top-tail-chrome-12;
   const previewChrome=Math.max(0,mirrorRect.height-mirror.querySelector('#mirrorContent').getBoundingClientRect().height);
   const width=Math.floor(Math.max(250,available-previewChrome)*16/9)+12;
   const value=Math.min(station.clientWidth-12,width)+'px';
   if(grid.style.getPropertyValue('--si-bridge-preview-width')!==value)grid.style.setProperty('--si-bridge-preview-width',value);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(fit);};
  const observer=new ResizeObserver(schedule);
  [dock,controls,topbar].filter(Boolean).forEach(el=>observer.observe(el));
  window.addEventListener('resize',schedule,{passive:true});
  schedule();
 }
}


/* Review 25 — illustrated instrument surfaces rather than opaque dashboard
   cards. All existing controls remain live DOM elements; the artwork is
   decorative and cannot intercept pointer or keyboard input. */
function installReview25InstrumentDeck(){
 if(!isReview())return;
 const scope='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher .mission-grid.si-bridge-rebuild';
 // Scalable original vector instrument artwork, independent of control layout.
 const wing=(mirror=false)=>`<g transform="${mirror?'translate(1200 0) scale(-1 1)':''}">
  <path d="M0 0H185L245 62V336L183 400H0Z" fill="url(#metal)" stroke="#46768b" stroke-width="2"/>
  <path d="M12 18H166L220 76V320L169 381H12" fill="none" stroke="#07121d" stroke-width="10"/>
  <path d="M20 24H159L211 79V315L160 372H20" fill="none" stroke="#83c4d0" stroke-opacity=".65" stroke-width="2"/>
  <path d="M20 84H133L174 119V218L133 248H20Z" fill="#06151f" stroke="#3f687b" stroke-width="2"/>
  <g transform="translate(93 164)" fill="none">
   <circle r="55" stroke="#396778" stroke-width="2"/><circle r="44" stroke="#61a4b8" stroke-opacity=".6" stroke-dasharray="2 7" stroke-width="3"/>
   <circle r="30" stroke="#296778"/><path d="M-52 0H52M0-52V52" stroke="#367082" stroke-opacity=".65"/>
   <path d="M0 0L32-28A42 42 0 0 1 41 7Z" fill="#4faabb" fill-opacity=".16"/>
   <circle r="6" fill="#71e2f2"/><path d="M-19 12L-9 1 1 7 14-11 26-7" stroke="#a2eff2" stroke-width="2"/>
  </g>
  <g fill="#8edce3" opacity=".65">${Array.from({length:6},(_,i)=>`<rect x="${24+i*21}" y="263" width="12" height="3" rx="1.5"/>`).join('')}</g>
  <path d="M25 292H129L160 319 137 344H25Z" fill="#102633" stroke="#587485"/>
  <g fill="#07131c" stroke="#4e7283">${Array.from({length:5},(_,i)=>`<path d="M${34+i*20} 304h10l7 7-7 7h-10z"/>`).join('')}</g>
  <path d="M14 36H113M14 364H113" stroke="#e2a76c" stroke-width="3" stroke-linecap="round" opacity=".7"/>
 </g>`;
 const station=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" preserveAspectRatio="none">
 <defs><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#314653"/><stop offset=".32" stop-color="#152733"/><stop offset=".66" stop-color="#091823"/><stop offset="1" stop-color="#273f4d"/></linearGradient></defs>
 ${wing()}${wing(true)}
 <path d="M245 62L280 40H920L955 62M245 336L280 360H920L955 336" fill="none" stroke="#7ca9b7" stroke-opacity=".6" stroke-width="2"/>
 </svg>`;
 const shelf=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 100" preserveAspectRatio="none">
 <defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#3a505b"/><stop offset=".14" stop-color="#192f3c"/><stop offset=".7" stop-color="#081924"/><stop offset="1" stop-color="#263c48"/></linearGradient></defs>
 <path d="M0 0H1500V100H0Z" fill="url(#s)"/>
 <path d="M0 5H1500M0 95H1500" stroke="#78b4c6" stroke-opacity=".75" stroke-width="2"/>
 <path d="M0 14H1500M0 86H1500" stroke="#07121d" stroke-width="5"/>
 <g fill="#b2d5d9" opacity=".5">${[12,230,540,850,1160,1475].map(x=>`<circle cx="${x}" cy="10" r="3"/><circle cx="${x}" cy="90" r="3"/>`).join('')}</g>
 <g stroke="#d7aa6b" stroke-width="2" opacity=".7"><path d="M20 19H85M1415 19H1480M20 81H85M1415 81H1480"/></g>
 </svg>`;
 const art=svg=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
 const style=document.createElement('style');
 style.id='mission-review-25-instrument-deck';
 style.textContent=`
 ${scope} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 26"!important}
 @media(min-width:1220px){
  ${scope}{background:linear-gradient(180deg,#06121b18,#05131d50),url('/mission-review-art/bridge.webp') center/cover no-repeat!important}
  ${scope} .screen-dock{
   background:${art(station)},linear-gradient(90deg,#07192444,#07172296 30%,#07172296 70%,#07192444),url('/mission-review-art/bridge.webp') center/cover no-repeat!important;
   background-size:100% 100%,100% 100%,cover!important;
   background-repeat:no-repeat!important;
  }
  ${scope} .screen-dock .mirror-screen{box-shadow:0 0 0 2px #091923,0 0 0 4px #668a96,0 5px 16px #000b!important}
  ${scope} .screen-dock .screen-dock-head{background:#0b2130ed!important}
  ${scope} #teacherControlBar,${scope} #appShortcutsPanel{
   background:${art(shelf)} center/100% 100% no-repeat!important;
  }
  ${scope} #lobbyPanel,${scope} #siV85AlertStack{background-color:#071925e8!important}
  ${scope} #appShortcutsPanel .app-shortcuts-head{background:#071925b3!important}
  ${scope} #appShortcutsPanel #homeAppGrid .app-shortcut-label{text-shadow:0 1px 3px #000,0 0 6px #000!important}
 }
 `;
 document.body.appendChild(style);
}


/* Review 26: actual foreground illustration in the unused side bays, rather
   than a background image hidden behind the opaque legacy screen-dock skin.
   Geometry is measured from the live mirror; these decorative SVGs cannot
   capture focus, pointer events, or alter classroom state or grid sizing. */
function installReview26CockpitIllustration(){
 if(!isReview())return;
 const station=$('#teacher .mission-grid.si-bridge-rebuild .screen-dock');
 const mirror=station?.querySelector('.mirror-screen');
 if(!station||!mirror||station.querySelector('.si-r26-bay'))return;
 const style=document.createElement('style');
 style.id='mission-review-26-illustration';
 style.textContent=`
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher .mission-grid.si-bridge-rebuild .screen-dock{position:relative!important;isolation:isolate}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher .screen-dock>.si-r26-bay{position:absolute!important;display:block;pointer-events:none!important;user-select:none;overflow:hidden;z-index:2;margin:0!important;padding:0!important;filter:drop-shadow(0 3px 4px #0009)}
 body.mission-review-console.si-v80-dashboard #teacher .screen-dock>.si-r26-bay[hidden]{display:none!important}
 body.mission-review-console.si-v80-dashboard #teacher .screen-dock>.si-r26-bay>svg{display:block;width:100%;height:100%}
 @media(max-width:1219px){body.mission-review-console #teacher .screen-dock>.si-r26-bay{display:none!important}}
 `;
 document.body.appendChild(style);
 function panel(side){
  const id='r26'+side;
  const left=side==='left';
  const instrument=left?
  `<g transform="translate(90 92)">
    <circle r="55" fill="#071420" stroke="#859baa" stroke-width="3"/>
    <circle r="49" fill="#0a2634" stroke="#233f50" stroke-width="5"/>
    <circle r="39" fill="none" stroke="#71c2cc" stroke-width="1" opacity=".65"/>
    <circle r="24" fill="none" stroke="#71c2cc" stroke-width="1" opacity=".45"/>
    <path d="M0-45V45M-45 0H45M-31-31L31 31M-31 31L31-31" stroke="#427182" stroke-width="1" opacity=".5"/>
    <path d="M0 0L-8-43A44 44 0 0 1 35-26Z" fill="#78c8d4" opacity=".24"/>
    <path d="M-43 6Q-17 2 0 0T34-20" fill="none" stroke="#bcf2f1" stroke-width="2"/>
    <circle cx="0" cy="0" r="4" fill="#f6d79c"/>
    <circle r="47" fill="none" stroke="#9bdce4" stroke-width="2" stroke-dasharray="2 7"/>
   </g>`:
  `<g transform="translate(90 92)">
    <circle r="55" fill="#071420" stroke="#859baa" stroke-width="3"/>
    <circle r="48" fill="#102a39" stroke="#294b5a" stroke-width="4"/>
    <path d="M-36 25A44 44 0 1 1 36 25" fill="none" stroke="#8ac8cf" stroke-width="6" stroke-dasharray="3 7"/>
    <path d="M-31 22A38 38 0 0 1 25-29" fill="none" stroke="#8ac8cf" stroke-width="2"/>
    <path d="M-5 10L24-30 5 5Z" fill="#e6bd83" stroke="#fff0c8"/>
    <circle r="7" fill="#c6e2e5" stroke="#081821" stroke-width="2"/>
    <path d="M-19 30H19" stroke="#759aab" stroke-width="3"/>
   </g>`;
  const node=document.createElement('div');
  node.className='si-r26-bay si-r26-'+side;node.hidden=true;node.setAttribute('aria-hidden','true');
  node.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 260" preserveAspectRatio="xMidYMid meet" focusable="false">
   <defs>
    <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6b8190"/><stop offset=".20" stop-color="#374c5c"/><stop offset=".46" stop-color="#172c3b"/><stop offset=".8" stop-color="#0b1b28"/><stop offset="1" stop-color="#495e6b"/></linearGradient>
    <linearGradient id="${id}b" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#405765"/><stop offset=".5" stop-color="#172834"/><stop offset="1" stop-color="#09131d"/></linearGradient>
   </defs>
   <path d="M3 3H146L177 35V229L147 257H3Z" fill="#06121a" stroke="#607988" stroke-width="2"/>
   <path d="M9 8H143L170 39V225L143 251H9Z" fill="url(#${id}m)" stroke="#9ab3ba" stroke-width="1.4"/>
   <path d="M17 15H137L163 43V219L137 244H17" fill="none" stroke="#0a1620" stroke-width="5"/>
   <path d="M21 23H133L155 48M21 237H133L155 215" fill="none" stroke="#9db9c1" stroke-width="1.3"/>
   <path d="M25 28H109M25 233H109" stroke="#f0bd83" stroke-width="3" stroke-linecap="round" opacity=".78"/>
   <path d="M27 41H131L151 62V127L130 150H27L17 139V53Z" fill="#071924" stroke="#7896a3" stroke-width="2"/>
   ${instrument}
   <path d="M27 161H137L151 176V217L136 230H27Z" fill="url(#${id}b)" stroke="#7896a3" stroke-width="1.5"/>
   <path d="M33 170H140" stroke="#08131e" stroke-width="3"/>
   <g fill="#0b1924" stroke="#8aa5b3" stroke-width="1.3">
    <rect x="34" y="179" width="29" height="19" rx="4"/><rect x="73" y="179" width="29" height="19" rx="4"/><rect x="112" y="179" width="29" height="19" rx="4"/>
   </g>
   <g fill="#92d6de" opacity=".85"><rect x="41" y="185" width="15" height="3" rx="1"/><rect x="80" y="185" width="15" height="3" rx="1"/><rect x="119" y="185" width="15" height="3" rx="1"/></g>
   <g fill="#06131d" stroke="#647d8a">${[36,57,78,99,120].map(x=>'<rect x="'+x+'" y="208" width="15" height="7" rx="2"/>').join('')}</g>
   <g fill="#aebec4" stroke="#243845" stroke-width="1"><circle cx="17" cy="15" r="3"/><circle cx="145" cy="22" r="3"/><circle cx="17" cy="245" r="3"/><circle cx="145" cy="238" r="3"/></g>
  </svg>`;
  station.appendChild(node);return node;
 }
 const left=panel('left'),right=panel('right');
 let frame=0;
 const paint=()=>{
  frame=0;
  const s=station.getBoundingClientRect(),m=mirror.getBoundingClientRect();
  const originX=s.left+station.clientLeft,originY=s.top+station.clientTop;
  const y=m.top-originY+4,h=m.height-8;
  const l=m.left-originX-12,r=originX+station.clientWidth-m.right-12;
  const show=(node,x,w)=>{
   node.hidden=innerWidth<1220||w<68||h<120||!m.width||!station.clientWidth;
   if(!node.hidden){node.style.left=x+'px';node.style.top=y+'px';node.style.width=w+'px';node.style.height=h+'px';}
  };
  show(left,6,l);show(right,m.right-originX+6,r);
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint);};
 const ro=new ResizeObserver(schedule);ro.observe(station);ro.observe(mirror);
 window.addEventListener('resize',schedule,{passive:true});schedule();
}


/* Review 27: restore the supplied raster artwork on live controls, without
   changing their labels, handlers or measured layout. */
function installReview27Art(){
 if(!isReview())return;
 const scope='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher .mission-grid.si-bridge-rebuild';
 const style=document.createElement('style');style.id='mission-review-27-raster';
 style.textContent=`
 ${scope} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 27"!important}
 ${scope} #teacherControlBar .single-mission-controls .control .ico.si-r27-image,
 ${scope} #siV85AlertStack .review-alert-trigger .review-signal-art.si-r27-image{
  position:relative!important;background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;
 }
 ${scope} #teacherControlBar .single-mission-controls .control .ico.si-r27-image> :not(.si-r27-raster),
 ${scope} #siV85AlertStack .review-alert-trigger .review-signal-art.si-r27-image> :not(.si-r27-raster){display:none!important}
 ${scope} #teacherControlBar .single-mission-controls .control .ico.si-r27-image::before,
 ${scope} #teacherControlBar .single-mission-controls .control .ico.si-r27-image::after,
 ${scope} #siV85AlertStack .review-alert-trigger .review-signal-art.si-r27-image::before,
 ${scope} #siV85AlertStack .review-alert-trigger .review-signal-art.si-r27-image::after{content:none!important}
 ${scope} .si-r27-raster{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;max-width:none!important;max-height:none!important;opacity:1!important;visibility:visible!important;pointer-events:none!important}
 @media(min-width:1220px){
  ${scope} #lobbyPanel{background:linear-gradient(180deg,#091923a0,#09192370),url('/command-deck-raster/roster-scanner.png') center/100% 100% no-repeat!important}
  ${scope} #siV85AlertStack{background:linear-gradient(180deg,#06172288,#09182255),url('/command-deck-raster/alerts-platform.png') center/100% 100% no-repeat!important}
  ${scope} #teacherControlBar,${scope} #appShortcutsPanel{background:linear-gradient(180deg,#07131b40,#07131b60),url('/command-deck-raster/deck-trim.png') center/100% 100% no-repeat!important}
  ${scope} .screen-dock>.si-r26-bay{display:none!important}
  ${scope} .screen-dock{background:linear-gradient(90deg,#07192420,#07172280 30%,#07172280 70%,#07192420),url('/mission-review-art/bridge.webp') center/cover no-repeat!important}
 }
 `;
 document.body.appendChild(style);
 function apply(el,key){
  if(!el||el.dataset.siR27Pending)return;
  el.dataset.siR27Pending=key;
  const img=new Image();img.className='si-r27-raster';img.alt='';img.decoding='async';
  img.onload=()=>{if(el.isConnected){el.appendChild(img);el.classList.add('si-r27-image')}};
  img.onerror=()=>{delete el.dataset.siR27Pending};
  img.src='/dashboard-art/navigation_icons/'+key+'.png';
 }
 const controls=[['[data-control="lobby"]','lobby'],['[data-control="activities"]','activities'],['#siQuickPollHomeBtn','quick_poll'],['[data-control="ready"]','ready_check'],['[data-control="agenda"]','agenda'],['[data-toggle="buzz"]','buzz'],['[data-toggle="help"]','ask_for_help'],['[data-toggle="picture"]','picture_prompt'],['[data-toggle="hand"]','raise_hand']];
 controls.forEach(([selector,key])=>{if(key!=='lobby'&&key!=='activities')apply($('#teacherControlBar '+selector+' .ico'),key)});
 const alerts={buzzPanel:'buzz',photoInboxPanel:'picture_prompt',helpInboxPanel:'ask_for_help'};
 Object.entries(alerts).forEach(([id,key])=>apply($('#siV85AlertStack .review-alert-trigger[aria-controls="'+id+'"] .review-signal-art'),key));
}

/* The projector uses a real two-column layout. Constrain intrinsic content
   including the dynamic URL to its grid cell and retain the live QR. */
function installReview27ProjectorFit(){
 if(!isReview()||!document.body.classList.contains('role-shared'))return;
 const style=document.createElement('style');style.id='mission-review-27-projector';
 style.textContent=`
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-welcome-stage:not(.concept-classroom-stage){
  box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;
  grid-template-columns:minmax(0,1fr) minmax(0,34%)!important;gap:2%!important;padding-inline:3%!important;
 }
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-welcome-stage:not(.concept-classroom-stage)>*{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-join-panel{
  box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;padding:clamp(8px,1.5vw,24px)!important;
  overflow-wrap:anywhere!important;
 }
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-join-panel *{
  min-width:0!important;max-width:100%!important;box-sizing:border-box!important;overflow-wrap:anywhere!important;
 }
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-join-panel :is(h1,h2,h3,p,a,span){white-space:normal!important}
 body.mission-review-console.role-shared.si-welcome-bridge-ready .concept-join-panel :is(img,canvas,svg){object-fit:contain!important;max-width:100%!important}
 `;
 document.body.appendChild(style);
}


/* Review 28: one real raster illustration per activity, shared by all
   teacher library surfaces. Keep old artwork until the new image loads. */

/* Review 29: consolidate the raster art cascade and keep native navigation
   artwork visible where the replacement obscured the icon. */
function installReview29Finish(){
 if(!isReview())return;
 const base='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher';
 const deck=base+' .mission-grid.si-bridge-rebuild';
 const style=document.createElement('style');style.id='mission-review-29-finish';
 style.textContent=`
 ${deck} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 31"!important}
 @media(min-width:1220px){
 ${base} #siV85AlertStack > .review-alert-content.review-open{
  inset:var(--si-review-menu-top,180px) 16px auto auto!important;
  max-height:calc(100dvh - var(--si-review-menu-top,180px) - 16px)!important;
 }
 ${base} #reviewStudentControlsPanel{
  top:var(--si-review-menu-top,180px)!important;
  max-height:calc(100dvh - var(--si-review-menu-top,180px) - 16px)!important;
 }
 }
 ${deck} #appShortcutsPanel{
  background:linear-gradient(#091a26ed,#091a26ed),url('/command-deck-raster/deck-trim.png') center/100% 100% no-repeat!important;
 }
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty){
  background:none!important;border:0!important;box-shadow:none!important;
 }
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty)::before,
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty)::after{content:none!important;display:none!important}
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty) .app-shortcut-icon.si-r28-art-ready,
 ${base} #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon.si-r28-art-ready{
  background:none!important;border:0!important;box-shadow:none!important;clip-path:none!important;overflow:hidden!important;
 }
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty) .app-shortcut-icon.si-r28-art-ready> :not(img.si-r28-image),
 ${base} #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon.si-r28-art-ready> :not(img.si-r28-image),
 ${base} #activitiesPanel :is(.act-icon,.recent-app-icon,.preset-card-icon,.shortcut-manage-icon).si-review-original-photo.si-r28-art-ready> :not(img.si-r28-image){display:none!important}
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty) .app-shortcut-icon.si-r28-art-ready>img.si-r28-image,
 ${base} #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon.si-r28-art-ready>img.si-r28-image,
 ${base} #activitiesPanel :is(.act-icon,.recent-app-icon,.preset-card-icon,.shortcut-manage-icon).si-review-original-photo.si-r28-art-ready>img.si-r28-image{
  display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:contain!important;opacity:1!important;visibility:visible!important;
 }
 @media(min-width:1220px){
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut:not(.empty) .app-shortcut-icon.si-r28-art-ready{width:66px!important;height:60px!important;max-width:66px!important;max-height:60px!important;aspect-ratio:auto!important}
 }
 `;
 document.body.appendChild(style);
 const bar=$('#teacherControlBar');
 if(bar){
  const measure=()=>{
   const bottom=bar.getBoundingClientRect().bottom;
   const top=Math.max(12,Math.min(innerHeight-160,Math.ceil(bottom+8)));
   document.documentElement.style.setProperty('--si-review-menu-top',top+'px');
  };
  let frame=0;
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;measure()})};
  new ResizeObserver(schedule).observe(bar);
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('scroll',schedule,{passive:true,capture:true});
  measure();
 }
}

/* Review 32: keep the illustrated bridge visible around the live monitor.
   The earlier group selector with ID specificity masked the raster background.
   Preload the original image, then apply a review-only surface with precedence
   over the legacy skins. No new fake controls or classroom state changes. */
function installReview32VisibleArtwork(){
 if(!isReview())return;
 const base='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher';
 const deck=base+' .mission-grid.si-bridge-rebuild';
 const station=$('#teacher .mission-grid.si-bridge-rebuild .screen-dock');
 const style=document.createElement('style');style.id='mission-review-32-visible-art';
 style.textContent=`
 ${deck} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 32"!important}
 ${deck} .screen-dock.si-r32-bridge-ready:not(#siV85AlertStack){
  background:linear-gradient(90deg,#07131e36,#07131e60 42%,#07131e60 58%,#07131e36),url('/mission-review-art/bridge.webp') center 57%/cover no-repeat!important;
 }
 ${deck} #appShortcutsPanel{
  background:linear-gradient(180deg,#091a26a8,#091a26d9),url('/command-deck-raster/deck-trim.png') center/100% 100% no-repeat!important;
 }
 ${base} #reviewStudentControlsPanel .control .ico.si-r27-image,
 ${base} #reviewStudentControlsPanel .control .ico.si-approved-art-loaded{opacity:.95!important;filter:none!important}
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut.empty .app-shortcut-icon{
  display:grid!important;place-items:center!important;font-size:0!important;color:#8fc6db!important;
 }
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut.empty .app-shortcut-icon::before{
  content:"+"!important;display:block!important;position:static!important;width:auto!important;height:auto!important;
  background:none!important;font-family:system-ui,sans-serif!important;font-size:28px!important;line-height:1!important;
  font-weight:500!important;opacity:1!important;clip-path:none!important;transform:none!important;
 }
 ${deck} #appShortcutsPanel #homeAppGrid .app-shortcut.empty .app-shortcut-icon::after{content:none!important}
 `;
 document.body.appendChild(style);
 if(station){
  const img=new Image();
  img.onload=()=>{if(station.isConnected)station.classList.add('si-r32-bridge-ready')};
  img.src='/mission-review-art/bridge.webp';
 }
}
 
function installReview28ActivityArt(){
 if(!isReview())return;
 const base='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher';
 const ids=new Set(['dominoes','word-grid','si-plus','cosmic-cards','minefield','vector','board','sketch-signal','orbit','pixel-reveal','starwheel','crew-survey','million','match','scenario-builder','spotlight','bingo','scientific-calculator','aac-plus','randomizer','four-in-line','signal-sequence']);
 function key(name){
  const n=String(name||'').split('·')[0].trim().toLowerCase().replace(/\s+/g,'-');
  return ({'si+':'si-plus','aac+':'aac-plus','star-wheel':'starwheel','signal':'sketch-signal','calculator':'scientific-calculator','presentation':'si-plus','crew-survey-game':'crew-survey'})[n]||n;
 }
 const style=document.createElement('style');style.id='mission-review-28-activity-art';
 style.textContent=`
 ${base} #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 28"!important}
 ${base} :is(#activitiesPanel,#appShortcutsPanel) .si-r28-art-ready{
   position:relative!important;isolation:isolate!important;background:transparent!important;border:0!important;border-image:none!important;
   box-shadow:none!important;overflow:hidden!important;clip-path:none!important;
 }
 ${base} :is(#activitiesPanel,#appShortcutsPanel) .si-r28-art-ready::before,
 ${base} :is(#activitiesPanel,#appShortcutsPanel) .si-r28-art-ready::after{content:none!important;display:none!important}
 ${base} :is(#activitiesPanel,#appShortcutsPanel) .si-r28-art-ready> :not(.si-r28-image){display:none!important}
 ${base} :is(#activitiesPanel,#appShortcutsPanel) .si-r28-art-ready>img.si-r28-image{
   display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
   max-width:none!important;max-height:none!important;object-fit:contain!important;object-position:center!important;opacity:1!important;
   visibility:visible!important;border:0!important;border-radius:0!important;clip-path:none!important;pointer-events:none!important;
 }
 ${base} #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card .act-icon.si-r28-art-ready{
   height:108px!important;min-height:108px!important;max-height:108px!important;
 }
 ${base} #activitiesPanel.si-v86-library .activity-catalog-grid .real-app-card:has(.si-r28-art-ready){
   border:1px solid #33566a!important;border-radius:12px!important;box-shadow:0 4px 12px #0003!important;
   background:linear-gradient(160deg,#102d40,#091a29 75%)!important;
 }
 ${base} #appShortcutsPanel #homeAppGrid .app-shortcut:has(.si-r28-art-ready):not(.empty){
   background:transparent!important;border:0!important;border-image:none!important;box-shadow:none!important;
 }
 `;
 document.body.appendChild(style);
 fetch('/mission-review-art/activity-art.json',{cache:'no-cache'}).then(r=>{
  if(!r.ok)throw new Error('Activity artwork not installed');return r.json();
 }).then(pack=>{
  if(!pack||typeof pack!=='object')return;
  function apply(surface,name){
   const k=key(name),src=pack[k];
   if(!surface||!ids.has(k)||typeof src!=='string'||!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src)||src.length>150000)return;
   if(surface.dataset.siR28Key===k&&surface.querySelector('img.si-r28-image'))return;
   if(surface.dataset.siR28Pending===k)return;
   surface.dataset.siR28Pending=k;
   const img=new Image();img.className='si-r28-image';img.alt='';img.decoding='async';
   img.onload=()=>{
    if(!surface.isConnected||surface.dataset.siR28Pending!==k)return;
    surface.querySelectorAll('img.si-r28-image').forEach(old=>old.remove());
    surface.appendChild(img);surface.dataset.siR28Key=k;delete surface.dataset.siR28Pending;surface.classList.add('si-r28-art-ready');
   };
   img.onerror=()=>{if(surface.dataset.siR28Pending===k)delete surface.dataset.siR28Pending;};
   img.src=src;
  }
  const roots=[$('#homeAppGrid'),$('#activityGrid'),$('#favoriteGrid')].filter(Boolean);
  function paint(){
   for(const t of document.querySelectorAll('#homeAppGrid .app-shortcut:not(.empty)'))apply(t.querySelector('.app-shortcut-icon'),t.querySelector('.app-shortcut-label')?.textContent);
   for(const t of document.querySelectorAll('#activityGrid .real-app-card'))apply(t.querySelector('.act-icon'),t.querySelector('h3')?.textContent);
   for(const t of document.querySelectorAll('#activityGrid .preset-recent-card'))apply(t.querySelector('.recent-app-icon'),t.querySelector('.recent-card-top small')?.textContent);
   for(const t of document.querySelectorAll('#activityGrid .preset-card'))apply(t.querySelector('.preset-card-icon'),t.querySelector('.preset-app')?.textContent);
   for(const t of document.querySelectorAll('#favoriteGrid .shortcut-manage-card:not(.empty)'))apply(t.querySelector('.shortcut-manage-icon'),t.querySelector('.shortcut-manage-copy b')?.textContent);
  }
  let frame=0;const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})};
  const observer=new MutationObserver(schedule);roots.forEach(root=>observer.observe(root,{childList:true,subtree:true}));
  paint();
 }).catch(()=>{/* No asset pack: existing graphics and all controls remain available. */});
}

function installOriginalReviewChrome(){
 if(!isReview())return;
 const style=document.createElement("style");
 style.id="mission-review-original-art-v14";
 style.textContent=`
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar .brand.si-original-logo-ready{position:relative!important;display:flex!important;flex:0 1 auto!important;min-width:0!important;max-width:100%!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar .brand.si-original-logo-ready :is(.brand-mark,.brand-copy){position:absolute!important;opacity:0!important;pointer-events:none!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) .topbar.si-v80-topbar .brand .si-original-header-logo{display:block!important;width:clamp(132px,25vw,380px)!important;max-width:100%!important;height:auto!important;max-height:60px!important;object-fit:contain!important;object-position:left center!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel.si-original-chassis-ready{position:relative!important;padding-bottom:clamp(12px,1.9vw,28px)!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel>.si-original-chassis-bottom{position:absolute!important;left:0!important;bottom:0!important;width:100%!important;height:clamp(10px,1.65vw,23px)!important;object-fit:fill!important;display:block!important;pointer-events:none!important;z-index:1!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #teacherControlBar .mission-context-title::after{content:"ORIGINAL ART REVIEW 15"!important}

 /* Original PNG is the entire illustrated tile face, not a glyph layered on a CSS card. */
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty){background:none!important;border:0!important;box-shadow:none!important;clip-path:none!important;overflow:visible!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:5px!important;padding:3px 2px!important;min-width:0!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-icon{display:grid!important;place-items:center!important;position:relative!important;opacity:1!important;width:100%!important;max-width:132px!important;aspect-ratio:100/84!important;height:auto!important;min-height:0!important;border:0!important;background:none!important;box-shadow:none!important;clip-path:none!important;overflow:visible!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-icon::before,
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-icon::after{display:none!important;content:none!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-icon img.si-approved-dashboard-art{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:contain!important;opacity:1!important;clip-path:none!important;border:0!important;border-radius:0!important;filter:none!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-label{display:block!important;position:static!important;opacity:1!important;max-width:100%!important;text-align:center!important;white-space:normal!important;overflow-wrap:anywhere!important;line-height:1.15!important;font-size:clamp(10px,1vw,14px)!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty):is(:hover,:focus-visible) .app-shortcut-icon{filter:brightness(1.14) drop-shadow(0 0 7px #78d9f680)!important}
 body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty):focus-visible{outline:2px solid #b8eeff!important;outline-offset:3px!important}
 @media(max-width:900px){body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher #appShortcutsPanel #homeAppGrid .app-shortcut.si-original-tile-ready:not(.empty) .app-shortcut-icon{max-width:100px!important}}
 `;
 document.head.appendChild(style);
 function load(selector,name,cls,ready){
  const el=$(selector);if(!el)return;
  const img=new Image();img.alt="";img.decoding="async";img.className=cls;img.setAttribute("aria-hidden","true");
  img.onload=()=>{if(!el.isConnected)return;el.appendChild(img);el.classList.add(ready)};
  img.src=reviewArtURL(name);
 }
 load(".topbar.si-v80-topbar .brand","header-logo","si-original-header-logo","si-original-logo-ready");
 load("#teacher #appShortcutsPanel","chassis-bottom","si-original-chassis-bottom","si-original-chassis-ready");
}

const ICONS={"lobby":"<circle cx=\"24\" cy=\"16\" r=\"6\"/><circle cx=\"12\" cy=\"21\" r=\"4\"/><circle cx=\"36\" cy=\"21\" r=\"4\"/><path d=\"M13 40v-4c0-6 5-9 11-9s11 3 11 9v4z\" fill=\"currentColor\" opacity=\".24\"/><path d=\"M13 40v-4c0-6 5-9 11-9s11 3 11 9v4z\"/><path d=\"M8 29c-3 1-5 4-5 8v2h7M40 29c3 1 5 4 5 8v2h-7\"/>","activities":"<path d=\"m24 4 10 6-10 6-10-6z\" fill=\"currentColor\" opacity=\".5\"/><path d=\"m24 4 10 6-10 6-10-6z\"/><path d=\"m10 17 10 6-10 6L0 23z\" fill=\"currentColor\" opacity=\".3\" transform=\"translate(4 2)\"/><path d=\"m38 19 8 5-8 5-8-5z\" fill=\"currentColor\" opacity=\".55\"/><path d=\"m10 26 10 6-10 6-10-6z\" fill=\"currentColor\" opacity=\".3\"/><path d=\"m24 31 10-6 10 6-10 6z\" fill=\"currentColor\" opacity=\".5\"/><path d=\"m10 26 10 6v8l-10-6zM20 32l-10 6v-4M38 29v9M30 24v7M24 16v9\"/>","agenda":"<rect x=\"11\" y=\"9\" width=\"26\" height=\"34\" rx=\"4\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"11\" y=\"9\" width=\"26\" height=\"34\" rx=\"4\"/><rect x=\"19\" y=\"4\" width=\"10\" height=\"10\" rx=\"2\" fill=\"currentColor\" opacity=\".48\"/><path d=\"M18 23h12M18 29h12M18 35h8\"/>","ready":"<circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"currentColor\" opacity=\".13\"/><circle cx=\"24\" cy=\"24\" r=\"19\"/><path d=\"m14 24 7 7 14-15\" stroke-width=\"5\"/>","hand":"<path d=\"M15 28V15c0-4 6-4 6 0v8-14c0-4 6-4 6 0v14-11c0-4 6-4 6 0v12-6c0-4 6-4 6 0v11c0 12-7 17-18 17-5 0-9-3-12-7L3 30c-2-4 3-7 6-4l6 7z\" fill=\"currentColor\" opacity=\".22\"/><path d=\"M15 28V15c0-4 6-4 6 0v8-14c0-4 6-4 6 0v14-11c0-4 6-4 6 0v12-6c0-4 6-4 6 0v11c0 12-7 17-18 17-5 0-9-3-12-7L3 30c-2-4 3-7 6-4l6 7z\"/>","buzz":"<path d=\"M24 6c-7 0-12 5-12 13v7l-4 7h32l-4-7v-7c0-8-5-13-12-13z\" fill=\"currentColor\" opacity=\".33\"/><path d=\"M24 6c-7 0-12 5-12 13v7l-4 7h32l-4-7v-7c0-8-5-13-12-13zM20 40a4 4 0 0 0 8 0M24 2v4\"/>","help":"<circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"currentColor\" opacity=\".16\"/><circle cx=\"24\" cy=\"24\" r=\"19\"/><circle cx=\"24\" cy=\"24\" r=\"9\"/><path d=\"m10.5 10.5 7 7M30.5 30.5l7 7M37.5 10.5l-7 7M17.5 30.5l-7 7\" stroke-width=\"5\"/>","picture":"<rect x=\"5\" y=\"13\" width=\"38\" height=\"29\" rx=\"6\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"5\" y=\"13\" width=\"38\" height=\"29\" rx=\"6\"/><path d=\"M13 13l4-6h15l4 6\"/><circle cx=\"24\" cy=\"27\" r=\"8\" fill=\"currentColor\" opacity=\".4\"/><circle cx=\"24\" cy=\"27\" r=\"8\"/><path d=\"M38 19h1\"/>","poll":"<rect x=\"6\" y=\"25\" width=\"8\" height=\"16\" rx=\"2\" fill=\"currentColor\" opacity=\".52\"/><rect x=\"20\" y=\"17\" width=\"8\" height=\"24\" rx=\"2\" fill=\"currentColor\" opacity=\".7\"/><rect x=\"34\" y=\"8\" width=\"8\" height=\"33\" rx=\"2\" fill=\"currentColor\" opacity=\".4\"/><path d=\"M4 44h40\" stroke-width=\"2\"/>","end":"<circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"currentColor\" opacity=\".13\"/><path d=\"M24 5v20\" stroke-width=\"5\"/><path d=\"M14 11a18 18 0 1 0 20 0\" stroke-width=\"4.5\"/><path d=\"m18 41 6 3 6-3\" stroke-width=\"1.8\" opacity=\".6\"/>","reset":"<path d=\"M41 21a17 17 0 1 0-3 14\" stroke-width=\"4\"/><path d=\"M40 6v16H24\" stroke-width=\"4\"/><path d=\"M18 23l6 6 9-11\" stroke-width=\"3\" opacity=\".45\"/>"};
const icons=[
 ['[data-control="lobby"]','lobby','NAVIGATE'],
 ['[data-control="activities"]','activities','NAVIGATE'],
 ['[data-control="agenda"]','agenda','NAVIGATE'],
 ['[data-control="ready"]','ready','NAVIGATE'],
 ['[data-toggle="hand"]','hand','TOGGLE'],
 ['[data-toggle="buzz"]','buzz','TOGGLE'],
 ['[data-toggle="help"]','help','TOGGLE'],
 ['[data-toggle="picture"]','picture','TOGGLE']
];
function svg(key){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" focusable="false" aria-hidden="true">'+ICONS[key]+'</svg>';
}
function setIcon(button,name){
 if(!button)return;
 const surface=button.querySelector('.ico');
 if(!surface)return;
 // The review console owns its original illustrated control surfaces.
 if(document.body.classList.contains('mission-review-console')&&surface.classList.contains('v562-art'))return;
 surface.className='ico si-v80-icon si-v80-'+name;
 surface.innerHTML=svg(name);
 button.dataset.siV80Action=name;
 button.title=(button.querySelector('.copy b')?.textContent||'').trim()||
   (button.querySelector('b')?.textContent||'').trim();
}
function addTheme(){
 const bar=$('#teacherControlBar .single-mission-controls');
 if(!bar)return;
 icons.forEach(([selector,key])=>setIcon(bar.querySelector(selector),key));
 const poll=document.createElement('button');
 poll.type='button';poll.id='siQuickPollHomeBtn';poll.className='control si-v80-poll-control';
 poll.innerHTML='<span class="ico si-v80-icon si-v80-poll" aria-hidden="true">'+svg('poll')+'</span><span class="copy"><b>Quick Poll</b></span>';
 poll.dataset.siV80Action='poll';
 poll.title='Create or manage a Quick Poll';
 poll.addEventListener('click',()=>{
   if(window.SIQuickPoll?.open)window.SIQuickPoll.open();
   else if(typeof toast==='function')toast('Quick Poll is loading. Please try again.');
 });
 bar.appendChild(poll);
 // The original checks remain available in the source and class logic.
 // They are no longer listed as primary classroom navigation shortcuts.
 for(const selector of ['[data-send="emotion"]','[data-send="understanding"]'])
   bar.querySelector(selector)?.classList.add('si-v80-secondary');
}
function installHeader(){
 const top=$('header.topbar'),actions=top?.querySelector('.top-actions');
 const end=$('#endBtn'),reset=$('#resetBtn'),status=top?.querySelector('.session-pill');
 const classroom=actions?.querySelector('.class-context');
 const code=actions?.querySelector('.class-code');
 if(!top||!actions||!end||!reset||!status||!classroom||!code)return false;
 const information=document.createElement('div');
 information.className='si-v80-information';information.id='siV80Information';
 top.insertBefore(information,actions);
 const statusBox=document.createElement('div');statusBox.className='si-v80-info-status';
 statusBox.appendChild(status);information.appendChild(statusBox);
 // Preserve the class context node for other renderers, but remove it from
 // the visible command header by keeping its wrapper hidden.
 const classBox=document.createElement('div');classBox.className='si-v80-info-class';
 classBox.hidden=true;classBox.setAttribute('aria-hidden','true');
 classBox.appendChild(classroom);information.appendChild(classBox);
 const codeBox=document.createElement('div');codeBox.className='si-v80-info-code';
 codeBox.appendChild(code);information.appendChild(codeBox);
 // Move the same buttons: existing onclick handlers remain bound to these nodes.
 actions.appendChild(end);actions.appendChild(reset);
 end.classList.add('si-v80-end-session');reset.classList.add('si-v80-reset-session');
 end.setAttribute('title','End this classroom session and review its summary');
 reset.setAttribute('title','Start a fresh classroom session (saved libraries stay intact)');
 reset.querySelector('b')?.replaceChildren(document.createTextNode('Reset Session'));
 // Use the same SVG icon artwork and tile structure as the nine home controls,
 // but keep the original action button nodes and their existing handlers.
 setIcon(end,'end');
 const oldResetIcon=reset.querySelector('span');
 if(oldResetIcon){
   oldResetIcon.className='ico si-v80-icon si-v80-reset';
   oldResetIcon.setAttribute('aria-hidden','true');
   oldResetIcon.innerHTML=svg('reset');
 }
 reset.dataset.siV80Action='reset';
 top.classList.add('si-v80-topbar');
 return true;
}

/* v82: Home-matched, large neon glyphs for every Activity Shortcut.
   The source app registry, artwork, saved slots, and click handlers are unchanged.
   The main app re-renders the shortcuts: repaint *only* the image surfaces after
   each re-render. Watch grid direct children to avoid self-triggering mutations. */
const SHORTCUT_GLYPHS={
 "SI+":'<path d="M8 13 36 6l5 31-28 6z" fill="currentColor" opacity=".15"/><path d="M8 13 36 6l5 31-28 6z"/><path d="m15 17 18-4M16 23l11-3"/><path d="m16 32 5-3-2 7 5-4M30 28l5 6-7-1z" fill="currentColor" opacity=".5"/>',
 "STARWHEEL":'<circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="6" fill="currentColor" opacity=".5"/><path d="M24 4v14M24 30v14M4 24h14M30 24h14M10 10l10 10m8 8 10 10M38 10 28 20m-8 8L10 38"/><path d="m24 4 5 9-5 5-5-5z" fill="currentColor" opacity=".3"/>',
 "BINGO":'<rect x="7" y="6" width="34" height="36" rx="5" fill="currentColor" opacity=".12"/><rect x="7" y="6" width="34" height="36" rx="5"/><path d="M7 16h34M18 16v26M30 16v26M7 29h34"/><circle cx="13" cy="23" r="2" fill="currentColor"/><path d="m22 35 3 3 4-6" stroke-width="3.5"/>',
 "BOARD":'<rect x="5" y="7" width="38" height="30" rx="4" fill="currentColor" opacity=".15"/><rect x="5" y="7" width="38" height="30" rx="4"/><path d="M24 37v6m-11 0h22M11 15h13m-13 6h8"/><path d="m25 26 11-11 4 4-11 11-6 2z" fill="currentColor" opacity=".35"/>',
 "MATCH":'<rect x="5" y="10" width="18" height="27" rx="4" fill="currentColor" opacity=".18"/><rect x="25" y="10" width="18" height="27" rx="4" fill="currentColor" opacity=".18"/><rect x="5" y="10" width="18" height="27" rx="4"/><rect x="25" y="10" width="18" height="27" rx="4"/><circle cx="14" cy="23" r="5"/><circle cx="34" cy="23" r="5"/><path d="m17 41 7 4 7-4"/>',
 "COSMIC CARDS":'<rect x="7" y="10" width="24" height="32" rx="4" transform="rotate(-12 19 26)" fill="currentColor" opacity=".18"/><rect x="7" y="10" width="24" height="32" rx="4" transform="rotate(-12 19 26)"/><rect x="20" y="7" width="23" height="32" rx="4" transform="rotate(10 31 23)" fill="currentColor" opacity=".18"/><rect x="20" y="7" width="23" height="32" rx="4" transform="rotate(10 31 23)"/><path d="m31 13 2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="currentColor" opacity=".5"/>',
 "SKETCH SIGNAL":'<rect x="6" y="7" width="36" height="32" rx="4" fill="currentColor" opacity=".14"/><rect x="6" y="7" width="36" height="32" rx="4"/><path d="M13 31c5-8 9-3 13-13"/><path d="m22 34 13-13 5 5-13 13-7 2z" fill="currentColor" opacity=".36"/><path d="M14 44h21"/>',
 "MINEFIELD":'<rect x="6" y="6" width="36" height="36" rx="5" fill="currentColor" opacity=".13"/><rect x="6" y="6" width="36" height="36" rx="5"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36" opacity=".65"/><path d="m24 14 2.5 6 6 1-4.5 4 1 7-5-3-5 3 1-7-4.5-4 6-1z" fill="currentColor" opacity=".68"/>',
 "SCIENTIFIC CALCULATOR":'<rect x="11" y="4" width="26" height="40" rx="5" fill="currentColor" opacity=".15"/><rect x="11" y="4" width="26" height="40" rx="5"/><rect x="16" y="10" width="16" height="10" rx="1"/><path d="M17 26h3m8 0h3m-14 7h3m8 0h3m-14 7h3m8 0h3"/><path d="m20 14 3 3 5-5" stroke-width="2"/>',
 "CREW SURVEY":'<rect x="6" y="7" width="36" height="33" rx="4" fill="currentColor" opacity=".12"/><rect x="6" y="7" width="36" height="33" rx="4"/><path d="M12 16h24M12 25h24M12 34h24"/><circle cx="16" cy="12" r="3" fill="currentColor"/><path d="m28 19 3 3 4-6" stroke-width="3"/>',
 "DOMINOES":'<rect x="3" y="14" width="42" height="24" rx="6" fill="currentColor" opacity=".15"/><rect x="3" y="14" width="42" height="24" rx="6"/><path d="M24 14v24" stroke-width="2.2"/><circle cx="13" cy="22" r="2.7" fill="currentColor"/><circle cx="13" cy="31" r="2.7" fill="currentColor"/><circle cx="34" cy="20" r="2.7" fill="currentColor"/><circle cx="34" cy="30" r="2.7" fill="currentColor"/>',
 "WORD GRID":'<rect x="6" y="6" width="36" height="36" rx="6" fill="currentColor" opacity=".12"/><rect x="6" y="6" width="36" height="36" rx="6"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36" opacity=".43"/><rect x="19" y="19" width="10" height="10" rx="2" fill="currentColor" opacity=".5"/><path d="m22 23 2 3 3-5" stroke-width="2.6"/>',
 "MILLION":'<path d="m24 4 18 14-7 23H13L6 18z" fill="currentColor" opacity=".13"/><path d="m24 4 18 14-7 23H13L6 18z"/><path d="m17 18 6-5 5 6-4 5 6 7-8 2-7-7z" fill="currentColor" opacity=".35"/><path d="M12 44h24"/>',
 "VECTOR":'<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="7" fill="currentColor" opacity=".25"/><path d="M24 3v12m0 18v12M3 24h12m18 0h12"/><circle cx="24" cy="24" r="2" fill="currentColor"/>',
 "ORBIT":'<ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(-25 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(55 24 24)"/><circle cx="24" cy="24" r="6" fill="currentColor" opacity=".4"/><circle cx="40" cy="16" r="3" fill="currentColor"/>',
 "PIXEL REVEAL":'<rect x="6" y="6" width="36" height="36" rx="4"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36"/><path d="M19 19h10v10H19z" fill="currentColor" opacity=".6"/><path d="m33 11 3 3-3 3-3-3z" fill="currentColor"/>'
};

/* v90 · Fully illustrated activity controls for apps without approved raster art.
   The same SVG asset works in the Library, saved presets and home shortcuts.
   No game state, click handlers or stored shortcut slots are touched. */
const SI90_SCENES={
 "DOMINOES":{color:"#6eefff",dark:"#0e5883",art:'<g transform="translate(79 14) rotate(-15 40 39)"><rect x="1" y="5" width="65" height="77" rx="11" fill="#031d34" stroke="#a4f5ff" stroke-width="4"/><rect x="7" y="10" width="53" height="66" rx="8" fill="url(#si90DOMINOESglass)"/><path d="M7 43h53" stroke="#d7fcff" stroke-width="3"/><g fill="#f8ffff"><circle cx="21" cy="25" r="6"/><circle cx="45" cy="25" r="6"/><circle cx="21" cy="59" r="6"/><circle cx="45" cy="59" r="6"/></g></g><g transform="translate(127 18) rotate(15 35 40)"><rect x="0" y="0" width="63" height="77" rx="10" fill="#173c62" stroke="#9dffff" stroke-width="4"/><path d="M4 38h55" stroke="#b5faff" stroke-width="3"/><g fill="#8ceeff"><circle cx="18" cy="17" r="6"/><circle cx="44" cy="17" r="6"/><circle cx="31" cy="57" r="6"/></g></g>'},
 "WORD GRID":{color:"#ffd07b",dark:"#805321",art:'<g transform="translate(53 15) rotate(-7 70 44)"><rect x="0" y="0" width="134" height="86" rx="11" fill="#533c2d" stroke="#ffe0a0" stroke-width="4"/><rect x="6" y="6" width="122" height="74" rx="7" fill="#17364c"/><g fill="#f9d28a" stroke="#fff0c9" stroke-width="2"><rect x="12" y="13" width="26" height="26" rx="5"/><rect x="43" y="13" width="26" height="26" rx="5"/><rect x="74" y="13" width="26" height="26" rx="5"/><rect x="105" y="13" width="18" height="26" rx="4"/><rect x="27" y="44" width="26" height="25" rx="5" fill="#9d93ff"/><rect x="58" y="44" width="26" height="25" rx="5"/><rect x="89" y="44" width="26" height="25" rx="5" fill="#8af0ec"/></g><g fill="#243f50" font-size="18" font-family="Arial" font-weight="900"><text x="16" y="33">W</text><text x="47" y="33">O</text><text x="78" y="33">R</text><text x="107" y="33">D</text></g></g>'},
 "MINEFIELD":{color:"#ff94c3",dark:"#95355e",art:'<g transform="translate(72 9) rotate(-8 54 48)"><rect x="0" y="0" width="114" height="96" rx="13" fill="#102844" stroke="#f58caf" stroke-width="4"/><g fill="#1d5274" stroke="#71d7f1" stroke-width="2"><rect x="9" y="9" width="28" height="23" rx="5"/><rect x="43" y="9" width="28" height="23" rx="5"/><rect x="77" y="9" width="28" height="23" rx="5"/><rect x="9" y="38" width="28" height="23" rx="5"/><rect x="43" y="38" width="28" height="23" rx="5" fill="#a72f57" stroke="#ffe2b4"/><rect x="77" y="38" width="28" height="23" rx="5"/><rect x="9" y="67" width="28" height="20" rx="5"/><rect x="43" y="67" width="28" height="20" rx="5"/><rect x="77" y="67" width="28" height="20" rx="5"/></g><g fill="#ffe1aa"><circle cx="57" cy="49" r="7"/><path d="M57 38v22M46 49h22M49 41l16 16M65 41L49 57" stroke="#ffe1aa" stroke-width="3"/></g><path d="m15 21 7 7 12-15" fill="none" stroke="#9bffdd" stroke-width="4"/></g>'},
 "VECTOR":{color:"#80bdff",dark:"#2858a1",art:'<g transform="translate(119 54)"><circle r="45" fill="#0a2b4e" stroke="#74c6ff" stroke-width="4"/><circle r="31" fill="none" stroke="#53d6ff" stroke-width="3" stroke-dasharray="7 7"/><circle r="17" fill="#2c74ac" stroke="#d9f8ff" stroke-width="3"/><path d="M-62 0h42M20 0h42M0-56v36M0 20v36" stroke="#92e8ff" stroke-width="3"/><circle r="5" fill="#fff0ab"/><path d="m-4-39 6-10 4 10M-4 39l6 10 4-10" fill="#b5faff"/></g>'},
 "ORBIT":{color:"#d1a0ff",dark:"#7542a3",art:'<g transform="translate(120 52)"><circle r="34" fill="#a94fe0" stroke="#e8bbff" stroke-width="4"/><path d="M-26-11Q4-23 28-9M-28 10Q0 24 28 13" fill="none" stroke="#ffc8fa" stroke-width="5" opacity=".7"/><ellipse rx="86" ry="25" transform="rotate(-24)" fill="none" stroke="#81e7ff" stroke-width="7"/><ellipse rx="86" ry="25" transform="rotate(-24)" fill="none" stroke="#f7e1ff" stroke-width="2"/><circle cx="67" cy="-38" r="10" fill="#ffc68d" stroke="#fff2c1" stroke-width="2"/><circle cx="-76" cy="24" r="6" fill="#8ae4ff"/><path d="M-82-43l5 11 11 5-11 5-5 11-5-11-11-5 11-5z" fill="#e0faff"/></g>'},
 "MILLION":{color:"#ffd184",dark:"#9e6019",art:'<g transform="translate(70 7)"><path d="M23 90h105l-13-16H35z" fill="#8e5228" stroke="#ffdf90" stroke-width="3"/><path d="M34 73h83l-13-14H48z" fill="#bd7c2c" stroke="#ffe6a7" stroke-width="3"/><path d="M48 58h58l-11-13H59z" fill="#c4923b" stroke="#fff0bf" stroke-width="3"/><path d="m76 3 37 27-14 41H53L39 30z" fill="#795021" stroke="#ffd37c" stroke-width="5"/><path d="m76 10 29 22-10 31H57L47 32z" fill="#cc962b"/><text x="76" y="54" text-anchor="middle" fill="#fff3c5" font-family="Arial" font-size="44" font-weight="900">?</text><path d="M32 6l3 8 9 3-9 3-3 8-3-8-9-3 9-3zM121 16l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff3b1"/></g>'},
 "SPOTLIGHT":{color:"#84f4e9",dark:"#1b7b8c",art:'<g transform="translate(59 13) rotate(-4 72 40)"><rect x="0" y="0" width="142" height="84" rx="9" fill="#0c3554" stroke="#98f5ed" stroke-width="4"/><rect x="8" y="8" width="126" height="68" rx="4" fill="#244e68"/><path d="m10 62 35-36 23 23 19-23 42 36" fill="#66b6c5" stroke="#b4f8fc" stroke-width="2"/><circle cx="104" cy="22" r="9" fill="#ffdf84"/><rect x="8" y="8" width="126" height="68" rx="4" fill="#05192c" opacity=".54"/><circle cx="77" cy="42" r="28" fill="#fff7b4" opacity=".16" stroke="#fff1a6" stroke-width="6"/><circle cx="77" cy="42" r="18" fill="none" stroke="#ffe287" stroke-width="3" stroke-dasharray="7 3"/><path d="M77 4v19M77 62v15M40 42h18M96 42h35" stroke="#ffe99f" stroke-width="3"/></g>'},
 "SCIENTIFIC CALCULATOR":{color:"#caa7ff",dark:"#6944a6",art:'<g transform="translate(87 4) rotate(7 37 49)"><rect x="0" y="0" width="76" height="99" rx="12" fill="#262859" stroke="#c9a9ff" stroke-width="5"/><rect x="8" y="11" width="60" height="23" rx="4" fill="#b8eada" stroke="#ffffff" stroke-width="2"/><text x="61" y="29" text-anchor="end" fill="#183951" font-family="monospace" font-size="17" font-weight="900">7×8</text><g fill="#7666b9" stroke="#eed9ff" stroke-width="1"><rect x="9" y="42" width="15" height="13" rx="3"/><rect x="30" y="42" width="15" height="13" rx="3"/><rect x="51" y="42" width="15" height="13" rx="3"/><rect x="9" y="60" width="15" height="13" rx="3"/><rect x="30" y="60" width="15" height="13" rx="3"/><rect x="51" y="60" width="15" height="13" rx="3"/><rect x="9" y="78" width="15" height="13" rx="3"/><rect x="30" y="78" width="15" height="13" rx="3"/><rect x="51" y="78" width="15" height="13" rx="3" fill="#63baf3"/></g></g><path d="m53 38 4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#d9d0ff" opacity=".8"/>'},
 "AAC+":{color:"#c89eff",dark:"#7551ab",art:'<g transform="translate(56 13) rotate(-5 65 43)"><rect x="0" y="0" width="124" height="88" rx="12" fill="#242c62" stroke="#c9abff" stroke-width="4"/><rect x="9" y="10" width="106" height="68" rx="6" fill="#e2e9fd"/><g stroke="#998fd4" stroke-width="2"><path d="M44 10v68M80 10v68M9 44h106"/></g><g fill="#4a5595"><circle cx="27" cy="25" r="8"/><path d="M19 39q8-12 16 0M59 22l7-5v20l-7-5h-9V22zM93 20h12v15H93zM94 53h12v15H94z"/></g><g fill="#51bca6"><path d="m19 58 7 7 10-15" fill="none" stroke="#51bca6" stroke-width="4"/><circle cx="63" cy="60" r="11"/></g><path d="M124 30q15 12 0 25M131 21q24 21 0 43" fill="none" stroke="#f2d5ff" stroke-width="5" stroke-linecap="round"/></g>'},
 "RANDOMIZER":{color:"#8ceaff",dark:"#2269a6",art:'<g transform="translate(118 55)"><circle r="48" fill="#1c416b" stroke="#9efaff" stroke-width="5"/><path d="M0 0V-43A43 43 0 0 1 38 20Z" fill="#fbb65f"/><path d="M0 0 38 20A43 43 0 0 1-18 39Z" fill="#a47dff"/><path d="M0 0-18 39A43 43 0 0 1-42-10Z" fill="#61d4c8"/><path d="M0 0-42-10A43 43 0 0 1 0-43Z" fill="#ed6c9f"/><path d="M0-45V45M-45 0h90M-31-31l62 62M31-31l-62 62" stroke="#fff5dc" stroke-width="2"/><circle r="12" fill="#ffe5a7" stroke="#ffffff" stroke-width="3"/><circle r="4" fill="#865d29"/><path d="m0-56-10-14h20z" fill="#ffe5a7" stroke="#fff7dc" stroke-width="2"/></g>'},
 "FOUR IN LINE":{color:"#6cf3d2",dark:"#207c85",art:'<g transform="translate(55 9) rotate(-4 70 46)"><rect x="0" y="0" width="142" height="96" rx="11" fill="#16558b" stroke="#9ef7e9" stroke-width="5"/><g fill="#092b48" stroke="#7fd3fc" stroke-width="2"><circle cx="24" cy="19" r="11"/><circle cx="55" cy="19" r="11"/><circle cx="86" cy="19" r="11"/><circle cx="117" cy="19" r="11"/><circle cx="24" cy="48" r="11"/><circle cx="55" cy="48" r="11"/><circle cx="86" cy="48" r="11"/><circle cx="117" cy="48" r="11"/><circle cx="24" cy="77" r="11"/><circle cx="55" cy="77" r="11"/><circle cx="86" cy="77" r="11"/><circle cx="117" cy="77" r="11"/></g><g stroke="#fff6d9" stroke-width="2"><circle cx="24" cy="77" r="9" fill="#f5b74d"/><circle cx="55" cy="77" r="9" fill="#fe7496"/><circle cx="86" cy="77" r="9" fill="#f5b74d"/><circle cx="117" cy="77" r="9" fill="#fe7496"/><circle cx="55" cy="48" r="9" fill="#fe7496"/><circle cx="86" cy="48" r="9" fill="#f5b74d"/><circle cx="86" cy="19" r="9" fill="#f5b74d"/></g></g>'},
 "SIGNAL SEQUENCE":{color:"#8ad7ff",dark:"#3655a4",art:'<g class="si-signal-edge-pulses" fill="none" stroke-linecap="round" stroke-width="4" opacity=".92"><path d="M13 26h35l24 20" stroke="#ff89ac"/><path d="M13 84h35l24-20" stroke="#8effc7"/><path d="M227 26h-35l-24 20" stroke="#83dfff"/><path d="M227 84h-35l-24-20" stroke="#ffe188"/><path d="M19 48h31M19 62h31" stroke="#7ee3fa" stroke-width="2.4"/><path d="M221 48h-31M221 62h-31" stroke="#d1b3ff" stroke-width="2.4"/></g><g transform="translate(120 55) scale(1.10)"><circle r="49" fill="#132b56" stroke="#c4e3ff" stroke-width="5"/><path d="M-3-42A43 43 0 0 0-42-3H-3Z" fill="#ed527a" stroke="#ffb3cb" stroke-width="3"/><path d="M3-42A43 43 0 0 1 42-3H3Z" fill="#46b4ff" stroke="#b8eeff" stroke-width="3"/><path d="M-42 3A43 43 0 0 0-3 42V3Z" fill="#6de6a4" stroke="#b4ffcf" stroke-width="3"/><path d="M42 3A43 43 0 0 1 3 42V3Z" fill="#f8d369" stroke="#fff4b0" stroke-width="3"/><circle r="14" fill="#061f3e" stroke="#a9e5ff" stroke-width="4"/><path d="m0-10 5 7-5 7-5-7z" fill="#e6faff"/></g><g fill="#a2eaff"><circle cx="36" cy="29" r="4"/><circle cx="45" cy="29" r="4"/><circle cx="54" cy="29" r="4"/></g>'}
};
function si90PremiumArt(name){
 if(name==="RANDOMIZER")return '<img class="si-v90-graphic si-randomizer-uploaded-icon" src="/randomizer-art/components/randomizer_app_icon.png?v=3" alt="" loading="lazy" decoding="async">';
 const spec=SI90_SCENES[name];
 if(!spec)return null;
 const id="si90"+name.replace(/[^A-Za-z0-9]/g,"");
 const bg=id+"bg",light=id+"light",glass=id+"glass";
 return '<svg class="si-v90-graphic" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'+
 '<defs><linearGradient id="'+bg+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#174768"/><stop offset=".44" stop-color="'+spec.dark+'"/><stop offset="1" stop-color="#06182c"/></linearGradient>'+
 '<radialGradient id="'+light+'"><stop stop-color="'+spec.color+'" stop-opacity=".53"/><stop offset="1" stop-color="'+spec.color+'" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="'+glass+'" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#b1f7ff" stop-opacity=".85"/><stop offset=".45" stop-color="#2a91ba" stop-opacity=".85"/><stop offset="1" stop-color="#0e3b65"/></linearGradient></defs>'+
 '<rect width="240" height="110" fill="url(#'+bg+')"/>'+
 '<ellipse cx="120" cy="55" rx="104" ry="65" fill="url(#'+light+')"/>'+
 '<path d="M0 100 54 89H186L240 100M5 17h28M207 17h28M5 92h22M213 92h22" stroke="'+spec.color+'" stroke-width="1.5" opacity=".45" fill="none"/>'+
 '<circle cx="26" cy="35" r="2" fill="#dcf9ff" opacity=".6"/><circle cx="213" cy="70" r="2" fill="#dcf9ff" opacity=".6"/>'+
 '<ellipse cx="120" cy="97" rx="83" ry="10" fill="#010e1f" opacity=".55"/>'+
 spec.art+'<rect x="1.5" y="1.5" width="237" height="107" rx="10" fill="none" stroke="'+spec.color+'" stroke-opacity=".3" stroke-width="2"/></svg>';
}

function installShortcutArtwork(){
 const grid=$('#homeAppGrid');if(!grid)return;
 const renderIcons=()=>{
   for(const tile of grid.querySelectorAll('.app-shortcut:not(.empty)')){
     const slot=tile.querySelector('.app-shortcut-icon');
     const name=tile.querySelector('.app-shortcut-label')?.textContent?.trim()?.toUpperCase();
     if(!slot||!name||(!SHORTCUT_GLYPHS[name]&&!SI90_SCENES[name])||slot.dataset.siV82Art===name)continue;
     const premium=si90PremiumArt(name);
     slot.innerHTML=premium||svgShortcut(name);
     if(premium)tile.classList.add('si-v90-illustrated-shortcut');
     slot.dataset.siV82Art=name;
     tile.classList.add('si-v82-vector-shortcut');
   }
 };
 function svgShortcut(name){
   return '<svg class="si-v82-activity-glyph" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" focusable="false" aria-hidden="true">'+SHORTCUT_GLYPHS[name]+'</svg>';
 }
 renderIcons();
 new MutationObserver(renderIcons).observe(grid,{childList:true});
}



/* v86 Activity Library — share the Mission Control icon language without
   replacing existing cards or touching their click handlers and data. */
function installLibraryArtwork(){
 const root=$('#activitiesPanel'),grid=$('#activityGrid'),favorites=$('#favoriteGrid');
 if(!root||!grid||!favorites)return;
 const colors={
  "SI+":"cyan","COSMIC CARDS":"green","MINEFIELD":"pink",
  "VECTOR":"blue","BOARD":"blue","SKETCH SIGNAL":"cyan",
  "ORBIT":"purple","PIXEL REVEAL":"pink","STARWHEEL":"amber",
  "CREW SURVEY":"purple","MILLION":"amber","MATCH":"purple",
  "BINGO":"cyan","WORD GRID":"amber","DOMINOES":"cyan","SCIENTIFIC CALCULATOR":"purple",
  "MINEFIELD":"pink","VECTOR":"blue","ORBIT":"purple","MILLION":"amber",
  "SPOTLIGHT":"green","AAC+":"purple","RANDOMIZER":"cyan",
  "FOUR IN LINE":"green","SIGNAL SEQUENCE":"blue"
 };
 const aliases={
  "PRESENTATION":"SI+","SI+ INTERACTIVE PRESENTATION":"SI+",
  "SKETCH":"SKETCH SIGNAL","PIXEL":"PIXEL REVEAL",
  "CREW SURVEY GAME":"CREW SURVEY","SCIENTIFIC":"SCIENTIFIC CALCULATOR",
  "INTERACTIVE PRESENTATION":"SI+"
 };
 function normalized(value){
   const n=String(value||"").replace(/\s*·.*$/,"").trim().toUpperCase();
   return aliases[n]||n;
 }
 function appGlyph(name){
   const glyph=SHORTCUT_GLYPHS[name];
   return glyph?'<svg class="si-v86-library-glyph" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">'+glyph+'</svg>':null;
 }
 function paintCard(card,iconSelector,name,scheme){
   const icon=card.querySelector(iconSelector);
   const key=normalized(name);
   const svg=appGlyph(key),premium=si90PremiumArt(key);
   if(!icon||(!svg&&!premium)||icon.dataset.siV86Name===key)return;
   icon.classList.remove("si-v88-library-photo-ready","si-review-original-photo","si-v90-graphic-ready");
   icon.innerHTML=premium||svg;
   if(premium)icon.classList.add("si-v90-graphic-ready");
   icon.classList.toggle("si-signal-sequence-thumbnail",key==="SIGNAL SEQUENCE");
   icon.dataset.siV86Name=key;
   card.dataset.siV86Accent=colors[key]||scheme||"cyan";
   card.classList.add("si-v86-icon-ready");
   // Add approved cinematic game illustration without replacing the card or its actions.
   // Load failure preserves the original vector artwork and remains non-disruptive.
   const artName={
     "SI+":"si_plus","STARWHEEL":"star_wheel","BINGO":"bingo",
     "BOARD":"board","CREW SURVEY":"crew_survey",
     "COSMIC CARDS":"cosmic_cards","SKETCH SIGNAL":"signal",
     "MATCH":"match","PIXEL REVEAL":"pixel_reveal"
   }[key];
   const original=isReview()?originalReviewArt[key]:null;
   if(artName||original){
     const photo=new Image();
     photo.alt="";photo.decoding="async";photo.className="si-v88-library-photo";
     photo.onload=()=>{
       if(!icon.isConnected||icon.dataset.siV86Name!==key)return;
       icon.querySelectorAll(".si-v88-library-photo").forEach(old=>old.remove());
       icon.appendChild(photo);icon.classList.add("si-v88-library-photo-ready");
       icon.classList.toggle("si-review-original-photo",!!original&&photo.getAttribute("src")===reviewArtURL(original));
     };
     const fallback=artName?"/dashboard-art/activity_icons/"+artName+".png":null;
     photo.onerror=()=>{if(original&&fallback&&photo.getAttribute("src")!==fallback)photo.src=fallback;}; // SVG remains visible on final failure
     photo.src=original?reviewArtURL(original):fallback;
   }
 }
 const render=()=>{
   // The class is limited to the browsing view so SI+ editors and games
   // retain their own established presentation behavior.
   const browsing=!!grid.querySelector(".activity-library-toolbar");
   root.classList.toggle("si-v86-library",browsing);
   if(!browsing&&!root.classList.contains('shortcut-manager-view'))return;
   for(const card of grid.querySelectorAll(".activity-catalog-grid .real-app-card")){
     paintCard(card,'.act-icon',card.querySelector('h3')?.textContent);
   }
   for(const card of grid.querySelectorAll(".preset-recent-card")){
     paintCard(card,'.recent-app-icon',card.querySelector('.recent-card-top small')?.textContent);
   }
   for(const card of grid.querySelectorAll(".preset-card")){
     paintCard(card,'.preset-card-icon',card.querySelector('.preset-app')?.textContent);
   }
   for(const card of favorites.querySelectorAll('.shortcut-manage-card:not(.empty)')){
     paintCard(card,'.shortcut-manage-icon',card.querySelector('.shortcut-manage-copy b')?.textContent);
   }
 };
 let scheduled=false;
 const schedule=()=>{
   if(scheduled)return;
   scheduled=true;
   requestAnimationFrame(()=>{scheduled=false;render()});
 };
 render();
 new MutationObserver(schedule).observe(grid,{childList:true});
 new MutationObserver(schedule).observe(favorites,{childList:true});
}

/* v85: Put alert panels into one actual grid item, not four independently
   positioned grid cells. Existing elements, IDs, events and their state stay
   intact. This structural container makes the alert rail a single flowing
   column that cannot overlap the Home Row or Activity Shortcuts. */
function installAlertStack(){
 const rail=$('#teacher .right-rail');
 if(!rail)return;
 const ids=['attentionSummary','buzzPanel','photoInboxPanel','helpInboxPanel'];
 const panels=ids.map(id=>document.getElementById(id));
 if(panels.some(node=>!node))return;
 let stack=document.getElementById('siV85AlertStack');
 if(!stack){
   stack=document.createElement('div');
   stack.id='siV85AlertStack';
   stack.className='si-v85-alert-stack';
   const dock=rail.querySelector('.screen-dock');
   if(dock)rail.insertBefore(stack,dock);
   else rail.appendChild(stack);
 }
 panels.forEach(panel=>{
   const trigger=rail.querySelector('.review-alert-trigger[aria-controls="'+panel.id+'"]');
   if(trigger)stack.appendChild(trigger);
   stack.appendChild(panel);
 });
}

function tunePanels(){
 const header=$('#teacher #appShortcutsPanel .app-shortcuts-head');
 const label=header?.querySelector('.hint');
 if(label)label.textContent='Quick access to your favorite activities';
 const last=header?.querySelectorAll('.hint')[1];
 if(last){
   last.textContent='';
   const button=document.createElement('button');button.type='button';button.className='si-v80-manage';
   button.textContent='⚙ Manage Activities';
   button.title='Edit your activity shortcuts';
   button.onclick=()=>$('#teacherControlBar [data-control="activities"]')?.click();
   last.appendChild(button);
 }
 const attention=$('#attentionSummary');
 if(attention){
   const caption=attention.querySelector('.attention-summary-copy .v564-panel-label span:last-child');
   if(caption)caption.textContent='CLASS ALERTS';
 }
 // Keep all dynamically rendered roster, inbox and queue nodes untouched.
}
/* Approved image assets: display only after browser confirms each file loaded.
   Never hide SVG/native fallbacks when the image is missing or unsupported. */
function installApprovedArtwork(){
 const root='/dashboard-art/';
 const nav={lobby:'lobby',activities:'activities',agenda:'agenda',ready:'ready_check',hand:'raise_hand',buzz:'buzz',help:'ask_for_help',picture:'picture_prompt',poll:'quick_poll'};
 const activity={'SI+':'si_plus','STARWHEEL':'star_wheel','BINGO':'bingo','CREW SURVEY':'crew_survey','COSMIC CARDS':'cosmic_cards','MATCH':'match','PIXEL REVEAL':'pixel_reveal'}; // Board and Sketch Signal retain their function-specific artwork.
 function apply(surface,folder,filename,original){ 
  const fallback=filename?root+folder+'/'+filename+'.png':null;
  const url=original?reviewArtURL(original):fallback;
  if(!surface||!url||surface.dataset.siApprovedArt===url)return;
  if(surface.dataset.siApprovedArtPending===url)return;
  surface.dataset.siApprovedArtPending=url;
  const img=new Image();img.alt='';img.decoding='async';img.className='si-approved-dashboard-art';
  img.onload=()=>{
   // Ignore stale loads after the classroom rerenders a shortcut tile.
   if(!surface.isConnected||surface.dataset.siApprovedArtPending!==url)return;
   surface.querySelectorAll('img.si-approved-dashboard-art').forEach(old=>old.remove());
   surface.appendChild(img);surface.dataset.siApprovedArt=url;delete surface.dataset.siApprovedArtPending;
   surface.classList.add('si-approved-art-loaded');
   if(original&&img.getAttribute('src')===url)surface.closest('.app-shortcut')?.classList.add('si-original-tile-ready');
  };
  img.onerror=()=>{if(original&&fallback&&img.getAttribute("src")!==fallback){img.src=fallback;return;}if(surface.dataset.siApprovedArtPending===url)delete surface.dataset.siApprovedArtPending;};
  img.src=url;
 }
 function render(){
  for(const [action,file] of Object.entries(nav)){
   if(isReview())continue; // Review buttons already have their own complete icon artwork.
   const nativeSelector=icons.find(item=>item[1]===action)?.[0];
   const button=document.querySelector('#teacher [data-si-v80-action="'+action+'"]')||(nativeSelector?document.querySelector('#teacher '+nativeSelector):null);
   apply(button?.querySelector('.ico'),'navigation_icons',file);
  }
  for(const tile of document.querySelectorAll('#teacher #homeAppGrid .app-shortcut:not(.empty)')){
   const label=tile.querySelector('.app-shortcut-label')?.textContent?.trim().toUpperCase();
   const file=activity[label],original=isReview()?originalReviewArt[label]:null;
   if(!original)tile.classList.remove('si-original-tile-ready');
   if(!file&&!original)continue;
   apply(tile.querySelector('.app-shortcut-icon'),'activity_icons',file,original);
  }
 }
 render();
 const grid=document.getElementById('homeAppGrid');
 if(grid){let scheduled=false;new MutationObserver(()=>{
  if(scheduled)return;scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;render()});
 }).observe(grid,{childList:true});}
}

/* Classroom Tools bridge: register AAC+ and Randomizer as normal Activities.
   Existing nine shortcuts, saved layout, lobby and running games are untouched. */
function installClassroomTools(){
 if(window.__siV80ClassroomTools)return;
 if(typeof APP_REGISTRY==='undefined'||typeof openApp!=='function'||typeof renderActivities!=='function')return;
 const tools=[
  {id:'aac-plus',name:'AAC+',icon:'◈',subtitle:'Communication Boards · Voices · Classroom Access',status:'CLASSROOM TOOL',
   description:'Build and present AAC communication boards with custom vocabulary and speech. Opens the separate AAC+ Studio.'},
  {id:'randomizer',name:'RANDOMIZER',icon:'◉',subtitle:'Spin Wheel · Slots · Lottery · Mystery Cards',status:'CLASSROOM TOOL',
   description:'Randomly choose student ideas, names or activities with optional weighted odds, saved sets and a Zoom-friendly display.'}
 ];
 for(const app of tools){
  if(!APP_REGISTRY.some(item=>item.id===app.id))APP_REGISTRY.push(app);
 }
 const originalOpen=openApp;
 // AAC+ is a true floating, reusable teacher studio: the command deck stays
 // open, and launching AAC+ again focuses the same resizable browser window.
 function openAACStudio(){
  const screenLeft=Number.isFinite(screen.availLeft)?screen.availLeft:0;
  const screenTop=Number.isFinite(screen.availTop)?screen.availTop:0;
  const availableWidth=Math.max(500,screen.availWidth||window.innerWidth||1200);
  const availableHeight=Math.max(500,screen.availHeight||window.innerHeight||850);
  const width=Math.min(1120,Math.max(600,availableWidth-100));
  const height=Math.min(830,Math.max(530,availableHeight-90));
  const left=Math.max(screenLeft,Math.round(screenLeft+(availableWidth-width)/2));
  const top=Math.max(screenTop,Math.round(screenTop+(availableHeight-height)/2));
  const features=['popup=yes','resizable=yes','scrollbars=yes','toolbar=no','menubar=no',
   'location=no','status=no','width='+Math.round(width),'height='+Math.round(height),
   'left='+left,'top='+top].join(',');
  const popup=window.open('/aac','siMothershipAACPlusStudio',features);
  if(popup){try{popup.opener=null;popup.focus()}catch(e){};return}
  if(typeof toast==='function')toast('Allow pop-ups for Mothership to open the floating AAC+ Studio.');
 }
 openApp=function(id){
  if(id==='aac-plus'){openAACStudio();return}
  if(id==='randomizer'){
   const popup=window.open('/randomizer','_blank');
   if(popup)popup.opener=null;
   else if(typeof toast==='function')toast('Allow pop-ups to open Randomizer.');
   return;
  }
  return originalOpen.apply(this,arguments);
 };
 // Native artwork matches the other activity cards and 3×3 home shortcuts.
 const originalIcon=appIconMarkup;
 appIconMarkup=function(id){
  const key=String(id||'').toLowerCase();
  const common='viewBox="0 0 64 64" aria-hidden="true" focusable="false"';
  if(key==='randomizer')return '<svg '+common+'><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="32" r="6" fill="currentColor"/><path d="M32 8v18M32 38v18M8 32h18M38 32h18M15 15l12 12M37 37l12 12M49 15L37 27M27 37L15 49" stroke="currentColor" stroke-width="2.4"/><path d="m32 2 7 11H25z" fill="currentColor"/></svg>';
  if(key==='aac-plus')return '<svg '+common+'><rect x="6" y="8" width="38" height="48" rx="7" fill="none" stroke="currentColor" stroke-width="3"/><path d="M6 24h38M6 40h38M25 8v48" stroke="currentColor" stroke-width="2" opacity=".75"/><path d="M49 23c5 4 5 14 0 18M54 17c9 8 9 22 0 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  return originalIcon.apply(this,arguments);
 };
 window.__siV80ClassroomTools=true;
 if(typeof state!=='undefined'&&state.screen==='activities'&&!state.activeApp)renderActivities();
}
function init(){
 installReview19Welcome();installReview27ProjectorFit();
 if(document.body.classList.contains('role-student')||document.body.classList.contains('role-shared'))return;
 if(!$('#teacherControlBar')||!$('#endBtn')||!$('#resetBtn'))return;
 if(!installHeader())return;
 addTheme();tunePanels();installShortcutArtwork();installLibraryArtwork();installApprovedArtwork();
 document.body.classList.add('si-v80-dashboard');
 installOriginalReviewChrome();installAlertStack();installReview18ConsoleArt();installReview20Finish();installReview21Artwork();installReview22Bridge();installReview25InstrumentDeck();installReview26CockpitIllustration();installReview27Art();installReview28ActivityArt();installReview29Finish();installReview32VisibleArtwork();installClassroomTools();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();
