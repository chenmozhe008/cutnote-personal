// SPDX-License-Identifier: MPL-2.0
// Same normalized coordinates on the website, in the editor and on exported frames.
// Four-value arrays are the ellipse records from earlier releases.
const Ink=(()=>{
  const unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
  const coords=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(unit);
  function valid(s){
    if(Array.isArray(s))return coords(s,4);
    if(!s||typeof s!=='object')return false;
    if(s.kind==='box'||s.kind==='arrow')return coords(s.points,4);
    if(s.kind==='text')return coords(s.points,2)&&typeof s.text==='string'&&s.text.length<=40;
    return s.kind==='pen'&&Array.isArray(s.points)&&s.points.length>=4&&s.points.length<=4096&&!(s.points.length%2)&&s.points.every(unit);
  }
  function draw(c,shapes,progress=Infinity){
    const {width:w,height:h}=c.canvas,k=Math.min(w/960,h/540);
    c.save();
    c.lineCap=c.lineJoin='round';
    c.lineWidth=3.3*k;c.shadowBlur=3*k;c.shadowColor='#140e09bd';c.shadowOffsetY=k;
    for(const [idx,s] of shapes.entries()){
      const t=Math.min(1,progress-idx);
      if(t<=0)break;
      const kind=Array.isArray(s)?'oval':s.kind;
      const [x,y,u,v,...rest]=(s.points||s).map((n,i)=>n*(i%2?h:w));
      c.beginPath();
      c.strokeStyle=kind==='arrow'||kind==='pen'?'#ffda63':'#fffdf2';
      if(kind==='oval')c.ellipse(x,y,u,v,0,-Math.PI/2,2*Math.PI*t-Math.PI/2);
      if(kind==='box')c.rect(x,y,(u-x)*t,(v-y)*t);
      if(kind==='arrow'){
        const a=Math.atan2(v-y,u-x),dx=x+(u-x)*t,dy=y+(v-y)*t;
        const len=Math.min(16*k,Math.hypot(dx-x,dy-y)*.45);
        c.moveTo(x,y);c.lineTo(dx,dy);
        for(const d of [-.5,.5]){c.moveTo(dx,dy);c.lineTo(dx-len*Math.cos(a+d),dy-len*Math.sin(a+d))}
      }
      if(kind==='pen'){
        c.moveTo(x,y);const path=[u,v,...rest];
        for(let i=0;i<path.length*t;i+=2)c.lineTo(path[i],path[i+1]);
      }
      if(kind==='text'){
        c.save();c.globalAlpha=t;
        const font=23*k,pad=10*k,max=w-4*pad;
        c.font='600 '+font+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
        const lines=[''];
        for(const ch of s.text){
          const last=lines.length-1;
          if(c.measureText(lines[last]+ch).width>max)lines.push(ch);
          else lines[last]+=ch;
        }
        const width=Math.min(max,Math.max(...lines.map(line=>c.measureText(line).width)))+2*pad;
        const height=(lines.length*29+10)*k;
        const left=Math.max(pad,Math.min(w-width-pad,x-width/2)),top=Math.max(pad,Math.min(h-height-pad,y-height/2));
        c.fillStyle='#17181bdf';
        if(c.roundRect)c.roundRect(left,top,width,height,8*k);else c.rect(left,top,width,height);
        c.fill();c.shadowColor='transparent';c.textBaseline='middle';c.fillStyle='white';
        lines.forEach((line,i)=>c.fillText(line,left+pad,top+(20+i*29)*k,max));
        c.restore();continue;
      }
      c.stroke();
    }
    c.restore();
  }
  function paint(canvas,items,progress){
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    draw(c,items,progress);
  }
  return {valid,draw,paint};
})();
