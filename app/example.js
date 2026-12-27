// SPDX-License-Identifier: MPL-2.0
// Frame coordinates in the 960 × 540 reference movie. All are ordinary editable notes.
window.cutnoteExample=(()=>{
 const shape=(kind,...points)=>({kind,points:points.map((n,i)=>n/(i%2?540:960))});
 const oval=(...p)=>shape('oval',...p).points;
 const label=(x,y,text)=>({...shape('text',x,y),text});
 return [
  {at:5.20,text:'只把框里的帆改成米白色，保留帆布的纹理和明暗。中间红帆上的黑色鸟影要擦掉，天空中画线的两只飞鸟留下。',shapes:[
    shape('box',294,175,416,371),shape('arrow',209,344,289,283),label(126,357,'这张帆改成米白色'),
    oval(487,222,49,34),shape('arrow',701,301,533,240),label(819,307,'擦掉帆上的黑色鸟影'),
    shape('pen',579,162,590,164,604,165,622,163,634,160),
    shape('pen',699,80,709,83,722,84,735,82,747,79),label(836,134,'保留这两只飞鸟')]},
  {at:2.44,start:1.32,end:3.32,text:'船向右行驶时，左边这片红色倒影也随船帆改成米白色。右边的金色波光保持原样。',shapes:[
    shape('pen',320,426,346,419,381,424,394,449,377,468,349,484,329,519,305,520,307,485,326,454,320,426),
    shape('arrow',216,432,309,449),label(122,424,'倒影也改成米白色'),shape('pen',512,480,539,469,561,476,590,466,622,475),label(730,461,'保留金色波光')]},
  {at:1.52,text:'太阳右下方的山脊上闪了一下。只修这一帧的亮斑，保留夕阳的光晕。',shapes:[
    shape('box',656,219,721,272),shape('arrow',789,150,725,215),label(830,126,'只修这帧的亮斑')]},
  {at:4.52,start:3.32,end:6.64,text:'从右往左飞过三张帆的黑色鸟影，整个镜头都要擦掉。帆面上的横线要连起来。',shapes:[
    oval(672,245,49,33),shape('arrow',783,339,702,275),label(803,363,'整段擦掉这道鸟影')]},
  {at:7.80,start:0,end:10,text:'三个镜头里，船尾这张帆都用同一种米白色。中间和船头的两张帆保持红色。',shapes:[
    oval(500,289,32,55),shape('arrow',391,233,467,276),label(295,213,'这张帆全片用米白色')]}
 ];
})();
