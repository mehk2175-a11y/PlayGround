const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W=1200,H=700,DPR=1,scale=1,camX=560,camY=460,ox=0,oy=0;
const state={eggs:0,corn:0,coins:12,seeds:3,feed:2,day:1,hour:6,eggsToday:0,cropsToday:0,family:['farmer'],fence:false,gameStarted:false};
const player={x:560,y:460,r:18,dir:1,vx:0,vy:0};
const chicken={x:760,y:430,r:22,eggs:0,layTimer:18,blink:0};
let eggs=[]; let crops=[]; let particles=[];
const keys={};
let toastTimer;

function resize(){
  DPR=Math.min(window.devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR; canvas.style.width=W+'px'; canvas.style.height=H+'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
  scale=Math.max(W/1200,H/700);
  updateCamera();
}
function updateCamera(){
  const visibleW=W/scale,visibleH=H/scale;
  camX=Math.max(visibleW/2,Math.min(1200-visibleW/2,player.x));
  camY=Math.max(visibleH/2,Math.min(700-visibleH/2,player.y));
  ox=W/2-camX*scale; oy=H/2-camY*scale;
}
addEventListener('resize',resize); resize();

function sx(v){return ox+v*scale} function sy(v){return oy+v*scale}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function worldPos(){return {x:sx(player.x),y:sy(player.y)}}

function notify(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1500)}

function addEgg(){ eggs.push({x:chicken.x+55+(Math.random()*30-15),y:chicken.y+45+(Math.random()*20-10),age:0}); }
function initialCrops(){ crops=[]; for(let i=0;i<3;i++) crops.push({x:340+i*52,y:365+((i%2)*18),stage:1,grow:100}); }
initialCrops();

function circle(x,y,r,c){ctx.beginPath();ctx.arc(sx(x),sy(y),r*scale,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function roundedRect(x,y,w,h,r,c){x=sx(x);y=sy(y);w*=scale;h*=scale;r*=scale;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill()}

function drawGround(){
  ctx.fillStyle='#86b85f';ctx.fillRect(0,0,W,H);
  // soft fields
  ctx.fillStyle='#9bc46f';ctx.fillRect(0,0,sx(250),H);ctx.fillRect(sx(870),0,W-sx(870),H);
  ctx.globalAlpha=.10;ctx.fillStyle='#fff7b0';
  for(let y=70;y<700;y+=55) for(let x=(y%110);x<1200;x+=55){ctx.fillRect(sx(x),sy(y),Math.max(2,scale*2),Math.max(2,scale*2));}
  ctx.globalAlpha=.08;ctx.strokeStyle='#557d42';ctx.lineWidth=Math.max(1,scale*.5);
  for(let y=300;y<700;y+=50){ctx.beginPath();ctx.moveTo(sx(0),sy(y));ctx.lineTo(sx(1200),sy(y));ctx.stroke()}
  ctx.globalAlpha=1;
  // pond
  ctx.beginPath();ctx.ellipse(sx(1030),sy(560),sx(92)-sx(0),sy(58)-sy(0),-.15,0,Math.PI*2);ctx.fillStyle='#70b3a1';ctx.fill();ctx.lineWidth=8;ctx.strokeStyle='#d7d19b';ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(sx(1022),sy(545),sx(38)-sx(0),sy(10)-sy(0),-.2,0,Math.PI*2);ctx.fill();
}

function drawHouse(){
  const x=120,y=125;
  ctx.fillStyle='rgba(62,79,43,.12)';ctx.beginPath();ctx.ellipse(sx(x+85),sy(y+155),sx(110)-sx(0),sy(24)-sy(0),0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#dca66c';ctx.fillRect(sx(x),sy(y+55),sx(170)-sx(0),sy(105)-sy(0));
  ctx.fillStyle='#b98550';ctx.beginPath();ctx.moveTo(sx(x+170),sy(y+55));ctx.lineTo(sx(x+185),sy(y+65));ctx.lineTo(sx(x+185),sy(y+150));ctx.lineTo(sx(x+170),sy(y+160));ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(sx(x-15),sy(y+65));ctx.lineTo(sx(x+85),sy(y));ctx.lineTo(sx(x+185),sy(y+65));ctx.lineTo(sx(x+170),sy(y+55));ctx.closePath();ctx.fillStyle='#a85f43';ctx.fill();
  ctx.fillStyle='#f1d59e';ctx.fillRect(sx(x+68),sy(y+105),sx(38)-sx(0),sy(55)-sy(0));ctx.fillStyle='#704731';ctx.fillRect(sx(x+73),sy(y+110),sx(28)-sx(0),sy(50)-sy(0));
  ctx.fillStyle='#82aeb2';ctx.fillRect(sx(x+18),sy(y+82),sx(32)-sx(0),sy(28)-sy(0));ctx.strokeStyle='#fff0be';ctx.lineWidth=4;ctx.strokeRect(sx(x+18),sy(y+82),sx(32)-sx(0),sy(28)-sy(0));
  ctx.fillStyle='#fff5dc';ctx.fillRect(sx(x+55),sy(y+38),sx(12)-sx(0),sy(12)-sy(0));
}

function drawBarn(){
  const x=850,y=155;
  ctx.fillStyle='rgba(62,79,43,.12)';ctx.beginPath();ctx.ellipse(sx(x+90),sy(y+145),sx(95)-sx(0),sy(22)-sy(0),0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#b56a45';ctx.fillRect(sx(x),sy(y+45),sx(180)-sx(0),sy(115)-sy(0));
  ctx.fillStyle='#99543f';ctx.beginPath();ctx.moveTo(sx(x+180),sy(y+45));ctx.lineTo(sx(x+192),sy(y+50));ctx.lineTo(sx(x+192),sy(y+150));ctx.lineTo(sx(x+180),sy(y+160));ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(sx(x-12),sy(y+50));ctx.lineTo(sx(x+90),sy(y));ctx.lineTo(sx(x+192),sy(y+50));ctx.lineTo(sx(x+180),sy(y+45));ctx.closePath();ctx.fillStyle='#79523b';ctx.fill();
  ctx.fillStyle='#a94138';ctx.fillRect(sx(x+53),sy(y+79),sx(74)-sx(0),sy(81)-sy(0));ctx.strokeStyle='#edd4a2';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(sx(x+55),sy(y+158));ctx.lineTo(sx(x+125),sy(y+82));ctx.moveTo(sx(x+125),sy(y+158));ctx.lineTo(sx(x+55),sy(y+82));ctx.stroke();
}

function drawFence(){
  ctx.strokeStyle='#d8bd7a';ctx.lineWidth=7*scale;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(sx(650),sy(300));ctx.lineTo(sx(920),sy(300));ctx.lineTo(sx(920),sy(620));ctx.lineTo(sx(650),sy(620));ctx.closePath();ctx.stroke();
  ctx.lineWidth=4*scale;for(let x=650;x<=920;x+=45){ctx.beginPath();ctx.moveTo(sx(x),sy(294));ctx.lineTo(sx(x),sy(330));ctx.moveTo(sx(x),sy(612));ctx.lineTo(sx(x),sy(626));ctx.stroke()}
}

function drawCrop(c){
  const s=1+c.stage*.12; const x=sx(c.x),y=sy(c.y),r=12*scale;
  ctx.fillStyle='#70573a';ctx.beginPath();ctx.ellipse(x,y+r*.5,r*1.8,r*.7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=c.stage>=2?'#78a84a':'#92b95d';ctx.fillRect(x-r*.12,y-r*1.2,r*.24,r*1.5);
  ctx.beginPath();ctx.ellipse(x-r*.7,y-r*.8,r*.8,r*.35,-.5,0,Math.PI*2);ctx.ellipse(x+r*.7,y-r*1.1,r*.8,r*.35,.5,0,Math.PI*2);ctx.fill();
  if(c.stage>=3){ctx.fillStyle='#e7ad45';ctx.beginPath();ctx.ellipse(x,y-r*1.5,r*.7,r*.45,0,0,Math.PI*2);ctx.fill()}
}

function drawChicken(){
  const x=sx(chicken.x),y=sy(chicken.y),r=28*scale;
  ctx.fillStyle='rgba(60,70,42,.15)';ctx.beginPath();ctx.ellipse(x,y+r*.9,r*1.15,r*.35,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f7f2d8';ctx.beginPath();ctx.ellipse(x,y,r,r*.85,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(x+r*.55,y-r*.55,r*.7,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#df7951';ctx.beginPath();ctx.moveTo(x+r*1.22,y-r*.55);ctx.lineTo(x+r*1.65,y-r*.35);ctx.lineTo(x+r*1.22,y-r*.15);ctx.fill();ctx.fillStyle='#c84f45';ctx.beginPath();ctx.arc(x+r*.55,y-r*1.25,r*.22,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#4e4938';ctx.beginPath();ctx.arc(x+r*.75,y-r*.58,r*.09,0,Math.PI*2);ctx.fill();
}

function drawEgg(e){const x=sx(e.x),y=sy(e.y),r=8*scale;ctx.fillStyle='rgba(62,70,45,.13)';ctx.beginPath();ctx.ellipse(x,y+r*.8,r*1.3,r*.35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.ellipse(x,y,r*.75,r,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#d5bd91';ctx.lineWidth=1;ctx.stroke()}

function drawPerson(p,x,y,scale=1){
  const px=sx(x),py=sy(y),s=scale;
  ctx.fillStyle='rgba(58,70,43,.16)';ctx.beginPath();ctx.ellipse(px,py+s*14,s*14,s*4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=p==='child'||p==='baby'?'#82b5a1':'#5d8e57';ctx.fillRect(px-s*7,py-s*2,s*14,s*16);
  ctx.fillStyle='#edc98d';ctx.beginPath();ctx.arc(px,py-s*10,s*(p==='child'?7:9),0,Math.PI*2);ctx.fill();
  ctx.fillStyle=p==='wife'?'#5d433b':'#574638';ctx.beginPath();ctx.arc(px,py-s*12,s*9,.95*Math.PI,2.05*Math.PI);ctx.fill();
  ctx.fillStyle='#5a4a35';ctx.fillRect(px-s*9,py+s*13,s*6,s*8);ctx.fillRect(px+s*3,py+s*13,s*6,s*8);
}

function drawFamily(){
  if(state.family.includes('wife')) drawPerson('wife',300,500,1.12);
  if(state.family.includes('child1')) drawPerson('child',280,535,.95);
  if(state.family.includes('child2')) drawPerson('child',320,535,.92);
}

function drawWorld(){
  drawGround(); drawHouse(); drawBarn(); drawFence(); crops.forEach(drawCrop); eggs.forEach(drawEgg); drawChicken(); drawFamily(); drawPerson('farmer',player.x,player.y,1.35);
  // market sign
  roundedRect(30,610,150,55,14,'rgba(255,248,223,.9)');ctx.fillStyle='#4c5038';ctx.font=`800 ${14*scale}px Tajawal`;ctx.textAlign='center';ctx.fillText('🧺 السوق',sx(105),sy(643));
}

function update(dt){
  if(!state.gameStarted)return;
  let dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);
  let dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
  if(touchActive){dx=touchDX;dy=touchDY}
  const l=Math.hypot(dx,dy)||1;player.vx=dx/l*210;player.vy=dy/l*210;
  if(dx||dy){player.x+=player.vx*dt;player.y+=player.vy*dt;if(dx)player.dir=dx>0?1:-1}
  player.x=Math.max(35,Math.min(1160,player.x));player.y=Math.max(300,Math.min(650,player.y));
  updateCamera();
  state.hour+=dt*.12;if(state.hour>=18){state.hour=18}
  chicken.layTimer-=dt*(state.feed>0?1.15:.65);if(chicken.layTimer<=0){addEgg();chicken.layTimer=state.feed>0?14:22}
  eggs.forEach(e=>e.age+=dt); eggs=eggs.filter(e=>e.age<120);
  crops.forEach(c=>{if(c.stage<3)c.grow-=dt;if(c.grow<=0&&c.stage<3){c.stage++;c.grow=100}});
}

function render(){update((render.last?performance.now()-render.last:16)/1000);render.last=performance.now();drawWorld();updateHUD();requestAnimationFrame(render)}

function nearest(){
  let nearEgg=null,min=45;
  eggs.forEach(e=>{const d=dist(player,e);if(d<min){nearEgg=e;min=d}});
  let nearCrop=null;min=45;crops.forEach(c=>{const d=dist(player,c);if(d<min){nearCrop=c;min=d}});
  return {egg:nearEgg,crop:nearCrop,market:dist(player,{x:105,y:635})<115,chicken:dist(player,chicken)<85,house:dist(player,{x:205,y:280})<120,barn:dist(player,{x:940,y:300})<130}
}

function action(){
  if(!state.gameStarted)return;const n=nearest();
  if(n.egg){eggs.splice(eggs.indexOf(n.egg),1);state.eggs++;state.eggsToday++;notify('جمعت بيضة طازجة 🥚');return}
  if(n.chicken){if(state.feed>0){state.feed--;chicken.layTimer=8;notify('أطعمتي الدجاجة — ستبيض قريبًا') }else notify('تحتاج إلى علف من السوق');return}
  if(n.crop){const c=n.crop;if(c.stage===3){crops.splice(crops.indexOf(c),1);state.corn+=2;notify('تم حصاد الذرة 🌽')}else if(state.seeds>0&&c.stage===1){c.stage=2;c.grow=100;state.seeds--;state.cropsToday++;notify('ازرعت المحصول 🌱')}return}
  if(n.market||n.barn){sell();return}
  if(n.house){notify('بيتك دافئ وسعيد 🏠');return}
  notify('اقترب من شيء لتتعامله')
}

function sell(){const amount=state.eggs*3+state.corn*2;if(amount){state.coins+=amount;state.eggs=0;state.corn=0;notify(`بِعت المحاصيل مقابل ${amount} عملات 💰`)}else notify('لا يوجد بيض أو ذرة للبيع')}

function updateHUD(){document.getElementById('eggs').textContent=state.eggs;document.getElementById('corn').textContent=state.corn;document.getElementById('coins').textContent=state.coins;document.getElementById('dayTitle').textContent=`اليوم ${state.day}`;document.getElementById('clock').textContent=`${String(Math.floor(state.hour)).padStart(2,'0')}:00`;
 document.getElementById('eggCount').textContent=`${Math.min(state.eggsToday,5)}/5`;document.getElementById('eggProgress').style.width=(Math.min(state.eggsToday,5)/5*100)+'%';
 document.getElementById('cropCount').textContent=`${Math.min(state.cropsToday,3)}/3`;document.getElementById('cropProgress').style.width=(Math.min(state.cropsToday,3)/3*100)+'%';
 document.getElementById('familyCount').textContent=`${state.family.length}/5`;document.getElementById('familyProgress').style.width=(state.family.length/5*100)+'%';
 document.getElementById('familyScore').textContent=`${state.family.length} أفراد`;
 document.getElementById('familyList').innerHTML=state.family.map(p=>`<div class="person">${p==='farmer'?'👨':p==='wife'?'👩':p==='child1'?'🧒':'👧'}</div>`).join('');
 const n=nearest();let icon='✋',text='تفاعل';if(n.egg){icon='🥚';text='اجمع'}else if(n.crop){icon=n.crop.stage===3?'🌽':'🌱';text=n.crop.stage===3?'احصد':'ازرع'}else if(n.chicken){icon='🌾';text='أطعم'}else if(n.market||n.barn){icon='💰';text='بع'}document.getElementById('actionIcon').textContent=icon;document.getElementById('actionText').textContent=text;
}

function endDay(){if(!state.gameStarted)return;state.day++;state.hour=6;state.eggsToday=0;state.cropsToday=0;crops.forEach(c=>{if(c.stage<3)c.stage=Math.min(3,c.stage+1)});if(crops.length<3+Math.floor((state.day-1)/2)){crops.push({x:340+crops.length*52,y:365+(crops.length%2)*18,stage:1,grow:100});state.cropsToday++}notify(`بدأ اليوم ${state.day} 🌅`)}

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'||e.code==='Enter')action();if(e.code==='KeyE')action()});addEventListener('keyup',e=>keys[e.code]=false);
document.getElementById('actionBtn').addEventListener('click',action);document.getElementById('sleepBtn').addEventListener('click',endDay);
document.getElementById('shopBtn').addEventListener('click',()=>document.getElementById('shop').classList.remove('hidden'));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).classList.add('hidden')));
document.getElementById('startBtn').addEventListener('click',()=>{document.getElementById('start').classList.add('hidden');state.gameStarted=true;notify('مرحبًا في مزرعتك!')});

function buy(cost,fn,label){if(state.coins>=cost){state.coins-=cost;fn();notify(label)}else notify(`تحتاج إلى ${cost} عملات`) }
document.getElementById('buySeeds').onclick=()=>buy(6,()=>state.seeds+=5,'اشتريت بذورًا جديدة');
document.getElementById('buyFeed').onclick=()=>buy(8,()=>state.feed+=5,'اشتريت أكياس العلف');
document.getElementById('buyFence').onclick=()=>buy(25,()=>state.fence=true,'وسّعت حظيرة الدجاجة');
document.getElementById('buyWife').onclick=()=>buy(35,()=>{if(!state.family.includes('wife'))state.family.splice(1,0,'wife')},'أصبحت عائلتك أكثر دفئًا');
document.getElementById('buyChild').onclick=()=>buy(60,()=>{if(!state.family.includes('child1'))state.family.push('child1');else if(!state.family.includes('child2'))state.family.push('child2')},'انضم طفل جديد إلى العائلة');

let touchActive=false,touchDX=0,touchDY=0;const touch=document.getElementById('touch'),stick=document.getElementById('stick');
function touchMove(e){if(!touchActive)return;const t=e.touches[0],r=touch.getBoundingRect?touch.getBoundingRect():touch.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=t.clientX-cx,dy=t.clientY-cy;const l=Math.hypot(dx,dy),m=38;if(l>m){dx=dx/l*m;dy=dy/l*m}stick.style.transform=`translate(${dx}px,${dy}px)`;touchDX=dx/m;touchDY=dy/m}
touch.addEventListener('touchstart',e=>{touchActive=true;touchMove(e);e.preventDefault()},{passive:false});touch.addEventListener('touchmove',touchMove,{passive:false});touch.addEventListener('touchend',()=>{touchActive=false;touchDX=0;touchDY=0;stick.style.transform='translate(0,0)'},{passive:false});

render();
