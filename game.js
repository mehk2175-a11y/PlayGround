(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W=1280;const H=720,keys={left:false,right:false,jump:false,web:false};
const portrait=new Image();portrait.src='assets/spiderman.png';
let state='menu',level=0,unlocked=Number(localStorage.getItem('spiderUnlocked')||0),coins=0,webAmmo=5,lives=3,cam=0,toastTimer;
let player,platforms,stars,enemies,shots,goal,particles=[];
function resizeCanvas(){const wrap=document.getElementById('gameWrap'),width=Math.max(1,Math.round(H*wrap.clientWidth/wrap.clientHeight));if(width!==W){W=width;canvas.width=W}}
window.addEventListener('resize',resizeCanvas,{passive:true});
const levelNames=['حديقة التقطيع','أسطح المدينة','برج النجوم'];
const levelColors=[['#67b9ed','#e8fbff','#79ae53'],['#7eb6df','#eff8ff','#cf7f58'],['#718bd1','#f7f8ff','#9a77ba']];
function makeLevel(n){
 const len=[1750,2100,2450][n]; platforms=[];stars=[];enemies=[];shots=[];particles=[];
 const add=(x,y,w,h=24)=>platforms.push({x,y,w,h});
 add(0,630,330,90); add(390,580,220,140); add(680,520,180,200); add(920,610,180,110); add(1160,560,240,160); add(1490,500,260,220);
 if(n===1){add(210,500,120,24);add(470,420,130,24);add(760,360,150,24);add(1050,450,130,24);add(1390,390,150,24);add(1740,520,360,200)}
 if(n===2){add(170,520,140,24);add(360,450,140,24);add(550,570,120,24);add(730,470,150,24);add(940,390,130,24);add(1130,520,150,24);add(1340,430,150,24);add(1540,350,170,24);add(1770,480,160,24);add(2000,560,450,160)}
 if(n===0){for(let i=0;i<12;i++)stars.push({x:260+i*120+(i%3)*25,y:[430,350,490,310,420][i%5],got:false})}
 if(n===1){for(let i=0;i<16;i++)stars.push({x:220+i*105+(i%4)*20,y:[330,410,280,470][i%4],got:false})}
 if(n===2){for(let i=0;i<20;i++)stars.push({x:180+i*106,y:[300+(i%5)*38,420-(i%4)*25][i%2],got:false})}
 const ex=n===0?[520,1000,1260]:n===1?[430,820,1210,1800]:[360,760,1180,1480,1840];
 ex.forEach((x,i)=>enemies.push({x,y:580-(n===2&&i%2?100:0),vx:(i%2?-.7:.7)*(n+1),r:24,alive:true,home:x}));
 player={x:90,y:510,w:68,h:92,vx:0,vy:0,onGround:false,facing:1,inv:0};coins=0;webAmmo=5;lives=3;cam=0;
 goal={x:len-120,y:n===2?470:530,w:72,h:125};
 updateHUD();
}
function updateHUD(){document.getElementById('coins').textContent=coins;document.getElementById('webs').textContent=webAmmo;document.getElementById('hearts').textContent='♥ '.repeat(lives).trim();}
function toast(text){const t=document.getElementById('toast');t.textContent=text;t.classList.add('toast-show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('toast-show'),1300)}

function buttonControls(){document.querySelectorAll('.control-btn').forEach(b=>{const k=b.dataset.key;const down=e=>{e.preventDefault();keys[k]=true;b.classList.add('pressed')};const up=e=>{e.preventDefault();keys[k]=false;b.classList.remove('pressed')};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)})}
buttonControls();
window.addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))keys.left=true;if(['ArrowRight','d','D'].includes(e.key))keys.right=true;if(['ArrowUp','w','W',' '].includes(e.key))keys.jump=true;if(['x','X','z','Z'].includes(e.key))keys.web=true});
window.addEventListener('keyup',e=>{if(['ArrowLeft','a','A'].includes(e.key))keys.left=false;if(['ArrowRight','d','D'].includes(e.key))keys.right=false;if(['ArrowUp','w','W',' '].includes(e.key))keys.jump=false;if(['x','X','z','Z'].includes(e.key))keys.web=false});

function webShot(){if(webAmmo<=0)return;webAmmo--;shots.push({x:player.x+player.facing*45,y:player.y+32,vx:player.facing*13,life:90});updateHUD();playTone(480,.06)}
let wasJump=false,wasWeb=false;
function update(){
 if(state!== 'play')return;
 if(keys.jump&&!wasJump&&player.onGround){player.vy=-15;player.onGround=false;playTone(260,.12)}wasJump=keys.jump;
 if(keys.web&&!wasWeb){webShot()}wasWeb=keys.web;
 if(keys.left){player.vx-=.9;player.facing=-1}if(keys.right){player.vx+=.9;player.facing=1}
 player.vx*=.82;player.vx=Math.max(-8,Math.min(8,player.vx));player.vy+=.72;
 player.x+=player.vx;player.y+=player.vy;player.onGround=false;
 player.x=Math.max(0,Math.min(player.x,[1750,2100,2450][level]-80));
 platforms.forEach(p=>{if(player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h<=p.y+26&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true}});
 if(player.y>H+180)hurt();
 stars.forEach(s=>{if(!s.got&&Math.hypot(player.x+29-s.x,player.y+35-s.y)<48){s.got=true;coins++;updateHUD();playTone(700,.08);if(coins===stars.length)toast('جمع كل النجوم!')}});
 enemies.forEach(e=>{if(!e.alive)return;e.x+=e.vx;if(Math.abs(e.x-e.home)>90)e.vx*= -1;
  if(Math.hypot(player.x+29-e.x,player.y+40-(e.y-10))<48&&player.inv<=0){hurt()}
 });
 shots.forEach(s=>{s.x+=s.vx;s.life--;enemies.forEach(e=>{if(e.alive&&Math.abs(s.x-e.x)<35&&Math.abs(s.y-e.y)<45){e.alive=false;s.life=0;coins+=2;updateHUD();playTone(620,.1);toast('أمسكت ببطء الشارع!')}})});shots=shots.filter(s=>s.life>0);
 player.inv=Math.max(0,player.inv-1);
 if(Math.abs(player.x-goal.x)<70&&Math.abs(player.y+40-(goal.y+60))<100){winLevel()}
 cam+=(player.x+player.w/2-W/2-cam)*.08;cam=Math.max(0,Math.min(cam,[1750,2100,2450][level]-W));
}
function hurt(){if(player.inv>0)return;lives--;player.inv=100;playTone(150,.25);updateHUD();if(lives<=0){toast('حاول مرة أخرى!');state='menu';showMenu()}else{player.x=90;player.y=510;player.vx=0;player.vy=0}}
function winLevel(){if(state!== 'play')return;state='menu';unlocked=Math.max(unlocked,Math.min(2,level+1));localStorage.setItem('spiderUnlocked',unlocked);toast(level===2?'أنقذت المدينة كلها!':'مستوى مكتمل!');setTimeout(showMenu,300)}

function roundRect(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function star(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(performance.now()/900);ctx.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;let px=Math.cos(a)*q,py=Math.sin(a)*q;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle='#ffd85a';ctx.strokeStyle='#f29a35';ctx.lineWidth=4;ctx.fill();ctx.stroke();ctx.restore()}
function draw(){
 const [sky,light,ground]=levelColors[level]||levelColors[0];
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,sky);grad.addColorStop(1,light);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(-cam*.25,0);drawWorld(level);ctx.restore();
 ctx.save();ctx.translate(-cam,0);platforms.forEach(p=>drawPlatform(p));stars.forEach(s=>{if(!s.got)star(s.x,s.y,20)});enemies.forEach(e=>{if(e.alive)drawEnemy(e)});drawGoal();shots.forEach(s=>{ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(s.x-s.vx*3,s.y);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.fillStyle='#eafaff';ctx.beginPath();ctx.arc(s.x,s.y,7,0,7);ctx.fill()});drawPlayer();ctx.restore();
}
function drawWorld(n){
 ctx.fillStyle=n===1?'#668eb1':'#d4edf4';ctx.globalAlpha=.65;
 for(let i=-2;i<8;i++){let x=i*240+((n===2)?20:0),bh=190+(i%3)*55;ctx.fillStyle=n===2?'#536a9c':'#74a2ba';ctx.fillRect(x,H-bh,bh*.7,bh);ctx.fillStyle='#bce7f2';for(let yy=H-bh+25;yy<H-20;yy+=38)for(let xx=x+18;xx<x+bh*.7-10;xx+=32)ctx.fillRect(xx,yy,14,20)}ctx.globalAlpha=1;
 if(n===0){ctx.fillStyle='#57a85a';ctx.fillRect(0,600,2200,120);for(let i=0;i<30;i++){ctx.fillStyle=i%2?'#76c66b':'#8bd477';ctx.beginPath();ctx.arc(i*75,590+(i%3)*12,28,0,7);ctx.fill()}}
}
function drawPlatform(p){ctx.fillStyle=level===0?'#d0a66b':'#9ba8ad';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle=level===0?'#70ae52':'#7fc263';ctx.fillRect(p.x,p.y,p.w,18);ctx.fillStyle='#fff4';for(let x=p.x+15;x<p.x+p.w;x+=35)ctx.fillRect(x,p.y+42,5,14)}
function drawPlayer(){const x=player.x,y=player.y;ctx.save();ctx.translate(x+34,y+46);ctx.scale(1.12,1.12);if(player.facing<0)ctx.scale(-1,1);ctx.translate(-29,-41);
 ctx.fillStyle='#ff475d';ctx.beginPath();ctx.ellipse(29,42,25,38,0,0,7);ctx.fill();ctx.fillStyle='#184f9b';ctx.fillRect(5,38,48,25);ctx.fillStyle='#ff475d';ctx.fillRect(0,66,22,10);ctx.fillRect(36,66,22,10);ctx.fillRect(0,17,15,7);ctx.fillRect(43,17,15,7);
 ctx.save();ctx.beginPath();ctx.arc(29,14,17,0,7);ctx.clip();if(portrait.complete)ctx.drawImage(portrait,12,-4,34,38);ctx.restore();ctx.restore();
}
function drawEnemy(e){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#5f3c83';ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-8,-5,5,9,.4,0,7);ctx.ellipse(8,-5,5,9,-.4,0,7);ctx.fill();ctx.fillStyle='#e9c75a';ctx.beginPath();ctx.moveTo(-12,-20);ctx.lineTo(-22,-38);ctx.lineTo(-3,-24);ctx.moveTo(12,-20);ctx.lineTo(22,-38);ctx.lineTo(3,-24);ctx.fill();ctx.restore()}
function drawGoal(){ctx.fillStyle='#2e63ad';ctx.fillRect(goal.x,goal.y,goal.w,goal.h);ctx.fillStyle='#78b5ee';ctx.beginPath();ctx.arc(goal.x+36,goal.y+32,26,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 34px Tahoma';ctx.textAlign='center';ctx.fillText('★',goal.x+36,goal.y+44)}

let audioCtx;function initAudio(){if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume()}
function playTone(freq,dur){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.025,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}
let musicTimer;function startMusic(){initAudio();clearInterval(musicTimer);let i=0;const notes=[261,329,392,329,294,349,440,349];musicTimer=setInterval(()=>{if(state==='play'&&audioCtx){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='triangle';o.frequency.value=notes[i++%notes.length];g.gain.setValueAtTime(.012,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.8);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.8)}},900)}

function showMenu(){state='menu';const menu=document.getElementById('menu');menu.classList.remove('hidden');const row=document.getElementById('levelRow');row.innerHTML='';for(let i=0;i<3;i++){const b=document.createElement('button');b.className='level-btn'+(i>unlocked?' locked':'');b.innerHTML=`<b>${i+1}</b><span>${levelNames[i]}</span>`;b.onclick=()=>{if(i<=unlocked){level=i;makeLevel(i);showReady()}};row.appendChild(b)}}
function showReady(){if(level>unlocked)return;document.getElementById('menu').classList.add('hidden');state='play';toast('المستوى '+(level+1)+' — انطلق!')}
document.getElementById('playBtn').onclick=()=>{initAudio();startMusic();level=Math.min(level,unlocked);makeLevel(level);showReady()};
function frame(){update();draw();requestAnimationFrame(frame)}
resizeCanvas();makeLevel(0);
showMenu();frame();
})();