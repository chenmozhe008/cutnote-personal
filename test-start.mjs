// SPDX-License-Identifier: MPL-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('本机专用会话仅提供获准影片，分离草稿与回执，拒绝旧改稿',async()=>{
  const cwd=mkdtempSync(join(tmpdir(),'cn-session-'));
  const mp4=Buffer.from('0000ftypisom000000000');
  for(const f of ['a.mp4','b.mp4'])writeFileSync(join(cwd,f),mp4);
  const cli=(...args)=>{
    const p=spawnSync(process.execPath,[fileURLToPath(new URL('./start.mjs',import.meta.url)),...args],{cwd,encoding:'utf8',timeout:6000});
    assert.ok([0,1].includes(p.status),p.stderr);
    return JSON.parse(p.status===0?p.stdout:p.stderr);
  };
  const {folder}=cli('start','a.mp4','--no-open');
  assert.ok(folder);
  try{
    const {port,secret}=JSON.parse(readFileSync(join(folder,'.session.json')));
    const origin='http://127.0.0.1:'+port,base=origin+'/cn-local/'+secret+'/';
    const post=(key,data,site=origin)=>fetch(base+key,{method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify(data)});
    assert.equal((await fetch(origin+'/')).status,403);
    for(const name of ['index.html','app.js','ink.js','style.css','local-session.js']){
      const response=await fetch(base+'personal/'+name);
      assert.equal(response.status,200,name);
      if(name==='index.html')assert.match(await response.text(),/data-session/);
    }
    assert.equal((await fetch(base+'start.mjs')).status,404);
    assert.equal((await fetch(base+'video-0',{headers:{range:'bytes=0-2'}})).status,206);
    assert.equal((await post('feedback',{})).status,403);
    assert.equal((await post('save',{},'https://example.invalid')).status,403);
    assert.equal(cli('feedback',folder).status,'no_pending_notes');
    const notes=[{index:0,at:0,text:'选择左侧',done:false,image:'',shapes:[]}];
    assert.equal((await post('save',{revision:0,notes})).status,200);
    const read=cli('feedback',folder);
    assert.equal(read.notes[0].text,'选择左侧');
    notes[0].text='选择右侧';
    assert.equal((await post('save',{revision:1,notes})).status,200);
    assert.equal((await post('save',{revision:1,notes})).ok,false);
    assert.ok(cli('submit',folder,read.id,'b.mp4','改稿').error);
    const {id}=cli('feedback',folder);
    assert.ok(cli('submit',folder,id,'a.mp4','改稿').error);
    assert.equal(cli('submit',folder,id,'b.mp4','改稿').status,'awaiting_approval');
    assert.equal((await post('decline',{revision:2})).status,200);
    assert.ok(cli('submit',folder,id,'b.mp4','改稿').error);
    const fresh=cli('feedback',folder);
    assert.equal(cli('submit',folder,fresh.id,'b.mp4','改稿').status,'awaiting_approval');
    assert.equal((await post('accept',{revision:3})).status,200);
    const backup=JSON.parse(readFileSync(join(folder,'review.json')));
    assert.equal(backup.project.versions.length,2);
    assert.equal(cli('feedback',folder).version,2);
  }finally{assert.equal(cli('stop',folder).status,'stopped')}
});
