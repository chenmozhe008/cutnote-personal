// SPDX-License-Identifier: MPL-2.0
(()=>{
 if(!/^https?:$/.test(location.protocol)||location.pathname.includes('/cn-local/')||document.querySelector('script[data-session]'))return;
 const el=id=>document.getElementById(id);
 const dialog=el('installGuide'),hint=el('installHint'),button=el('installApp'),native=el('nativeInstall');
 const steps=el('installSteps'),ua=navigator.userAgent;
 const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const mobile=ios||/Android/.test(ua);
 const edge=/Edg\//.test(ua);
 const safari=/Safari/.test(ua)&&!/Chrome|Chromium|Edg/.test(ua);
 const instructions=ios?['用 Safari 打开个人版，点「分享」。','选择「添加到主屏幕」，再点「添加」。']:
   mobile?['用 Chrome 打开个人版，点右上角的 ⋮。','选择「添加到主屏幕」或「安装应用」，再按提示确认。']:
   edge?['点 Edge 右上角的「…」，打开「应用」。','选择「将此站点安装为应用」，确认安装。']:
   safari?['在 Mac 上用 Safari 打开个人版。','从「文件」菜单选择「添加到程序坞」，点「添加」。']:
   ['在 Chrome 右上角点 ⋮，打开「投放、保存和分享」。','选择「将网页安装为应用」，确认安装。'];
 let prompt=null,busy=false;
 let installed=!!(matchMedia('(display-mode: standalone)').matches||navigator.standalone);
 let canRequest=typeof navigator.install==='function'&&window.isSecureContext;
 const available=()=>!installed&&(prompt||canRequest);
 steps.replaceChildren(...instructions.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
 function paint(message){
   button.hidden=installed;
   button.textContent=available()?'安装到桌面':'安装指南';
   native.disabled=busy;
   steps.hidden=!!available()||installed;
   native.textContent=busy?'等待浏览器确认…':available()?'安装个人版':installed?'继续使用':'返回片库';
   hint.textContent=message||(installed?'已安装 CutNote 个人版。':
     available()?'点下方按钮，在浏览器中确认安装。安装后可从'+(mobile?'主屏幕':'应用列表')+'打开 CutNote 个人版。':
     '请从浏览器菜单安装。若已安装，请从'+(mobile?'主屏幕':'应用列表')+'打开 CutNote 个人版。');
 }
 function openGuide(message){
   paint(message);
   if(!dialog.open)dialog.showModal();
   if(available())native.focus();
 }
 function finish(){
   installed=true;prompt=null;paint();dialog.close();
   const state=el('readyState');
   state.textContent='已安装 CutNote 个人版';state.tabIndex=-1;state.focus();
 }
 addEventListener('beforeinstallprompt',e=>{
   e.preventDefault();prompt=e;paint();
 });
 addEventListener('appinstalled',finish);
 async function install(){
   if(busy)return;
   if(!available()){openGuide();return}
   const request=prompt;prompt=null;busy=true;paint();
   let message;
   try{
     if(request){
       await request.prompt();
       if((await request.userChoice).outcome==='accepted')finish();
     }else{
       await navigator.install();
       finish();
     }
   }catch(error){
     if(!request&&error.name!=='AbortError')canRequest=false;
     message=error.name==='AbortError'?'安装未完成。':undefined;
   }finally{busy=false;paint()}
   if(!installed)openGuide(available()?(message||'已取消安装。')+' 可以再次点击下方按钮。':'请在普通浏览窗口中按以下步骤安装。若已安装，请从应用列表打开。');
 }
 el('installControls').hidden=false;
 button.onclick=install;
 native.onclick=()=>{if(available())install();else dialog.close()};
 paint();
 const url=new URL(location.href);
 if(url.searchParams.has('install')){
   url.searchParams.delete('install');history.replaceState(null,'',url);
   openGuide();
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
