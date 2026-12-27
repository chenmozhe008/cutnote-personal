// SPDX-License-Identifier: MPL-2.0
// CutNote personal. A session is bound to a single selected movie. Never serve a directory.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,writeFile,rename,mkdtemp,lstat,open} from 'node:fs/promises';
import {randomUUID, randomBytes} from 'node:crypto';
import {resolve,join,basename,extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const script=fileURLToPath(import.meta.url);
const help='node start.mjs start <视频> [--no-open] | feedback <会话目录> | submit <会话目录> <回执编号> <新视频.mp4> "修改说明" | open <会话目录> | stop <会话目录>';
const check=(condition,message='无法核对本次审片。')=>{if(!condition)throw Error(message)};
const output=data=>console.log(JSON.stringify(data));
const mediaTypes={'.mp4':'video/mp4','.m4v':'video/mp4','.webm':'video/webm','.mov':'video/quicktime'};
async function movie(path){
  check(typeof path==='string' && !/^[\/\\]{2}/.test(path),'请选择本机视频。');
  const file=resolve(path),ext=extname(file).toLowerCase(),s=await lstat(file);
  check(s.isFile()&&s.size&&Object.hasOwn(mediaTypes,ext),'请提供本机 MP4、MOV、M4V 或 WebM 视频。');
  return {file,ext,size:s.size,mtime:s.mtimeMs,ino:s.ino};
}
async function atomic(folder,name,data){
  const tmp=join(folder,randomUUID()+'.tmp');
  await writeFile(tmp,JSON.stringify(data),{mode:0o600,flag:'wx'});
  await rename(tmp,join(folder,name));
}
async function launch(url){
  const [bin,args]=process.platform==='darwin'?['open',[url]]:process.platform==='win32'?
    ['rundll32.exe',['url.dll,FileProtocolHandler',url]]:['xdg-open',[url]];
  return new Promise(ok=>{
    const child=spawn(bin,args,{stdio:'ignore',windowsHide:true});
    child.on('error',()=>ok(false));child.on('exit',code=>ok(code===0));
  });
}
async function stream(req,res,entry){
  const {file,ext,size}=entry;
  check(JSON.stringify(await movie(file))===JSON.stringify(entry),'视频已变化，请重新打开。');
  let from=0,to=size-1;
  const headers={'content-type':mediaTypes[ext],'accept-ranges':'bytes'};
  if(req.headers.range){
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if(!m||Number(m[1])>=size||m[2]&&Number(m[2])<Number(m[1])){
      res.writeHead(416,{'content-range':'bytes */'+size});res.end();return;
    }
    from=Number(m[1]);if(m[2])to=Math.min(to,Number(m[2]));
    headers['content-range']='bytes '+from+'-'+to+'/'+size;
  }
  res.writeHead(req.headers.range?206:200,{...headers,'content-length':to-from+1});
  if(req.method==='HEAD')return res.end();
  const s=createReadStream(file,{start:from,end:to});
  s.on('error',()=>res.destroy());res.on('close',()=>s.destroy());s.pipe(res);
}
async function body(req){
  check(req.headers['content-type']==='application/json');
  const blocks=[];let total=0;
  for await(const x of req){total+=x.length;check(total<=48*1024*1024,'意见包超过 48 MB，请分批处理。');blocks.push(x)}
  return JSON.parse(Buffer.concat(blocks).toString());
}
const publicInfo=v=>({name:basename(v.file),size:v.size});
async function serve(folder,first){
  const secret=randomBytes(32).toString('hex'),prefix='/cn-local/'+secret+'/';
  const control=randomBytes(32).toString('hex');
  const assets=new Map([['personal/ink.js','text/javascript'],['personal/app.js','text/javascript'],['personal/style.css','text/css'],['logo.svg','image/svg+xml'],
    ['personal/index.html','text/html'],['personal/local-session.js','text/javascript']]);
  let host,version=1,revision=0,all=[],read=null,next=null,busy=false;
  const versions=[first];
  const backup=(notes,videos)=>atomic(folder,'review.json',{
    format:'cutnote-personal-1',revision:revision+1,
    project:{index:videos.length-1,notes,versions:videos.map(v=>({...publicInfo(v),
      demo:false,draft:{text:'',at:null,start:null,end:null,image:'',shapes:[]}}))}
  });
  const server=createServer(async(req,res)=>{
    res.setHeader('cache-control','no-store');res.setHeader('referrer-policy','no-referrer');
    res.setHeader('x-content-type-options','nosniff');res.setHeader('x-frame-options','DENY');
    res.setHeader('cross-origin-resource-policy','same-origin');
    const respond=(data,code=200)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data))};
    const origin='http://'+host;
    if(req.headers.host!==host||!req.url.startsWith(prefix)||req.headers.origin&&req.headers.origin!==origin)return respond({},403);
    const key=req.url.slice(prefix.length);
    let writing=false;
    try{
      if(['GET','HEAD'].includes(req.method)){
        if(assets.has(key)){
          let text=await readFile(new URL(key,import.meta.url),'utf8');
          if(key==='personal/index.html'){
            text=text.replace(/<script\b[^>]*>\s*<\/script>/ig,'').replace(/<link[^>]*rel="(?:manifest|apple-touch-icon)"[^>]*>/ig,'')
              .replace('</head>','<script src="ink.js" defer></script><script src="app.js" defer></script><script data-session src="local-session.js" defer></script></head>');
          }
          res.writeHead(200,{'content-type':assets.get(key)+'; charset=utf-8'});return res.end(text);
        }
        if(key==='state')return respond({version,revision,read:!!read,next:next?.summary});
        if(key==='project')return respond({version,revision,notes:all,videos:versions.map(publicInfo)});
        if(key==='pending'&&next)return await stream(req,res,next.video);
        const m=/^video-(\d+)$/.exec(key);
        if(m&&versions[+m[1]])return await stream(req,res,versions[+m[1]]);
        return respond({},404);
      }
      if(req.method!=='POST'||req.headers.origin!==origin)return respond({},403);
      const admin=req.headers['x-cutnote-control']===control;
      if(!admin&&!['save','accept','decline'].includes(key))return respond({},403);
      const data=await body(req);
      if(busy)return respond({error:'正在同步，请稍后重试。'},409);
      busy=true;writing=true;
      if(key==='stop'){
        respond({status:'stopped'});server.close();setTimeout(()=>server.closeAllConnections(),250).unref();return;
      }
      if(key==='save'){
        check(data.revision===revision&&!next,'版本或意见已变，请先导出备份，再刷新核对。');
        const notes=data.notes;
        check(Array.isArray(notes)&&notes.every(n=>Number.isInteger(n.index)&&n.index>=0&&n.index<version&&
          Number.isFinite(n.at)&&n.at>=0&&typeof n.done==='boolean'&&typeof n.text==='string'&&n.text.length<=2000&&
          (!n.image||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(n.image))));
        await backup(notes,versions);
        all=notes;read=null;return respond({revision:++revision});
      }
      if(key==='feedback'){
        if(next)return respond({status:'awaiting_approval',version});
        const pending=all.filter(n=>!n.done&&n.index===version-1);
        if(!pending.length)return respond({status:'no_pending_notes',version,notes:[]});
        if(read)return respond(read);
        const id=randomUUID(),notes=[];
        for(const [i,n] of pending.entries()){
          const image=n.image?join(folder,id+'-'+(i+1)+'.jpg'):null;
          if(image)await writeFile(image,Buffer.from(n.image.split(',')[1],'base64'),{flag:'wx',mode:0o600});
          notes.push({at:n.at,start:n.start,end:n.end,text:n.text,image,shapes:n.shapes});
        }
        read={status:'read',id,version,source:versions.at(-1).file,notes};
        return respond(read);
      }
      if(key==='submit'){
        check(read&&data.id===read.id&&!next,'请重新读取本轮意见。已交回的改稿不能覆盖。');
        const video=await movie(data.path);
        check(video.ext==='.mp4'&&!versions.some(v=>v.file===video.file||v.ino===video.ino&&v.ino!==0),'请交回单独另存的 MP4。');
        const handle=await open(video.file,'r');
        try{
          const header=Buffer.alloc(12);
          await handle.read(header,0,12,0);
          check(header.toString('ascii',4,8)==='ftyp','请核对 MP4 文件。');
        }finally{await handle.close()}
        check(typeof data.summary==='string'&&data.summary.trim()&&data.summary.length<=2000);
        next={video,summary:data.summary};
        return respond({status:'awaiting_approval',version});
      }
      if(key==='decline'){
        check(next&&data.revision===revision);
        next=null;read=null;
        return respond({revision:++revision});
      }
      if(key==='accept'){
        check(next&&data.revision===revision);
        check(JSON.stringify(await movie(next.video.file))===JSON.stringify(next.video));
        await backup(all,[...versions,next.video]);
        versions.push(next.video);next=null;read=null;version++;
        return respond({revision:++revision,video:publicInfo(versions.at(-1))});
      }
      respond({},404);
    }catch(e){
      if(res.headersSent)res.destroy();
      else respond({error:e.code||e instanceof SyntaxError?'文件读写失败，请检查本次会话。':e.message},400);
    }finally{if(writing)busy=false}
  });
  server.listen(0,'127.0.0.1',async()=>{
    host='127.0.0.1:'+server.address().port;
    try{
      await atomic(folder,'.session.json',{port:server.address().port,secret,control});
      process.send({ready:true});process.disconnect();
    }catch{server.close();process.exitCode=1}
  });
  setTimeout(()=>{server.close();server.closeAllConnections()},12*3600000).unref();
}
async function main([action,dir,...args]){
  if(action==='--help'||!action){console.log(help);return}
  if(action==='--serve'&&process.send)return serve(dir,await movie(args[0]));
  check(dir&&['start','open','feedback','submit','stop'].includes(action),help);
  if(action==='start'){
    check(!args.length||args.length===1&&args[0]==='--no-open',help);
    const m=await movie(dir);
    dir=await mkdtemp(resolve('cutnote-session-'));
    await new Promise((ok,fail)=>{
      const child=spawn(process.execPath,[script,'--serve',dir,m.file],{detached:true,stdio:['ignore','ignore','ignore','ipc'],windowsHide:true});
      child.once('message',()=>{child.unref();ok()});
      child.once('error',fail);
      child.once('exit',()=>fail(Error('本机服务无法启动。')));
    });
  }
  const config=join(resolve(dir),'.session.json');
  check((await lstat(config)).isFile());
  const {port,secret,control}=JSON.parse(await readFile(config,'utf8'));
  check(Number.isInteger(port)&&port>0&&port<=65535&&[secret,control].every(s=>/^[a-f0-9]{64}$/.test(s)));
  const origin='http://127.0.0.1:'+port,base=origin+'/cn-local/'+secret+'/';
  if(['start','open'].includes(action)){
    const opened=args[0]!=='--no-open'&&await launch(base+'personal/index.html');
    return output({status:opened?'opened':'ready',folder:resolve(dir)});
  }
  check(action==='submit'?args.length===3:!args.length,help);
  const data=action==='submit'?{id:args[0],path:resolve(args[1]),summary:args[2]}:{};
  const res=await fetch(base+action,{method:'POST',redirect:'error',headers:{origin,'x-cutnote-control':control,'content-type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json();
  check(res.ok,result.error);
  output(result);
}
main(process.argv.slice(2)).catch(e=>{
  console.error(JSON.stringify({error:e.code||e.message==='fetch failed'?'请核对本机视频、会话目录与服务状态。':e.message}));
  process.exitCode=1;
});
