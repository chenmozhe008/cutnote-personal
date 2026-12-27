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
 if(!('serviceWorker' in navigator))return;
 const state=el('readyState');let wasControlled=!!navigator.serviceWorker.controller;
 let upgrade=false;
 function reloadWhenIdle(){
   if(!upgrade||document.hidden||!el('desk').hidden||document.querySelector('dialog[open]'))return;
   upgrade=false;
   const clean=new URL(location.href);clean.searchParams.delete('demo');location.replace(clean.href);
 }
 new MutationObserver(reloadWhenIdle).observe(el('desk'),{attributes:true,attributeFilter:['hidden']});
 addEventListener('visibilitychange',reloadWhenIdle);document.addEventListener('close',reloadWhenIdle,true);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(!wasControlled&&!upgrade){wasControlled=true;state.textContent='可离线打开本机视频';return}
   upgrade=true;state.textContent='已获取新版，返回片库时更新';reloadWhenIdle();
 });
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
   navigator.serviceWorker.ready.then(()=>{state.textContent='可离线打开本机视频 · 联网自动检查更新'});
   const check=()=>{if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})};
   addEventListener('online',check);document.addEventListener('visibilitychange',check);
 }).catch(()=>{state.textContent='当前仅支持在线使用'});
})();
