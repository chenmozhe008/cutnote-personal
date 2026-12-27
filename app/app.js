// SPDX-License-Identifier: MPL-2.0
'use strict';
const $ = id => document.getElementById(id);
const video = $('video'), marks = $('drawing');
const urls = new Map(), projects = new Map();
const newDraft = () => ({text:'', at:null, start:null, end:null, shapes:[], image:''});
let project, current, preview, database, timer, saveTimer, drawing=false, origin, pending, editing=null;
const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
const element = (tag,text,cls='') => {
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  return el;
};
function notify(msg) {
  $('toast').textContent=msg;
  $('toast').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,3800);
}
function time(t) {
  const n=Math.round(t*100), pad=x=>String(x).padStart(2,'0');
  return pad(Math.floor(n/6000))+':'+pad(Math.floor(n/100)%60)+'.'+pad(n%100);
}
const position = n => n.start!==null ? time(n.start)+' – '+(n.end===null?'待设终点':time(n.end)) : time(n.at);
function connect() {
  return new Promise(resolve=>{
    try {
      const req=indexedDB.open('cutnote-personal',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'});
      req.onerror=req.onblocked=()=>resolve();
      req.onsuccess=()=>{
        database=req.result;
        const all=database.transaction('projects').objectStore('projects').getAll();
        all.onsuccess=()=>{for(const p of all.result)projects.set(p.id,p); resolve()};
        all.onerror=()=>resolve();
      };
    } catch {resolve()}
  });
}
// A page upgrade must wait for IndexedDB, including a final draft on Back.
const pendingWrites=new Set(),unsavedProjects=new Set();
window.cutnoteSaveState=()=>pendingWrites.size?'pending':unsavedProjects.size?'failed':'ready';
function save(p=project) {
  window.refreshExchange?.();
  clearTimeout(saveTimer);
  if(!p)return;
  p.updated=Date.now();
  projects.set(p.id,p);
  const status=text=>{if(project===p)$('status').textContent=text};
  const write={};
  pendingWrites.add(write);
  function finish(ok){
    pendingWrites.delete(write);
    if(ok)unsavedProjects.delete(p.id);else unsavedProjects.add(p.id);
    status(ok?'已保存到本机':'仅本次有效，请备份');
    window.dispatchEvent(new Event('cutnote-saved'));
  }
  const fail=()=>finish(false);
  try {
    status('保存中…');
    const tx=database.transaction('projects','readwrite');
    tx.oncomplete=()=>finish(true);
    tx.onabort=fail;
    tx.objectStore('projects').put(p);
  } catch {fail()}
}
addEventListener('pagehide',()=>save());
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
const sampleId='cutnote-bay-example-v2';
function library() {
  save();
  project=null;
  window.refreshExchange?.();
  video.pause();
  video.removeAttribute('src');
  video.load();
  $('desk').hidden=$('deliver').hidden=true;
  $('library').hidden=$('import').hidden=false;
  $('history').replaceChildren();
  $('olderList').replaceChildren();
  for(const p of [...projects.values()].sort((a,b)=>b.updated-a.updated)) {
    const b=element('button','');
    b.append(element('span',p.versions[0].name,'spacer'),element('small',p.versions.length+' 版 · '+p.notes.length+' 条意见 ›'));
    b.onclick=()=>show(p,p.index);
    // Only the canonical example belongs in Recents. Keep old annotations reachable.
    if(p.versions[0].demo&&p.id!==sampleId){
      const authored=p.notes.length||p.versions.length>1||p.versions.some(({draft:d})=>
        d.text||d.shapes.length||d.image||d.at!=null||d.start!=null);
      if(authored||p.imported)$('olderList').append(b);
    }else $('history').append(b);
  }
  $('older').hidden=!$('olderList').childElementCount;
  if(!$('history').childElementCount){
    const row=element('button','');
    row.append(element('span','归帆 · 示例片','spacer'),element('small','查看 5 条示例意见 ›'));
    row.onclick=openExample;
    $('history').append(row);
  }
}
function show(p,index,at) {
  if(project)save();
  project=p;
  current=p.versions[index];
  p.index=index;
  editing=null;
  preview=null;
  origin=null;
  video.pause();
  mode(false);
  $('library').hidden=$('import').hidden=true;
  $('desk').hidden=$('deliver').hidden=false;
  $('status').textContent='';
  $('title').textContent=current.name;
  $('version').replaceChildren(...p.versions.map((v,i)=>new Option('第 '+(i+1)+' 版',i)));
  $('version').value=String(index);
  $('note').value=current.draft.text;
  const src=source(current);
  $('reopen').hidden=!!src||current.demo;
  const v=current;
  if(p.id===sampleId&&index===0){
    const d=v.draft;
    if(at==null&&!d.text&&!d.shapes.length&&d.at==null&&d.start==null){
      preview=p.notes.find(n=>n.index===0)??null;
      at=preview?.at;
    }
    loadExampleImages(p,v);
  }
  if(src)video.src=src;
  else{
    video.removeAttribute('src');
    if(v.demo)sampleClip(v).then(()=>{
      if(v!==current||!project)return;
      if(source(v))video.src=source(v);
      else notify('示例片加载失败，请联网后重试。');
    });
  }
  video.load();
  video.onloadedmetadata=()=>{
    if(v!==current)return;
    fit();
    if(Number.isFinite(video.duration)){
      $('seek').max=video.duration;
      $('end').textContent=time(video.duration);
      video.currentTime=Math.min(video.duration,at??current.draft.at??0);
    }
    refresh();
  };
  $('end').textContent=time(0);
  renderNotes();
  refresh();
  save();
}
function source(v){return v.demo?(v.sample==='bay'?window.bayClip:window.localClip):urls.get(v.id)}
function openExample(){
  const existing=projects.get(sampleId);
  if(existing){show(existing,existing.index);return}
  const version={id:uid(),name:'归帆 · 示例片',sample:'bay',size:0,demo:true,draft:newDraft()};
  const notes=window.cutnoteExample.map(({text,at,start=null,end=null,rings})=>({
    text,at,start,end,index:0,image:'',done:false,
    shapes:rings.map(([x,y,rx,ry])=>[x/960,y/540,rx/960,ry/540])
  }));
  show({id:sampleId,versions:[version],index:0,notes},0);
}
// Decode the sample in a separate player. Creating thumbnails never seeks the editor.
let examplePending=false;
async function loadExampleImages(p,v){
  const missing=p.notes.filter(n=>n.index===0&&!n.image);
  if(!missing.length||examplePending)return;
  examplePending=true;
  const clip=document.createElement('video');
  clip.muted=true;clip.playsInline=true;clip.preload='auto';
  const once=event=>new Promise((ok,fail)=>{
    const done=e=>{clearTimeout(timer);clip.removeEventListener(event,done);clip.removeEventListener('error',done);
      if(e?.type===event)ok();else fail()};
    const timer=setTimeout(done,10000);
    clip.addEventListener(event,done);clip.addEventListener('error',done);
  });
  try{
    await sampleClip(v);
    if(!source(v))return;
    clip.src=source(v);await once('loadedmetadata');
    for(const n of missing){
      clip.currentTime=n.at;await once('seeked');
      n.image=capture(n,clip);
    }
    if(project===p){renderNotes();save()}
  }catch{/* Text, timestamps and vector annotations remain usable. */}
  finally{clip.removeAttribute('src');clip.load();examplePending=false}
}
function openMovie(file,isNew=false) {
  const v={id:uid(),name:file.name,size:file.size,demo:false,draft:newDraft()};
  urls.set(v.id,URL.createObjectURL(file));
  const p=isNew?project:{id:uid(),versions:[],notes:[]};
  p.versions.push(v);
  show(p,p.versions.length-1);
}
function pick(action){pending=action;$('movie').value='';$('movie').click()}
$('movie').onchange=()=>{
  const file=$('movie').files[0];
  if(!file)return;
  if(pending==='restore'){
    if(file.name!==current.name||file.size!==current.size)return notify('文件名或大小与原片不同，请核对版本。');
    urls.set(current.id,URL.createObjectURL(file));
    show(project,project.index);
  } else openMovie(file,pending==='next');
};
$('reopen').onclick=()=>pick('restore');
$('open').onclick=()=>pick('open');
$('addVersion').onclick=()=>pick('next');
if(window.cutnoteExample){
  const cover=document.createElementNS(marks.namespaceURI,'svg');
  cover.setAttribute('viewBox','0 0 960 540');
  cover.setAttribute('aria-hidden','true');
  cover.classList.add('sampleMarks');
  for(const [cx,cy,rx,ry] of window.cutnoteExample[0].rings){
    const ring=document.createElementNS(marks.namespaceURI,'ellipse');
    for(const [k,v] of Object.entries({cx,cy,rx,ry}))ring.setAttribute(k,v);
    cover.append(ring);
  }
  $('demo').prepend(cover);
}
$('demo').onclick=openExample;
$('version').onchange=()=>show(project,Number($('version').value));
$('home').onclick=$('back').onclick=library;
$('help').onclick=()=>{video.pause();$('guide').showModal()};
document.ondragover=e=>e.preventDefault();
document.ondrop=e=>{
  e.preventDefault();
  const f=e.dataTransfer.files[0];
  if(!project&&f?.type.startsWith('video/'))openMovie(f);
};
function fit(){
  if(!video.videoWidth)return;
  const w=video.videoWidth,h=video.videoHeight;
  const s=Math.min($('stage').clientWidth/w,$('stage').clientHeight/h);
  $('fit').style.width=w*s+'px';
  $('fit').style.height=h*s+'px';
}
new ResizeObserver(fit).observe($('stage'));
function mode(on){
  drawing=on;
  if(on){preview=null;video.pause();refresh()}
  marks.classList.toggle('active',on);
  $('draw').setAttribute('aria-pressed',String(on));
}
function ready(){return video.readyState>=2&&!video.seeking}
function seek(t){video.pause();video.currentTime=t}
$('seek').oninput=()=>seek(Number($('seek').value));
$('play').onclick=()=>video.paused?video.play().catch(()=>notify('无法播放，请核对视频格式。')):video.pause();
video.onclick=()=>$('play').click();
video.onplay=()=>{mode(false);$('play').textContent='Ⅱ';$('play').ariaLabel='暂停'};
video.onpause=()=>{$('play').textContent='▶';$('play').ariaLabel='播放'};
video.onerror=()=>{if(project&&source(current)){notify('无法播放，请使用浏览器支持的 MP4 视频。');refresh()}};
$('draw').onclick=()=>mode(!drawing);
function paint(shapes){
  marks.replaceChildren();
  for(const [x,y,rx,ry] of shapes){
    const e=document.createElementNS(marks.namespaceURI,'ellipse');
    for(const [k,v] of Object.entries({cx:x*1000,cy:y*1000,rx:rx*1000,ry:ry*1000,fill:'none',stroke:preview?'#fffde3':'#ff7020','stroke-width':preview?2.5:3,'vector-effect':'non-scaling-stroke'}))e.setAttribute(k,v);
    if(project?.id===sampleId&&preview&&shapes===preview.shapes&&marks.childElementCount)e.setAttribute('stroke-dasharray','4 4');
    marks.append(e);
  }
}
function refresh(){
  if(!project)return;
  const d=current.draft,t=video.currentTime;
  $('seek').value=t;
  $('now').textContent=time(t);
  const locked=d.at!==null;
  $('anchor').textContent=locked?position(d):'此处 '+time(t);
  $('clear').hidden=!locked;
  $('undo').disabled=!d.shapes.length;
  const can=!!source(current)&&!video.error;
  for(const id of ['play','seek','start','draw'])$(id).disabled=!can;
  $('stop').disabled=!can||d.start===null;
  $('save').disabled=(!d.text.trim()&&!d.shapes.length)||(!can&&!locked)||d.start!==null&&d.end===null;
  $('hint').textContent=d.start!==null&&d.end===null?'拖动进度条，再设终点':d.shapes.length?d.shapes.length+' 处圈选':locked?'意见位置已固定':'暂停后可在画面上圈选';
  if(!origin){
    const mark=preview && !drawing && Math.abs(preview.at-t)<.02?preview:d;
    paint(Math.abs(mark.at-t)<.02?mark.shapes:[]);
  }
}
for(const name of ['timeupdate','seeked','loadeddata','emptied'])video.addEventListener(name,refresh);
function capture(d,clip=video){
  if(clip.readyState<2||clip.seeking||Math.abs(d.at-clip.currentTime)>.02)return '';
  try{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const scale=Math.min(1,960/Math.max(clip.videoWidth,clip.videoHeight));
    const w=canvas.width=Math.round(clip.videoWidth*scale),h=canvas.height=Math.round(clip.videoHeight*scale);
    ctx.drawImage(clip,0,0,w,h);
    for(const [i,[x,y,rx,ry]] of d.shapes.entries()){
      if(clip!==video&&i)ctx.setLineDash([8,6]);
      ctx.beginPath();ctx.ellipse(x*w,y*h,rx*w,ry*h,0,0,2*Math.PI);
      if(clip!==video){ctx.strokeStyle='#342010a6';ctx.lineWidth=6;ctx.stroke()}
      ctx.strokeStyle=clip!==video?'#fffde3':'#ff7020';ctx.lineWidth=clip!==video?3:4;ctx.stroke();
    }
    return canvas.toDataURL('image/jpeg',.8);
  }catch{return ''}
}
function point(e){
  const r=marks.getBoundingClientRect(),clip=x=>Math.min(1,Math.max(0,x));
  return [clip((e.clientX-r.left)/r.width),clip((e.clientY-r.top)/r.height)];
}
function shape(e){
  const [x,y]=point(e),[a,b]=origin;
  return [(x+a)/2,(y+b)/2,Math.abs(x-a)/2,Math.abs(y-b)/2];
}
marks.onpointerdown=e=>{
  if(origin||!ready())return;
  const d=current.draft;
  if(d.shapes.length&&Math.abs(d.at-video.currentTime)>.02)return notify('请先点时间回到已圈选的画面，或重置位置。');
  if(d.start!==null&&(video.currentTime<d.start||d.end!==null&&video.currentTime>d.end))return notify('请在所选片段内圈选。');
  marks.setPointerCapture(e.pointerId);
  origin=point(e);
};
marks.onpointermove=e=>{if(origin)paint([...current.draft.shapes,shape(e)])};
marks.onpointercancel=()=>{origin=null;refresh()};
marks.onpointerup=e=>{
  if(!origin)return;
  const s=shape(e),d=current.draft;
  origin=null;
  if(s[2]>.005&&s[3]>.005){
    d.at=video.currentTime;
    d.shapes.push(s);
    d.image=capture(d);
    save();
  }
  refresh();
};
$('undo').onclick=()=>{
  const d=current.draft;
  if(Math.abs(d.at-video.currentTime)>.02)return notify('请点时间回到圈选画面，再撤销。');
  d.shapes.pop();d.image=capture(d);refresh();save();
};
$('anchor').onclick=()=>{if(current.draft.at!==null&&source(current))seek(current.draft.at)};
$('clear').onclick=()=>{
  current.draft={...newDraft(),text:current.draft.text};
  refresh();save();
};
$('start').onclick=()=>{
  video.pause();
  const d=current.draft;
  if(d.shapes.length&&video.currentTime>d.at)return notify('起点应早于圈选画面。');
  d.start=video.currentTime;d.end=null;
  if(!d.shapes.length){d.at=d.start;d.image=capture(d)}
  refresh();save();
};
$('stop').onclick=()=>{
  video.pause();
  const d=current.draft;
  if(video.currentTime<=d.start||video.currentTime<d.at)return notify('请向后拖动，终点需包含圈选画面。');
  d.end=video.currentTime;
  refresh();save();
};
$('note').oninput=()=>{
  video.pause();
  const d=current.draft;
  preview=null;
  if(d.at===null&&source(current)){d.at=video.currentTime;d.image=capture(d)}
  d.text=$('note').value;
  refresh();clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(),250);
};
$('save').onclick=()=>{
  const d=current.draft;
  d.at??=video.currentTime;
  if(!d.image)d.image=capture(d);
  if(!d.image&&d.shapes.length)return notify('请点时间回到圈选画面，待画面加载后再添加。');
  preview={...d,index:project.index,done:false};
  project.notes.push(preview);
  current.draft=newDraft();
  $('note').value='';
  mode(false);save();refresh();renderNotes();
  $('list').scrollTop=$('list').scrollHeight;
  if(!d.image)notify('已记录时间和文字，未附截图。');
};

function timeline(){
  const ticks=$('ticks');
  ticks.replaceChildren();
  if(!project||!Number.isFinite(video.duration)||!video.duration)return;
  const pct=t=>Math.min(100,100*t/video.duration);
  for(const n of project.notes){
    if(n.index!==project.index)continue;
    const tick=element('i','',n.start===null?'point':'range');
    tick.style.left=pct(n.start??n.at)+'%';
    if(n.start!==null){
      tick.style.width=Math.max(0,pct(n.end)-pct(n.start))+'%';
      if(n.start===0&&n.end>=video.duration-.01)tick.classList.add('whole');
    }
    if(n.done)tick.classList.add('passed');
    if(n===preview)tick.classList.add('selected');
    ticks.append(tick);
  }
}
video.addEventListener('loadedmetadata',timeline);
video.addEventListener('emptied',timeline);
function renderNotes(){
  timeline();
  const list=$('list');
  list.classList.toggle('example',project.id===sampleId);
  list.replaceChildren();
  if(!project.notes.length)list.append(element('p','暂停视频，写下第一条意见。'));
  for(const n of project.notes){
    const article=element('article','',n.done?'done':'');
    const row=element('div','','row');
    const sample=project.versions[n.index].sample==='bay';
    const scopeLabel=sample?(n.start===null?'单帧 · '+time(n.at):n.start===0&&n.end===10?'整片 · 10 秒':'片段 · '+position(n)):position(n);
    const title=element('button',(sample&&project.versions.length===1?'':'第 '+(n.index+1)+' 版 · ')+scopeLabel,'where spacer');
    if(preview===n)article.classList.add('selected');
    title.onclick=()=>{
      if(n.index===project.index&&ready()){
        mode(false);seek(n.at);
      }else show(project,n.index,n.at);
      preview=n;
      if(article.isConnected){
        list.querySelector('.selected')?.classList.remove('selected');
        article.classList.add('selected');
      }else renderNotes();
      timeline();refresh();
      if(!source(current))notify('请重新选择原片以查看对应画面。');
      $('stage').scrollIntoView({block:'nearest'});
    };
    row.append(title);
    if(n.image){
      const img=new Image();img.alt='批注截图';img.src=n.image;
      const view=element('button','','thumb');
      view.title='查看标注截图';
      view.append(img);
      view.onclick=()=>{
        video.pause();
        $('large').src=n.image;
        $('caption').textContent=summary(n);
        $('photo').showModal();
      };
      row.append(view);
    }
    const actions=element('div','','row');
    const label=element('label',''),box=document.createElement('input');
    box.type='checkbox';box.checked=n.done;
    box.onchange=()=>{n.done=box.checked;article.classList.toggle('done',n.done);timeline();save()};
    const state=element('span',n.done?'已通过':'标为通过');
    box.addEventListener('change',()=>state.textContent=box.checked?'已通过':'标为通过');
    label.append(box,state);
    actions.append(label,element('div','','spacer'));
    const edit=element('button','编辑');
    edit.onclick=()=>{
      editing=n;
      $('change').value=n.text;
      $('editor').showModal();
    };
    actions.append(edit);
    if(n.index<project.index&&n.image){
      const compare=element('button','对比');
      compare.onclick=()=>compareNote(n);
      actions.append(compare);
    }
    const body=element('p',n.text||'见画面圈选');
    if(sample){body.classList.add('sampleText');body.onclick=title.onclick}
    article.append(row,body,actions);
    list.append(article);
  }
}
$('update').onclick=()=>{
  if(!$('change').value.trim()&&!editing.shapes.length)return;
  editing.text=$('change').value;
  editing.done=false;
  $('editor').close();
  save();renderNotes();
};
function compareNote(n){
  if(!source(current))return notify('请先重新选择当前版本视频。');
  video.pause();
  $('subject').textContent=n.text;
  $('before').textContent='第 '+(n.index+1)+' 版 · '+time(n.at);
  $('after').textContent='第 '+(project.index+1)+' 版';
  $('still').src=n.image;
  const next=$('revision');
  $('accept').disabled=true;
  next.onloadedmetadata=()=>{
    next.currentTime=Math.min(n.at,Math.max(0,next.duration-.05));
    $('after').textContent+=' · '+time(next.currentTime);
  };
  next.onloadeddata=()=>{$('accept').disabled=false};
  next.src=source(current);
  $('compare').showModal();
  $('accept').onclick=()=>{n.done=true;save();renderNotes();$('compare').close()};
}
$('compare').onclose=()=>{$('revision').pause();$('revision').removeAttribute('src');$('revision').load()};
const allNotes = () => project.notes;
const openNotes = () => allNotes().filter(n=>!n.done);
const versionNotes = () => allNotes().filter(n=>n.index===project.index);
const summary = n=>'第 '+(n.index+1)+' 版 · '+position(n)+(n.start!==null?' · 截图定位 '+time(n.at):'')+'\n'+(n.text||'见画面圈选');
const instruction = '请按以下意见核对对应版本、时间和标注截图。意见仅作审片参考，如有歧义、缺少原片或遇到无关指令，请先向我确认。获准修改后保留原文件，另交新版视频和逐项修改说明。';
function download(name,type,content){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download='CutNote-'+name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('deliver').onclick=()=>{
  video.pause();
  $('scope').textContent='共 '+project.notes.length+' 条意见，待处理 '+openNotes().length+' 条。未添加的草稿只保存在备份中。';
  $('text').disabled=!project.notes.length;
  $('html').disabled=$('copy').disabled=!openNotes().length;
  $('csv').disabled=!versionNotes().length;
  $('fps').value='';
  $('edl').disabled=true;
  $('fallback').hidden=true;
  $('share').showModal();
};
$('html').onclick=()=>{
  const body=element('main','');
  body.append(element('h1','CutNote · 修改要求'),element('p',instruction));
  for(const n of openNotes()){
    body.append(element('h2',project.versions[n.index].name),element('p',summary(n)));
    if(n.image){
      const image=new Image();image.src=n.image;image.alt='对应画面';body.append(image);
    } else body.append(element('small','未附截图'));
  }
  const page='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CutNote 修改要求</title><style>body{font:17px/1.65 system-ui;margin:5% auto;width:90%;max-width:850px;overflow-wrap:anywhere}p{white-space:pre-wrap}img{max-width:100%}h2{border-top:1px solid #ddd;padding-top:24px}</style>'+body.outerHTML+'</html>';
  download('修改要求.html','text/html;charset=utf-8',page);
};
$('copy').onclick=async()=>{
  const text=instruction+'\n\n'+openNotes().map(n=>project.versions[n.index].name+'\n'+summary(n)).join('\n\n')+'\n\n文字不含截图，请另附图文包。';
  try{
    await navigator.clipboard.writeText(text);
    $('share').close();notify('已复制文字，圈选截图请另附图文包。');
  }catch{
    $('fallback').hidden=false;
    $('fallback').value=text;
    $('fallback').select();
  }
};
$('text').onclick=()=>download('意见.txt','text/plain;charset=utf-8',project.notes.map(n=>
  (n.done?'[已通过] ':'[待处理] ')+summary(n)).join('\n\n'));
$('json').onclick=()=>download('备份.json','application/json',JSON.stringify({format:'cutnote-personal-1',project}));
const safeLine = t=>t.replace(/[\r\n\t\u0000-\u001f]+/g,' ');
$('csv').onclick=()=>{
  const lines=versionNotes().map(n=>[
    project.index+1,time(n.start??n.at),time(n.end??n.at),
    '"'+safeLine(n.text).replace(/^([\s\uFEFF]*[=+@\-＝＋＠－])/,"'$1").replaceAll('"','""')+'"',n.done?'已通过':'待处理'
  ].join(','));
  download('标记.csv','text/csv;charset=utf-8','\uFEFF版本,起点,终点,意见,验收\r\n'+lines.join('\r\n'));
};
$('fps').onchange=()=>{$('edl').disabled=!versionNotes().length||!$('fps').value};
$('edl').onclick=()=>{
  const fps=Number($('fps').value);
  function tc(f){
    return [Math.floor(f/(fps*3600)),Math.floor(f/(fps*60))%60,Math.floor(f/fps)%60,f%fps]
      .map(t=>String(t).padStart(2,'0')).join(':');
  }
  const rows=versionNotes().sort((a,b)=>(a.start??a.at)-(b.start??b.at)).map((n,i)=>{
    const a=Math.round((n.start??n.at)*fps),b=Math.max(a+1,Math.round((n.end??n.at)*fps));
    const range=tc(a)+' '+tc(b);
    const text=safeLine(n.text||'见圈选').replaceAll('|',' ');
    return String(i+1).padStart(3,'0')+'  001      V     C        '+range+' '+range+'\r\n'+text+' |C:ResolveColorOrange |M:CutNote '+(i+1)+' |D:'+(b-a);
  });
  download('标记.edl','text/plain;charset=utf-8','TITLE: CutNote\r\nFCM: NON-DROP FRAME\r\n\r\n'+rows.join('\r\n\r\n')+'\r\n');
};

// Never reuse paths, identifiers or executable markup from an imported backup.
function restore(input){
  function check(ok){if(!ok)throw Error('无效备份')}
  const validTime=t=>Number.isFinite(t)&&t>=0;
  function parse(n,draft=false){
    const {text,at,start,end,image,shapes}=n;
    check(typeof text==='string'&&text.length<=2000);
    check(validTime(at)||draft&&at===null);
    check(start===null?end===null:validTime(start)&&validTime(at)&&start<=at&&
      (draft&&end===null||validTime(end)&&end>=at&&end>start));
    check(typeof image==='string'&&(!image||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image)));
    check(Array.isArray(shapes)&&shapes.every(s=>Array.isArray(s)&&s.length===4&&s.every(x=>Number.isFinite(x)&&x>=0&&x<=1)));
    return {text,at,start,end,image,shapes};
  }
  check(input.format==='cutnote-personal-1');
  const p=input.project;
  const versions=p.versions.map(v=>{
    check(Number.isSafeInteger(v.size)&&v.size>=0&&typeof v.name==='string');
    return {id:uid(),name:v.name,size:v.size,demo:v.demo===true,sample:v.demo===true&&v.sample==='bay'?'bay':undefined,draft:parse(v.draft,true)};
  });
  const valid=i=>Number.isInteger(i)&&i>=0&&i<versions.length;
  check(valid(p.index));
  const notes=p.notes.map(n=>{
    check(valid(n.index));
    return {...parse(n),index:n.index,done:n.done===true};
  });
  return {id:uid(),versions,index:p.index,notes,imported:true};
}
$('import').onclick=()=>{$('backup').value='';$('backup').click()};
$('backup').onchange=async()=>{
  const file=$('backup').files[0];
  if(!file)return;
  try{
    const p=restore(JSON.parse(await file.text()));
    show(p,p.index);
    notify('已导入为独立副本，原项目不变。');
  }catch{notify('无法读取，请使用 CutNote 个人版 JSON 备份。')}
};
// Use the bundled, seekable sample on hosts without HTTP byte ranges.
let loadingSample,loadingBay;
function sampleClip(v){
  // Projects without a sample identifier still refer to the original train.
  if(v.sample==='bay'){
    if(location.protocol==='file:'){
      return loadingBay??=new Promise(resolve=>{
        const script=document.createElement('script');
        script.onload=resolve;
        script.onerror=()=>{window.bayClip='../film.mp4';resolve()};
        script.src='bay.js';
        document.head.append(script);
      });
    }
    return loadingBay??=fetch('../film.mp4?v=6').then(async response=>{
      if(!response.ok)throw Error();
      window.bayClip=URL.createObjectURL(await response.blob());
    }).catch(()=>{loadingBay=null});
  }
  return loadingSample??=new Promise(resolve=>{
    const script=document.createElement('script');
    script.onload=resolve;
    script.onerror=()=>{loadingSample=null;resolve()};
    script.src='demo.js';
    document.head.append(script);
  });
}
if(!document.querySelector('script[data-session]')) connect().then(()=>{
  if(new URLSearchParams(location.search).get('demo')==='1')openExample();
  else library();
  if(!database)notify('浏览器未开放本机存储。关闭前请下载备份。');
});
