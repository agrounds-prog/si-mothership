(function(){
function init(){
 const form=document.getElementById('teacherLoginForm'), input=document.getElementById('teacherLoginKey');
 if(!form||!input||form.querySelector('.si-pin-pad'))return;
 form.classList.add('si-pin-mode');
 // Review 16: the login is a real, responsive terminal, not a stretched screenshot.
 const overlay=document.getElementById('teacherLoginOverlay');
 if(!overlay)return;
 overlay.classList.add('si-concept-access');
 overlay.style.removeProperty('background-size');
 overlay.style.removeProperty('background-position');
 const skin=document.createElement('style');
 skin.id='si-concept-access-review22';
 skin.textContent=`
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access:not(.hidden){
   box-sizing:border-box!important;position:fixed!important;inset:0!important;
   display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;
   padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))!important;
   overflow-y:auto!important;overflow-x:hidden!important;
   background:#07121f!important;background-image:radial-gradient(ellipse at 50% 35%,#142c40 0%,#081624 48%,#050b14 100%)!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{
   position:relative!important;inset:auto!important;transform:none!important;
   display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:12px!important;
   box-sizing:border-box!important;width:100%!important;max-width:410px!important;height:auto!important;min-height:0!important;
   flex:0 0 auto!important;margin:auto 0!important;padding:20px 22px 25px!important;overflow:hidden!important;
   background:#101f2d!important;border:1px solid #58798b!important;border-radius:12px!important;
   box-shadow:0 20px 60px #0008!important;backdrop-filter:none!important;text-align:center!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-brand{width:100%;max-width:330px;align-self:center;display:block;object-fit:contain;height:auto;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-brand-fallback{font:800 20px/1.2 system-ui;color:#e9f5fc;letter-spacing:.05em;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-caption{font:600 11px/1.4 system-ui;color:#a8c5d4;letter-spacing:.16em;text-transform:uppercase;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-pad{
   position:relative!important;inset:auto!important;display:flex!important;flex-direction:column!important;gap:11px!important;width:100%!important;height:auto!important;pointer-events:auto!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-title{
   display:block!important;position:static!important;color:#edf7fc!important;font:700 19px/1.3 system-ui!important;letter-spacing:.04em!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-dots{
   position:static!important;inset:auto!important;display:flex!important;justify-content:center!important;gap:15px!important;width:100%!important;height:30px!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-dots::before{display:none!important;content:none!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-dots .si-pin-dot{
   width:15px!important;height:15px!important;border:1px solid #77a9be!important;background:#08121d!important;box-shadow:none!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-dots .si-pin-dot.filled{background:#7fe6f6!important;box-shadow:0 0 8px #55cce5!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-grid{
   position:static!important;inset:auto!important;width:100%!important;height:auto!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-template-rows:repeat(4,minmax(48px,auto))!important;gap:8px!important;pointer-events:auto!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key{
   display:flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-height:48px!important;height:auto!important;
   color:#eef8fc!important;font:700 21px/1 system-ui!important;text-shadow:none!important;background:#203747!important;border:1px solid #56788a!important;border-radius:7px!important;box-shadow:none!important;touch-action:manipulation;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key:first-letter{text-transform:uppercase;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key[aria-label="Clear"]{font-size:15px!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key:is(:hover,:focus-visible){background:#315265!important;border-color:#94e0ee!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{
   position:static!important;inset:auto!important;display:block!important;width:100%!important;height:auto!important;min-height:48px!important;padding:10px!important;
   color:#fff4df!important;font:750 15px/1.2 system-ui!important;letter-spacing:.025em!important;background:#3b3023!important;border:1px solid #dfaa5b!important;border-radius:7px!important;box-shadow:none!important;touch-action:manipulation;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch:is(:hover,:focus-visible){background:#59422a!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-remember{
   position:static!important;inset:auto!important;display:flex!important;justify-content:center!important;align-items:center!important;gap:9px!important;width:auto!important;height:auto!important;min-height:30px!important;color:#c6d8e3!important;font:500 14px/1.35 system-ui!important;opacity:1!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-remember span{display:inline!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-remember input{position:static!important;inset:auto!important;width:20px!important;height:20px!important;opacity:1!important;accent-color:#74d9ed!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-remember::after{content:none!important;display:none!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-error{position:static!important;inset:auto!important;width:100%!important;height:auto!important;color:#ffb8b8!important;font:500 13px/1.4 system-ui!important;overflow-wrap:anywhere!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-error:empty{display:none!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-chassis{position:absolute;bottom:0;left:0;width:100%;height:12px;object-fit:fill;pointer-events:none;}

 /* Review 17: use independent illustrated raster surfaces; retain native input controls.
    The full bridge is cover-cropped, never stretched to match the screen. */
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access:not(.hidden){
   background-image:linear-gradient(#040b1670,#040b16b0),url("/mission-review-art/bridge.webp")!important;
   background-position:center center!important;background-size:cover!important;background-repeat:no-repeat!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{
   max-width:460px!important;padding:37px 37px 39px!important;gap:9px!important;
   border:0!important;border-radius:0!important;background:#081b2c!important;background-clip:content-box!important;
   box-shadow:none!important;isolation:isolate;overflow:visible!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode::after{
   content:"";display:block!important;position:absolute!important;inset:0!important;pointer-events:none!important;
   border:0 solid transparent!important;
   border-image-source:url("/mission-review-art/chassis.png")!important;
   border-image-slice:205 150 205 150!important;border-image-width:42px 36px!important;
   border-image-repeat:stretch!important;z-index:2!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-brand{max-width:330px;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key,
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{
   background-color:#0a2944!important;background-image:url("/command-deck-raster/action-face.png")!important;
   background-size:100% 100%!important;background-position:center!important;background-repeat:no-repeat!important;
   border:0!important;border-radius:5px!important;box-shadow:none!important;color:#f4fcff!important;
   text-shadow:0 1px 4px #001021!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key:is(:hover,:focus-visible),
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch:is(:hover,:focus-visible){filter:brightness(1.24)!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key:active,
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch:active{filter:brightness(.85)!important;}
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{
   background-color:#122c40!important;color:#fff4d7!important;min-height:49px!important;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-chassis{display:none!important;}
 @media(max-width:420px){#teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{padding:30px 29px 32px!important;gap:9px!important;}}
 @media(max-height:600px){#teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{margin:0 auto!important;}}
 @media(max-width:350px){#teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{padding:30px 25px 32px!important;}#teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{font-size:13px!important;}}

 /* Review 22: integrated horizontal bridge access station on desktop.
    Preserve the real keypad, form submission, error and remember checkbox. */
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-identity{
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-width:0;
 }
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key,
 #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{
  background:#092941!important;
  border:7px solid transparent!important;
  border-image:url("/command-deck-raster/action-face.png") 20 52 20 52 fill stretch!important;
  border-image-width:8px 12px!important;
 }
 @media(min-width:900px) and (min-height:700px){
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access:not(.hidden){
   background-image:linear-gradient(#040b1628,#040b1660),url("/mission-review-art/bridge.webp")!important;
  }
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode{
   display:grid!important;grid-template-columns:minmax(0,1fr) minmax(250px,290px)!important;
   grid-template-rows:auto auto auto!important;align-items:center!important;
   column-gap:24px!important;row-gap:6px!important;max-width:690px!important;
   padding:23px 30px!important;background:#071b29e0!important;
   border:0!important;box-shadow:0 8px 30px #00101b88!important;
  }
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-card.si-pin-mode::after{
   border-image-width:22px 25px!important;
  }
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-access-identity{
   grid-column:1;grid-row:1/3;align-self:stretch;
   border-right:1px solid #43869a70;padding-right:16px;
  }
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-pad{grid-column:2;grid-row:1;gap:6px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-title{font-size:15px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-dots{height:22px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-grid{grid-template-rows:repeat(4,minmax(44px,auto))!important;gap:4px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-key{min-height:44px!important;font-size:18px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .si-pin-launch{min-height:44px!important;font-size:12px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-remember{grid-column:2;grid-row:2;font-size:12px!important;min-height:24px!important}
  #teacherLoginOverlay#teacherLoginOverlay.si-concept-access .teacher-login-error{grid-column:1/-1;grid-row:3}
 }
 `;
 document.head.append(skin);
 const brand=document.createElement('img');brand.className='si-access-brand';brand.alt='SI Mothership — Mission Control';brand.src='/mission-review-art/header-logo.png';
 brand.addEventListener('error',()=>{const fallback=document.createElement('div');fallback.className='si-access-brand-fallback';fallback.textContent=brand.alt;brand.replaceWith(fallback)},{once:true});
 const caption=document.createElement('div');caption.className='si-access-caption';caption.textContent='Teacher access terminal';
 const identity=document.createElement("div");identity.className="si-access-identity";identity.append(brand,caption);form.prepend(identity);
 const chassis=document.createElement('img');chassis.className='si-access-chassis';chassis.alt='';chassis.src='/mission-review-art/chassis-bottom.png';chassis.addEventListener('error',()=>chassis.remove(),{once:true});form.append(chassis);
 input.setAttribute('readonly','');input.setAttribute('aria-label','Four digit teacher access PIN');
 const pad=document.createElement('div');pad.className='si-pin-pad';
 const title=document.createElement('div');title.className='si-pin-title';title.textContent='ENTER ACCESS CODE';pad.append(title);
 const dots=document.createElement('div');dots.className='si-pin-dots';dots.setAttribute('aria-label','PIN entry progress');
 for(let i=0;i<4;i++){const dot=document.createElement('span');dot.className='si-pin-dot';dots.append(dot)}pad.append(dots);
 const grid=document.createElement('div');grid.className='si-pin-grid';
 function sync(){[...dots.children].forEach((dot,i)=>dot.classList.toggle('filled',i<input.value.length))}
 function addDigit(d){if(input.value.length>=4)return;input.value+=d;sync()}
 function erase(){input.value=input.value.slice(0,-1);sync()}
 for(const val of ['1','2','3','4','5','6','7','8','9','Clear','0','⌫']){
  const b=document.createElement('button');b.type='button';b.className='si-pin-key';b.textContent=val;b.setAttribute('aria-label',val==='⌫'?'Delete last digit':val);
  b.addEventListener('click',()=>{if(val==='Clear'){input.value='';sync()}else if(val==='⌫')erase();else addDigit(val)});grid.append(b);
 }pad.append(grid);
 const enter=document.createElement('button');enter.type='submit';enter.className='si-pin-launch';enter.textContent='LAUNCH COMMAND DECK';pad.append(enter);
 form.append(pad);
 // Move the existing real checkbox and error message AFTER the keypad,
 // rather than relying on visual CSS ordering of the legacy form.
 const remember=form.querySelector('.teacher-login-remember');
 const error=form.querySelector('.teacher-login-error');
 if(remember)form.append(remember);
 if(error)form.append(error);
 input.addEventListener('input',sync);input.addEventListener('change',sync);
 new MutationObserver(()=>{if(!overlay.classList.contains('hidden'))sync()}).observe(overlay,{attributes:true,attributeFilter:['class']});
 sync();
 document.addEventListener('keydown',e=>{
  const overlay=document.getElementById('teacherLoginOverlay');if(!overlay||overlay.classList.contains('hidden'))return;
  if(e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('.si-pin-key'))return;
  if(/^[0-9]$/.test(e.key)){e.preventDefault();addDigit(e.key)}
  else if(e.key==='Backspace'){e.preventDefault();erase()}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();