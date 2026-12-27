'use strict'
const $ = id => document.getElementById(id)
const movie=document.querySelector('video'), frame=$('frame'), seek=$('seek')
const original='字幕往下挪一点，字号不变。'
const preset=[500,305,191,72]
let step='ready', drag=null, mark=null, before=false
function stamp(t){
 const f=Math.round(t*25)*4
 return '00:'+String(Math.floor(f/100)).padStart(2,'0')+'.'+String(f%100).padStart(2,'0')
}
function sync(){
 const t=movie.currentTime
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
 const content=ready?['字幕挡住了车窗。','拖动进度条定位画面。点击字幕直接标记，或选择「圈选」自行划定范围。','圈出字幕','使用内置样片，无需上传视频。']:
 editing?['已圈选 · '+stamp(mark.time),'',mark.sample&&$('note').value.trim()===original?'查看修改效果':'记录这条意见','示例仅保留在当前页面，不会上传。']:
 custom?['意见已记录','', '查看标注','自定义意见仅作记录，不会自动改片。']:
 [before?'修改前':'修改后',before?'字幕遮挡了车窗。':'字幕已移到列车下方，文案和字号保持不变。',before?'查看修改后':'对比原版','预设效果演示，未调用 AI。']
 $('prompt').querySelector('h2').textContent=content[0]
 $('prompt').querySelector('p').textContent=content[1]
 $('editor').hidden=!editing
 $('act').textContent=content[2]
 $('tip').textContent=content[3]
 $('status').textContent=custom?stamp(mark.time)+'　'+mark.text:''
 $('status').style.overflowWrap='anywhere'
 $('reset').hidden=ready&&!frame.classList.contains('drawing')
 $('target').hidden=!ready
 $('caption').classList.toggle('moved',done&&!before)
 frame.classList.toggle('marked',editing||custom)
 $('marks').style.display=done?'none':''
 $('draw').hidden=done
 sync()
}
function edit(coords,sample){
 movie.pause()
 setDrawing(false)
 const old=mark?.text
 mark={time:movie.currentTime,coords,sample,text:old??(sample?original:'')}
 $('note').value=mark.text
 ring(coords);step='editing';render()
}
$('target').onclick=()=>edit(preset,true)
$('note').oninput=()=>{mark.text=$('note').value;render()}
$('act').onclick=()=>{
 if(step==='ready'){jump(5);edit(preset,true);return}
 setDrawing(false);jump(mark.time)
 if(step==='editing'){
   if(!$('note').value.trim()){$('status').textContent='请先填写修改意见。';$('note').focus();return}
   step=mark.sample&&mark.text.trim()===original?'done':'saved';before=false
 }else if(step==='saved'){step='editing'}
 else before=!before
 render()
}
$('reset').onclick=()=>{
 step='ready';mark=null;setDrawing(false);jump(5);ring(preset);render()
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
 const sample=shape[2]>68&&shape[3]>25&&Math.abs(shape[0]-500)<shape[2]&&Math.abs(shape[1]-305)<shape[3]
 edit(shape,sample)
}
frame.onpointercancel=e=>{if(drag?.id===e.pointerId){setDrawing(false);ring(mark?.coords||preset);render()}}
function view(client){
 $('internal').setAttribute('aria-pressed',String(!client))
 $('external').setAttribute('aria-pressed',String(client))
 const data=client?['客户仅查看获邀版本。','发片人设置权限和有效期，预览客户视角后再分享个人链接。客户可在手机或电脑上按权限反馈，只能看到自己的意见和相关回复。',[['客户','请保留车窗外的景色。'],['回复','我们会把字幕移到列车下方。']],'本次邀请','第 1 版 · 可批注 · 有效期 3 天。内部讨论及其他客户意见不可见。']:
 ['同一处画面，三条意见。','同事在同一帧提出不同建议。负责人结合原意，确认改什么、保留什么。剪辑师按已确认的清单执行，改稿后再逐条验收。',[['制片','字幕挡住车窗了。'],['运营','字号缩小一点？'],['设计','手机上看，字再小就看不清了。']],'负责人确认的方案','字幕移到列车下方，保留原文和字号。']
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
 const button=$('copyMail'),address=$('email').textContent
 try{
  await navigator.clipboard.writeText(address)
  button.textContent='已复制邮箱'
 }catch{
  const sel=window.getSelection(),range=document.createRange()
  range.selectNodeContents($('email'));sel.removeAllRanges();sel.addRange(range)
  button.textContent='地址已选中，请手动复制'
 }
}
