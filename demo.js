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
const defaults=()=>[
 {time:5,coords:zone(1,5),text:'只把这只气球改成蓝色。',which:1},
 {time:5,coords:[86,161,40,50],text:'点亮灯塔，用暖黄光。',which:3},
 {time:5,coords:[793,336,42,35],text:'车头的灯亮一点，车身颜色不变。',which:4}
]
const titles=defaults().map(v=>v.text)
const edits=()=>notes.filter(n=>n.which>=0&&n.text===titles[Math.max(0,n.which-2)])
let notes=defaults(),draft=null,selected=-1,drag=null,after=false
let pendingTime=5
const tick=t=>Math.min(299,Math.round(t*25))
function stamp(t){
 const f=Math.round(t*25)*4
 return '00:'+String(Math.floor(f/100)).padStart(2,'0')+'.'+String(f%100).padStart(2,'0')
}
function halo(x,y,r) {
 const g=overlay.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'white');g.addColorStop(.11,'#fffec0');g.addColorStop(.32,'#ffbf3aa1');g.addColorStop(1,'#ff8a0000')
 overlay.fillStyle=g;overlay.fillRect(x-r,y-r,r*2,r*2)
}
function paint(t){
 overlay.clearRect(0,0,1280,720)
 if(after)for(const {which} of edits()){
  if(which<3)balloon(overlay,which,t,true)
  if(which===3)halo(155-9*t,189,57)
  if(which===4)halo(364+129*t,434,42)
 }
 targets.forEach((el,i)=>{
  const [x,y,a,b]=zone(i,t)
  el.style.left=x/10+'%';el.style.top=y/5.625+'%'
  el.style.width=a/5+'%';el.style.height=b*2/5.625+'%'
 })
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
function numberSpot([x,y,a,b]){
 return [Math.min(962,Math.max(38,x-a*.82)),Math.min(524,Math.max(38,y-b*.65))]
}
function shapes(){
 const g=$('savedMarks')
 g.replaceChildren()
 function svg(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val)
  g.append(el)
  return el
 }
 notes.forEach((m,i)=>{
  if(selected===i)return
  const [cx,cy,rx,ry]=m.coords,[x,y]=numberSpot(m.coords)
  const wrap=svg('g',{'data-t':tick(m.time)})
  wrap.append(svg('ellipse',{cx,cy,rx,ry}),svg('circle',{cx:x,cy:y,r:25,fill:'#b13e0d',stroke:'white','stroke-width':3}))
  const n=svg('text',{x,y:y+10,'text-anchor':'middle',fill:'white',stroke:'none','font-size':30,'font-weight':650})
  n.textContent=i+1;wrap.append(n)
 })
}
function sync(){
 const t=movie.readyState?movie.currentTime:pendingTime
 if(movie.paused||movie.seeking)paint(t)
 $('time').textContent=stamp(t)
 seek.value=t
 seek.style.setProperty('--pct',t/12*100+'%')
 $('marks').style.visibility=!after&&movie.paused?'visible':'hidden'
 for(const el of $('savedMarks').children)el.style.display=Number(el.dataset.t)===tick(t)?'':'none'
 $('ellipse').style.display=drag||draft&&tick(draft.time)===tick(t)?'':'none'
}
function playUI(){
 const paused=movie.paused
 $('play').setAttribute('aria-label',paused?'播放':'暂停')
 $('play').querySelector('path').setAttribute('d',paused?'M5 2 18 10 5 18Z':'M4 2H8V18H4ZM12 2H16V18H12Z')
 sync()
}
function jump(t){
 movie.pause()
 pendingTime=t
 if(movie.readyState)movie.currentTime=t
 sync()
}
function setDrawing(on){
 frame.classList.toggle('drawing',on)
 $('draw').setAttribute('aria-pressed',String(on))
 drag=null
}
// A static host may return 200 for Range requests and leave the video unseekable.
// Share one short sample between the player and the frame reader.
async function sampleURL(){
 const url=movie.dataset.src||'film.mp4'
 if(location.protocol==='file:')return url
 try{
  const response=await fetch(url)
  if(!response.ok)throw Error()
  return URL.createObjectURL(await response.blob())
 }catch{return url}
}
const sample=sampleURL()
let playPending=false
async function toggle(){
 if(!movie.readyState){
  playPending=!playPending
  $('status').textContent=playPending?'正在加载示例片…':''
  return
 }
 if(!movie.paused){movie.pause();return}
 if(frame.classList.contains('drawing')){setDrawing(false);render()}
 if(movie.ended||movie.currentTime>=11.99)movie.currentTime=0
 try{await movie.play()}catch{ $('status').textContent='视频未能播放，请检查示例片文件。' }
}
movie.addEventListener('loadedmetadata',()=>{
 jump(pendingTime)
 if(playPending){playPending=false;$('status').textContent='';toggle()}
},{once:true})
sample.then(url=>{movie.src=url})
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
 const draw=frame.classList.contains('drawing')
 $('status').textContent=''
 const sample=notes.length===3&&notes.every((n,i)=>n.which===defaults()[i].which&&n.text===titles[i])
 $('prompt').querySelector('h2').textContent=draft?(selected<0?'添加意见':'编辑第 '+(selected+1)+' 条意见'):after?'修改后':sample?'一帧里，三处要改。':notes.length?'共 '+notes.length+' 条修改意见':'在画面上圈出要改的地方'
 $('prompt').querySelector('p').textContent=draw?'按住画面并拖动，圈出要调整的位置。':draft?stamp(draft.time)+' · 可再次圈选来调整位置。':after?'播放视频，看看预设修改在移动画面中的效果。':notes.length?'点意见回看或编辑。点「圈选」继续添加。':'拖动进度条，点「圈选」添加第一条意见。'
 $('editor').hidden=!draft
 $('act').textContent=draft?(selected<0?'添加意见':'保存修改'):'预览交给 AI 的清单'
 $('act').hidden=!draft&&!notes.length
 $('cancel').hidden=!draft
 $('remove').hidden=selected<0
 $('tip').textContent=after?'仅演示预设效果，不执行自定义修改。':'仅供体验，不上传、不调用 AI。'
 $('compareDemo').hidden=!!draft||!edits().length
 $('compareDemo').textContent=after?'返回原版':'查看改后'
 $('reset').hidden=!!draft||sample&&!after
 for(const el of targets)el.hidden=!!draft||after
 $('items').hidden=!!draft
 $('items').replaceChildren()
 notes.forEach((n,i)=>{
  const b=document.createElement('button'),label=document.createElement('span'),number=document.createElement('b'),t=document.createElement('time')
  number.textContent=i+1;t.textContent=stamp(n.time);label.append(t,n.text)
  b.append(number,label);b.title=n.text
  b.onclick=()=>{jump(n.time);edit(n.coords,n.which,i)}
  $('items').append(b)
 })
 shapes()
 if(draft)ring(draft.coords)
 sync()
}
function edit(coords,which,i=-1){
 movie.pause()
 after=false
 setDrawing(false)
 if(!draft)selected=i
 const text=draft?$('note').value:i>=0?notes[i].text:which>=0?titles[0]:''
 draft={coords,which,time:i>=0?notes[i].time:movie.readyState?movie.currentTime:pendingTime}
 $('note').value=text
 render()
}
function finish(){
 setDrawing(false);draft=null;selected=-1;after=false;render()
}
targets.forEach((el,i)=>{el.onclick=()=>{
 const now=movie.readyState?movie.currentTime:pendingTime
 const k=notes.findIndex(n=>n.which===i&&tick(n.time)===tick(now))
 edit(k<0?zone(i,now):notes[k].coords,i,k)
}})
$('cancel').onclick=finish
$('remove').onclick=()=>{notes.splice(selected,1);finish()}
$('reset').onclick=()=>{notes=defaults();jump(5);finish()}
$('compareDemo').onclick=()=>{after=!after;setDrawing(false);jump(edits()[0].time);render()}
$('act').onclick=()=>{
 if(!draft){packet();return}
 const text=$('note').value.trim()
 if(!text){$('status').textContent='请填写修改意见。';$('note').focus();return}
 const add=selected<0
 notes[add?notes.length:selected]={...draft,text}
 finish()
 if(add)$('items').scrollTop=$('items').scrollHeight
}
$('draw').onclick=()=>{
 movie.pause();after=false;setDrawing(!frame.classList.contains('drawing'));render()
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
 sync()
 ring(oval(e))
}
frame.onpointermove=e=>{if(drag?.id===e.pointerId)ring(oval(e))}
frame.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const shape=oval(e)
 const [x,y,rx,ry]=shape
 const hits=[0,1,2].filter(i=>{
   const [cx,cy,a,b]=zone(i,movie.readyState?movie.currentTime:pendingTime)
   return rx>a*.32&&ry>b*.25&&((cx-x)/rx)**2+((cy-y)/ry)**2<1
 })
 edit(shape,hits.length===1?hits[0]:-1)
}
frame.onpointercancel=e=>{if(drag?.id===e.pointerId){setDrawing(false);render()}}
let reader
function packet(){
 movie.pause()
 setDrawing(false)
 render()
 const entries=$('entries')
 entries.replaceChildren()
 $('total').textContent=notes.length+' 条意见'
 const queue=[]
 notes.forEach((n,i)=>{
  const fig=document.createElement('figure'),c=document.createElement('canvas'),caption=document.createElement('figcaption'),t=document.createElement('time')
  c.width=640;c.height=360
  c.setAttribute('aria-label','标注画面 '+(i+1))
  t.textContent='No. '+(i+1)+'　'+stamp(n.time)
  caption.append(t,n.text)
  fig.append(c,caption);entries.append(fig)
  queue.push({n,c})
 })
 const source=reader=document.createElement('video')
 source.playsInline=true;source.preload='auto';source.muted=true
 function next(){
  if(source!==reader||!queue.length)return
  const {n,c}=queue.shift()
  const paintFrame=()=>{
   if(reader!==source)return
   const [x,y,a,b]=n.coords,ctx=c.getContext('2d')
   ctx.drawImage(source,0,0,640,360)
   ctx.scale(.64,.64)
   ctx.strokeStyle='#fffcbb';ctx.lineWidth=7;ctx.shadowColor='#381700';ctx.shadowBlur=4
   ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.stroke()
   queueMicrotask(next)
  }
  if(tick(source.currentTime)===tick(n.time)&&source.readyState>=2)paintFrame()
  else{source.onseeked=()=>{source.onseeked=null;paintFrame()};source.currentTime=Math.min(n.time,11.96)}
 }
 source.onloadeddata=()=>{source.onloadeddata=null;next()}
 source.onerror=()=>{for(const c of entries.querySelectorAll('canvas'))c.replaceWith('画面加载失败，请重新打开预览。')}
 sample.then(url=>{if(reader===source)source.src=url})
 $('packet').showModal();$('packet').scrollTop=0
}
$('packet').onclose=()=>{
 if(reader){reader.onloadeddata=reader.onseeked=reader.onerror=null;reader.removeAttribute('src');reader.load();reader=null}
 $('entries').replaceChildren()
}
$('closePacket').onclick=$('returnDemo').onclick=()=>$('packet').close()
render()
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
