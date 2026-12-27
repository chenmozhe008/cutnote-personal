// SPDX-License-Identifier: MPL-2.0
'use strict';
(()=>{
const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s)
const vid=all('.stage video'),versions=all('.versions button'),overlay=one('.stage canvas')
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
let rangeFrame=0,index=0,selected=0,target=marks[0].at,drawn=-1
function annotate(id){
 if(id===drawn)return
 drawn=id
 Ink.paint(overlay,id<0?[]:marks[id].shapes)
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
 const review=marks[selected]
 one('#playRange').hidden=!(review?.start>0&&v.paused&&v.readyState>=2&&!v.seeking)
 const match=marks.findIndex(m=>Math.abs(t-m.at)<.019)
 annotate(index===0&&v.paused&&(!v.readyState||!v.seeking)?match:-1)
}
function jump(i,t){
 cancelAnimationFrame(rangeFrame);active().pause();target=t;index=i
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
one('#playRange').onclick=async e=>{
 e.stopPropagation()
 const m=marks[selected],v=active()
 if(!(m?.start>0)||!v.paused)return
 cancelAnimationFrame(rangeFrame)
 v.currentTime=m.start
 const stop=()=>{
   if(v!==active()||v.paused||m!==marks[selected])return
   if(v.currentTime>=m.end-.012){v.pause();v.currentTime=m.end-.02;return}
   rangeFrame=requestAnimationFrame(stop)
 }
 try{await v.play();stop()}catch{if(v===active()&&m===marks[selected])meta.textContent='请再点一次播放片段。'}
}
play.onclick=one('.stage').onclick=async()=>{
 cancelAnimationFrame(rangeFrame)
 const v=active()
 if(!v.paused){v.pause();return}
 selected=-1;update()
 try{if(!v.src||v.error)await loadClip(v);if(active()===v)await v.play()}catch{meta.textContent='请重新点播放。'}
}
update()
initTour()

const wipe=one('.compareView input')
const wipeControl=one('#wipeToggle')
function compare(){
 const n=Number(wipe.value)
 one('.compareView').style.setProperty('--cut',n+'%')
 wipeControl.textContent=n<50?'查看原片标注':'查看改稿'
 wipe.setAttribute('aria-valuetext','原片 '+n+'%')
}
wipe.oninput=compare
wipeControl.onclick=()=>{wipe.value=+wipe.value<50?93:0;compare()}
Ink.paint(one('.compareView canvas'),marks[1].shapes)
Ink.paint(one('.strip canvas'),marks[2].shapes)
compare()
// Pausable, seekable 15-second illustration. No user data or Agent connection.
function initTour(){
 const root=one('.sequence'),q=s=>root.querySelector(s)
 const scrub=q('#tourTime'),toggle=q('#toggleMotion'),canvas=q('canvas')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let running=!reduce.matches,ms=running?0:7700,visible=false,frame,last=0
 const marks1=marks[0].shapes, box=marks1[0],bird=marks1[3]
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>x*x*(3-2*x)
 function render(t){
   const ramp=(start,duration)=>clamp((t-start)/duration)
   const fade=(sel,begin,end=15)=>{q(sel).style.opacity=Math.min(ramp(begin,.18),clamp((end-t)/.20))}
   fade('.begin',1.5)
   fade('.finish',10.9)
   fade('.working',11.95)
   fade('.workMeter',12)
   q('.workMeter').style.setProperty('--progress',ramp(12,2.8))
   const enter=ease(ramp(2.38,.65)),leave=ease(ramp(10.1,.65))
   const pane=q('.reviewWindow')
   pane.style.opacity=enter-leave
   pane.style.transform='translateY('+(1-enter+leave)*22+'px) scale('+(0.94+.06*(enter-leave))+')'
   q('.chatPane').style.setProperty('--move',enter-leave)
   q('.scene').style.opacity=1-ramp(14.65,.35)
   q('.chatThumb').style.opacity=1-(enter-leave)
   q('.windowTitle small').style.opacity=t>=9.3?1:0
   const a=ramp(3.4,1.05),b=ramp(6.65,.94)
   Ink.paint(canvas,[box,bird],a+b)
   const first=t<6.2
   const x=first?294+a*122:487+49*Math.sin(b*2*Math.PI)
   const y=first?175+a*196:222-34*Math.cos(b*2*Math.PI)
   const nib=q('.nib')
   nib.style.opacity=first?ramp(3.15,.2)*(1-ramp(4.5,.2)):ramp(6.35,.2)*(1-ramp(7.6,.2))
   nib.style.left=x/9.6+'%';nib.style.top=y/5.4+'%'
   const text=first?'这张帆改成米白色，保留纹理。':'擦掉红帆上的黑色鸟影。'
   const part=ramp(first?4.6:7.72,first?1.05:1.25)
   q('.writeNote span').textContent=part?text.slice(0,Math.ceil(text.length*part)):'写下修改意见…'
   q('.writeNote b').textContent=t>=9.3||first&&t>=5.82?'已添加':'添加意见'
   q('.writeNote b').classList.toggle('saved',t>=9.3||first&&t>=5.82)
   q('.miniTrack i').classList.toggle('added',t>=5.82)
   scrub.value=t*1000
 }
 function step(now){
   if(last)ms=(ms+Math.min(100,now-last))%15000
   last=now;render(ms/1000);frame=requestAnimationFrame(step)
 }
 function sync(){
   cancelAnimationFrame(frame);last=0
   toggle.textContent=running?'暂停演示':'播放演示'
   if(running&&visible&&!document.hidden)frame=requestAnimationFrame(step)
 }
 toggle.onclick=()=>{running=!running;sync()}
 scrub.oninput=()=>{ms=+scrub.value;running=false;sync();render(ms/1000)}
 render(ms/1000);sync()
 document.addEventListener('visibilitychange',sync)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.2}).observe(root)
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
 const data=client?['客户只看本次分享的版本','客户只看到自己的意见和相关回复。团队内部讨论以及其他客户的意见均不可见。',[['客户','这版把飞鸟去掉以后，画面会不会太空？'],['回复','远处两只会保留，只移除挡住主帆的那一只。']],'本次邀请','第 1 版 · 可批注 · 有效期 3 天。内部讨论及其他客户意见不可见。']:teamView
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
