// SPDX-License-Identifier: MPL-2.0
(()=>{
 if(!/^https?:$/.test(location.protocol)||location.pathname.includes('/cn-local/')||document.querySelector('script[data-session]'))return;
 const el=id=>document.getElementById(id);
 const dialog=el('installGuide'),hint=el('installHint'),button=el('installApp'),native=el('nativeInstall');
 let prompt,installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 function paint(){
   button.hidden=!!installed;native.hidden=!prompt||!!installed;
   hint.textContent=installed?'已从独立窗口打开。':prompt?'点下方按钮，在浏览器中确认安装。':
    /iPhone|iPad/.test(navigator.userAgent)?'在 Safari 打开本页，点「分享」→「添加到主屏幕」。':
    '在 Edge 或 Chrome 中点击地址栏的安装图标，也可以从浏览器菜单选择安装此网站。若已安装，请从系统应用列表打开。';
 }
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;paint()});
 addEventListener('appinstalled',()=>{installed=true;prompt=null;paint();dialog.close()});
 async function install(){
   if(prompt){
     const next=prompt;prompt=null;
     try{await next.prompt();if((await next.userChoice).outcome==='accepted'){dialog.close();return}}catch{}
   }
   paint();if(!dialog.open)dialog.showModal();
 }
 el('installControls').hidden=false;button.onclick=native.onclick=install;paint();
 const url=new URL(location.href);
 if(url.searchParams.has('install')){
   dialog.showModal();url.searchParams.delete('install');history.replaceState(null,'',url);
 }
 if(!('serviceWorker' in navigator)){el('readyState').textContent='当前浏览器不支持自动更新，请刷新网页。';return}
 const state=el('readyState');let wasControlled=!!navigator.serviceWorker.controller;
 const manual=el('checkUpdate'),notice='cutnote-upgraded:'+location.pathname;
 let upgrade=false,refreshed=false;
 try{refreshed=!!sessionStorage.getItem(notice);sessionStorage.removeItem(notice)}catch{}
 function reloadWhenIdle(){
   if(!upgrade||document.hidden||!el('desk').hidden||document.querySelector('dialog[open]'))return;
   const writes=window.cutnoteSaveState?.();
   if(writes==='pending')return;
   if(writes==='failed'){state.textContent='本机保存失败，已暂停更新。请先导出项目备份。';return}
   upgrade=false;
   try{sessionStorage.setItem(notice,"1")}catch{}
   const clean=new URL(location.href);clean.searchParams.delete('demo');history.replaceState(null,'',clean);location.reload();
 }
 new MutationObserver(reloadWhenIdle).observe(el('desk'),{attributes:true,attributeFilter:['hidden']});
 addEventListener('cutnote-saved',reloadWhenIdle);
 addEventListener('visibilitychange',reloadWhenIdle);document.addEventListener('close',reloadWhenIdle,true);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(!wasControlled&&!upgrade){wasControlled=true;state.textContent='可离线打开本机视频';return}
   upgrade=true;state.textContent='已获取新版，返回片库时更新';
   if(!el('desk').hidden&&el('toast').hidden&&typeof notify==='function')notify('新版已就绪，返回片库后自动更新。');
   reloadWhenIdle();
 });
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
   navigator.serviceWorker.ready.then(()=>{
     if(!upgrade)state.textContent=refreshed?'已更新到最新版本 · 可离线打开本机视频':'可离线打开本机视频 · 联网自动检查更新';
     manual.hidden=false;
     if(refreshed&&typeof notify==='function')notify('CutNote 已更新，可以继续审片。');
   });
   manual.onclick=async()=>{
     if(upgrade){reloadWhenIdle();return}
     if(!navigator.onLine){state.textContent='请联网后再检查更新';return}
     manual.disabled=true;state.textContent='正在检查更新…';
     try{
       await reg.update();
       const worker=reg.installing||reg.waiting;
       if(worker){
         state.textContent='正在获取新版…';
         worker.addEventListener('statechange',()=>{
           if(worker.state==='redundant'&&!upgrade)state.textContent='未能完成更新，请稍后重试';
         });
       }else if(!upgrade)state.textContent='已是最新版本';
     }catch{state.textContent='暂时无法检查更新，请稍后重试'}
     finally{manual.disabled=false}
   };
   const check=()=>{if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})};
   if(wasControlled&&!refreshed)check();
   addEventListener('online',check);document.addEventListener('visibilitychange',check);
 }).catch(()=>{state.textContent='当前仅支持在线使用'});
})();
