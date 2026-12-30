// SPDX-License-Identifier: MPL-2.0
'use strict';
(()=>{
const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s)
const en=window.cutnoteLang==='en'
const tr=(zh,enStr)=>en?enStr:zh
const vid=all('.stage video'),versions=all('.versions button'),overlay=one('.stage canvas')
const play=one('#play'),pos=one('#pos'),clock=one('#clock'),meta=one('.bayHint')
const stamp=t=>'00:'+t.toFixed(2).padStart(5,'0')
const marks=window.cutnoteExample
const stage=one('.stage'),preview=one('#preview'),cover=one('#preview img')
const compact=matchMedia('(max-width: 820px)').matches||navigator.connection?.saveData
let loadingTimer,loadingGuard
function clearLoading(){
 clearTimeout(loadingTimer);clearTimeout(loadingGuard)
 stage.removeAttribute('data-loading')
}
function loading(v){
 clearTimeout(loadingTimer);clearTimeout(loadingGuard)
 loadingTimer=setTimeout(()=>{
   if(v===active()&&(v.readyState<2||v.seeking)&&(!v.paused||preview.hidden||v.seeking)){
     stage.toggleAttribute('data-loading',true)
     // Mobile WebViews (iOS Safari / WeChat) may defer decoding while paused; never trap the loading pill.
     if(v.paused)loadingGuard=setTimeout(()=>{if(v===active()&&v.paused)stage.removeAttribute('data-loading')},2200)
   }
 },260)
}
// Keep a drag that started in the headline within the copy, without blocking normal text selection.
const lead=one('.lead'),headline=one('.first h1')
let selecting=false
document.addEventListener('pointerdown',e=>{selecting=lead.contains(e.target)||headline.contains(e.target)})
function limitSelection(){
 const s=getSelection()
 if(!selecting||!s.rangeCount||s.isCollapsed||!one('.demo').contains(s.focusNode))return
 if(lead.contains(s.anchorNode)||headline.contains(s.anchorNode))s.extend(lead,lead.childNodes.length)
}
document.addEventListener('selectionchange',limitSelection)
document.addEventListener('pointerup',()=>{limitSelection();selecting=false})
document.addEventListener('pointercancel',()=>{selecting=false})
const notes=marks.map(({at,start,end,text},i)=>{
 const b=document.createElement('button'),scope=document.createElement('span')
 b.className='note'
 scope.textContent=start==null?tr('单帧　'+stamp(at),'Frame · '+stamp(at)):start===0?tr('整片　10 秒','Full film · 10 s'):tr('片段　'+stamp(start)+' – '+stamp(end),'Clip · '+stamp(start)+' – '+stamp(end))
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
let rangeFrame=0,runId=0,index=0,selected=0,target=marks[0].at,drawn=-1
// The sunlit patch stays fixed while the boat moves. The music note needs no visual marker.
const range=()=>marks[selected]?.start>0?marks[selected]:null
const frame=t=>Math.floor(t*25+.0001)
const sound=one('#audioToggle')
function audible(on){
 vid.forEach(v=>{v.muted=!on})
 sound.setAttribute('aria-pressed',String(on))
 sound.textContent=on?tr('静音','Mute'):tr('开启声音','Sound on')
}
sound.onclick=()=>audible(active().muted)
// Follow the moving mast while the lake and ridge remain in the same zones.
function trace(m,t,paused){
 if(m!==marks[1])return []
 const dx=(t-m.at)*.317/3.32*540/960
 const list=m.shapes.map((s,i)=>{
   if(i===3)return [s[0]+dx,...s.slice(1)]
   if(i===4){const points=s.points.slice();points[2]+=dx;return {...s,points}}
   return s
 })
 return paused?list:[list[0],list[3],list[6]]
}
function annotate(t,v){
 const m=range(),n=frame(t),inside=m&&t>=m.start&&t<m.end
 const fixed=marks[selected]
 const keyframe=v.paused&&fixed&&(frame(fixed.at)===n||fixed===marks[1]&&n===frame(fixed.start))
 const id=index||v.seeking?'off':keyframe?'mark'+selected:inside?'track'+n+v.paused:'off'
 if(id===drawn)return
 drawn=id
 Ink.paint(overlay,id==='off'?[]:keyframe?fixed===marks[1]?trace(fixed,t,true):fixed.shapes:trace(m,t,v.paused))
}
const active=()=>vid[index]
function update(){
 const v=active(),ready=v.readyState>=2&&!v.seeking,t=ready?v.currentTime:target
 if(ready){
   clearLoading()
   preview.hidden=true
   vid.forEach(el=>el.style.visibility=el===v?'visible':'hidden')
 }
 // Only draw on a decoded frame, or on the matching initial still.
 const initial=!preview.hidden&&cover.complete&&cover.naturalWidth&&index===0&&frame(t)===frame(marks[0].at)
 stage.toggleAttribute('data-ready',!!(ready||initial))
 clock.textContent='00:'+t.toFixed(2).padStart(5,'0');pos.value=t
 play.setAttribute('aria-label',v.paused?(range()?tr('播放片段','Play clip'):tr('播放','Play')):tr('暂停','Pause'))
 play.querySelector('path').setAttribute('d',v.paused?'M4 2L18 10 4 18Z':'M3 2H8V18H3ZM12 2H17V18H12Z')
 notes.forEach((b,i)=>b.setAttribute('aria-pressed',selected===i))
 versions.forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
 all('.cues i').forEach((cue,i)=>cue.classList.toggle('current',selected===i))
 one('#playRange').hidden=one('#playFull').hidden=!range()
 one('#playRange').textContent=!v.paused?tr('暂停片段','Pause clip'):selected===3?(index?tr('试听改稿','Listen to revision'):tr('试听原片','Listen to original')):tr('播放片段','Play clip')
 annotate(t,v)
}
function stopClock(){++runId;cancelAnimationFrame(rangeFrame)}
function jump(i,t){
 stopClock();active().pause();target=t;index=i
 const v=active()
 if(v.readyState&&!v.error){v.currentTime=t;loading(v)}
 else if(i!==0||frame(t)!==frame(marks[0].at)||preview.hidden)loadClip(v)
 update()
}
notes.forEach((b,i)=>b.onclick=()=>{
 selected=i
 jump(0,range()?.start??marks[i].at)
 if(i===3){
   meta.textContent=tr('点「试听原片」听近景配乐，再点「改稿」试听降低 8 分贝的效果。','Click "Listen to original" to hear the close-up score, then switch to Revision for the −8 dB mix.')
   return
 }
 meta.textContent=range()?tr('点画面播放所选片段，到终点自动暂停。','Click the video to play the selected clip; it pauses automatically at the out point.'):tr('点「改稿」查看同一帧的修改效果。','Switch to Revision to compare the exact same frame.')
})
versions.forEach((b,i)=>b.onclick=()=>{
 if(selected===3){
   jump(i,marks[3].start);audible(true);playback()
   meta.textContent=i?tr('改稿 · 近景配乐降低 8 分贝。点「原片」重听。','Revision · Close-up score lowered by 8 dB. Switch to Original to compare.'):tr('原片 · 点「改稿」对比同一段配乐。','Original · Switch to Revision to compare the same music cue.')
   return
 }
 if(index===i)return
 jump(i,active().readyState?active().currentTime:target)
 meta.textContent=i?tr('正在看改稿。点「原片」回看同一帧。','Viewing Revision. Switch to Original to compare this frame.'):tr('正在看原片。点「改稿」对照。','Viewing Original. Switch to Revision to compare.')
})
pos.oninput=()=>{
 const t=+pos.value,r=range()
 if(!r||t<r.start||t>=r.end)selected=marks.findIndex(m=>frame(m.at)===frame(t))
 jump(index,t)
}
vid.forEach(v=>{
 v.onloadedmetadata=()=>{if(v===active())v.currentTime=target}
 for(const e of ['pause','play','seeked','timeupdate','loadeddata'])v.addEventListener(e,update)
 v.onerror=()=>{
   if(v!==active())return
   clearLoading()
   meta.textContent=tr('视频未能加载，请检查网络后点播放重试。','Could not load video. Check your connection and click Play to retry.')
 }
})
// Use a local blob so frame seeks also work on hosts without range requests.
async function loadClip(v){
 loading(v)
 if(v.src&&!v.error)return
 if(v.pending)return v.pending
 v.preload='auto'
 const src=compact?v.dataset.mobile:v.dataset.src
 v.pending=(async()=>{
   if(location.protocol==='file:'){v.src=src;return}
   try{
     const response=await fetch(src)
     if(!response.ok)throw Error()
     v.src=URL.createObjectURL(await response.blob())
   }catch{v.src=v.dataset.src}
   v.load()
 })()
 try{await v.pending}finally{v.pending=null}
}
cover.addEventListener('load',update)
cover.addEventListener('error',()=>{if(!active().src)loadClip(active())})
if(cover.complete&&!cover.naturalWidth)loadClip(active())
async function playback(whole=false,fromButton=false){
 const v=active()
 stopClock()
 if(!whole&&!v.paused){v.pause();return}
 if(selected===3&&!whole&&fromButton)audible(true)
 if(whole){selected=-1;target=0;v.pause();meta.textContent=tr('正在播放整片，选择意见可定位到相应画面。','Playing full video. Select any note to jump to its frame.')}
 const m=range(),run=runId
 try{
   if(!v.src||v.error)await loadClip(v)
   if(run!==runId)return
   if(whole)v.currentTime=0
   else if(m&&(v.currentTime<m.start||frame(v.currentTime)>=frame(m.end)-1))v.currentTime=m.start
   else if(!m&&marks[selected]?.start!==0)selected=-1
   await v.play()
   function tick(){
     if(run!==runId||v!==active()||v.paused)return
     if(m&&v.currentTime>=m.end-.04){
       v.pause();v.currentTime=m.end-.04;update();return
     }
     update()
     rangeFrame=requestAnimationFrame(tick)
   }
   tick()
 }catch(e){clearLoading();if(run===runId)meta.textContent=tr('请重新点播放。','Please click Play again.')}
}
one('#playRange').onclick=e=>{e.stopPropagation();playback(false,true)}
one('#playFull').onclick=e=>{e.stopPropagation();playback(true)}
play.onclick=one('.stage').onclick=()=>playback(false,selected===3)

update()
initTour()

const wipe=one('.compareView input')
const wipeControl=one('#wipeToggle')
function compare(){
 const n=Number(wipe.value)
 one('.compareView').style.setProperty('--cut',n+'%')
 wipeControl.textContent=n<50?tr('查看原片标注','Show original marks'):tr('查看改稿','Show revision')
 wipe.setAttribute('aria-valuetext',tr('原片 '+n+'%','Original '+n+'%'))
}
wipe.oninput=compare
wipeControl.onclick=()=>{wipe.value=+wipe.value<50?93:0;compare()}
const before=one('.compareView img')
function paintComparison(){Ink.paint(one('.compareView canvas'),marks[1].shapes)}
if(before.complete&&before.naturalWidth)paintComparison()
else before.addEventListener('load',paintComparison,{once:true})
compare()
// Pausable, seekable 15-second illustration. No user data or Agent connection.
function initTour(){
 const root=one('.sequence'),q=s=>root.querySelector(s)
 const scrub=q('#tourTime'),toggle=q('#toggleMotion'),canvas=q('canvas')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let running=!reduce.matches,ms=running?0:7700,visible=false,frame,last=0
 const [sun,oneLabel,sail,twoLabel]=marks[0].shapes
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
   Ink.paint(canvas,[sun,oneLabel,sail,twoLabel],a+(a===1?1:0)+b+(b===1?1:0))
   const first=t<6.2
   const x=first?197+a*58:294+b*122
   const y=first?173+a*47:175+b*196
   const nib=q('.nib')
   nib.style.opacity=first?ramp(3.15,.2)*(1-ramp(4.5,.2)):ramp(6.35,.2)*(1-ramp(7.6,.2))
   nib.style.left=x/9.6+'%';nib.style.top=y/5.4+'%'
   const text=first?tr('去掉 1 号框里的两只鸟。','Remove the two birds in box 1.'):tr('把 2 号框里的帆改成米色。','Change the sail in box 2 to beige.')
   const part=ramp(first?4.6:7.72,first?1.05:1.25)
   q('.writeNote span').textContent=part?text.slice(0,Math.ceil(text.length*part)):tr('写下修改意见…','Write a review note…')
   q('.writeNote b').textContent=t>=9.3||first&&t>=5.82?tr('已添加','Added'):tr('添加意见','Add note')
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
   toggle.textContent=running?tr('暂停演示','Pause demo'):tr('播放演示','Play demo')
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
 for(const a of document.querySelectorAll('a[href^="personal/"]'))a.href=a.href.replace(/personal\/(?=\?|$)/,'personal/index.html')
}
const enPage=window.cutnoteLang==='en'
const clientCopy=[$('context').querySelector('b').textContent,$('context').querySelector('p').textContent]
function view(client){
 $('internal').setAttribute('aria-pressed',String(!client))
 $('external').setAttribute('aria-pressed',String(client))
 const [title,description]=client?clientCopy:enPage?['Review lead compiles team & client feedback','Compare client comments with internal notes and confirm what to revise. New versions are shared separately.']:['负责人汇总团队和客户的反馈','核对客户原话和团队内部意见，确认哪些修改需要执行。新版本要单独分享。']
 $('context').querySelector('b').textContent=title
 $('context').querySelector('p').textContent=description
}
$('internal').onclick=()=>view(false)
$('external').onclick=()=>view(true)

if($('copyMail'))$('copyMail').onclick=async()=>{
 const button=$('copyMail'),address=decodeURIComponent(document.querySelector('#contact a[href^="mailto:"]').pathname)
 try{
  await navigator.clipboard.writeText(address)
  button.textContent='已复制邮箱'
 }catch{
  const email=$('email'),sel=window.getSelection(),range=document.createRange()
  email.textContent=address;email.hidden=false
  range.selectNodeContents(email);sel.removeAllRanges();sel.addRange(range)
  button.textContent='已选中邮箱，请手动复制'
 }
}
