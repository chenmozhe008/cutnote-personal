'use strict'
const $ = id => document.getElementById(id)
const movie=document.querySelector('video'), frame=$('frame'), seek=$('seek')
const original='只把这只改成蓝色，另外两只不动。'
// Geometry shared by the movie and interactive preview. Times are media seconds, 25 fps.
function flight(i,t){
  const [x,y,size]=[[425,140,.78],[602,108,1],[785,165,.75]][i]
  const sec=Math.min(299,Math.round(t*25))/25
  return [x+(5-sec)*(12-i*1.55)+4*Math.cos(sec*.72+i), y+12*Math.sin(sec*.71+i*1.97),size]
}
function balloon(ctx,i,t,blue=false){
  const [x,y,k]=flight(i,t)
  ctx.save()
  ctx.translate(x,y);ctx.scale(k,k)
  const draw=(color,d,w=0)=>{
    if(!w){ctx.fillStyle=color;ctx.fill(new Path2D(d))}
    else{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(new Path2D(d))}
  }
  const ink='#213655'
  const shades=blue?['#0c2672','#123897','#1557ce','#317af1','#61b2ff','#97ddff']:['#902634','#c63228','#e94120','#fd6034','#ff944e','#ffbc64']
  const body='M-10 64C-15 45 -65 25 -65 -12 C-65 -86 65 -86 65 -12C65 25 15 45 10 64Z'
  draw(ink,'M-11 62L-7 88H7L11 62M0 64V86',2)
  draw(ink,'M-10 81H10L8 94H-8Z')
  draw('#c46a35','M-7 84H7L6 91H-6Z')
  draw('#ffd994','M2 84H7L6 91H1Z')
  draw(shades[1],body)
  ctx.save();ctx.clip(new Path2D(body))
  draw(shades[2],'M-5 68C-21 37 -86 -23 -34 -68L65 -75L71 24L8 68Z')
  draw(shades[3],'M-6 66C-18 27 -46 -20 -18 -69L65 -80 L83 24L8 68Z')
  draw(shades[4],'M8 66C30 15 47 -30 15 -70L65 -75L77 22L13 61Z')
  draw(shades[5],'M11 66C51 9 72 -20 36 -65L73 -47L73 40Z')
  draw('#fff8df','M-73 -12Q0 23 73 -12V6Q0 41 -73 6Z')
  draw('#fff7df','M-72 -21Q0 14 72 -21V-17Q0 18 -72 -17Z')
  draw('#fff8df','M-26 41Q0 52 26 41L23 48Q0 59 -23 48Z')
  draw('#22143e33','M-78 -57C-54 34 -20 30 -8 68L-88 70Z')
  draw('#fff5c549','M11 -57C25 -60 51 -44 54 -26Q49 -20 42 -26Q34 -43 11 -57Z')
  ctx.restore()
  draw(shades[0],'M-12 60H12V65H-12Z')
  ctx.restore()
}

const targets=[...document.querySelectorAll('.air')],overlay=$('preview').getContext('2d')
function zone(i,t){
 const [x,y,k]=flight(i,t)
 return [x/1.28,(y+14*k)/1.28,67*k,78*k]
}
function paint(t){
 overlay.clearRect(0,0,1280,720)
 if(step==='done'&&!before)balloon(overlay,mark.which,t,true)
 for(let i=0;i<3;i++){
  const [x,y,a,b]=zone(i,t),scale=100/562.5
  const el=targets[i]
  el.style.left=x/10+'%';el.style.top=y*scale+'%'
  el.style.width=a/5+'%';el.style.height=b*2*scale+'%'
 }
 if(step==='ready'&&!drag)ring(zone(1,t))
}
if(movie.requestVideoFrameCallback){
 function drawFrame(_,m){
   paint(m.mediaTime)
   movie.requestVideoFrameCallback(drawFrame)
 }
 movie.requestVideoFrameCallback(drawFrame)
}else{
 const animate=()=>{if(!movie.paused){paint(movie.currentTime);requestAnimationFrame(animate)}}
 movie.addEventListener('play',animate)
}
let step='ready', drag=null, mark=null, before=false
function stamp(t){
 const f=Math.round(t*25)*4
 return '00:'+String(Math.floor(f/100)).padStart(2,'0')+'.'+String(f%100).padStart(2,'0')
}
function sync(){
 const t=movie.currentTime
 if(movie.paused||movie.seeking)paint(t)
 $('time').textContent=stamp(t)
 seek.value=t
 seek.style.setProperty('--pct',t/12*100+'%')

 $('marks').style.visibility=(mark?Math.abs(mark.time-t)<.06:step==='ready'&&movie.paused)?'visible':'hidden'
}
function playUI(){
 const paused=movie.paused
 $('play').setAttribute('aria-label',paused?'播放':'暂停')
 $('play').querySelector('path').setAttribute('d',paused?'M5 2 18 10 5 18Z':'M4 2H8V18H4ZM12 2H16V18H12Z')
 sync()
}
function jump(t){
 movie.pause()
 if(movie.readyState)movie.currentTime=t
}
function setDrawing(on){
 frame.classList.toggle('drawing',on)
 $('draw').setAttribute('aria-pressed',String(on))
 drag=null
}
async function toggle(){
 if(!movie.paused){movie.pause();return}
 setDrawing(false)
 if(movie.ended||movie.currentTime>=11.99)movie.currentTime=0
 try{await movie.play()}catch{ $('status').textContent='视频未能播放，请检查示例片文件。' }
}
paint(5)
if(movie.readyState)jump(5)
else movie.addEventListener('loadedmetadata',()=>jump(5),{once:true})
movie.addEventListener('timeupdate',sync)
movie.addEventListener('seeked',sync)
movie.addEventListener('play',playUI)
movie.addEventListener('pause',playUI)
movie.addEventListener('error',()=>{$('status').textContent='示例片无法读取，请检查本地视频文件。'})
seek.oninput=()=>jump(+seek.value)
movie.onclick=$('play').onclick=toggle

function ring(coords){
 for(const [i,name] of ['cx','cy','rx','ry'].entries())$('ellipse').setAttribute(name,coords[i])
}
function render(){
 const ready=step==='ready',editing=step==='editing',done=step==='done'
 const custom=step==='saved'
 const content=ready?['三只气球，只改一只。','点一只热气球，试试把它改成蓝色。也可以选「圈选」，自己在画面上画个圈。','圈出中间这只','使用内置样片，无需上传视频。']:
 editing?['已圈选 · '+stamp(mark.time),'',mark.sample&&$('note').value.trim()===original?'查看修改效果':'记录这条意见','示例仅保留在当前页面，不会上传。']:
 custom?['意见已记录','', '查看标注','自定义意见仅作记录，不会自动改片。']:
 [before?'修改前':'修改后',before?'三只热气球原本都是橙色。':'圈选的热气球已变为蓝色。播放视频，看看它移动时的效果。',before?'查看修改后':'对比原版','预设效果演示，未调用 AI。']
 $('prompt').querySelector('h2').textContent=content[0]
 $('prompt').querySelector('p').textContent=content[1]
 $('editor').hidden=!editing
 $('act').textContent=content[2]
 $('tip').textContent=content[3]
 $('status').textContent=custom?stamp(mark.time)+'　'+mark.text:''
 $('status').style.overflowWrap='anywhere'
 $('reset').hidden=ready&&!frame.classList.contains('drawing')
 for(const el of targets)el.hidden=!ready
 paint(movie.currentTime)
 frame.classList.toggle('marked',editing||custom)
 $('marks').style.display=done?'none':''
 $('draw').hidden=done
 sync()
}
function edit(coords,which){
 const sample=which>=0
 movie.pause()
 setDrawing(false)
 const old=mark?.text
 mark={time:movie.currentTime,coords,sample,which,text:old??(sample?original:'')}
 $('note').value=mark.text
 ring(coords);step='editing';render()
}
targets.forEach((el,i)=>{el.onclick=()=>edit(zone(i,movie.currentTime),i)})
$('note').oninput=()=>{mark.text=$('note').value;render()}
$('act').onclick=()=>{
 if(step==='ready'){edit(zone(1,movie.currentTime),1);return}
 setDrawing(false);jump(mark.time)
 if(step==='editing'){
   if(!$('note').value.trim()){$('status').textContent='请先填写修改意见。';$('note').focus();return}
   step=mark.sample&&mark.text.trim()===original?'done':'saved';before=false
 }else if(step==='saved'){step='editing'}
 else before=!before
 render()
}
$('reset').onclick=()=>{
 step='ready';mark=null;setDrawing(false);jump(5);ring(zone(1,5));render()
}
$('draw').onclick=()=>{
 movie.pause();setDrawing(!frame.classList.contains('drawing'));render()
 if(frame.classList.contains('drawing'))$('status').textContent='在画面上按住并拖动，圈出修改位置。'
}
function point(e){
 const box=frame.getBoundingClientRect()
 return [1000*Math.min(1,Math.max(0,(e.clientX-box.left)/box.width)),562.5*Math.min(1,Math.max(0,(e.clientY-box.top)/box.height))]
}
function oval(e){
 const [x,y]=point(e)
 return [(x+drag.x)/2,(y+drag.y)/2,Math.max(12,Math.abs(x-drag.x)/2),Math.max(12,Math.abs(y-drag.y)/2)]
}
frame.onpointerdown=e=>{
 if(!frame.classList.contains('drawing')||!e.isPrimary||e.button!==0)return
 const [x,y]=point(e);drag={x,y,id:e.pointerId};frame.setPointerCapture(e.pointerId)
 $('marks').style.visibility='visible'
 ring(oval(e))
}
frame.onpointermove=e=>{if(drag?.id===e.pointerId)ring(oval(e))}
frame.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const shape=oval(e)
 const [x,y,rx,ry]=shape
 const hits=[0,1,2].filter(i=>{
   const [cx,cy,a,b]=zone(i,movie.currentTime)
   return rx>a*.32&&ry>b*.25&&((cx-x)/rx)**2+((cy-y)/ry)**2<1
 })
 edit(shape,hits.length===1?hits[0]:-1)
}
frame.onpointercancel=e=>{if(drag?.id===e.pointerId){setDrawing(false);ring(mark?.coords||zone(1,movie.currentTime));render()}}
function view(client){
 $('internal').setAttribute('aria-pressed',String(!client))
 $('external').setAttribute('aria-pressed',String(client))
 const data=client?['客户仅查看获邀版本。','发片人设置权限和有效期，预览客户视角后再分享个人链接。客户可在手机或电脑上按权限反馈，只能看到自己的意见和相关回复。',[['客户','两边的热气球保留橙色。'],['回复','已确认，只调整中间这只的颜色。']],'本次邀请','第 1 版 · 可批注 · 有效期 3 天。内部讨论及其他客户意见不可见。']:
 ['同一处画面，三条意见。','同事在同一帧提出不同建议。负责人结合原意，确认改什么、保留什么。剪辑师按已确认的清单执行，改稿后再逐条验收。',[['制片','三只热气球太像了，想突出中间这只。'],['运营','把中间那只放大一点？'],['设计','再放大会碰到画面上沿，换个颜色就好。']],'负责人确认的方案','只把中间的热气球改成蓝色，大小、位置和飞行路线不变。']
 $('context').querySelector('h3').textContent=data[0]
 $('context').querySelector('p').textContent=data[1]
 $('quotes').replaceChildren(...data[2].map(([author,text])=>{
  const line=document.createElement('div'),b=document.createElement('b')
  b.textContent=author;line.append(b,text);return line
 }))
 $('decision').firstElementChild.textContent=data[3]
 $('decision').lastElementChild.textContent=data[4]
}
$('internal').onclick=()=>view(false)
$('external').onclick=()=>view(true)

$('copyMail').onclick=async()=>{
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
