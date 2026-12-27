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
function annotate(id){
 if(id===drawn)return
 drawn=id;overlay.replaceChildren()
 if(id<0)return
 for(const [i,[cx,cy,rx,ry]] of marks[id].rings.entries()){
   const ring=document.createElementNS(overlay.namespaceURI,'ellipse')
   for(const [k,v] of Object.entries({cx,cy,rx,ry}))ring.setAttribute(k,v)
   if(i)ring.setAttribute('stroke-dasharray','4 4')
   overlay.append(ring)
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
