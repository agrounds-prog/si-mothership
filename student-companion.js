/* SI Mothership · student browser companion.
   A deliberate user click opens a small separate Chrome/Edge window beside Zoom.
   No student state is changed and nothing is stored to the classroom server. */
(function(){
 "use strict";
 if(new URLSearchParams(location.search).get("role")!=="student")return;
 const DEVICE_WIDTH=440, DEVICE_HEIGHT=780;
 const POPOUT_NAME="si_mothership_student_sidecar";
 const params=new URLSearchParams(location.search);
 // Only a browser-created named window is a real sidecar. A pasted link
 // containing compact=1 must not disable the launcher in an ordinary tab.
 const isPopout=window.name===POPOUT_NAME;
 function desktopWindow(){
   // Touch-enabled Windows PCs may report pointer:coarse although Chrome
   // is running as a desktop browser. Do not treat them as phones.
   const agent=navigator.userAgent||"";
   // A laptop snapped beside Zoom can be only 550–750 CSS pixels wide.
   // Detect the desktop browser, not just the current tab's dimensions.
   // Already-compact windows need no additional popup.
   if(/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(agent))return false;
   // iPadOS may identify itself as a Mac desktop.
   if(navigator.platform==="MacIntel" && navigator.maxTouchPoints>1)return false;
   // Chrome snapped beside Zoom may be 400–530px wide, even on touch laptops.
   const displayWidth=screen.availWidth||screen.width||innerWidth;
   return innerWidth>=540 || (innerWidth>=360 && displayWidth>=850);
 }
 let deviceLaunched=false;
 let activeWindow=null;
 let inTabMode=false;
 let launchScreen=null;
 function toggleLaunchScreen(visible){
   if(!launchScreen)return;
   launchScreen.hidden=!visible;
   document.body.classList.toggle("si-student-launch-active",visible);
   const student=document.querySelector("#student");
   if(student){
     student.inert=visible;
     if(visible)student.setAttribute("aria-hidden","true");
     else student.removeAttribute("aria-hidden");
   }
 }
 function blockedNotice(){
   const device=document.querySelector("body.role-student #student .device");
   if(!device||document.querySelector("#siStudentPopupBlocked"))return;
   const notice=document.createElement("div");
   notice.id="siStudentPopupBlocked";
   notice.setAttribute("role","alert");
   notice.innerHTML='<span><b>Chrome prevented the compact window from opening.</b> '
     +'Allow pop-ups for this site in Chrome, then click Open Student Window again. '
     +'You can still join the class in this tab.</span>'
     +'<button type="button" aria-label="Dismiss popup warning">✕</button>';
   notice.querySelector("button").addEventListener("click",()=>notice.remove());
   if(launchScreen && !launchScreen.hidden)launchScreen.querySelector(".si-student-launch-card")?.appendChild(notice);
   else device.querySelector(".device-head")?.insertAdjacentElement("afterend",notice);
   const launch=document.querySelector("#siStudentOpenCompact");
   if(launch){
     launch.textContent="RETRY OPENING STUDENT WINDOW";
     launch.setAttribute("aria-describedby","siStudentPopupBlocked");
   }
 }
 function endHandoff(){
   deviceLaunched=false;
   activeWindow=null;
   document.body.classList.remove("si-student-window-handed-off");
   if(desktopWindow()&&!inTabMode)document.body.classList.add("si-student-compact-pending");
   document.querySelector("#siStudentWindowHandoff")?.remove();
   toggleLaunchScreen(!inTabMode&&desktopWindow());
 }
 function showHandoff(popup){
   activeWindow=popup;
   if(document.querySelector("#siStudentWindowHandoff"))return;
   const handoff=document.createElement("div");
   handoff.id="siStudentWindowHandoff";
   handoff.setAttribute("role","status");
   handoff.setAttribute("aria-live","polite");
   handoff.innerHTML='<div class="si-student-handoff-card">'
     +'<span class="si-handoff-symbol" aria-hidden="true">↗</span>'
     +'<span class="si-handoff-eyebrow">STUDENT DEVICE CONNECTED</span>'
     +'<h1>Continue in your classroom device</h1>'
     +'<p>SI Mothership opened in a compact browser window beside Zoom.</p>'
     +'<small>This is the extra browser tab. You can close it and continue in your device window.</small>'
     +'</div>';
   handoff.addEventListener("click",()=>{
     if(activeWindow?.closed){endHandoff();return}
     try{activeWindow?.focus()}catch(e){}
   });
   document.body.appendChild(handoff);
   document.body.classList.add("si-student-window-handed-off");
   document.body.classList.remove("si-student-compact-pending");
   toggleLaunchScreen(false);
   // Some browsers keep the original tab backgrounded and never emit its
   // focus event when the popup closes. Restore the original login promptly
   // regardless, so students are never stranded on the handoff screen.
   const closedCheck=setInterval(()=>{
     if(!deviceLaunched || !activeWindow || activeWindow.closed){
       clearInterval(closedCheck);
       if(deviceLaunched)endHandoff();
     }
   },500);
 }
 window.addEventListener("focus",()=>{
   if(deviceLaunched && activeWindow?.closed)endHandoff();
 });
 function openDeviceWindow(options={}){
   if(deviceLaunched || isPopout || inTabMode || !desktopWindow())return null;
   const {code,avatarKey}=options;
   // Only invoke this from a real user click: browsers prohibit resizing an existing tab.
   const url=new URL(location.href);
   url.searchParams.set("compact","1");
   if(code)url.searchParams.set("code",code);
   if(typeof STUDENT_SESSION_ID!=="undefined" && STUDENT_SESSION_ID)
      url.searchParams.set("sid",STUDENT_SESSION_ID);
   if(avatarKey)url.searchParams.set("pickAvatar",avatarKey);
   else url.searchParams.delete("pickAvatar");
   const maxWidth=screen.availWidth||DEVICE_WIDTH;
   const maxHeight=screen.availHeight||DEVICE_HEIGHT;
   const desiredWidth=Math.min(DEVICE_WIDTH,maxWidth);
   // Outer browser-window dimensions, including Chrome's title/address bar.
   // The page itself fills the available interior without a phone-frame margin.
   const desiredHeight=Math.min(DEVICE_HEIGHT,Math.max(480,maxHeight-16));
   // Prefer the right side of the available desktop so Zoom remains visible.
   // This is a fixed-size device, not a window students need to resize.
   const left=(screen.availLeft||0)+Math.max(0,maxWidth-desiredWidth-24);
   const top=(screen.availTop||0)+Math.max(0,Math.min(32,maxHeight-desiredHeight));
   const features="popup=yes,width="+desiredWidth+",height="+desiredHeight
     +",left="+left+",top="+top+",resizable=no,scrollbars=no,toolbar=no,location=no,status=no,menubar=no";
   let popup=null;
   try{popup=window.open(url.toString(),POPOUT_NAME,features)}catch(e){
     // School-managed browsers can throw rather than returning null.
     // Never swallow the original avatar/join action in that case.
   }
   if(popup){
     deviceLaunched=true;
     // A blocked attempt may have left a stale warning in the original tab.
     document.querySelector("#siStudentPopupBlocked")?.remove();
     const launch=document.querySelector("#siStudentOpenCompact");
     if(launch){launch.textContent="OPEN COMPACT STUDENT WINDOW";launch.removeAttribute("aria-describedby")}
     showHandoff(popup);
     try{popup.focus()}catch(e){}
     return popup;
   }
   // If a browser disallows this user-initiated popup, keep the normal
   // classroom join fully functional instead of showing an extra option.
   blockedNotice();
   document.body.classList.add("si-student-compact-pending");
   return null;
 }
 // Chrome counts its title/address bar in outerHeight. Size the *entire*
 // separate browser window to 440 × 780, rather than making its viewport
 // 440 × 780 and leaving an 865-pixel-tall browser around it.
 function fitPopupViewport(){
   if(window.name!==POPOUT_NAME || typeof window.resizeTo!=="function")return;
   requestAnimationFrame(()=>{
     const workW=screen.availWidth||DEVICE_WIDTH;
     const workH=screen.availHeight||DEVICE_HEIGHT;
     const w=Math.max(320,Math.min(DEVICE_WIDTH,workW-8));
     const h=Math.max(480,Math.min(DEVICE_HEIGHT,workH-16));
     if(Math.abs(outerWidth-w)>5||Math.abs(outerHeight-h)>5){
       try{resizeTo(Math.round(w),Math.round(h))}catch(e){}
     }
   });
 }
 // When a classroom QR link already contains the session code, the first
 // avatar tap opens the sized window and selects that same avatar there.
 // This uses the existing join controls, not a second pop-out choice.
 function selectAvatarInDevice(){
   const requested=params.get("pickAvatar");
   if(!isPopout||!requested)return;
   let observer=null,timer=null,done=false,attempts=0;
   const finish=()=>{
     done=true;
     if(observer)observer.disconnect();
     if(timer)clearInterval(timer);
     const u=new URL(location.href);
     u.searchParams.delete("pickAvatar");
     history.replaceState(null,"",u.pathname+u.search);
   };
   const choose=()=>{
     if(done)return true;
     if(typeof studentNeedsJoin==="function" && !studentNeedsJoin()){
       finish();return true;
     }
     if(typeof networkHydrated==="undefined" || !networkHydrated)return false;
     // A newly opened companion can hydrate after its initial render.
     // Align the first join stage before applying the original avatar click.
     if(typeof joinStep!=="undefined" && joinStep==="code"
       && typeof joinCodeDraft!=="undefined" && joinCodeDraft===STUDENT_JOIN_CODE){
       joinStep="avatar";
       if(typeof renderPublic==="function")renderPublic();
     }
     const avatar=[...document.querySelectorAll("#studentContent [data-join-avatar]")]
       .find(btn=>btn.dataset.joinAvatar===requested);
     if(!avatar)return false;
     finish(); // Prevent a second click during the synchronous render.
     avatar.click();
     return true;
   };
   if(choose())return;
   const content=document.querySelector("#studentContent");
   if(!content)return;
   observer=new MutationObserver(choose);
   observer.observe(content,{childList:true,subtree:true});
   // Network hydration may finish without mutating #studentContent at
   // exactly the same instant, so keep a bounded retry in addition.
   timer=setInterval(()=>{
     if(++attempts>120)finish();
     else choose();
   },100);
 }
 function install(){
  const head=document.querySelector("body.role-student #student .device-head");
  if(!head||head.querySelector(".si-student-header-tools"))return;
  const status=head.querySelector("#studentConnectionLabel");
  if(!status)return;
  const tools=document.createElement("span");
  tools.className="si-student-header-tools";
  head.appendChild(tools);
  tools.appendChild(status);
  if(isPopout){
    document.body.classList.add("si-student-is-popout");
    fitPopupViewport();
    selectAvatarInDevice();
    return;
  }
  // Chrome cannot crop a tab opened from a link. The first desktop screen
  // therefore provides ONE direct, trusted browser-activation click like the
  // SI Scientific Calculator. Small/mobile screens retain normal joining.
  if(desktopWindow()){
    document.body.classList.add("si-student-compact-pending");
    launchScreen=document.createElement("main");
    launchScreen.id="siStudentLaunchScreen";
    launchScreen.setAttribute("aria-labelledby","siStudentLaunchTitle");
    launchScreen.innerHTML='<div class="si-student-launch-card">'
      +'<span class="si-student-launch-mark" aria-hidden="true">✦</span>'
      +'<div class="si-student-launch-kicker">SI MOTHERSHIP · ZOOM COMPANION</div>'
      +'<h1 id="siStudentLaunchTitle">Your student device is ready</h1>'
      +'<p>Open your classroom controller in a compact window beside Zoom.</p>'
      +'<button type="button" id="siStudentOpenCompact">OPEN STUDENT DEVICE <span aria-hidden="true">↗</span></button>'
      +'<small>No installation or window resizing needed.</small>'
      +'<button type="button" id="siStudentLaunchContinue">Use this tab instead</button>'
      +'</div>';
    document.body.appendChild(launchScreen);
    const launcher=launchScreen.querySelector("#siStudentOpenCompact");
    launcher.addEventListener("click",event=>{
      if(!event.isTrusted)return;
      const popup=openDeviceWindow(popupOptions(event.target,false));
      if(popup){event.preventDefault();event.stopPropagation()}
    });
    launchScreen.querySelector("#siStudentLaunchContinue").addEventListener("click",()=>{
      inTabMode=true;
      document.body.classList.remove("si-student-compact-pending");
      document.querySelector("#siStudentPopupBlocked")?.remove();
      toggleLaunchScreen(false);
    });
    toggleLaunchScreen(true);
  }
  // A regular URL loaded into an existing Chrome tab cannot resize that tab.
  // Start the fixed-size companion on the FIRST trusted page interaction rather
  // than waiting for avatar search or a specific button. This also handles
  // students who arrive from a QR, LMS, Zoom chat, email, or pasted class link.
  // Keep this handler on the original student tab only; the compact popup is
  // allowed to perform every native avatar, join, and gameplay interaction.
  function validCode(){
    const supplied=String(document.querySelector("#joinCodeInput")?.value||"").trim().toUpperCase();
    return typeof STUDENT_JOIN_CODE!=="undefined" && supplied===STUDENT_JOIN_CODE;
  }
  function popupOptions(target,keyboard){
    const avatar=target?.closest?.("#studentContent [data-join-avatar]");
    const search=target?.closest?.("#studentContent .si-avatar-search input");
    let avatarKey=avatar?.dataset.joinAvatar||"";
    if(keyboard && search){
      const first=[...document.querySelectorAll("#studentContent [data-join-avatar]")]
        .find(el=>!el.hidden && !el.disabled);
      if(first)avatarKey=first.dataset.joinAvatar;
    }
    // Preserve the QR/session code, or a valid code already entered by the
    // student, so the popup never restarts an already-completed join stage.
    // Use the link's supplied class code on the launch screen, even if
    // the classroom network has not finished hydrating.
    const code=validCode() || (
      typeof joinStep!=="undefined" && joinStep!=="code"
      && typeof STUDENT_JOIN_CODE!=="undefined"
    ) ? STUDENT_JOIN_CODE : (params.get("code")||"");
    return {code,avatarKey};
  }
  function redirectFirstGesture(event,keyboard=false){
    if(deviceLaunched || isPopout || inTabMode || !desktopWindow() || !event.isTrusted)return;
    // With the launch screen active, background clicks do nothing. Only
    // its primary button is allowed to create a new Chrome window.
    if(launchScreen && !launchScreen.hidden)return;
    // Do not intercept browser shortcuts, tab navigation, or a student's first
    // typed character. Enter/Space are activation keys; a click works anywhere
    // on the classroom page including blank space outside the controller.
    if(keyboard){
      if(event.altKey||event.ctrlKey||event.metaKey || !["Enter"," "].includes(event.key))return;
      // Space remains text input. Enter is an established quick-start
      // shortcut in Avatar Search (select first match) and valid Join Code.
      // All other editable fields retain ordinary keyboard behavior.
      const el=event.target;
      if(el?.isContentEditable)return;
      if(el?.closest?.("input,textarea,select,[contenteditable]")){
        const avatarEnter=event.key==="Enter" &&
          el.matches?.("#studentContent .si-avatar-search input");
        const codeEnter=event.key==="Enter" &&
          el.matches?.("#joinCodeInput") && validCode();
        if(!avatarEnter && !codeEnter)return;
      }
    }
    // The launch button has its own direct, trusted click handler.
    if(event.target?.closest?.("#siStudentPopupBlocked, #siStudentOpenCompact"))return;
    const popup=openDeviceWindow(popupOptions(event.target,keyboard));
    if(!popup)return; // Popup denied: preserve the original native action.
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  document.addEventListener("click",event=>redirectFirstGesture(event),true);
  document.addEventListener("keydown",event=>redirectFirstGesture(event,true),true);
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
 else install();
})();


/* Zoom companion v2: enhance the EXISTING avatar choices (no replacement
   of the join workflow, click handlers, student identity or roster data). */
(function(){
  "use strict";
  if(new URLSearchParams(location.search).get("role")!=="student")return;
  const view={query:"",page:0,joinStage:null};
  let activeGrid=null;
  function pageSize(){
    // Phone-width classrooms have room for three rows of three avatars.
    // Short viewports scroll within the device instead of hiding row three.
    // Very narrow screens use the existing two-column fallback (three rows).
    return document.querySelector(".join-avatar-grid[data-review-unified-library]")?Math.max(1,document.querySelectorAll(".join-avatar-grid [data-join-avatar]").length):window.innerWidth<360?6:9;
  }
  function paint(){
    if(!activeGrid||!activeGrid.isConnected)return;
    const nav=activeGrid.previousElementSibling?.classList.contains("si-avatar-no-match")
      ?activeGrid.previousElementSibling.previousElementSibling
      :activeGrid.previousElementSibling;
    if(!nav?.classList.contains("si-avatar-navigator"))return;
    const all=Array.from(activeGrid.querySelectorAll("[data-join-avatar]"));
    const q=view.query.trim().toLocaleLowerCase();
    const matches=all.filter(el=>!q||(el.textContent+" "+(el.dataset.joinAvatar||"")).toLocaleLowerCase().includes(q));
    const size=pageSize();
    const pages=Math.max(1,Math.ceil(matches.length/size));
    view.page=Math.min(Math.max(0,view.page),pages-1);
    const start=view.page*size;
    const visible=new Set(matches.slice(start,start+size));
    for(const tile of all)tile.hidden=!visible.has(tile);
    const count=nav.querySelector(".si-avatar-page-count");
    if(count){
      count.textContent=matches.length?(view.page+1)+" / "+pages:"0 / 0";
      count.title=matches.length?"Showing "+(start+1)+"–"+Math.min(start+size,matches.length)+" of "+matches.length+" avatars":"No matching avatars";
    }
    nav.querySelector("[data-si-avatar-prev]").disabled=view.page===0||!matches.length;
    nav.querySelector("[data-si-avatar-next]").disabled=view.page>=pages-1||!matches.length;
    const empty=nav.nextElementSibling;
    if(empty?.classList.contains("si-avatar-no-match"))empty.hidden=matches.length!==0;
  }
  function mount(){
    const grid=document.querySelector("body.role-student #studentContent .join-avatar-grid");
    if(!grid){activeGrid=null;return;}
    if(grid===activeGrid&&grid.dataset.siAvatarEnhanced==="1")return;
    activeGrid=grid;
    if(grid.hasAttribute("data-review-unified-library")){
      // Portrait-only directory: no name search or paging. Keep keyboard navigation.
      grid.dataset.siAvatarEnhanced="1";
      grid.addEventListener("keydown",event=>{
        if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        const current=event.target.closest?.("[data-join-avatar]");
        const options=[...grid.querySelectorAll("[data-join-avatar]:not([disabled])")];
        const i=options.indexOf(current);if(i<0)return;
        const columns=getComputedStyle(grid).gridTemplateColumns.split(" ").length||1;
        const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns,PageUp:-columns*3,PageDown:columns*3};
        const next=event.key==="Home"?0:event.key==="End"?options.length-1:Object.prototype.hasOwnProperty.call(moves,event.key)?Math.max(0,Math.min(options.length-1,i+moves[event.key])):null;
        if(next===null)return;
        event.preventDefault();options[next]?.focus({preventScroll:true});options[next]?.scrollIntoView({block:"nearest",inline:"nearest"});
      });
      return;
    }
    const nav=document.createElement("div");
    nav.className="si-avatar-navigator";
    if(grid.hasAttribute("data-review-unified-library"))nav.classList.add("review-unified-avatar-search");
    nav.setAttribute("aria-label","Find or browse classroom avatars");
    nav.innerHTML='<label class="si-avatar-search"><span class="sr-only">Find avatar by name</span><input type="search" autocomplete="off" placeholder="Find an avatar…" aria-label="Find avatar by name"></label>'
      +'<div class="si-avatar-page-buttons"><button type="button" data-si-avatar-prev aria-label="Previous avatars">‹</button><output class="si-avatar-page-count" aria-live="polite" aria-label="Avatar page">1 / 1</output><button type="button" data-si-avatar-next aria-label="Next avatars">›</button></div>';
    const empty=document.createElement("p");
    empty.className="si-avatar-no-match";
    empty.setAttribute("role","status");
    empty.textContent="No matching avatars. Try another name.";
    empty.hidden=true;
    grid.insertAdjacentElement("beforebegin",nav);
    grid.insertAdjacentElement("beforebegin",empty);
    const search=nav.querySelector("input");
    search.value=view.query;
    search.addEventListener("input",()=>{
      view.query=search.value;
      view.page=0;
      paint();
      const scroller=document.querySelector("body.role-student #studentContent");
      if(scroller)scroller.scrollTop=0;
    });
    search.addEventListener("keydown",event=>{
      if(event.key!=="Enter")return;
      const first=activeGrid?.querySelector("[data-join-avatar]:not([hidden])");
      if(first&&!first.disabled){event.preventDefault();first.click();}
    });
    for(const [selector,delta] of [["[data-si-avatar-prev]",-1],["[data-si-avatar-next]",1]]){
      nav.querySelector(selector).addEventListener("click",()=>{
        view.page+=delta;
        paint();
        const scroller=document.querySelector("body.role-student #studentContent");
        if(scroller)scroller.scrollTop=0;
      });
    }
    // Keyboard and switch users can explore the same native avatar buttons
    // without needing the paging arrows or an additional selection interface.
    // Navigation never picks a name or sends a classroom action by itself.
    grid.addEventListener("keydown",event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      const current=event.target.closest?.("[data-join-avatar]");
      if(!current||current.hidden||current.disabled)return;
      const query=view.query.trim().toLocaleLowerCase();
      const options=[...grid.querySelectorAll("[data-join-avatar]")].filter(el=>
        !query||(el.textContent+" "+(el.dataset.joinAvatar||"")).toLocaleLowerCase().includes(query));
      const index=options.indexOf(current);
      if(index<0)return;
      const columns=grid.hasAttribute("data-review-unified-library")?getComputedStyle(grid).gridTemplateColumns.split(" ").length:window.innerWidth<360?2:3,step=pageSize();
      const moves={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns,
        PageDown:step,PageUp:-step};
      let next;
      if(event.key==="Home")next=0;
      else if(event.key==="End")next=options.length-1;
      else if(Object.prototype.hasOwnProperty.call(moves,event.key))
        next=Math.max(0,Math.min(options.length-1,index+moves[event.key]));
      else return;
      event.preventDefault();
      view.page=Math.floor(next/step);
      paint();
      options[next]?.focus({preventScroll:true});
      options[next]?.scrollIntoView({block:"nearest",inline:"nearest"});
    });
    search.addEventListener("keydown",event=>{
      if(event.key!=="Escape"||!search.value)return;
      event.preventDefault();
      search.value="";view.query="";view.page=0;paint();
    });
    grid.dataset.siAvatarEnhanced="1";
    paint();
  }
  function install(){
    const content=document.querySelector("body.role-student #studentContent");
    if(!content)return;
    function reconcileJoinScroll(){
      // The app re-renders the existing #studentContent between Code,
      // Avatar and Name stages. Old scroll offsets should not carry over
      // and hide the next step's heading or the Continue button.
      const stage=content.querySelector(".confirm-join-card")?"name":
        content.querySelector(".avatar-select-card")?"avatar":
        content.querySelector(".code-join-card")?"code":"joined";
      if(view.joinStage!==null && stage!==view.joinStage)content.scrollTop=0;
      view.joinStage=stage;
    }
    new MutationObserver(()=>{
      mount();
      reconcileJoinScroll();
    }).observe(content,{childList:true});
    window.addEventListener("resize",paint,{passive:true});
    mount();
    reconcileJoinScroll();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
  else install();
})();


/* Zoom companion v5: student-only Minefield swipe viewport.
   Work strictly with the existing button nodes so click handlers, sector
   coordinates, confirmation and server-side gameplay are unchanged. */
(function(){
  "use strict";
  if(new URLSearchParams(location.search).get("role")!=="student")return;
  function enhance(){
    const root=document.querySelector("body.role-student #studentContent");
    const board=root?.querySelector(".minefield-student-board");
    if(!board||board.closest(".si-mf-scroll"))return;
    const columns=board.querySelectorAll(".minefield-axis.col").length;
    if(!columns)return;
    const viewport=document.createElement("div");
    viewport.className="si-mf-scroll";
    viewport.setAttribute("role","region");
    viewport.setAttribute("aria-label","Minefield map. Swipe horizontally to reach all sectors.");
    viewport.tabIndex=0;
    board.parentNode.insertBefore(viewport,board);
    viewport.appendChild(board);
    board.style.setProperty("grid-template-columns","22px repeat("+columns+", 44px)","important");
  }
  function install(){
    const root=document.querySelector("body.role-student #studentContent");
    if(!root)return;
    new MutationObserver(enhance).observe(root,{childList:true});
    enhance();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
  else install();
})();


/* SI Scientific Calculator-style student window launcher for Mission Control.
   Student join URLs remain valid links for phones, QR codes and Zoom chats.
   Clicking a JOIN link inside Mission Control opens a real named popup just
   like the calculator's Open Calculator button (not a full-size _blank tab).
   This changes browser presentation only; no join/session/state mutation. */
(function(){
  "use strict";
  const q=new URLSearchParams(location.search);
  if(location.pathname!=="/teacher" && q.get("role")!=="teacher")return;
  const POPUP_NAME="si_mothership_student_sidecar";
  const SIZE_W=440, SIZE_H=780;
  function studentJoinUrl(raw){
    try{
      const u=new URL(raw,location.href);
      if(u.searchParams.get("role")!=="student" || u.pathname!=="/")return null;
      u.protocol=location.protocol;
      u.host=location.host;
      u.searchParams.set("compact","1");
      return u.href;
    }catch(e){return null}
  }
  function openAsCalculator(url){
    const target=studentJoinUrl(url);
    if(!target)return null;
    const sw=screen.availWidth||SIZE_W,sh=screen.availHeight||SIZE_H;
    const w=Math.min(SIZE_W,sw),h=Math.min(SIZE_H,Math.max(480,sh-16));
    const left=(screen.availLeft||0)+Math.max(0,sw-w-20);
    const top=(screen.availTop||0)+Math.max(0,Math.min(32,sh-h));
    const features="popup=yes,width="+w+",height="+h+",left="+left+",top="+top
      +",resizable=no,scrollbars=no,toolbar=no,location=no,status=no,menubar=no";
    let win=null;
    try{win=window.open(target,POPUP_NAME,features)}catch(e){}
    if(win)try{win.focus()}catch(e){}
    return win;
  }
  function currentClassroomJoinUrl(){
    // Rebuild the student URL from the live classroom code and session token.
    // A teacher may launch while the QR/join panel is re-rendering; never
    // depend on a momentarily absent anchor or an older cached join URL.
    const code=typeof STUDENT_JOIN_CODE==="string"?STUDENT_JOIN_CODE.trim():"";
    const sid=typeof STUDENT_SESSION_ID==="string"?STUDENT_SESSION_ID.trim():"";
    if(code&&sid){
      const target=new URL("/",location.origin);
      target.searchParams.set("role","student");
      target.searchParams.set("code",code);
      target.searchParams.set("sid",sid);
      return target.href;
    }
    if(typeof STUDENT_JOIN_URL==="string"&&studentJoinUrl(STUDENT_JOIN_URL))
      return STUDENT_JOIN_URL;
    return document.querySelector("#teacher .join-lobby a.join-qr-link[href]")?.href||"";
  }
  function mount(){
    if(typeof SESSION_ROLE!=="string" || SESSION_ROLE!=="teacher")return;
    // Put the controller launcher next to the real class join code, NOT in
    // the miniature Shared Screen preview where it would be unreadable.
    const codeBar=document.querySelector("header .class-code");
    if(!codeBar||codeBar.querySelector("#siTeacherStudentDeviceLaunch"))return;
    const button=document.createElement("button");
    button.type="button";
    button.id="siTeacherStudentDeviceLaunch";
    button.className="si-open-student-device";
    button.textContent="↗ Student Device";
    button.title="Open the current student classroom in a cropped calculator-style window";
    button.setAttribute("aria-label","Open the student controller in a compact browser window");
    button.addEventListener("click",()=>{
      const currentUrl=currentClassroomJoinUrl();
      if(!studentJoinUrl(currentUrl)){
        button.textContent="Class link loading — retry";
        button.title="The current classroom join link is not ready yet";
        return;
      }
      const win=openAsCalculator(currentUrl);
      if(!win){
        button.textContent="Allow pop-ups, then retry";
        button.title="Chrome blocked opening the compact student window";
      }else{
        button.textContent="↗ Student Device";
        button.title="Open the current student classroom in a cropped calculator-style window";
      }
    });
    codeBar.appendChild(button);
  }
  function install(){
    const teacher=document.querySelector("#teacher");
    if(!teacher)return;
    // Existing QR and classroom join hyperlinks now behave like the
    // calculator's own launcher. If blocked, their normal link still works.
    document.addEventListener("click",event=>{
      if(!event.isTrusted || event.defaultPrevented ||
        event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
      const anchor=event.target.closest?.("#teacher .join-lobby a.join-qr-link, #teacher .join-lobby .join-url a");
      if(!anchor || !studentJoinUrl(anchor.href))return;
      if(!openAsCalculator(anchor.href))return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
    const header=document.querySelector("header");
    if(header)new MutationObserver(mount).observe(header,{childList:true,subtree:true});
    mount();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
  else install();
})();

/* Phase 4S — truthful student connection/recovery feedback.
   A student who has joined may lose WebSocket sync while the cached class
   board remains visible. Do not claim Connected until the socket is healthy.
   During reconnect, keep the cached board visible but block classroom
   transmissions until a fresh server snapshot is available. */
(function(){
 "use strict";
 if(new URLSearchParams(location.search).get("role")!=="student")return;
 function install(){
   const head=document.querySelector("body.role-student #student .device-head");
   const badge=document.getElementById("studentConnectionLabel");
   if(!head||!badge||document.getElementById("siStudentConnectionNotice"))return;
   const notice=document.createElement("div");
   notice.id="siStudentConnectionNotice";
   notice.setAttribute("role","status");
   notice.setAttribute("aria-live","polite");
   notice.setAttribute("aria-atomic","true");
   notice.hidden=true;
   const message=document.createElement("span");
   const retry=document.createElement("button");
   retry.type="button";retry.textContent="Retry";
   retry.setAttribute("aria-label","Retry connecting to the classroom");
   retry.addEventListener("click",()=>{
     if(typeof networkReconnectAttempts!=="undefined")networkReconnectAttempts=0;
     if(typeof connectNetworkSync==="function")connectNetworkSync();
     refresh();
   });
   notice.append(message,retry);
   head.insertAdjacentElement("afterend",notice);
   const hasJoined=()=>typeof studentNeedsJoin==="function"&&!studentNeedsJoin();
   let last="";let currentNetwork="";let painting=false;
   // Preserve the application’s native disabled state and only apply an
   // additional accessible connection lock. Never replay a blocked action.
   const controls="#studentContent button, #studentControls button, #helpComposerSend, #studentPhotoSendBtn";
   const savedAria=new WeakMap();
   function shouldGuard(button){return button.id==="joinClassBtn"||hasJoined()}
   function syncControls(blocked){
     for(const button of document.querySelectorAll(controls)){
       const locked=blocked&&shouldGuard(button)&&!button.disabled;
       if(locked&&!savedAria.has(button)){
         savedAria.set(button,button.getAttribute("aria-disabled"));
         button.setAttribute("aria-disabled","true");
         button.dataset.siConnectionLocked="1";
       }else if(!locked&&savedAria.has(button)){
         const old=savedAria.get(button);
         if(button.getAttribute("aria-disabled")==="true"){
           if(old===null)button.removeAttribute("aria-disabled");else button.setAttribute("aria-disabled",old);
         }
         delete button.dataset.siConnectionLocked;savedAria.delete(button);
       }
     }
   }
   document.addEventListener("click",event=>{
     const button=event.target instanceof Element?event.target.closest(controls):null;
     if(!button||!shouldGuard(button)||typeof studentNetworkReady!=="function"||studentNetworkReady())return;
     event.preventDefault();event.stopImmediatePropagation();
     if(typeof toast==="function")toast("Not sent — wait for the classroom connection.");
     refresh();
   },true);
   function refresh(){
     if(painting||!head.isConnected)return;
     painting=true;
     try{
       const joined=hasJoined();
       const remote=typeof NETWORK_SYNC!=="undefined"&&NETWORK_SYNC;
       const offline=typeof navigator!=="undefined"&&navigator.onLine===false;
       const ready=!remote||(typeof studentNetworkReady==="function"&&studentNetworkReady());
       const mode=remote?(offline?"offline":ready?"connected":"reconnecting"):"connected";
       const caption=mode==="offline"?"Offline":mode==="reconnecting"?"Reconnecting…":
         joined?"Connected":"Join Class";
       const key=mode+"|"+(joined?"joined":"join");
       badge.dataset.siNetwork=mode;
       if(badge.textContent.trim()!==caption)badge.textContent=caption;
       badge.setAttribute("aria-label",caption==="Join Class"?"Student needs to join class":
         caption==="Connected"?"Classroom connection active":caption==="Offline"?
           "Classroom connection offline":"Reconnecting to classroom");
       if(key!==last){
         notice.hidden=mode==="connected";
         if(!notice.hidden){
           const copy=mode==="offline"?
             "Connection lost. Check your Wi-Fi. Wait before sending a classroom response.":
             "Reconnecting to class. Please wait before sending an answer or classroom signal.";
           message.textContent=copy;
           retry.hidden=mode==="offline";
         }
         last=key;
       }
       syncControls(mode!=="connected");
       currentNetwork=mode;
     }finally{painting=false}
   }
   // renderPublic() owns the stock Connected chip and may recreate its
   // contents after game updates. Repair only this small header node.
   let queued=false;
   new MutationObserver(()=>{
     if(queued)return;
     queued=true;
     queueMicrotask(()=>{queued=false;refresh()});
   }).observe(badge,{childList:true,subtree:true,characterData:true});
   document.addEventListener("visibilitychange",refresh);
   window.addEventListener("online",refresh);
   window.addEventListener("offline",refresh);
   setInterval(refresh,650);
   refresh();
   window.SIStudentConnection={refresh,get mode(){return currentNetwork}};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
 else install();
})();
