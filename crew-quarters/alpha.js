'use strict';
const root=document.querySelector('#content'),status=document.querySelector('#status');
async function api(route,body={}){const r=await fetch('/crew-api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'Request failed');return j.result}
function el(tag,text,parent=root){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n}
function field(label,parent,type='text',value=''){const l=el('label',label,parent),n=el('input',undefined,l);n.type=type;n.value=value;return n}
function button(label,fn,parent=root){const n=el('button',label,parent);n.type='button';n.onclick=async()=>{n.disabled=true;try{await fn();status.textContent='Done'}catch(e){status.textContent=e.message}finally{n.disabled=false}};return n}
function select(label,options,parent){const l=el('label',label,parent),s=el('select',undefined,l);for(const [v,t] of options){const o=el('option',t,s);o.value=v}return s}
const id=()=>crypto.randomUUID();
async function teacher(){
 const [roster,catalog]=await Promise.all([api('teacher/list'),api('teacher/catalog')]);root.replaceChildren();
 const name=field('Student name',root);button('Create student',async()=>{await api('teacher/create',{name:name.value});await teacher()});
 for(const p of roster){const card=el('section',undefined);el('h2',p.name+' — '+p.balance+' credits',card);
 button('Create activation link',async()=>{const token=await api('teacher/activation',{profileId:p.id});const link=el('input',undefined,card);link.readOnly=true;link.value=location.origin+'/#activate='+encodeURIComponent(token);link.select()},card);
 const amount=field('Credits',card,'number','10');button('Award credits',async()=>{await api('teacher/award',{profileId:p.id,amount:Number(amount.value),id:id()});await teacher()},card);
 button('Revoke devices',async()=>{if(confirm('Revoke all devices for '+p.name+'?'))await api('teacher/revoke',{profileId:p.id})},card);
 const item=select('Gift or award',catalog.map(x=>[x.id,x.name]),card),title=field('Achievement title',card),message=field('Message',card);
 button('Present gift',async()=>{await api('teacher/gift',{id:id(),profileId:p.id,itemId:item.value,title:title.value,message:message.value});await teacher()},card);
 }
 const c=el('section');el('h2','Asset Studio — catalog metadata',c);
 const n=field('Item name',c),asset=field('Asset identifier',c),price=field('Price',c,'number','0'),limit=field('Total supply (blank = unlimited)',c,'number');
 const category=select('Category',['decor','furniture','outfit','accessory','pet'].map(x=>[x,x]),c),distribution=select('Distribution',['marketplace','gift','award'].map(x=>[x,x]),c);
 button('Publish item',async()=>{await api('teacher/publish',{metadata:{name:n.value,assetId:asset.value,price:Number(price.value),category:category.value,distribution:distribution.value,enabled:true},limit:limit.value===''?null:Number(limit.value)});await teacher()},c);
 for(const x of catalog){const row=el('section',undefined,c);el('h3',x.name,row);el('p',x.remaining===null?'Unlimited':x.remaining+' remaining',row);const cost=field('Price',row,'number',String(x.price)),stock=field('Total supply (blank = unlimited)',row,'number',x.limit===null?'':String(x.limit));const active=select('Availability',[['yes','Published'],['no','Hidden']],row);active.value=x.enabled?'yes':'no';button('Save changes',async()=>{await api('teacher/publish',{itemId:x.id,metadata:{name:x.name,assetId:x.assetId,category:x.category,distribution:x.distribution,price:Number(cost.value),enabled:active.value==='yes'},limit:stock.value===''?null:Number(stock.value)});await teacher()},row)}
}
async function student(){
 const token=new URLSearchParams(location.hash.slice(1)).get('activate');if(token){history.replaceState(null,'',location.pathname);await api('activate',{token})}
 let me;try{me=await api('student/me')}catch{root.replaceChildren();el('p','Ask your teacher for your private activation link.');return}
 const [market,wardrobe,inbox]=await Promise.all([api('student/market'),api('student/wardrobe'),api('student/inbox')]);root.replaceChildren();el('h2','Welcome, '+me.name);el('p',me.balance+' Star Credits');
 const character=el('section');el('h2','My character',character);const style=select('Hair style',[['0','Short'],['1','Long'],['2','Curly'],['3','Spiky']],character);const colors={};for(const [key,label,value] of [['skin','Skin','#e8ad78'],['hc','Hair','#63351d'],['ec','Eyes','#49311f'],['sc','Uniform','#246de0']])colors[key]=field(label,character,'color',value);const glasses=field('Glasses',character,'checkbox');const saved=me.avatar||{};style.value=saved.style||'0';for(const [k,v] of Object.entries(colors))if(saved[k])v.value=saved[k];glasses.checked=!!saved.gc;
 const ns='http://www.w3.org/2000/svg',preview=document.createElementNS(ns,'svg');preview.setAttribute('viewBox','0 0 180 220');preview.setAttribute('width','180');preview.setAttribute('role','img');preview.setAttribute('aria-label','Character preview');character.append(preview);
 function shape(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);preview.append(n)}
 function draw(){preview.replaceChildren();shape('rect',{x:45,y:115,width:90,height:95,rx:25,fill:colors.sc.value,stroke:'#14233b','stroke-width':4});shape('circle',{cx:90,cy:75,r:47,fill:colors.skin.value,stroke:'#14233b','stroke-width':4});shape('path',{d:['M44 70 Q35 12 90 22 Q145 12 136 70 Q90 35 44 70','M42 110 Q15 12 90 20 Q165 12 138 110 L125 58 Q90 32 55 58Z','M42 62 Q20 30 48 24 Q48 0 72 18 Q90 0 108 18 Q140 0 140 35 Q160 55 136 65 Q90 38 42 62','M43 66 L34 25 L62 37 L75 7 L92 32 L119 9 L137 38 L143 65 Q90 35 43 66'][Number(style.value)]||'',fill:colors.hc.value,stroke:'#14233b','stroke-width':3});for(const x of [72,108]){shape('circle',{cx:x,cy:77,r:6,fill:colors.ec.value});if(glasses.checked)shape('circle',{cx:x,cy:77,r:14,fill:'none',stroke:'#14233b','stroke-width':3})}shape('path',{d:'M78 98 Q90 110 102 98',fill:'none',stroke:'#14233b','stroke-width':3,'stroke-linecap':'round'});shape('path',{d:'M90 140 L94 151 L106 151 L97 158 L100 170 L90 163 L80 170 L83 158 L74 151 L86 151Z',fill:'#ffd35b'})}
 for(const n of [style,glasses,...Object.values(colors)])n.addEventListener('input',draw);draw();button('Save character',async()=>{await api('student/avatar',{avatar:{style:style.value,gc:glasses.checked,...Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,v.value]))}});await student()},character);
 const gifts=el('section');el('h2','Special deliveries',gifts);for(const g of inbox.filter(g=>!g.seen)){el('h3',g.title||'You received a gift!',gifts);el('p',g.message,gifts);button('Accept award',async()=>{await api('student/acknowledge',{id:g.id});await student()},gifts)}
 const shop=el('section');el('h2','Marketplace',shop);for(const x of market.items){el('p',x.name+' — '+x.price+' credits',shop);const b=button(x.owned?'Owned':x.remaining===0?'Sold out':'Buy',async()=>{await api('student/purchase',{itemId:x.id,id:id()});await student()},shop);b.disabled=x.owned||!x.affordable||x.remaining===0}
 const room=el('section');el('h2','My room',room);let items=me.room.items||[];const scene=el('div',undefined,room);scene.className='alpha-room';scene.setAttribute('aria-label','Room layout');for(const item of items){const tile=el('div',market.items.find(x=>x.id===item.itemId)?.name||inbox.find(x=>x.itemId===item.itemId)?.title||'Decoration',scene);tile.className='alpha-room-item';tile.style.left=(item.x*100)+'%';tile.style.top=(item.y*100)+'%';}for(const itemId of me.inventory.filter(id=>!wardrobe.items.some(x=>x.id===id))){const name=market.items.find(x=>x.id===itemId)?.name||inbox.find(x=>x.itemId===itemId)?.title||itemId;const card=el('div',undefined,room);el('p',name,card);const pos=select('Place',['left','center','right'].map(x=>[x,x]),card);button('Place item',async()=>{const next=[...items.filter(x=>x.itemId!==itemId),{itemId,x:{left:.2,center:.5,right:.8}[pos.value],y:.7}];await api('student/room',{items:next});await student()},card);if(items.some(x=>x.itemId===itemId))button('Remove from room',async()=>{await api('student/room',{items:items.filter(x=>x.itemId!==itemId)});await student()},card)}
 const w=el('section');el('h2','My wardrobe',w);for(const x of wardrobe.items)button(x.name,async()=>{await api('student/equip',{slot:x.category,itemId:x.id});await student()},w);
 const a=el('section');el('h2','My achievements',a);for(const g of wardrobe.awards){el('h3',g.title||'Gift',a);el('p',g.message,a)}
 const hub=el('section');hub.className='alpha-hub';el('h2','Your Crew Quarters',hub);
 const nav=el('nav',undefined,hub);nav.setAttribute('aria-label','Crew Quarters destinations');
 const destinations=[['My character','👤',character],['Special deliveries','🎁',gifts],['Marketplace','🛒',shop],['My room','🛋️',room],['Wardrobe','👕',w],['Trophy cabinet','🏆',a]];
 const classroom=el('section');el('h2','Classroom laptop',classroom);el('p','Classroom connection is not available in this Alpha yet.',classroom);
 destinations.push(['Classroom laptop','💻',classroom]);
 const panels=destinations.map(x=>x[2]);root.insertBefore(hub,character);
 function open(panel){for(const p of panels)p.hidden=p!==panel;hub.hidden=!!panel;if(panel){panel.querySelector('h2')?.setAttribute('tabindex','-1');panel.querySelector('h2')?.focus()}}
 for(const [label,emoji,panel] of destinations){button(emoji+' '+label,()=>open(panel),nav);const back=button('← Back to Crew Quarters',()=>{open(null);nav.querySelector('button')?.focus()},panel);panel.prepend(back)}
 open(null);
}
(document.body.dataset.role==='teacher'?teacher():student()).catch(e=>status.textContent=e.message);
