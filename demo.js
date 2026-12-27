// SPDX-License-Identifier: MPL-2.0
'use strict';
(()=>{
const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s)
const vid=all('.stage video'),versions=all('.versions button'),overlay=one('.stage svg')
const play=one('#play'),pos=one('#pos'),clock=one('#clock'),meta=one('.bayHint')
const stamp=t=>'00:'+t.toFixed(2).padStart(5,'0')
const marks=window.cutnoteExample
const notes=marks.map(({at,start,end,text},i)=>{
 const b=document.createElement('button'),scope=document.createElement('span')
 b.className='note'
 scope.textContent=start==null?'单帧　'+stamp(at):start===0?'整片　10 秒':'片段　'+stamp(start)+' – '+stamp(end)
 b.append(scope,text);meta.before(b)
 const cue=document.createElement('i')
 cue.style.left=(start??at)*10+'%'
 if(start!=null){
   cue.className=start===0?'whole':'span'
   cue.style.width=(end-start)*10+'%'
 }
 one('.cues').append(cue)
 return b
})
let index=0,selected=0,target=marks[0].at,drawn=-1
// The website illustrates Enterprise tools. The Personal tour below uses only rings.
const svgNS='http://www.w3.org/2000/svg'
function shape(parent,type,attrs){
 const el=document.createElementNS(svgNS,type)
 for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val)
 parent.append(el)
 return el
}
function ring(parent,id,i=0){
 const [cx,cy,rx,ry]=marks[id].rings[i]
 shape(parent,'ellipse',{cx,cy,rx,ry,pathLength:1})
}
function annotate(id){
 if(id===drawn)return
 drawn=id;overlay.replaceChildren()
 if(id<0)return
 const arrow=(x,y,a,b)=>{
  const angle=Math.atan2(b-y,a-x),wing=t=>[a-23*Math.cos(angle+t),b-23*Math.sin(angle+t)]
  shape(overlay,'path',{d:'M'+[x,y]+' L'+[a,b],pathLength:1})
  shape(overlay,'polygon',{points:[wing(-.45),[a,b],wing(.45)].join(' ')})
 }
 const pen=d=>shape(overlay,'path',{d,pathLength:1})
 const label=(x,y,text)=>{
  const g=shape(overlay,'g',{'class':'inkLabel',transform:'translate('+x+' '+y+')'})
  shape(g,'rect',{width:text.length*30+36,height:54,rx:13})
  shape(g,'text',{x:18,y:37}).textContent=text
 }
 const box=(x,y,width,height)=>shape(overlay,'rect',{x,y,width,height,rx:5,pathLength:1})
 switch(id){
  case 0:
   ring(overlay,0)
   arrow(185,179,261,249);label(55,116,'改成米白')
   pen('M338 111 Q391 99 445 124 Q492 144 512 208')
   arrow(551,102,480,142);label(526,39,'保留红色')
   break
  case 1:
   box(308,417,88,108);arrow(214,430,293,459);label(44,377,'倒影同步改色')
   pen('M529 477 Q554 457 578 474 T626 471 T676 468')
   label(690,422,'保留波光')
   break
  case 2:
   box(636,207,106,81);arrow(803,133,741,200);label(719,70,'去掉闪光')
   break
  case 3:
   ring(overlay,3);arrow(393,320,457,248);label(244,329,'移除这只鸟')
   pen('M579 166 Q605 173 639 164 M695 85 Q723 94 750 82')
   label(721,132,'保留这两只')
   break
  case 4:
   ring(overlay,4);arrow(702,198,534,259);label(612,133,'全片统一米白色')
 }
}
const active=()=>vid[index]
function update(){
 const v=active(),t=v.readyState?v.currentTime:target
 clock.textContent='00:'+t.toFixed(2).padStart(5,'0');pos.value=t
 play.setAttribute('aria-label',v.paused?'播放':'暂停')
 play.querySelector('path').setAttribute('d',v.paused?'M4 2L18 10 4 18Z':'M3 2H8V18H3ZM12 2H17V18H12Z')
 notes.forEach((b,i)=>b.setAttribute('aria-pressed',selected===i))
 versions.forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
 all('.cues i').forEach((cue,i)=>cue.classList.toggle('current',selected===i))
 const match=marks.findIndex(m=>Math.abs(t-m.at)<.019)
 annotate(index===0&&v.paused&&(!v.readyState||!v.seeking)?match:-1)
}
function jump(i,t){
 active().pause();target=t;index=i
 vid.forEach((v,j)=>{v.style.visibility=i===j?'visible':'hidden'})
 const v=active();if(v.readyState)v.currentTime=t;else loadClip(v)
 update()
}
notes.forEach((b,i)=>b.onclick=()=>{
 selected=i
 jump(0,marks[i].at)
 meta.textContent='点「改稿」查看同一帧的修改效果。'
})
versions.forEach((b,i)=>b.onclick=()=>{
 if(index===i)return
 jump(i,active().readyState?active().currentTime:target)
 meta.textContent=i?'正在看改稿。点「原片」回看同一帧。':'正在看原片。点「改稿」对照。'
})
pos.oninput=()=>{selected=marks.findIndex(m=>Math.abs(m.at-pos.value)<.019);jump(index,+pos.value)}
vid.forEach(v=>{
 v.onloadedmetadata=()=>{if(v===active())v.currentTime=target}
 for(const e of ['pause','play','seeked','timeupdate','loadeddata'])v.addEventListener(e,update)
 v.onerror=()=>{meta.textContent='视频未能加载，请检查网络后点播放重试。'}
})
// Use a local blob so frame seeks also work on hosts without range requests.
async function loadClip(v){
 if(v.src&&!v.error)return
 if(v.pending)return v.pending
 const wait=setTimeout(()=>{if(v===active())meta.textContent='正在加载高清样片…'},450)
 v.addEventListener('loadeddata',()=>{
  clearTimeout(wait)
  if(v===active()&&meta.textContent.includes('加载高清'))meta.textContent=index?'点「原片」回看同一帧。':'点一条意见查看位置，再切换到「改稿」对比。'
 },{once:true})
 v.addEventListener('error',()=>clearTimeout(wait),{once:true})
 v.pending=(async()=>{
  if(location.protocol==='file:'){v.src=v.dataset.src;return}
  try{
   const response=await fetch(v.dataset.src)
   if(!response.ok)throw Error()
   v.src=URL.createObjectURL(await response.blob())
  }catch{v.src=v.dataset.src}
 })()
 await v.pending;v.pending=null
}
loadClip(active())
play.onclick=one('.stage').onclick=async()=>{
 const v=active()
 if(!v.paused){v.pause();return}
 selected=-1;update()
 try{if(!v.src||v.error)await loadClip(v);if(active()===v)await v.play()}catch{meta.textContent='请重新点播放。'}
}
update()
initTour()

// This walkthrough uses sample frames only and never calls an assistant.
function initTour(){
 const tour=one('.tour'), get=s=>tour.querySelector(s)
 const first='poster.jpg?v=5', second='after.jpg?v=5'
 const steps=[
  ['打开','开始审片。','已打开《归帆》第 1 版。请在画面上圈选，写下要求后点「添加意见」。','第 1 版',first,0,'暂停在三张帆同时出现的画面。'],
  ['圈选','开始审片。','已打开《归帆》第 1 版。','已同步 · 1 条',first,0,'船尾这张帆改成米白色，另外两张不动。',true],
  ['交接','审完了。先改第一个镜头，保留原片。','收到标注图。我会只改船尾帆，另存为第 2 版。','Agent 已读',first,0,'第 1 版 · 只调整圈中的帆。',true],
  ['对比','审完了。先改第一个镜头，保留原片。','第 2 版已交回。第一个镜头的船尾帆已改为米白色，另外两张保留红色。','收到改稿 · 第 2 版',second,0,'对照原片，确认船帆颜色。添加为新版，继续审片。'],
  ['再改','审完了。其他镜头也换成米白帆，再去掉这只鸟。','我会统一船尾帆的颜色。只移除飞过主帆的这只鸟，保留远处两只。','第 2 版 · 片段','shots/bird.jpg',3,'00:03.32 – 00:06.64　移除圈中的飞鸟。',true],
  ['验收','审完了。其他镜头也换成米白帆，再去掉这只鸟。','第 3 版已交回。请播放这一段，检查飞鸟经过主帆的位置。','收到改稿 · 第 3 版','shots/bird-after.jpg',3,'船尾帆已统一为米白色。主帆前的鸟已移除。']
 ]
 const toggle=get('.tourPlay'),shot=get('.tourShot'),ink=get('svg')
 let current=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,timer
 const tabs=steps.map(([name],i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>{playing=false;render(i)}
  get('.tourSteps').append(button)
  return button
 })
 function schedule(){
  clearTimeout(timer)
  toggle.textContent=playing?'暂停演示':current===steps.length-1?'重新播放':'播放演示'
  if(playing&&visible&&!document.hidden)timer=setTimeout(()=>{
   if(current===steps.length-2)playing=false
   render(current+1)
  },3400)
 }
 function render(i){
  current=i
  const [,message,reply,status,src,id,caption,draw]=steps[i]
  tabs.forEach((el,n)=>el.setAttribute('aria-pressed',n===i))
  get('.request').textContent=message
  get('.answer').textContent=reply
  get('.tourState').textContent=status
  get('.timecode').textContent='归帆　'+stamp(marks[id].at)
  get('.tourNote').textContent=caption
  shot.alt=caption
  if(shot.getAttribute('src')!==src)shot.src=src
  ink.replaceChildren()
  if(draw)ring(ink,id)
  schedule()
 }
 toggle.onclick=()=>{
  playing=!playing
  if(playing&&current===steps.length-1)render(0)
  else schedule()
 }
 render(0)
 document.addEventListener('visibilitychange',schedule)
 new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.45;schedule()},{threshold:[0,.45]}).observe(tour)
}
})();
const $=id=>document.getElementById(id)
if(location.protocol==='file:'){
 for(const a of document.querySelectorAll('a[href^="app/"]'))a.href=a.href.replace(/app\/(?=\?|$)/,'app/index.html')
}
const teamView=[$('context').querySelector('h3').textContent,$('context').querySelector('p').textContent,
 [...$('quotes').children].map(el=>[el.firstElementChild.textContent,el.lastChild.textContent]),
 $('decision').firstElementChild.textContent,$('decision').lastElementChild.textContent]
function view(client){
 $('internal').setAttribute('aria-pressed',String(!client))
 $('external').setAttribute('aria-pressed',String(client))
 const data=client?['客户只看本次分享的版本','客户只看到自己的意见和相关回复。团队内部讨论以及其他客户的意见均不可见。',[['客户','主帆和前帆保留红色。'],['回复','已确认，只调整船尾那张帆的颜色。']],'本次邀请','第 1 版 · 可批注 · 有效期 3 天。内部讨论及其他客户意见不可见。']:teamView
 $('context').querySelector('h3').textContent=data[0]
 $('context').querySelector('p').textContent=data[1]
 $('quotes').replaceChildren(...data[2].map(([author,text])=>{
  const line=document.createElement('div'),b=document.createElement('b')
  b.textContent=author;line.append(b,text);return line
 }))
 $('decision').firstElementChild.textContent=data[3]
 $('decision').lastElementChild.textContent=data[4]
}
if($('internal'))$('internal').onclick=()=>view(false)
if($('external'))$('external').onclick=()=>view(true)

if($('copyMail'))$('copyMail').onclick=async()=>{
 const button=$('copyMail'),address=document.querySelector('#contact a[href^="mailto:"]').getAttribute('href').slice(7).split('?')[0]
 try{
  await navigator.clipboard.writeText(address)
  button.textContent='已复制邮箱'
 }catch{
  const sel=window.getSelection(),range=document.createRange()
  $('email').textContent=address;$('email').hidden=false
  range.selectNodeContents($('email'));sel.removeAllRanges();sel.addRange(range)
  button.textContent='地址已选中，请手动复制'
 }
}
