// SPDX-License-Identifier: MPL-2.0
// Injected only by the loopback assistant, in place of the folder exchange UI.
(async()=>{
  const request=async(key,data)=>{
    const response=await fetch('../'+key,data?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}:{});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'同步失败，请核对本机服务。');
    return result;
  };
  const state=await request('project');
  const add=(v,i)=>{
    const id=uid();
    urls.set(id,'../video-'+i);
    return {...v,id,draft:newDraft()};
  };
  const p={id:uid(),versions:state.videos.map(add),notes:state.notes,index:state.version-1};
  let revision=state.revision,last=JSON.stringify(p.notes),chain=Promise.resolve(),failed=false,queued=0;
  const progress=$('progress'),status=$('status');
  for(const key of ['back','addVersion','handoff','exchangeInfo','sendRound','agentPrompt'])$(key).hidden=true;
  $('agent').querySelector('small').textContent='本机助手已连接。请在结束会话前保留视频和备份。';
  $('agent').querySelector('h2').textContent='本机助手';
  const decline=element('button','退回重改');
  $('useReturn').after(' ',decline);
  decline.onclick=async()=>{
    decline.disabled=true;
    try{
      revision=(await request('decline',{revision})).revision;
      received=false;
      $('agent').close();$('returned').removeAttribute('src');
      $('compose').inert=false;
      progress.onclick=()=>$('help').click();
      renderNotes();poll();
      notify('已保留原版。补充意见后请让助手重新读取。');
    }catch{failure()}finally{decline.disabled=false}
  };
  $('home').onclick=()=>{$('help').click()};
  $('handoffHelp').textContent='当前已连接本机助手。添加意见并等待同步后，直接告诉助手“审完了”。';
  $('guide').querySelectorAll('p')[1].textContent='已添加的意见与标注图会写入本机会话目录。看到“已同步”后，回到启动本次审片的对话，说“审完了”。草稿不会交给助手。';
  $('guide').querySelectorAll('p')[2].hidden=true;
  $('guide').querySelectorAll('p')[3].textContent='收到改稿后，可以直接预览。需要核对某处时，添加为新版，再点原意见旁的“对比”。';
  $('guide').querySelectorAll('h3')[3].textContent='本机会话';
  $('guide').querySelectorAll('p')[4].textContent='本机服务最多运行 12 小时。结束前请导出 JSON 备份。原片和改稿均须单独保留。';
  const notice=message=>{progress.hidden=false;progress.textContent=message};
  const failure=()=>{failed=true;status.textContent='同步中断';notice('请先导出 JSON 备份，再核对本机服务。')};
  const synced=()=>{status.textContent=p.notes.length?'已同步':'本机会话'};
  save=()=>{
    const notes=JSON.stringify(p.notes);
    if(notes===last||failed)return;
    last=notes;queued++;status.textContent='同步中…';
    chain=chain.then(async()=>{
      if(failed)return;
      revision=(await request('save',{revision,notes:JSON.parse(notes)})).revision;
      if(!--queued){synced();poll()}
    }).catch(failure);
  };
  let checking=false,received=false;
  async function poll(){
    if(checking||queued||failed||document.hidden||received)return;
    checking=true;
    const start=revision;
    try{
      const data=await request('state');
      if(start!==revision||queued)return;
      if(data.revision!==revision)return failure();
      if(data.next){
        received=true;
        notice('收到改稿 · 查看视频　›');
        $('phase').textContent='查看改稿';
        $('route').textContent='确认后将作为新版加入，原片保留。';
        $('incoming').hidden=false;$('editSummary').textContent=data.next;
        $('exchangeError').textContent='';
        $('returned').src='../pending';
        $('returned').onloadeddata=()=>{$('useReturn').disabled=false};
        $('returned').onerror=()=>{if(received)$('exchangeError').textContent='请核对改稿是否为浏览器能播放的 MP4。'};
        $('useReturn').disabled=true;
        progress.onclick=()=>{video.pause();$('agent').showModal()};
        // Keep the exact read receipt stable while the user previews the incoming movie.
        $('compose').inert=true;
        $('list').querySelectorAll('button:not(.thumb):not(.where),input').forEach(b=>b.disabled=true);
      }else{
        notice(data.read?'Agent 已读 · 等待改稿':'添加意见后，告诉助手“审完了”');
      }
    }catch{notice('本机服务未响应，请检查助手任务。')}
    finally{checking=false}
  }
  progress.onclick=()=>$('help').click();
  new MutationObserver(()=>{
    if(received)$('list').querySelectorAll('button:not(.thumb):not(.where),input').forEach(b=>b.disabled=true);
  }).observe($('list'),{childList:true});
  $('agent').onclose=()=>$('returned').pause();
  $('useReturn').onclick=async()=>{
    $('useReturn').disabled=true;
    try{
      const result=await request('accept',{revision});
      revision=result.revision;received=false;
      p.versions.push(add(result.video,p.versions.length));
      $('compose').inert=false;
      $('agent').close();$('returned').removeAttribute('src');
      progress.onclick=()=>$('help').click();
      show(p,p.versions.length-1);poll();
      notify('已加入新版。请点旧意见的「对比」逐条验收。');
    }catch{failure()}
  };
  show(p,p.index);synced();poll();setInterval(poll,1500);
})().catch(()=>notify('无法打开本机会话，请让助手核对启动结果。'));
