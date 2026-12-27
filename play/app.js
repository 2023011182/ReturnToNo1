'use strict';
const $=id=>document.getElementById(id);
const pi=Math.PI,rad=pi/180,clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const stops=[
 ['竹园路南门',10.75,-15,0,5,0],['中轴广场',0,72,0,8,1],
 ['崇德楼前',0,116,0,13,1],['西侧连廊',-108,132,90,6,2],
 ['笃志楼',-33,77,-65,10,2],['笃行楼',33,77,65,10,3],
 ['田径场',-208,92,-90,2,4],['体育馆',-195,173,-12,11,4],
 ['二鉴塘南岸',100,186,8,3,5],['东区林荫道',146,51,0,3,6],
 ['不语餐厅',179,70,140,7,6],['学生公寓',150,165,42,8,7]
];
let portrait=false,reopen=false;
let cam={},draw,block,mode='home',photo=0,shot={},tick=0,toastId,started=false;
const embedded=location.hostname==='appassets.androidplatform.net';
let moving={x:0,z:0},held=new Set(),drag=null,joy=null,fast=false,requestId=0,photoSource='',memoKey='',framePending=false,prevPlace='';
function tell(text,ms=2500){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,ms)}
function stopMoving(){
  held.clear();drag=null;joy=null;moving.x=moving.z=0;$('stick').firstElementChild.style.transform='';
}
function setMode(next){
  stopMoving();mode=next;const home=next==='home',p=next==='photo';
  $('start').hidden=!home;$('hud').hidden=home;$('panorama').hidden=!p;
  $('playcontrols').hidden=p;$('photoctrl').hidden=!p;
  $('exitpano').textContent=started?'回到漫游':'主菜单';
  if(!p){requestId++;$('cube').replaceChildren();photoSource=''}
  $('toast').hidden=true;prevPlace='';
  if(next==='walk')redraw();
}
function nearest(){
  let i=0,d=Infinity;
  stops.forEach((row,j)=>{let v=(cam.x-row[1])**2+(cam.z-row[2])**2;if(v<d){d=v;i=j}});
  return i;
}
function warp(i){
  const [,x,z,yaw,pitch]=stops[i];
  cam={x,y:1.69,z,yaw:yaw*rad,pitch:pitch*rad};
  setMode('walk');saveWalk();
}
function saveWalk(){
  if(!started)return;
  try{localStorage.setItem('fy1:cam1',JSON.stringify(cam))}catch{}
}
function readWalk(){
  try{
    const c=JSON.parse(localStorage.getItem('fy1:cam1'));
    if(c&&[c.x,c.z,c.yaw,c.pitch].every(Number.isFinite)&&Math.abs(c.pitch)<=1.4)return c;
  }catch{}
}
function home(){
  if(mode==='walk')saveWalk();setMode('home');
  if(started)$('begin').textContent='继续漫游 ↗';
}
if(readWalk())$('begin').textContent='继续漫游 ↗';
async function start(){
  if(started){setMode('walk');return}
  $('begin').disabled=$('album').disabled=true;$('status').textContent='正在载入竹园路校区…';
  try{
    const w=await readCampus();block=w.blocked;draw=outdoor($('scene'),w);
    const c=readWalk();started=true;
    if(c&&!block(c.x,c.z)){cam={...c,y:1.69+terrain(c.x,c.z)};setMode('walk')}else warp(0);
    $('status').textContent=embedded?'离线版　·　含全部九处全景':'户外漫游已载入　·　全景按需下载';
    tell('左手移动　右手转向　点左上角换地点',3900);
  }catch(e){console.error(e);$('status').textContent=e.message+'。也可直接看九处全景。'}
  finally{$('begin').disabled=$('album').disabled=false}
}
function redraw(){
  if(portrait||framePending||mode!=='walk'||document.hidden||$('panel').open)return;
  framePending=true;
  requestAnimationFrame(t=>{
    framePending=false;if(portrait||mode!=='walk'||document.hidden||$('panel').open)return;
    const dt=clamp((t-tick)*.001,0,.065);tick=t;
    let x=moving.x+Number(held.has('KeyD'))-Number(held.has('KeyA'));
    let z=moving.z+Number(held.has('KeyW'))-Number(held.has('KeyS'));
    const turn=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
    const tilt=Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'));
    cam.yaw+=turn*dt*1.45;cam.pitch=clamp(cam.pitch+tilt*dt,-1.38,1.38);
    const d=Math.hypot(x,z);
    if(d>.05){
      const v=(fast||held.has('ShiftLeft')||held.has('ShiftRight')?6.8:3.45)*dt/Math.max(1,d);
      const a=cam.yaw,dx=(x*Math.cos(a)+z*Math.sin(a))*v,dz=(z*Math.cos(a)-x*Math.sin(a))*v;
      const steps=Math.ceil(Math.hypot(dx,dz)/.11);
      for(let i=0;i<steps;i++){
        if(!block(cam.x+dx/steps,cam.z))cam.x+=dx/steps;
        if(!block(cam.x,cam.z+dz/steps))cam.z+=dz/steps;
      }
      cam.y=1.69+terrain(cam.x,cam.z);
    }
    const name=stops[nearest()][0];if(name!==prevPlace){$('place').textContent=prevPlace=name}
    draw(cam);
    if(d>.05||turn||tilt)redraw();
  });
}
function paintCube(){
  if(portrait||mode!=='photo')return;
  const fl=Math.max(innerWidth,innerHeight*.93)/(2*Math.tan(shot.fov*rad/2));
  const tr='perspective('+fl+'px) translateZ('+fl+'px) rotateX('+shot.pitch+'deg) rotateY('+shot.yaw+'deg) ';
  for(const el of $('cube').children)el.style.transform=tr+el.dataset.axis+' translateZ(-1023px)';
}
async function openPhoto(i){
  const v=views[(i+views.length)%views.length],id=++requestId;
  if(mode==='walk')saveWalk();
  if(mode!=='photo')setMode('photo');
  $('place').textContent='加载全景…';
  const axes={f:'rotateY(0deg)',r:'rotateY(-90deg)',l:'rotateY(90deg)',b:'rotateY(180deg)',u:'rotateX(-90deg)',d:'rotateX(90deg)'};
  try{
    const imgs=await Promise.all(Object.entries(axes).map(async ([k,a])=>{
      const img=new Image();img.alt='';img.className='face';img.draggable=false;img.dataset.axis=a;
      img.src='./pano/'+v.id+'/'+k+'.jpg';await img.decode();return img;
    }));
    if(requestId!==id)return;
    $('cube').replaceChildren(...imgs);photo=views.indexOf(v);shot={...v};photoSource=v.id;
    $('place').textContent=v.label;paintCube();
  }catch{
    if(requestId!==id)return;
    if(photoSource)$('place').textContent=views[photo].label;
    else if(started)setMode('walk');else home();
    tell('未能加载这处全景，请联网后重试');
  }
}
function panel(which,title){
  if(portrait)return;
  stopMoving();$('title').textContent=title;
  for(const id of ['help','map','journal'])$(id).hidden=id!==which;
  $('panel').showModal();$('panel').scrollTop=0;
}
function map(){
  const pano=mode==='photo';
  $('pins').replaceChildren();
  for(const [j,item] of (pano?views:stops).entries()){
    const el=document.createElement('button');el.type='button';
    if(j===(pano?photo:nearest()))el.className='active';
    if(pano){
      const img=new Image();img.alt='';img.src='./pano/'+item.id+'/s.jpg';el.append(img);
    }
    el.append(pano?item.label:item[0]);
    el.onclick=()=>{$('panel').close();pano?openPhoto(j):warp(j)};
    $('pins').append(el);
  }
  $('map').querySelector('p').textContent=pano?'选择机位，拖动画面环视校园。':'选一处落脚，沿路自由探索。';
  panel('map',pano?'九处全景':'去哪里？');
}
$('begin').onclick=start;$('album').onclick=()=>openPhoto(0);
$('exitpano').onclick=()=>started?setMode('walk'):home();
$('lens').onclick=()=>openPhoto(stops[nearest()][5]);
$('prev').onclick=()=>openPhoto(photo-1);$('next').onclick=()=>openPhoto(photo+1);
$('where').onclick=map;$('home').onclick=home;
$('notes').onclick=()=>{
  const name=mode==='photo'?views[photo].label:stops[nearest()][0];
  memoKey='fy1:note:'+name;$('jname').textContent=name;
  try{$('memo').value=localStorage.getItem(memoKey)||''}catch{$('memo').value=''}
  panel('journal','写下回忆');
};
$('save').onclick=()=>{
  try{
    const text=$('memo').value.trim();if(text)localStorage.setItem(memoKey,text);else localStorage.removeItem(memoKey);
    $('panel').close();tell(text?'回忆已保存在本机':'此处没有保留文字');
  }catch{$('jname').textContent='无法保存，请先复制文字并检查浏览器存储设置'}
};
$('close').onclick=()=>$('panel').close();
$('panel').onclose=()=>{redraw();paintCube()};
$('install').onclick=()=>panel('help','带校园回家');
$('run').onclick=()=>{fast=!fast;$('run').textContent=fast?'跑步':'步行';$('run').setAttribute('aria-pressed',String(fast))};
const stick=$('stick');
function moveStick(e){
  const rect=stick.getBoundingClientRect();
  let dx=e.clientX-rect.x-rect.width/2,dy=e.clientY-rect.y-rect.height/2;
  const r=rect.width*.315,fac=Math.max(r,Math.hypot(dx,dy));
  moving.x=dx/fac;moving.z=-dy/fac;
  stick.firstElementChild.style.transform='translate('+r*moving.x+'px,'+(-r*moving.z)+'px)';redraw();
}
stick.onpointerdown=e=>{if(portrait||joy!==null)return;joy=e.pointerId;stick.setPointerCapture(joy);moveStick(e)};
stick.onpointermove=e=>{if(joy===e.pointerId)moveStick(e)};
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
  if(joy!==e.pointerId)return;joy=null;moving.x=moving.z=0;stick.firstElementChild.style.transform='';saveWalk()
};
for(const el of [$('scene'),$('panorama')]){
  el.onpointerdown=e=>{
    if(portrait||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const f=100/Math.max(innerWidth,innerHeight*.86),dx=(e.clientX-drag.x)*f,dy=(e.clientY-drag.y)*f;
    drag.x=e.clientX;drag.y=e.clientY;
    if(mode==='walk'){cam.yaw-=dx*rad;cam.pitch=clamp(cam.pitch+dy*rad,-1.38,1.38);redraw()}
    if(mode==='photo'&&photoSource){shot.yaw-=dx;shot.pitch=clamp(shot.pitch+dy,-86,86);paintCube()}
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(drag&&drag.id===e.pointerId){drag=null;saveWalk()}};
}
addEventListener('keydown',e=>{
  if(portrait||$('panel').open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(mode!=='home'&&e.code==='Escape')home();
  if(mode!=='home'&&e.code==='KeyM')map();
  if(mode!=='walk')return;
  if(/^(Key[WASD]|Arrow(Left|Up|Down|Right)|Shift(Left|Right))$/.test(e.code)){
    e.preventDefault();held.add(e.code);redraw();
  }
});
addEventListener('keyup',e=>{if(held.delete(e.code))saveWalk()});
addEventListener('blur',()=>{stopMoving();saveWalk()});
// The manifest and Android request landscape. The web fallback also pauses in portrait
// on browsers that ignore the manifest. Closing a modal temporarily keeps its form values.
const coarse=matchMedia('(pointer:coarse)'), vertical=matchMedia('(orientation:portrait)');
const mobile=embedded||/iPhone|iPod|iPad|Android|Mobile/i.test(navigator.userAgent);
function checkOrientation(){
  const next=(mobile||coarse.matches||navigator.maxTouchPoints>1)&&vertical.matches;
  if(portrait!==next){
    portrait=next;
    stopMoving();tick=performance.now();
    if(portrait){
      saveWalk();reopen=$('panel').open;
      if(reopen){document.activeElement?.blur();$('panel').close()}
      $('toast').hidden=true;
    }
    $('rotate').hidden=!portrait;
    document.body.classList.toggle('portrait',portrait);
    for(const id of ['start','game'])$(id).inert=portrait;
    if(!portrait&&reopen){reopen=false;$('panel').showModal()}
  }
  if(!portrait){redraw();paintCube()}
}
async function preferLandscape(){
  if(embedded||(!mobile&&!coarse.matches))return;
  const root=document.documentElement;
  const fullscreen=root.requestFullscreen||root.webkitRequestFullscreen;
  if(!document.fullscreenElement&&!document.webkitFullscreenElement&&fullscreen){
    try{await fullscreen.call(root)}catch{}
  }
  if(screen.orientation?.lock)try{await screen.orientation.lock('landscape')}catch{}
  checkOrientation();
}
if(vertical.addEventListener)vertical.addEventListener('change',checkOrientation);
else vertical.addListener(checkOrientation);
addEventListener('resize',checkOrientation);
addEventListener('pageshow',checkOrientation);
for(const button of [$('begin'),$('album')])button.addEventListener('click',preferLandscape,{capture:true});
document.addEventListener('fullscreenchange',checkOrientation);
document.addEventListener('webkitfullscreenchange',checkOrientation);
checkOrientation();
document.addEventListener('visibilitychange',()=>{stopMoving();saveWalk();redraw()});
addEventListener('pagehide',saveWalk);
$('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();saveWalk();stopMoving();home();$('status').textContent='图形资源已释放，请刷新页面继续漫游'});
$('scene').addEventListener('webglcontextrestored',()=>location.reload());
if(embedded){
  $('install').textContent='操作说明';
  $('status').textContent='离线版　·　含全部九处全景';
  for(const node of $('help').children){
    if(node.textContent==='游玩方式')break;
    node.hidden=true;
  }
}
const registration=(!embedded&&'serviceWorker' in navigator&&isSecureContext)?navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);
async function cacheSite(full){
  const status=$('cacheText');status.textContent='正在准备…';
  $('cacheAll').disabled=$('cacheBase').disabled=true;
  try{
    const reg=await registration;
    if(!reg?.active)throw Error('需要用 Safari 或 Chrome 打开 HTTPS 页面');
    const channel=new MessageChannel();
    await new Promise((ok,bad)=>{
      let timeout;
      function arm(){clearTimeout(timeout);timeout=setTimeout(()=>bad(Error('连接超时，请重试')),60000)}
      arm();
      channel.port1.onmessage=({data})=>{
        arm();
        if(data.error||data.done){clearTimeout(timeout);channel.port1.close();data.error?bad(Error(data.error)):ok()}
        else status.textContent='保存进度　'+data.i+' / '+data.n;
      };
      reg.active.postMessage({type:'cache',full},[channel.port2]);
    });
    status.textContent=full?'漫游和九处全景已保存，可离线打开。':'户外漫游已保存，可离线打开。';
  }catch(e){status.textContent=e.message}
  finally{$('cacheAll').disabled=$('cacheBase').disabled=false}
}
$('cacheAll').onclick=()=>cacheSite(true);$('cacheBase').onclick=()=>cacheSite(false);
