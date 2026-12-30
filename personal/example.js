// SPDX-License-Identifier: MPL-2.0
// Frame coordinates in the 960 × 540 reference movie. All are ordinary editable notes.
window.cutnoteExample=(()=>{
 const en=window.cutnoteLang==='en';
 const shape=(kind,...points)=>({kind,points:points.map((n,i)=>n/(i%2?540:960))});
 const oval=(...p)=>shape('oval',...p).points;
 const label=(x,y,text)=>({...shape('text',x,y),text});
 return [
  {at:5.20,text:en?'Remove the two birds in box 1 and change the sail in box 2 to beige. Remove the bird in front of the mainsail, and make the upper-right bird brown.':'1 号框里的两只鸟去掉，2 号框里的帆改成米色。去掉主帆前的飞鸟，右上方箭头指的那只改成褐色。',shapes:[
    shape('box',197,173,255,220),label(197,173,'1'),
    shape('box',294,175,416,371),label(294,175,'2'),
    shape('arrow',673,292,521,232),label(776,299,en?'Remove this bird':'去掉这只飞鸟'),
    shape('arrow',814,116,742,67),label(828,138,en?'Make this bird brown':'这只鸟改成褐色')]},
  {at:2.44,start:1.32,end:3.32,text:en?'Remove the red flag on the main mast, add three birds above the left ridge, and warm up the sunlit water inside the circle.':'去掉主桅顶上的红旗，在左侧山脊上方加三只飞鸟，圈里的波光再暖一点。',shapes:[
    shape('pen',553,401,587,382,643,371,684,373,705,391,693,424,666,459,638,488,580,502,538,492,524,470,533,434,553,401),
    shape('arrow',473,441,523,449),label(363,439,en?'Warm up reflections':'这片波光再暖一点'),
    oval(419,147,31,17),shape('arrow',503,87,443,130),label(571,72,en?'Remove red flag':'去掉这面红旗'),
    shape('box',97,96,212,147),shape('arrow',259,60,211,89),label(296,47,en?'Add 3 birds here':'这里加三只飞鸟')]},
  {at:1.52,text:en?'A bright flicker appears on the ridge below-right of the sun—remove the hotspot on this frame.':'太阳右下方的山脊突然闪了一下，去掉这一帧的亮斑。',shapes:[
    shape('box',656,219,721,272),shape('arrow',789,150,725,215),label(818,126,en?'Remove bright spot':'去掉这一帧的亮斑')]},
  {at:4.52,start:3.32,end:6.64,text:en?'Music feels loud on the sailboat close-up. Lower the score by 8 dB here, then restore original volume on the wide shot.':'切到帆船近景时，配乐有点响。把这段音乐调低 8 分贝，切回远景时恢复原音量。',shapes:[]},
  {at:7.80,start:0,end:10,text:en?'Using the circled water as reference, shift the cyan-tinted lake across the entire film to indigo blue.':'以圈出的水面为参考，把全片偏青的湖水调成靛蓝色。',shapes:[
    oval(789,418,102,40),shape('arrow',717,294,769,371),label(720,269,en?'Shift water to indigo':'湖水统一调成靛蓝色')]}
 ];
})();
