'use strict';
(() => {
const $=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const on=(el,type,fn,opt)=>el.addEventListener(type,fn,opt)
const pad=i=>String(i).padStart(2,'0')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const motion=()=>reduce.matches?'instant':'smooth'
const wrap=(i,n)=>(i+n)%n
let toastTimer
function say(text) {
  const toast=$('.toast')
  clearTimeout(toastTimer)
  toast.hidden=false
  toast.textContent=text
  toastTimer=setTimeout(()=>{toast.hidden=true},3600)
}
function swipe(el,fn) {
  let origin
  on(el,'touchstart',e=>{
    if(e.touches.length!==1||e.target.closest('button,a,input,nav')){origin=null;return}
    origin=e.touches[0]
  },{passive:true})
  on(el,'touchend',e=>{
    if(!origin||e.touches.length)return
    const end=e.changedTouches[0], dx=origin.clientX-end.clientX,dy=origin.clientY-end.clientY
    origin=null
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.8)fn(Math.sign(dx))
  },{passive:true})
  on(el,'touchcancel',()=>{origin=null})
}
const menu=$('#mainNav'),burger=$('.burger')
function nav(show){
  menu.classList.toggle('menu-expanded',show)
  burger.setAttribute('aria-expanded',String(show))
  burger.setAttribute('aria-label',show?'关闭导航':'打开导航')
}
on(burger,'click',()=>nav(!menu.classList.contains('menu-expanded')))
on(document,'click',ev=>{if(!burger.contains(ev.target))nav(false)})
on(document,'focusin',ev=>{if(!ev.target.closest('header'))nav(false)})
on(document,'keydown',ev=>{
  if(ev.key==='Escape'&&menu.classList.contains('menu-expanded')){nav(false);burger.focus()}
})
const hero=$('.hero'),scene=$('#scene'),steps=all('.ticks button')
let at=0,requested=0,sceneAttempt=0
function moveHero(to){
  const i=wrap(to,steps.length),id=++sceneAttempt
  requested=i
  if(at===i)return
  const item=steps[i], frame=new Image()
  frame.width=1920; frame.height=1080;frame.alt=item.dataset.alt
  frame.className='in'
  frame.onload=()=>{
    if(id!==sceneAttempt)return
    at=i
    const old=all('img',scene)
    scene.appendChild(frame)
    frame.getBoundingClientRect()
    frame.classList.remove('in')
    steps.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
    $('#spot').textContent=item.dataset.title
    setTimeout(()=>old.forEach(img=>img.remove()),reduce.matches?0:720)
  }
  frame.onerror=()=>{if(id===sceneAttempt){requested=at;say('这张实景暂时没有加载成功，请重试。')}}
  frame.src=item.dataset.url
}
steps.forEach((s,i)=>on(s,'click',()=>moveHero(i)))
on($('#prev'),'click',()=>moveHero(requested-1))
on($('#next'),'click',()=>moveHero(requested+1))
on($('.scene-controls'),'keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveHero(requested+(e.key==='ArrowLeft'?-1:1))}
})
swipe(hero,d=>moveHero(requested+d))
const strip=$('#photos'),pics=all('.photo'),back=$('#backGallery'),forward=$('#nextGallery')
let scheduled=false
function galleryState(){
  const pitch=pics[1].offsetLeft-pics[0].offsetLeft
  const per=Math.max(1,Math.round(strip.clientWidth/pitch))
  const end=strip.scrollWidth-strip.clientWidth
  const index=strip.scrollLeft>=end-2?pics.length-per:Math.max(0,Math.round(strip.scrollLeft/pitch))
  return {index,per,pitch,end}
}
function indicators(){
  const {index,per,end}=galleryState()
  $('#position').textContent=pad(index+1)+' — '+pad(Math.min(index+per,pics.length))+' / '+pad(pics.length)
  back.disabled=strip.scrollLeft<2
  forward.disabled=strip.scrollLeft>=end-2
  scheduled=false
}
function go(d){
  const {index,pitch,per,end}=galleryState()
  strip.scrollTo({left:Math.min(end,Math.max(0,(index+d*per)*pitch)),behavior:motion()})
}
on(strip,'scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(indicators)}},{passive:true})
on(window,'resize',indicators)
on(back,'click',()=>go(-1))
on(forward,'click',()=>go(1))
on(strip,'keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}
})
indicators()
const viewer=$('#viewer'),big=$('#full'),busy=$('.loading')
let showing=0,photoAttempt=0
function showPicture(num){
  const i=wrap(num,pics.length),p=pics[i],id=++photoAttempt
  showing=i
  $('#counter').textContent=pad(i+1)+' / '+pad(pics.length)
  $('#photoTitle').textContent=p.dataset.title
  $('#story').textContent=p.dataset.detail
  big.src=$('img',p).src
  big.alt=$('img',p).alt
  busy.textContent='正在载入大图…'
  busy.hidden=true
  const img=new Image()
  const wait=setTimeout(()=>{if(id===photoAttempt)busy.hidden=false},360)
  img.onload=()=>{clearTimeout(wait);if(id!==photoAttempt)return;big.src=img.src;busy.hidden=true}
  img.onerror=()=>{clearTimeout(wait);if(id!==photoAttempt)return;busy.hidden=false;busy.textContent='当前为预览图'}
  img.src=p.href
}
pics.forEach((p,i)=>on(p,'click',e=>{
  if(!viewer.showModal||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  showPicture(i)
  viewer.showModal()
}))
on($('#lastPhoto'),'click',()=>showPicture(showing-1))
on($('#nextPhoto'),'click',()=>showPicture(showing+1))
on(viewer,'keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPicture(showing+(e.key==='ArrowLeft'?-1:1))}
})
on(viewer,'close',()=>{photoAttempt++;busy.hidden=true;big.removeAttribute('src')})
swipe(viewer,d=>showPicture(showing+d))
all('[data-close]').forEach(b=>on(b,'click',()=>b.closest('dialog').close()))
all('dialog').forEach(d=>on(d,'click',e=>{
  if(e.target!==d)return
  const box=d.getBoundingClientRect()
  if(d===viewer||e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close()
}))
const tabs=all('[role=tab]')
function selectTab(which){
  tabs.forEach((el,i)=>{
    el.setAttribute('aria-selected',String(i===which))
    el.tabIndex=i===which?0:-1
    $('#'+el.getAttribute('aria-controls')).hidden=i!==which
  })
}
tabs.forEach((el,i)=>{
  on(el,'click',()=>selectTab(i))
  on(el,'keydown',e=>{
    if(!['Home','End','ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:wrap(i+(e.key==='ArrowLeft'?-1:1),tabs.length)
    selectTab(n);tabs[n].focus()
  })
})
const slider=$('#split')
function divide(){
  const v=Number(slider.value)
  $('#reveal').style.setProperty('--split',v+'%')
  $('.left-label').hidden=v<25
  $('.right-label').hidden=v>75
  slider.setAttribute('aria-valuetext','收起画面占 '+v+'%，展开画面占 '+(100-v)+'%')
}
on(slider,'input',divide)
divide()
const sharing=$('#sharing'),page=$('#pageurl').textContent.trim(),feedback=$('.dialog-feedback')
all('[data-share]').forEach(el=>on(el,'click',()=>{
  feedback.textContent=''
  if(sharing.showModal)sharing.showModal()
  else window.prompt('复制下载页链接',page)
}))
if(typeof navigator.share==='function'){
  $('#nativeShare').hidden=false
  on($('#nativeShare'),'click',async()=>{
    try{await navigator.share({title:'重返一中',text:'再走一遍放学的路。',url:page})}
    catch(e){if(e.name!=='AbortError')feedback.textContent='请复制链接后发送给同学。'}
  })
}
all('[data-copy]').forEach(b=>on(b,'click',async()=>{
  const target=$('#'+b.dataset.copy),text=target.textContent.trim()
  let ok=false
  try{await navigator.clipboard.writeText(text);ok=true}
  catch{
    const selection=window.getSelection(),range=document.createRange()
    range.selectNodeContents(target)
    selection.removeAllRanges();selection.addRange(range)
    try{ok=document.execCommand('copy')}catch{}
    if(ok)selection.removeAllRanges()
  }
  const tip=ok?(b.dataset.copy==='pageurl'?'下载页链接已复制':'已复制'):'已选中，请手动复制'
  if(b.closest('dialog'))feedback.textContent=tip
  else say(tip)
}))
// Direct download links work independently of the public release metadata service.
async function metadata(){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),6600)
  try{
    const r=await fetch('https://api.github.com/repos/2023011182/ReturnToNo1/releases/latest',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,cache:'no-cache'})
    if(!r.ok)return
    const info=await r.json()
    const asset=info.assets?.find(a=>a.name==='ReturnToNo1-Setup.exe'&&a.state==='uploaded')
    if(!asset||!Number.isSafeInteger(asset.size)||asset.size<=0||info.draft||info.prerelease||!/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(info.tag_name))return
    all('[data-version]').forEach(el=>el.textContent=info.tag_name)
    all('[data-size]').forEach(el=>{el.textContent=(asset.size/1000000).toFixed(1)+' MB';el.hidden=false})
    const time=new Date(info.published_at)
    if(!isNaN(time)){
      const date=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(time)
      all('[data-date]').forEach(el=>{el.textContent=date.replaceAll('/','.')+' 发布';el.hidden=false})
    }
    if(/^sha256:[a-f0-9]{64}$/i.test(asset.digest)){
      $('#sha').textContent=asset.digest.slice(7)
      $('#hasharea').hidden=false
    }
  }catch{}finally{clearTimeout(timer)}
}
metadata()
})()
