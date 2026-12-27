// SPDX-License-Identifier: MPL-2.0
// Local shelf only. No writes to project data, shared folders or remote state.
function shelfControls(list, key, redraw, blocked, importProject) {
  const node=(tag, label='', cls='')=>{
    const n=document.createElement(tag)
    n.textContent=label;n.className=cls
    return n
  }
  const bar=node('div','','shelfBar'), pager=node('div','','shelfBar')
  const status=node('div','','shelfStatus')
  status.setAttribute('role','status')
  list.before(bar,status);list.after(pager)
  const selected=new Set()
  let mode='recent', page=0, editing=false, prevFilter='', shown=[]
  const reset=()=>{selected.clear();editing=false;page=0}
  const goto=next=>{reset();mode=next;status.textContent='';redraw()}
  const read=()=>new Set(JSON.parse(localStorage.getItem(key)||'[]'))
  const trash=()=>mode==='trash'
  function bin(){
    try{return read()}catch{status.textContent='最近删除暂不可用，未更改任何项目。';return new Set()}
  }
  function move(){
    const ids=[...selected], restoring=trash()
    if(!ids.length)return
    try{
      const title=ids.length===1?'「'+shown.find(r=>r.id===ids[0]).title+'」':ids.length+' 个项目'
      if(!restoring&&!confirm('将'+title+'移到「最近删除」？\n仅影响此浏览器，项目可恢复。原片保留，不释放存储空间。'))return
      const next=read()
      if(!restoring&&ids.some(blocked)){
        status.textContent='请先保存项目并完成同步，本次未删除。';return
      }
      for(const id of ids)restoring?next.delete(id):next.add(id)
      localStorage.setItem(key,JSON.stringify([...next]))
      selected.clear();editing=false
      status.textContent=restoring?'已恢复 '+ids.length+' 个项目。':'已将 '+ids.length+' 个项目移到「最近删除」。'
      redraw()
    }catch{status.textContent='操作未完成，请检查浏览器存储空间。'}
  }
  function button(parent,label,click,off=false){
    const b=node('button',label);b.type='button';b.onclick=click;b.disabled=off
    parent.append(b);return b
  }
  function render(rows, filter, make, total, removed){
    if(prevFilter!==filter){reset();prevFilter=filter;status.textContent=''}
    const recent=mode==='recent'&&!filter
    const size=recent?6:20
    const pages=Math.ceil(rows.length/size)
    page=Math.max(0,Math.min(page,pages-1))
    shown=rows.slice(page*size,page*size+size)
    selected.clear()
    bar.replaceChildren();pager.replaceChildren()
    const handles=[]
    if(!editing){
      if(mode!=='recent')button(bar,'返回最近',()=>goto('recent'))
      if(total>0&&mode==='recent'&&!filter)button(bar,'浏览全部 ('+total+')',()=>goto('all'))
      if(mode==='all'&&importProject)button(bar,'导入项目',importProject)
      if(!trash()&&removed)button(bar,'最近删除 ('+removed+')',()=>goto('trash'))
      if(shown.length)button(bar,trash()?'选择恢复':'选择删除',()=>{editing=true;redraw()})
    }
    if(editing&&!trash()&&shown.some(r=>r.pending))bar.prepend(node('span','未同步项目暂不可选'))
    if(trash())bar.prepend(node('strong','最近删除'))
    else if(!recent)bar.prepend(node('strong','共 '+rows.length+' 个'))
    let apply
    function update(){
      apply.textContent=(trash()?'恢复':'删除')+' ('+selected.size+')'
      apply.disabled=!selected.size
    }
    if(editing){
      button(bar,'全选本页',()=>{
        for(const [box,id] of handles)if(!box.disabled){box.checked=true;selected.add(id)}
        update()
      })
      apply=button(bar,'',move,true);if(!trash())apply.className='shelfDanger'
      button(bar,'取消',()=>{editing=false;redraw()});update()
    }
    list.replaceChildren(...shown.map(item=>{
      const row=make(item)
      if(!editing&&!trash())return row
      const open=row.matches('button')?row:row.querySelector('button')
      open.disabled=true
      row.querySelectorAll('.group-edit').forEach(el=>el.hidden=true)
      if(!editing)return row
      const wrap=node('div','','shelfSelect'),box=node('input')
      box.type='checkbox';box.setAttribute('aria-label','选择 '+item.title)
      box.disabled=!trash()&&!!item.pending
      box.onchange=()=>{box.checked?selected.add(item.id):selected.delete(item.id);update()}
      wrap.onclick=e=>{if(e.target!==box)box.click()}
      handles.push([box,item.id]);wrap.append(box,row)
      return wrap
    }))
    if(trash()&&!shown.length)list.append(node('p','最近删除中没有符合条件的项目。'))
    if(!recent&&pages>1){
      const turn=delta=>{page+=delta;redraw();bar.scrollIntoView({block:'center'})}
      button(pager,'上一页',()=>turn(-1),page===0)
      pager.append(node('span',(page+1)+' / '+pages))
      button(pager,'下一页',()=>turn(1),page===pages-1)
    }
    bar.hidden=!bar.childElementCount;pager.hidden=!pager.childElementCount
  }
  window.addEventListener('storage',e=>{if(e.key===key){reset();redraw()}})
  return {render,bin,trash,all:()=>mode==='all'}
}
