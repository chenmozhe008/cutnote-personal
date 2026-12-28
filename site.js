// SPDX-License-Identifier: MPL-2.0
(()=>{
 const copy=document.getElementById('copySetup'),text=document.getElementById('setupText');
 const mobile=/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(mobile){
   for(const link of document.querySelectorAll('.installLink'))link.textContent='添加到主屏幕';
   document.querySelector('#versions .intro').textContent='两个版本都能在浏览器里使用。常用哪个，就把它添加到主屏幕。';
   document.querySelector('#teamInstall').textContent='企业版目前内测申请中。审核通过后打开 CutNote 登录企业版，原地解锁在线审片与共享片库。';
   document.querySelector('.handoffNote').textContent='请在电脑上的 Agent 对话中粘贴连接指令；手机浏览器可直接打开 CutNote 看片与写意见。';
 }
 const file=new URL('app/CutNote-Agent.zip',location.href);
 const source=location.protocol==='file:'?'https://cutnote-studio.pages.dev/app/CutNote-Agent.zip':file.href;
 text.value=[
   '请帮我连接 CutNote Agent 助手，以后用来配合我审视频、改视频。',
   '',
   '【一、安装与连接】',
   '1. 先检查当前客户端是否已连接 CutNote MCP；若已有旧连接或我已提供助手目录路径，优先核对复用，不重复添加。',
   '2. 若尚未安装，请从 '+source+' 下载并在获准的本机固定非同步目录解压（不要全盘搜索历史目录），检查 Node.js 20+ 与包内 README.txt。',
   '3. 先向我说明 MCP 配置文件位置，经我确认后再运行「node connect.mjs」写入配置，并验证 cutnote_auto_handoff、cutnote_transfer 等工具可用。不要上传本机影片或敏感文件。',
   '',
   '【二、日常 AI 做片与审片协作】',
   '1. 做完视频后询问审片：以后你帮我用 AI 生成、剪辑或导出新视频后，不要擅自弹窗，先发消息告知我视频已做好，并顺手问一句「需要用 CutNote 打开审片吗？」；等我确认或我说「我要审片」时再打开审片台。',
   '2. 读取意见与改稿：我在画面上标完意见并说「我审完了」时，读取本版全部意见和画面标注，先整理清晰的修改清单；改完新版本并提交后，主动发消息通知我「第 X 版改稿已准备好，是否继续审片验收？」，并简述本轮改了哪几处。不得代替审片人验收。',
   '',
   '【三、工具调用规范】',
   '- 本机项目或网页专用的 CutNote-Agent- 文件夹：用 cutnote_auto_handoff 等待，仅在 ready 时按授权处理，waiting 仅在当前任务内续等，disabled 立即停止。',
   '- 网页单轮交接文件：用 cutnote_transfer 读取，并交回读取回执和修改结果。',
   '- 助手本机工程：用 cutnote_review_plan 核对后 ack，再用 cutnote_submit_revision 提交改稿。',
   '',
   '【四、配置完成后的回复】',
   '配置并验证通过后，请用 3 句话简洁告诉我接下来怎么用：① 你做完视频后会告知我并询问是否打开 CutNote 审片，或我直接说「我要审片」；② 我在画面上圈注写完意见后说「我审完了」，你先出修改清单再改稿；③ 每次改完提交新版后你会发消息提醒我继续验收。'
 ].join('\n');
 copy.onclick=async()=>{
   const result=document.getElementById('copyResult');
   try{await navigator.clipboard.writeText(text.value);result.textContent='已复制。粘贴到电脑上的 Agent 对话里按提示确认连接，之后说“我要审片”或“我审完了”即可。'}
   catch{text.hidden=false;text.select();result.textContent='请复制上方指令，发给制作视频的助手。'}
 };
 const light=document.createElement('dialog'),close=document.createElement('button'),pic=new Image();
 light.id='lightbox';close.textContent='关闭';close.onclick=()=>light.close();
 light.append(close,pic);document.body.append(light);
 light.onclick=e=>{if(e.target===light)light.close()};
 for(const link of document.querySelectorAll('a.zoom'))link.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!light.showModal)return;
   e.preventDefault();pic.src=link.href;pic.alt=link.querySelector('img').alt;light.showModal();
 };
 for(const link of document.querySelectorAll('a[href="#top"]'))link.onclick=e=>{
   e.preventDefault();
   window.scrollTo({top:0,behavior:'smooth'});
   if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 };
})();

;(()=>{
 const buttons=[...document.querySelectorAll('[data-take]')],hint=document.querySelector('#takeHint')
 const instruction=hint.textContent
 let current=null
 const stop=()=>{
   if(current){current.pause();current=null}
   for(const b of buttons)b.setAttribute('aria-pressed','false')
   hint.textContent=instruction
 }
 for(const v of document.querySelectorAll('.stage video'))v.addEventListener('play',stop)
 buttons.forEach((b,i)=>b.onclick=async()=>{
   const playing=b.getAttribute('aria-pressed')==='true'
   stop()
   if(playing)return
   document.querySelectorAll('.stage video').forEach(v=>v.pause())
   const sample=new Audio()
   current=sample
   sample.src=i?'shots/revision-review.m4a':'shots/film-review.m4a'
   b.setAttribute('aria-pressed','true')
   hint.textContent='正在加载配乐…'
   sample.onended=()=>{if(sample===current)stop()}
   try{
     await sample.play()
     if(sample===current)hint.textContent='正在试听第 '+(i+1)+' 版，再点一次停止。'
   }catch{
     if(sample===current){stop();hint.textContent='无法播放，请检查网络后重试。'}
   }
 })
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
})()
