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
 

/* Review 33: the actual eight button faces extracted from the approved concept.
   Use the existing button elements and accessible text, with a full illustrated
   face at desktop size. The old controls remain the compact/forced-color fallback.
   Artwork is loaded before any native content is visually concealed. */
function installReview33ConceptControls(){
 if(!isReview())return;
 const art={"lobby":"data:image/webp;base64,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","activities":"data:image/webp;base64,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","student-controls":"data:image/webp;base64,UklGRsAiAABXRUJQVlA4WAoAAAAQAAAA6QAAjQAAQUxQSFUFAAABoGxte9pI+gVpKEz1MDNfAVPVbnimaHjNTFfRDLvhJqeH1s14BcPMPFNwKnW6Y0n/ObZsJbby/9uIgMRGkiQls6GSIqlFe9FTjbr/EC+lkrpAJTICWxSqi9+EqftbaIArtu1LWq3tj0xNTt3SHBtthh8BPtQFG5ewjHPz/88dTlrJ9ofL7m+peFCDz/6MaExaoEPE0P39/95xBoTK1VeIgbvVZQzf33sniBdK+so4DDJ8f9uioFvBw7myWAXLBNFqYm9Wx1OcCVlQ1lOcCakLymBG1oQAuHJ7UfEmBFyxcamgmBNK3LKM6KnahSBwknIQTzpEjEEoQV28zaWYMQbxJmj6okGMQqT4OG1DwUwsH4guxZspG0IO/uJsLEBrv7tUSrKg4UlMMR6meAS0ICuu/iGLUY23QZMVX8xjXOMJooYUFy9b54O7Ahq2lsS4CqzQPvu2fSk8Sl3GFeridjHGVSDYtu2zu7vreb8X46PBo0mSrJ2anrr/9Gaz2XddW6EARprN5ljzqqnJqanpqbXJ7iRJPuw4jJEOi1yYy9q2obtbqj7okG/8+/+5ufm5DvYDi/3L0JxvYa7QtZV90yFPyxln7Lpta8q6tlpG3iFPnU+MnJV0bbdfCaBiFLqsQ04FM7G0MUahRHmHnA6BBSEi6xx7yiIxdGkurgDQIiI1vr+oKBLttQO5iG4lgCrx9bODuYiqQ06WMIhfeaLuCecd+zxFHG1BCFXrSsDGoqJR1Dc1ld5KgPMUlWL/eE3NeAU3LyOmSChtWlczXqhVX+Kp/pqg9G8zXsNa7GB/sW+b8QpuMakjGOhM50pQ1ecskkxrvztLyKpzKRLNFFuqISrPUc0OroVGLTmSPR0zCbqGHNEe9+elUlaao5wGv2ooQVouunUzynIRrpsRlotx3YysXIzrZkJWlWMgdUQ1RNU52icuVeUY8JjHQPWe42K4zpVC9Zpjg8Z91RCixxwjA9/NClSQ46LAi9CoOEf95VSlOeovp4SsIsfFxKWheslx43kymBJi1Vd+jp/UD6NSBHJinZ/jKPVgMIwuOscTDO6TKoDmPDrkalwPikmkuAU0k3C2fYmQ5ZjLwFZYGwhjbb5g3fcDpYXFYP5nnK/wVGnQsANTtmDwBKhS7GEMaOw4qDK0OEOKe0AzCWfns8JBsFY4CN4Kh8BbYSZh8bsVkkmgsbeB4hJ4UBaRMAe0py4B6eMT7pDiVqELvVfu4HB+FISHezMwF9yToD1MsweL36+QHqY88Fe4DOwV7gac9WHD4KwPyyScbV8Fkkdg6qZAM/kJl04HwSMsfjEgMkyyaGl5lodZxMsZFNzSMfzB3plBwOD/6PhzngUiw9gcOg6dOZoZWHRyiZcLyNIsOvP0IjoWnSDE4PfOsuiEzPAUpiw6AYQc+MFZ/pxlezLy5yzus5kF/pxlgUFn4dvfOcucM7DVJmvOMkhxads63pyhzTZ5c5ZvoLpkHW/OUODNGQysOYOBM2cozFvHmzP0v6hsOUNQMI6Gpa9NArq7IxIYwkl8oyvcxhCsxQPnCwkMBoO41tstj7+Q4i+z/lZ5XQXLSRFn8bNL/B0lugyMSIv4zkAPW79I8fwyWstFjfbjALK3I7O2I6aOBf3ZtSBFr7t5P/w1Az9kTW5TFRzhN7C2jZb2ZIoYtnVdHq7bh6TPvTv4/e2ZrbKN9x/+Ga2h27bzfNBV7gV9wcb8Nom2vQigKz4R9/YDiIZqm6z+7Ihnf0ZjKbY1atme/oL8jzqhNB3vQkLXdVTGxKdIKb0LCVnb0Wiw+v4pOjk51Y2t0tsk92jxmk+1IZU92gAAVlA4IEQdAACQawCdASrqAI4APkkejEQioaEVGs7cKASEsgxPuMAWAAjbCX/nP43dUp/3yX5cfjp8u/IPY18M+3+aftJjl96ec7/k+qjzEP7p0Yf3J9Tf9C/y3/L/vXvXf8r9nfe3/a/UK/tn+q6170UvLm/cr4fv7H/0v219q///5sN3G/5nwt8pfrX2p/cHoadX/9b0U/m/4u/M/3n9yvbz/beMPzN/vfUF/Iv51/dvyf/sv7gc6XaT0CPZj6f/nf8D+6/+Z9P3/U9I/s3/wfcB/lX9P/3Hle+LJQE/on9u/7P+L92r+x/9X+d/Jv3Vfn/+T/73+X+A3+c/2D/j/4b96f9D4RfSNTp5Ovgng9dW5FFDa49Wyc3vd65QBt0xgr0Is4L0KFTXxPpjcLS3suWilHjMvT0Z43Ht9pFYQfWTYzgMPeS/Pm2j5D+D1FEhu+hzoHlfjhRLL6Z/LaTWCmfE9m+Rf7wqO9j8iA9g+pLOTdfH2380aJRnG9/xjCiCVTRhcq7PruPcnvi+v+7v5vbfFMdrN6vpsYLXFjrzSBSGfhN+ldyT4nTFahHNrpOx5STmTW+x2hC0Gequ54mMwYdWEZDuheemgZ02L+yg4PZxm1UAygsH+olQf/2iJM80gSK5iF8KwmxXpwR+7jYQb63YHF+U1c7eMadnoDwCHCdyixZI38fmk4iG7MzrHKit77PxBgrAmWY7BvqG3HLreJEs4V9zYZ5MGez2lyKnhCZZ2auy5Qn3pgYNb6B3jeTomZnNxAWqm+1XpHyTLLsOiB98kJE9YmXtIuSxNiSqI1lpw03UBQWyYaTzQgN749lpQcOqvv//ZUCcUXW1su4bxBpUTGRbdDopI3XKV85zbnnwHc6aILs0IAcX4WavnNzk2BXJduRzBLoe9I93q2lzkwRrkh75p4TU5cbHc2IM8QzjM+IdUMwNFu8Xqv3Q4iCWxzxVrpar+hKtAZmTYLGN+jGXhMzAklCu7IHqVLYO0UhjWJJTa69Z0ZW4AwXLLaJXiE/0I6gd6xlT+i/1DEinf2F8LclpLjvRwIRedaAVpNsTHdLGiq1sTzwhrQsLdT8XqFYcK0TrYEzKaA3bnnsgJY0gE+E6e/PPSu6hCaOT38T8Q8QA78IA6UgmiCZnXxM95ufyIabSIy3WDwRAAAD+hdT/rfxkfX6uufXbHo2ac4H3SDmogArAtK+Ae/9ymXEZYDF/VPfTimAIyZ7qvvrKARae5SDB8/t1GAzm0+49zIKopmTEtEzPEr9/K12eQLilaTZ7yqxZRlz8jKR40EeqHVS2mZLEWQuYZ+LEVtLtuF3qE2ICKuIQZ2vbJe0WcYyAo7x66INOda+SPoQTJu0mxq3MHM5vEBFpVI7zVHpklpMa7QUdWH9YQ33eP95lBl+GFrKvCbQTzwKAXQ+LfW5rlIqg37dmlJ0G7CoGBlyqQf8jITBCv/6lEzS3oXUGG41UFHkDy7DVQC2c6fxlJWx6yn5Zv8eQjkDe2lBJChlQGtmRqweFwBQgXE1v5lBMIgzBSvWLv1bhl0HDzE6phuhX8Bd8g6ZYYGL3bqMQgi5bOfC/jVXgRuLrrX2aXx1sj/TRE7KZ6VZVqbTwi1b/zrsk140Nm0/GL4pUVc6CiESz1NXY+xojNfKKuwLDOA8tflndRLpwhd6aSW8SUTM+bBSlNSv9kUGKDxHUww3r4oW7AABo18IKs7WenP1pbPOzdjLhBFVCv7lW0aFDgSsZlH7UMbFggPgv5vNgjyBxML6EiJIB4n9qWlC/A0lz5pSV7DRWFkqZbNuC1PhYIn1kn+espd1ICpllr7mUktH4t4wj6lEmAiXfKDnkANNI9rufWyN0p7FEmfWlc+mjA9NWrB8fSqBSUWJCwyn9O5Sp1HVdr0ThW03PtD9dhAEhGLh6czfffdxUL0OEIEVTvugb1xkrSm6brwZqjHa6ecIAEJSclIO+dvNIr34RFXLtI2pU1t9PC4wd0EM5dk4/BfCKFmF4ClJ2JUpyLXWDzc3sgyHPV6uXTpCUJH3eQaiy9ANV6O4Ktt/7cbJ6/f17iNetXlKoS2wnhvSVSRhkrn6qrmMhhnsU17lLZgJDHlZX04C89W+k6Murw1O1FS2GvtfIfATSC1N3MQ6GQ5s4EPF/lkGSvG2l0ym8V9GMl6FMvv7qa0a7yDKtDCV3TBkbOil7sANxAYqu2V5L0WN63lB06I3PIB50OP1M2eF+n+pg+k0zvt2mDyy+2Q39GAwYbIhzJQjDTkQV110g6XEhP4vptTrYBLrdEvpBsVGRXhzVU5CUdIL3rS1GzVnNJr+fLCW++RU2ebUdc5i88kceFrhQZLg4m6hY81gkfLtLwaidtmzXgxEmmLN/I/fDTPQdrxL5N01SDF9NobwUtD+ZcazGh1vIQLf+YrTNtyuLOENWVt3NsisvJhWsZ5IgEl3hqIDM7ppA4wmQBIQM0bosJL4KUPLb2OeAqQxKwklSTYmmyDm2I+Av6ZN4usg87Khn7gbH6wbOYgpUcpK1QAdiqFUa28ojYgEb0Raqllt+4ceVwYGy8v6Fb2by0vJU6RzBk+aNIpsSh9a8Cii8yqZ77hc9psh0kWvZzKfqFd4uZgJ5YUVqPSXrjsAhvtjLdTtLW4e9zWIbH/SFW1Ppl54t99Op26M6RGwBP1BBEVS6xLGKyp3NnUesMDbGoco4wh8+QiZxNAfZA627UzCsme87rKdSm2WrTnn1tBQGdFomLXuequOQ01+lUWAtsRlfkujJMzkaY72AxhxqLqoaflrOd26+5PNO9tLMsZtEAjzWQAKUp8v6L1Kpqn6n5ArOQ4mOnUFrObuN1rs7v/5t+6igG1He52TGOm4QEf99aAkrIbOeYpeXJg9t0E6A7aFFLGRtktxhv5hgIkq6saaQUgm2Bs6K4mVVQ8XVVmYrwar9OeOlfKt6XnY5mI6wRbi4FA4EdiyUwECTe/lHo4QMlKmzW4n/2Sg5Gde09d26t+Dv54NVDNljseLXkHgja/Ecg208hNsiuY+mvLgY/qBs9rSgd/nW+w/hvVlxim8FCj1qruG5gi+lbaC5kmgbXRXz9OMR0d/dftzpIRTOMskFeMikp7r/xQaqaxSGvAv1cbQTDXld8vL9zlrpSFrFQczbjRm7Y7uc7uAKVXTnmJeys0ah4X1GZFnBopgfsUE5k7lSd19UYxI7ppxqFg0zWJid5+wXeyPKdqf705yefyNZVJ2g+OXJnxuaJTchsAe1ghXTGCzHdAxJw1uQit1yPActG5Y4S6+NVE8lMi/aZY1Hp2t2lAWZhPqGfWjaq4PxJqOqbCQ3+r6T7+3JmBWEy2FcRvTTbLUlI4QcFemosiGqEouVRz6G8QTwJlgfSWx4HemynP22eyFAxFTeNgq9LBmOgD/PwZBiQ2kw2E6gL66kk/fA6dxCOSrr+KYMZZSSGn/EFZTjQX9ZfV5tb0weho12/yNgJZqD5KzOR0mC4l01WUQSsi1SPNZrbe8iTgu+RLPEhDvt9siENH66KqDFplhxkCpxTlLkqNMNEkYAYZj/lIAM1hJiYuEqxyunqfNd8A5VDn/vEaWU4e7EeKpMuS4z27VGvnwn1eqUO1Wr75D9rz/2SqGXd+4mMd5oupicTU/LfFNt86BtWlG/Ol2UDR8+QHsOmUtzIbjAduSHCf9Rg4E1+C0dHILcinrZrFf5keSXQp1fINyO/7FCNDcvZ1QzkJUlsf3sdTVkA3YQO9Q9xEgBoxj5y5KewLm0XWWrA8I3Bu+3EdRE94TpLFZhvEf/9uY5mynwCluDMRhprJ6h5O8OJCEZw7BKMD3MlWS8Q+q/cHCJvjq6nR/C3WXLb/90Bup747eiKgyWxOa+dGPGD5D+JuIernSjIYTFuBG8X8IbQamim8kV91QGtaCcIuFrM31IPzMRDkuCqsi2QkJndNm1zHCNK80FssnMPAFIDG6+hEJL6iUdejhm+JH/laKYUUfxCeE9/xMcWg9yNKm8fdqb9HQ/CDnr8p2EXcIgncLhvrksYlTsVuR7lNpEtIgARlm1+wJda2LBZf675aC+RdvVodVpkw2PmI+DPzbl9yZv+fMe5tWyGCRaPI0HOq+Kc1lmyiewpKrJs/Fje3YdiaeLi1OGRJ0P3nK/NDAv6AMuB/xbOHyhxMVrssEPLcsOTLjIUjezzOsDsQg1ZFndw/E7DCVCWaDbepVG0tAJ3Q9PfBcDPp/2jQUdQ45dPcJiE9uHZCCjpa6ljPRetvgQARDsQHRi2geqROFqVXA4OLBbrhf6jH0bYqLfQjjeWHkaTYyhe9nkPimmQKpCCwXKIhK0Nk6tyCgdYgDXdN0B+TKBEi6YLnxrHbUNqJ+eqoPsrmcWTuIkvKkkzr4+5mLLdvs4+9FyiPGarQLsiDaXpfLLzppjjxaphUEJo/xQ/y/zLlTd5y3bgCHj/NVgvju7L45Kt6Jx8zemVMgf0gItlZyr2bv/heJY3qlmTnsx6VD2ZG5CPut3ku826jEe/G95VvrvVgVY4dMycx1D4KoM85Q052Gpiw+De5qoBtOOjeng7FAIo0ViaOcZgxx68eyZ60KuOrICmYk7u2n7+gq0HElOxA1IRZCLtc+hqYTeirTKYV2UvT9/u4dIMmJw8ZxYi9Zd4MBPyxS/4TpVU1xJYrVRyNCjsOvBre6X0h6pFsFzhofNp2Hl+GujCv3ofINNvI72+7UKJMmonhfqWYwmkN/i+1ecbTofZv2NRoXTXKRs/wVE5wrdZfv9TtW+gD+mpDkCSsT+rsY5mJutESX7FQQduvkadlOnYsxQPDHhAMECvV96UvnCkGlkXzJnprTZPuz2h5YI4/OFTLbQDBeSaXU6VSyue2+w3EQxr80zOwbUFmteYpEpoYHgzjOO7gcuOWLUgnw8MENhYkScEGoeL5STSU+G311OtamTgjJOdpl3bgo59fQApyH59vAodtqItkwCaUdb97oZ0lA8txL1emNcMLmyOdNdALxnxcTnqXHb8KHEePgb9FiHPTgXf/MEUZs7cT+PkSU1Iqyl7Z65buXSxK+moSQSNY02YX+l4w2TiYsayMbRTfPva+OpiWbBhwzrlJZjhsMYOgErF6kLAuyW55NAb2W8RmXAdD9Swbm9JnJn6TzkqY/traa2VMCMldfF4Fou+DV0PMcan7czNZMU97u1F/eLBxzzFLS8ZtYsO3a2uqX42FIeg+6eJHnEKktSlk/RI+hWm4rZ/2x2WhoM1DGjk1Dm50p5OEsqdQbDXtLWOwk8mXhpOcPwbEs7qTkShQoHMxBe/5eFy/z/UBuNhaaLc0Rm19dlxDJkrK5yhR0L6TDusN5phBYozeX8WDoSBQ+Ob1DdqodKJv+5pe0mTsZ/IzVNdkjVFZycrWzhvkf0DONSySri9oTkAS9vTyi/I2XHDyEjxWfIyec2qOfRxkAe1tHznq4H74dnVY1pEV2HqN4RvU9zgvKLekH0cvL50Lbvan+Ew4Vg2Ls4aNy7kIfxprJt/Om3meeNxgyed/a/RIqY0I1PjFy+88q++WqYP8BrGZjjVUJzEWpGsl4ZR9Dekt//hyPCaVth0o6YxWVMeFDfLF/nAiptnqec8eq/EFJhfl9p+8lCXDmJ2U2X2/HWj9cQmMrbjLorV7T8Nt7AECk1idjtqKyvs6Fipo/Wqa4e0I0KvRn5X1/2xdKvouK63IJBVyQrRq/j1RerSUuD8Ven0cm52lz30hracJ/Fouyrq/murBJUSikDAW2wfkYbrkCfsAtnEH8vornfcPfYmQqLV6sViSQzXuu3NUAhsOnS3f4nwopXkWal74NpxQpln1Pnbe5D6/Z0P/80jr72tbYwC2e+HM+BFWDnVn/5XSTr/18uaz+Qg1S0j0GiqCwQmuLqkrGpVpkgKjKjgVGHebx2jb1Cn5/flCfXjSOxB6352uEo55yzNoC6yaW6atOeRkv/pZUNT8WZi1T1KSfpnseRa1d4BGhSXsZdfEe+mZGmxzmOgBWAJh5rdRKW8yFXqx2/2P+42x95q34qFtKwiWJ/Wuly4oCghWlbgsHuVz4gjU3LEmQi9AXLrjj2AFKLtEa79mkYtbJVk7y+8iLtAjWQWZIqf4WiPPq5lVLr2zud1kthI/+rjKzClMgaWrdQujRqsjyRo0R5o7tSCR5ZZIznT/8iYNzEa8V53O3rCfpFSM0e/psqhpFYGVtzMu5BhxLIXw3yY2Ew8abd+mb/hzp7tD6ywjIyGsMAiT57DAN73YBgxeSvkbseLgxLwTzI8Pkn3JvSZI4m5yyVy971rGH1N8nP3KIyUoSI0IEz4EZMK21JDG3TMojiH+/kKHtjE667BAMwbygV/W5sZi/bs/Siqfq7mS+Mg5Vk88tw2bXgtizCpgQU5NXW6KHb1asxjAhfbyQo6XQc0OtWLDhQXq0uZSea16JQm4G5obYhDPl9v1xqKYMJ23sfxSjlfJtO2jcgd7o86EwrPx71uwJ46uqHpqsWvNhFBwDAfmdaI0na/hxKsJ06ERBafzib0F/sK5/O8d3Ih0fR09tdTHaRaucEHFzrEcam41SbMZ+ST9+3Z0dzYk8mcQlAXskZT08RkQob2gC3rlS7Fcz/BoeyUXo6adMMl1BQQ9gNDt0v7NvgAgvAANPwgOxgb4e0PYUKeqhsNyZDrZw6uGcG5TV2HdhGSABYqnd1pbUCDKv9cjfXxx6bIqthNOjWn+vsCp5vdsshnQ4mayY7a9M7+SxkCEuDIKrhoNOUote+Y0J00g0ZW8MK5+cdWZ59qkQHJajkI3DC1r8MEDG9SO3cZc6ivmSDgCL6Glvsirl/1TXhYDH4hXePDq2HlBkIpx1fA+YPU3C14MC0rHED/L+Zi+y0FfLBI7U6wSWAOhyQpQJbmegGrzBpFWFuP0E2BCiGpyh5t8zWbahTa/Twmv+03lEDgwC2XwOud2eUqKs9buG5kw0fe0PTnJQnNzAjcTkMDuY0REjesfn6c/JREkVZL6ktep64srKnl1GRgPggAfLwlg1QHyEvOREdv18Zlf6NvAJ35FceqanK2uYWTNnvQvQw80JGJCqFyjuN18L4jGt7Ae8MOnYTtJUlJipjz/vTljP2uoLlNeylUfJNIRG0TbeAysn05ngT6QesNJJOv+9XFGfdCADDzSzUDxflFzbdUpDXYREvIxgdfOjHKpy/vlkZ9DMTR7HPR/Iypoxyes+MFwjZTaVIhIvZKLLyqcV1cngvw7YaBoARp9mYzTGnYCdIKUtTSJw9HQKVjebr/r9E/S6gkRzZlqwan48ZK85O3jiYWF/q+bTouzQPopEDA/J0SJ6X5U3oFs27HPMDN2+oxq6a7+qW8NzAhYT/vRl9lfXoq50hYo+JOVxE8OhnWgouuk1Rrl7Mjl/mCV8K4kDDJCvW/1eLjzl0D7ES2WCF0gn4ZtGfrS+ghZzbD0mOXcBS+YZxKWtBVM8iT2w29I8xy9/jVj5X0c1xfZP6KVtF/s17j/1GnnYR1biUFjT3KHazjqx2Bz1vtiX2UwsswFia5Of7DKatg0XEwxAQvW60EfcQmQfiyuYpWY0U0Rf/O4VO8dJVCjvdPePj5v9fOFC2z2mqz4Hh5A928hybfhpGopiU2Ils8cxyYUQSxwd8sWeQQ8W7ogq/s7lNz2iiIH4yu1tI4GwzoyvIuYxtNDgX1V4k/Y/Bhm2ZCpxjA6h34lXNMoA10RLB2Rd82m+YNOlcNY7lBWBXaiQwIPZL7lYWoGhaBAofWZ+xjXx4KfLdG/qQnMz81dg0d+AKoeqhoj39q70V70joP0mpBQ0qh3jC9N8HdKhj2CtLJDsKR9/hW9jXXEVZoaDz+isMpdHhq6c81b0sPd3UPoqwkk07UNBylMQheoSBnO93nlzVXXribDFZyNfxRfSw+qkrGI0DgJs3XE62tG7PjnARJEsK5yqyJO06GwiycSuUIHJ5AxbYwnk5jgBWe6ebZu2SCijXUBwbc1FwRN4FHYOWqojPXA2wiZDcz6aCpdoX2fY/BpzWPfb+1r0i6L/kzk2H/+Kpa9l0OpC1NBrmMHIF69DTFdo0JmIk+WEr/oW1aWDw1Z+TRo22wHAuHSKbrxyb/LJUzOrq3eS8AWGTIOIHm5yqBw7UHr9R73cyQXYUJvhJZ6QP02QO+uGMrmfnyqjHY0rwHXUandAsTZqYt5BA1vZPr8AP/A/CPjAEN6zsI/gxDKUukZju0pJYpUObzL6GFIM+CmqeFuI4xmN4fRdjw4veDM3YYRK2lXX21LrwV91MRTEoSKThR8lwGPdZ+YQmLUjHI2DVCWH6j3Lf1ml5MVR2Mh6xojnHc7U4Pr8a5sAAKsDnIwKOpyhCyoCP/dLwEFF/IxjL8Dtr7tzj97Pp9sD9ffn8NZF86C9tdjHBGr45aItvCR4Pqndvu8zNgPK0aXGNeK1Nm8DPyCvle8qVTJpRqCm7NWQZQTRMq73faa7fDQQ3qEQSbWkvCby7E9wu2L/xXkzr3YPm65e5vqgu3Q3Udmz+UMvsUpX4jJ92JJVRL/vHI7/PR1wTwdezBYVEpCOuCr5MxkfCGMwp6DLK2yjwv4jx5V9AHBhVPPqxkdNz1wdw+/NM3zNi4yJQi6/TMZm+zI0RjzuZjvg7z/gb8uLHFs0KC7yyoREL5PSDNdC+EhlfWyFCgn+GwRW81fE1Hpb0PgqjnjB8De7OQEKJfjzQSia7egegi64TCKfEbX6hln6fEDwpafZ0tlr4crX39k3yau/eogBo2rxj0dj5fzYOTbqEDMG+roMSqeZlPB1L/+F+2uinMpHhhwe3/pghPynbitSD0HGgmGdPf0J4ff9mMtYis0Uw3hed+iD1/HifkM+f/dtdqbS4qcCbVmEEpFENo9J1Yu2keJdA48XccxyY38aeUvkfYA9kkbOMi86qfgwNl3cqDrKwv/ajVkYiGesM8ISrXOPn9EDctXim7R5YMvg1qxRJ35aUUAo+CDuEEt7rvOYsjiUbFab+Z4uROFWlGr2U9/BK4Ud4x8LEHAlJ3mN8hHSivvY4C4UTTvE0UeJhplxs8xtNE+Vhb0ShnLIxvmgoQXQMrQ3D1ZALVeic7cfAlpJLhltLVZI4goHGzMyjl6Q92UuzM8VCuHwn+yD81ePixHKzeI/PfQMdZlxUNnOgKlcZUMzMdrENDGIJftC7Hj+eHJSsRWCclOoHo6aGmp/4ElrvP2Ya4Dd4deVktvrClbTP4FgQUEYPkyFnKZ4Hd+L488+neYUXsM5JWHBFGMcfP+VUJFgNMC07WSAmUggINQsBxdiTerGjOnGzBrrI6rwh9n254SrxCSPvqN1uQ6RxZepkxwtpEyygfqSID8OMQHZ/L82Mr564ilFVBFGKcMkGSDE/JgCllXeVYq0bPEnHHSFlq6WDDOUBHGmnwT8/RnDAhvg0+7qP9VTHn/mdAc9fk4WJjy2LwY92BN6Q5bWVwhsJooFm9uOdxKI+jbk9ZUEJk1mWT8SEwLipFtU7UM2fApv/oM0Ezo33X7dMf5fX1ubNlU4TpYphKAXDlerAMTNrRLR08zrICnUfr3iE14zeginiULFG64lXvQQYcKSWt1QYLm0Kw/Z3/Y9/3vXRWRX7EqmyCcBPz7f58d1na0wAKGfIEOhnU+2pLFj2ij4kKO8DXx9G/5GVDft3BAiIffXzjxL4cBqujgJ7M8f9LHOK1xEIyvoE2tTh5ZCZ0DmgRumZnMntnRuKPxpo8uWNMLOqYTvKAMvdZEF/kXi6R2Opq3VAaQcPBbX3F1Aw4yR0nYrEVMLHn2JrdRygSBnOcfvrj1/wv2N72G96ZTUNlZ7/lj/0AHDP3/47qZT9ggcqvt4u3PHDJ2d+LwEBRBXvfZwY8EfjDE0or4M6+qiiuDkejwiGyhZzxSHa23bmG0EYRlz4At4h9DioapS0xfjadvD+OxM4r+pvnnRrQeB1OP8DRifWs8YorCAYx5Ok/TNjzQhKnVMLocrxjaicPrQIzXBLBS0m91fmxyEMX41/UwRJGAAA","quick-poll":"data:image/webp;base64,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","end-session":"data:image/webp;base64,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","reset-session":"data:image/webp;base64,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","launch-screen":"data:image/webp;base64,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","connect-tablet":"data:image/webp;base64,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"};
 const selectors={
  lobby:'#teacherControlBar [data-control="lobby"]',
  activities:'#teacherControlBar [data-control="activities"]',
  'student-controls':'#reviewStudentControls',
  'quick-poll':'#siQuickPollHomeBtn',
  'end-session':'#endBtn',
  'reset-session':'#resetBtn',
  'launch-screen':'#launchSecondScreenBtn',
  'connect-tablet':'#tabletSecondScreenBtn'
 };
 const body='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared)';
 // These deliberately specific selectors supersede older ID-based skins.
 // Keep the native button and its accessible name; only its visual face changes.
 const nav=body+' #teacher #teacherControlBar#teacherControlBar#teacherControlBar#teacherControlBar .single-mission-controls button.si-r33-ready';
 const safety=body+' .topbar.si-v80-topbar .top-actions :is(#endBtn#endBtn#endBtn#endBtn#endBtn,#resetBtn).si-r33-ready';
 const display=body+' #teacher .screen-dock :is(#launchSecondScreenBtn#launchSecondScreenBtn#launchSecondScreenBtn#launchSecondScreenBtn,#tabletSecondScreenBtn).si-r33-ready';
 const face=':is('+[nav,safety,display].join(',')+')';
 const style=document.createElement('style');style.id='mission-review-34-concept-controls';
 style.textContent=`
 ${body} #teacher .mission-grid.si-bridge-rebuild #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 34"!important}
 ${body} img.si-r33-face{display:none!important}
 @media(min-width:1220px) and (forced-colors:none){
  ${face}{
   position:relative!important;isolation:isolate!important;box-sizing:border-box!important;
   display:grid!important;place-items:center!important;
   background:transparent!important;background-image:none!important;border:0!important;border-image:none!important;
   border-radius:0!important;box-shadow:none!important;clip-path:none!important;overflow:visible!important;
   color:transparent!important;text-shadow:none!important;filter:none!important;
   padding:0!important;gap:0!important;transform:none!important;cursor:pointer;
  }
  ${face}::before,${face}::after{content:none!important;display:none!important}
  ${face}>:not(.si-r33-face){display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}
  ${face} img.si-r33-face{
   display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
   max-width:none!important;max-height:none!important;object-fit:contain!important;object-position:center!important;
   border:0!important;box-shadow:none!important;background:none!important;clip-path:none!important;opacity:1!important;visibility:visible!important;
   z-index:5!important;pointer-events:none!important;filter:drop-shadow(0 3px 4px #0008)!important;
   transition:filter .14s ease,transform .14s ease;
  }
  ${nav}{flex:0 1 clamp(120px,11vw,174px)!important;width:clamp(120px,11vw,174px)!important;height:72px!important;min-height:72px!important;max-height:72px!important;min-width:0!important;max-width:174px!important}
  ${safety}{flex:0 0 auto!important;width:clamp(102px,8vw,132px)!important;height:52px!important;min-height:52px!important;max-height:52px!important;min-width:0!important}
  ${display}{width:100%!important;max-width:100%!important;min-width:0!important;height:44px!important;min-height:44px!important;max-height:44px!important;font-size:0!important}
  ${face}:is(.active,[aria-expanded="true"],[aria-pressed="true"]) img.si-r33-face{filter:brightness(1.12) drop-shadow(0 0 6px #70e7ffb0)!important}
  ${face}:hover img.si-r33-face{filter:brightness(1.12) drop-shadow(0 2px 5px #69d8ef65)!important}
  ${face}:active img.si-r33-face{transform:scale(.97)}
  ${face}:focus-visible{outline:2px solid #d1f8ff!important;outline-offset:3px!important}
  ${face}:disabled img.si-r33-face{opacity:.45!important;filter:grayscale(.65)!important}
  @media(prefers-reduced-motion:reduce){${face} img.si-r33-face{transition:none!important}}
 }
 `;
 document.body.appendChild(style);
 // Student Controls is inserted by a separate initialization path. Reconcile
 // all eight live controls after DOM changes, including a replaced trigger.
 const pending=new WeakSet();
 function paint(){
  for(const [key,selector] of Object.entries(selectors)){
   const button=$(selector);if(!button||pending.has(button))continue;
   const existing=button.querySelector('img.si-r33-face');
   if(existing&&existing.complete&&existing.naturalWidth>0){button.classList.add('si-r33-ready');continue}
   button.classList.remove('si-r33-ready');
   pending.add(button);
   const img=new Image();img.className='si-r33-face';img.alt='';img.setAttribute('aria-hidden','true');img.decoding='async';
   img.onload=()=>{
    pending.delete(button);
    if(!button.isConnected)return;
    const label=(button.querySelector('b')?.textContent||button.textContent||'').trim().replace(/^[↗▦]\s*/, '');
    if(!button.hasAttribute('aria-label')&&label)button.setAttribute('aria-label',label);
    button.querySelectorAll('img.si-r33-face').forEach(old=>old.remove());
    button.appendChild(img);button.dataset.siR33Art=key;button.classList.add('si-r33-ready');
   };
   img.onerror=()=>pending.delete(button);
   img.src=art[key];
  }
 }
 let frame=0;
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})};
 const observer=new MutationObserver(schedule);
 for(const root of [$('#teacherControlBar'),$('.topbar'),$('.screen-dock')].filter(Boolean))observer.observe(root,{childList:true,subtree:true});
 paint();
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

/* Review 35: keep the alert rail compact and surface raised hands in the
   existing Buzz Queue without merging their underlying classroom state. */
function installReview36HandNotifications(){
 if(!isReview())return;
 const teacher=$('#teacher'),summary=$('#attentionSummary');
 if(!teacher||!summary||document.getElementById('siR36HandNotifications'))return;
 const scope='body.mission-review-console.si-v80-dashboard:not(.role-student):not(.role-shared) #teacher';
 const style=document.createElement('style');style.id='mission-review-36-notifications';
 style.textContent=`
 ${scope} .mission-grid.si-bridge-rebuild #teacherControlBar .mission-context-title::after{content:"ARTWORK REVIEW 36"!important}
 ${scope} #attentionSummary#attentionSummary#attentionSummary[hidden]{display:none!important}
 ${scope} #attentionSummary#attentionSummary#attentionSummary.review-open:not([hidden]){
  position:fixed!important;inset:var(--si-review-menu-top,110px) 16px auto auto!important;
  width:min(400px,calc(100vw - 32px))!important;max-height:calc(100dvh - var(--si-review-menu-top,110px) - 16px)!important;
  overflow:auto!important;z-index:10060!important;box-sizing:border-box!important;
 }
 ${scope} #attentionSummary .attention-summary-chips{display:grid!important;grid-template-columns:1fr!important;gap:6px!important}
 ${scope} #attentionSummary .attention-summary-chips .attention-chip{display:flex!important;justify-content:space-between!important;align-items:center!important;font-size:13px!important;padding:6px 10px!important}
 ${scope} #siR36HandNotifications[hidden]{display:none!important}
 ${scope} #siR36HandNotifications{
  position:fixed!important;right:var(--si-r36-right,20px)!important;bottom:var(--si-r36-bottom,135px)!important;
  width:min(290px,calc(100vw - 32px))!important;max-height:35dvh!important;overflow:auto!important;
  z-index:10055!important;display:grid!important;gap:7px!important;padding:0!important;
  background:none!important;pointer-events:none;
 }
 ${scope} #siR36HandNotifications .si-r36-notification{
  display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:10px;
  background:linear-gradient(145deg,#192f3b,#0b1b28);color:#fff;
  border:1px solid #e7bd73;border-left:4px solid #f4c56d;border-radius:9px;
  padding:12px;box-shadow:0 5px 18px #0009;pointer-events:auto;
 }
 ${scope} .si-r36-notification .si-r36-hand-icon{font-size:25px;line-height:1}
 ${scope} .si-r36-notification .si-r36-message{display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
 ${scope} .si-r36-notification .si-r36-message small{color:#f6d79c;font-size:11px;font-weight:800;letter-spacing:.06em}
 ${scope} .si-r36-notification .si-r36-message b{font-size:14px;line-height:1.3}
 ${scope} .si-r36-notification button{border:1px solid #91b4bd;border-radius:6px;background:#173847;color:#fff;min-width:36px;min-height:36px;font-size:20px;cursor:pointer}
 ${scope} .si-r36-notification button:focus-visible{outline:2px solid #fff;outline-offset:2px}
 @media(max-width:1219px){${scope} #siR36HandNotifications{right:12px!important;bottom:12px!important}}
 `;
 document.body.appendChild(style);
 const region=document.createElement('section');region.id='siR36HandNotifications';region.hidden=true;region.setAttribute('aria-label','Raised hand notifications');region.setAttribute('aria-live','polite');region.setAttribute('aria-atomic','false');teacher.appendChild(region);
 // The shell creates alert triggers separately. Do not abort notification
 // installation if the trigger is not present at this instant.
 let summaryTrigger=null,summaryObserver=null;
 const syncSummary=()=>{
  const open=!!summaryTrigger&&summaryTrigger.getAttribute('aria-expanded')==='true'&&summary.classList.contains('review-open');
  if(summary.hidden===open)summary.hidden=!open;
  const display=open?'block':'none';
  if(summary.style.getPropertyValue('display')!==display||summary.style.getPropertyPriority('display')!=='important')summary.style.setProperty('display',display,'important');
 };
 const bindSummary=()=>{
  const trigger=teacher.querySelector('.review-alert-trigger[aria-controls="attentionSummary"]');
  if(trigger!==summaryTrigger){summaryObserver?.disconnect();summaryTrigger=trigger;if(trigger){summaryObserver=new MutationObserver(syncSummary);summaryObserver.observe(trigger,{attributes:true,attributeFilter:['aria-expanded']})}}
  syncSummary();
 };
 new MutationObserver(syncSummary).observe(summary,{attributes:true,attributeFilter:['class','style','hidden']});
 for(const [id,label] of [['attentionHelpChip','Help requests'],['attentionBuzzChip','Buzz queue'],['attentionPhotoChip','Photos']]){
  const chip=document.getElementById(id);if(!chip)continue;
  for(const node of [...chip.childNodes])if(node.nodeType===3)node.remove();
  chip.prepend(document.createTextNode(label+' '));
 }
 const cards=new Map();
 const syncHands=()=>{
  if(typeof state==='undefined')return;
  const connected=new Set((state.students||[]).filter(s=>!s.offline).map(s=>s.n));
  const active=new Set((state.alerts||[]).filter(a=>a.type==='hand'&&connected.has(a.name)&&!state.ended).map(a=>a.name));
  for(const [name,card] of cards){if(!active.has(name)){card.remove();cards.delete(name)}}
  for(const name of active){
   if(cards.has(name))continue;
   const card=document.createElement('div');card.className='si-r36-notification';
   const icon=document.createElement('span');icon.className='si-r36-hand-icon';icon.textContent='✋';icon.setAttribute('aria-hidden','true');
   const message=document.createElement('span');message.className='si-r36-message';
   const title=document.createElement('small');title.textContent='HAND RAISED';const student=document.createElement('b');student.textContent=name;message.append(title,student);
   const ack=document.createElement('button');ack.type='button';ack.textContent='✓';ack.title='Acknowledge';ack.setAttribute('aria-label','Acknowledge raised hand from '+name);
   ack.onclick=()=>{state.alerts=(state.alerts||[]).filter(a=>!(a.type==='hand'&&a.name===name));if(typeof render==='function')render();syncHands()};
   card.append(icon,message,ack);cards.set(name,card);region.appendChild(card);
  }
  region.hidden=!cards.size;
 };
 const position=()=>{
  const rail=$('#siV85AlertStack'),dock=$('#appShortcutsPanel');
  if(rail){const r=rail.getBoundingClientRect();region.style.setProperty('--si-r36-right',Math.max(12,innerWidth-r.right)+'px')}
  if(dock){const r=dock.getBoundingClientRect();region.style.setProperty('--si-r36-bottom',Math.max(12,innerHeight-r.top+10)+'px')}
 };
 let queued=false;
 const sync=()=>{queued=false;bindSummary();syncHands();position()};
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(sync)}};
 // Observe the real roster redraw on incoming student state, independently
 // of any legacy renderRight overrides. The notification itself never opens
 // an alert drawer or writes to the actual buzz queue.
 const roster=$('#avatarLine'),rosterAlert=$('#rosterAlert'),stack=$('#siV85AlertStack');
 const observer=new MutationObserver(schedule);
 for(const root of [roster,rosterAlert,stack||$('.right-rail')].filter(Boolean))observer.observe(root,{childList:true,subtree:true,characterData:true});
 if(typeof renderRight==='function'){
  const original=renderRight;
  renderRight=function(){const result=original.apply(this,arguments);schedule();return result};
 }
 const resize=new ResizeObserver(schedule);for(const root of [stack,$('#appShortcutsPanel')].filter(Boolean))resize.observe(root);
 window.addEventListener('resize',schedule,{passive:true});
 sync();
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
 installOriginalReviewChrome();installAlertStack();installReview18ConsoleArt();installReview20Finish();installReview21Artwork();installReview22Bridge();installReview25InstrumentDeck();installReview26CockpitIllustration();installReview27Art();installReview28ActivityArt();installReview29Finish();installReview32VisibleArtwork();installReview33ConceptControls();installReview36HandNotifications();installClassroomTools();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();
