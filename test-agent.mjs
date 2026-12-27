// SPDX-License-Identifier: MPL-2.0
// node --test test-agent.mjs。所有操作仅在新建的测试目录中执行。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const script=fileURLToPath(new URL('./agent.mjs',import.meta.url));
const data=Buffer.concat([Buffer.from('0000ftypisom'),Buffer.alloc(1200000,22)]);
const note={at:0,start:null,end:null,text:'标注范围内改成蓝色。',image:'mark-1.jpg'};
function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'cutnote-personal-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const revised=join(root,'交回样片.mp4');
  writeFileSync(revised,data);
  function run(...args) {
    const [cmd,...rest]=args;
    const r=spawnSync(process.execPath,[script,cmd,root,...rest],{encoding:'utf8',timeout:8000});
    assert.ok([0,1].includes(r.status),r.stderr);
    const result=JSON.parse(r.status?r.stderr:r.stdout);
    assert.equal(result.status==='error',r.status===1);
    return result;
  }
  function round(created=Date.now(),opts={}){
    const id='cn-'+randomUUID(),dir=join(root,id);
    mkdirSync(dir);
    writeFileSync(join(dir,'source.mp4'),'原片');
    writeFileSync(join(dir,'mark-1.jpg'),'标注');
    const request={id,version:2,video:'source.mp4',created,format:'cutnote-personal-1',notes:[note],...opts};
    writeFileSync(join(dir,'request.json'),JSON.stringify(request));
    return {id,dir};
  }
  return {run,round,root,revised};
}
test('只读取最新完整任务，回执可复查，提交后不重复处理',t=>{
  const {round,run,revised}=fixture(t);
  const old=round(10), {id,dir}=round(11,{notes:[note,{at:3,start:2,end:4,text:'检查声音',image:null}]});
  const incomplete=round(12);
  writeFileSync(join(incomplete.dir,'request.json'),'{');
  assert.deepEqual(run('wait','0'),{status:'ready',id,version:2,created:11});
  assert.equal(existsSync(join(dir,'read.json')),false);
  assert.equal(run('submit',id,revised,'未读').status,'error');
  assert.equal(run('read',id).notes.length,2);
  assert.equal(run('read',id).status,'read');
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'read.json'))),{id,version:2});
  assert.equal(run('submit',id,revised,'蓝色调整完成').status,'submitted');
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'result.json'))),{id,version:2,summary:'蓝色调整完成',bytes:data.length});
  assert.deepEqual(readFileSync(join(dir,'revision.mp4')),data);
  assert.equal(run('submit',id,revised,'重复').status,'error');
  assert.equal(readFileSync(join(dir,'source.mp4'),'utf8'),'原片');
  assert.equal(run('wait','0').status,'waiting');
  assert.equal(existsSync(join(old.dir,'read.json')),false);
});
test('拒绝目录越界、错误版本与未完成或无效的记录',t=>{
  const {round,run,revised}=fixture(t);
  for(const opts of [{video:'../交回样片.mp4'},{version:0},{notes:[{...note,image:'../secret.jpg'}]},{notes:[]},{notes:[{...note,start:3,end:1}]}]){
    const {id,dir}=round(8,opts);
    assert.equal(run('read',id).status,'error');
    assert.equal(existsSync(join(dir,'read.json')),false);
  }
  assert.equal(run('wait','0').status,'waiting');
  const {id,dir}=round();
  assert.equal(run('read','../'+id).status,'error');
  writeFileSync(join(dir,'read.json'),JSON.stringify({id,version:1}));
  assert.equal(run('submit',id,revised,'旧版').status,'error');
  assert.equal(existsSync(join(dir,'revision.mp4')),false);
});
test('原片或同名文件不得覆盖',t=>{
  const {round,run,revised}=fixture(t);
  const {id,dir}=round();
  writeFileSync(join(dir,'source.mp4'),data);
  assert.equal(run('read',id).status,'read');
  assert.equal(run('submit',id,join(dir,'source.mp4'),'误发原片').status,'error');
  writeFileSync(join(dir,'revision.mp4'),'保留');
  assert.equal(run('submit',id,revised,'重复导出').status,'error');
  assert.equal(readFileSync(join(dir,'revision.mp4'),'utf8'),'保留');
  assert.equal(existsSync(join(dir,'result.json')),false);
});
test('符号链接不应被用作交接目录或回执文件',{skip:process.platform==='win32'},t=>{
  const {root,round,run,revised}=fixture(t);
  const {id,dir}=round();
  symlinkSync(dir,join(root,'cn-'+randomUUID()));
  symlinkSync(revised,join(dir,'read.json'));
  assert.equal(run('read',id).status,'error');
  assert.deepEqual(readFileSync(revised),data);
});
