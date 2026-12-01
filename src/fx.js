/* ====== PHONG CÁCH PIXEL RETRO: bảng màu hạn chế, hạt dither, nhiễu băng từ, sự kiện kỳ quái ====== */
const LW=VW, LH=VH;   // lọc ở đúng độ phân giải của game để nhân vật vẫn rõ nét
const mkc=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d',{willReadFrequently:true})]; };
const [lowC,low]=mkc(LW,LH), [faceC,faceG]=mkc(96,56);
const hex=a=>a.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
const RAMPS=[
  ['#000000','#080c1c','#152242','#2c4264','#52707c','#8ea49a','#e4e6cc'],  // cầu: xanh đêm
  ['#000000','#05100a','#0f2618','#22442a','#46663a','#86955c','#dfe3b4'],  // rừng: xanh rêu
  ['#000000','#140c06','#2c1c0e','#4e331a','#7a5630','#b08e58','#ece0bc'],  // trại: nâu cũ
  ['#000000','#101214','#23282b','#3d4547','#626c6c','#99a3a0','#e6eae4'],  // sương: xám
  ['#000000','#12030c','#280a1c','#45162e','#6e2c42','#a8606a','#efd0c4'],  // hang: tím máu
].map(hex);
const RED=hex(['#000000','#2c0306','#640a10','#a8141a','#e0302c','#ff7a60']);
const AMBER=hex(['#000000','#2e1a02','#6c4208','#b87a10','#f0b020','#ffee80']);
const MINT=hex(['#000000','#04241a','#0c5238','#1e9060','#58d090','#c8ffd8']);
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16-.5);

function quantize(img,theme){
  const d=img.data, base=RAMPS[theme];
  for(let y=0,i=0;y<img.height;y++) for(let x=0;x<img.width;x++,i+=4){
    const r=d[i], g=d[i+1], b=d[i+2], max=Math.max(r,g,b), sat=max-Math.min(r,g,b);
    let ramp=base, v=(r*.3+g*.55+b*.15)/255;
    // giữ lại màu tín hiệu: đỏ (nguy hiểm), vàng (mắt, đồ vật), xanh sáng (pin, lối ra)
    if(sat>46&&r===max&&g<r*.5){ ramp=RED; v=r/255; }
    else if(sat>90&&r===max&&g>=r*.5&&r>120){ ramp=AMBER; v=r/255; }
    else if(sat>70&&g===max&&g>110){ ramp=MINT; v=g/255; }
    else v=Math.pow(v,.6);
    const n=ramp.length-1;
    let k=Math.round(v*n+(v>.015?BAYER[(x&3)+(y&3)*4]*.9:0)); k=k<0?0:k>n?n:k;
    const c=ramp[k]; d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2]; d[i+3]=255;
  }
}

/* g: cường độ nhiễu 0..1 */
function retro(theme,g){
  low.imageSmoothingEnabled=true; low.drawImage(cv,0,0,LW,LH);
  const img=low.getImageData(0,0,LW,LH); quantize(img,theme); low.putImageData(img,0,0);
  ctx.imageSmoothingEnabled=false; ctx.drawImage(lowC,0,0,VW,VH);
  if(!progress.fx) return;
  const calm=progress.soft?.3:1; g*=calm;
  // hạt nhiễu
  for(let i=0;i<40+g*360;i++){ ctx.fillStyle=Math.random()<.5?'rgba(220,220,200,.16)':'rgba(0,0,0,.4)'; ctx.fillRect(Math.random()*VW|0,Math.random()*VH|0,1,1); }
  // các dải hình bị xê dịch
  if(g>.12&&Math.random()<g*.55){ for(let i=0;i<1+g*4;i++){ const y=Math.random()*(VH-12)|0, h=2+(Math.random()*10|0), dx=Math.round(rnd(-14,14)*g)*2; ctx.drawImage(cv,0,y,VW,h,dx,y,VW,h); } }
  // lệch màu đỏ
  if(g>.45){ ctx.globalAlpha=.2; ctx.globalCompositeOperation='lighter'; ctx.drawImage(lowC,Math.round(g*3)*2,0,VW,VH); ctx.globalCompositeOperation='multiply'; ctx.globalAlpha=.28; ctx.fillStyle='#ff4a4a'; ctx.fillRect(0,0,VW,VH); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; }
  // vạch tracking trôi chậm
  const ty=(clock*23)%(VH+80)-40; ctx.fillStyle='rgba(255,255,255,.035)'; ctx.fillRect(0,ty,VW,10); ctx.fillStyle='rgba(0,0,0,.25)'; ctx.fillRect(0,ty+10,VW,2);
}

/* mặt Goatman kiểu hoạt hình giật khung: 9 hình mỗi giây */
function lowFace(frame,k,warp){
  const g=faceG; drawFace(g,96,56,0);
  const j=rng(frame*131+7);
  if(warp){
    for(let y=0;y<56;y+=3) if(j()<.4) g.drawImage(faceC,0,y,96,3,Math.round((j()-.5)*14*k),y,96,3);
    if(frame%4===3){
      for(const x of [36,57]){
        g.fillStyle='#6f111b'; g.fillRect(x,19,8,7);
        g.fillStyle='#ff382f'; g.fillRect(x+2,20,4,4);
        g.fillStyle='#fff0d8'; g.fillRect(x+3,20,1,1);
      }
      g.fillStyle='#26090e'; g.fillRect(35,37,27,11);
      g.fillStyle='#b42630'; g.fillRect(35,37,27,2);
      g.fillStyle='#efe6d0';
      for(let x=37;x<60;x+=4){ g.fillRect(x,38,2,4+(x%3)); g.fillRect(x+2,45,2,3); }
      g.fillStyle='#c12c32'; g.fillRect(31,30,2,8); g.fillRect(63,31,2,6);
      g.fillRect(33,38,2,4); g.fillRect(61,37,2,5);
    }
  }
  g.globalCompositeOperation='multiply'; g.fillStyle=frame%9===0?'#dca39b':'#f1ede4'; g.fillRect(0,0,96,56); g.globalCompositeOperation='source-over';
}
function drawScare(t){
  const k=clamp(t*1.6,0,1);
  if(progress.soft){ lowFace(0,0,false); ctx.imageSmoothingEnabled=false; ctx.drawImage(faceC,0,0,VW,VH); ctx.fillStyle='rgba(0,0,0,.5)'; ctx.fillRect(0,0,VW,VH); return; }
  const f=Math.floor(t*9); lowFace(f,k,true);
  const z=1+k*.45+(f%3)*.05, w=VW*z, h=VH*z; ctx.imageSmoothingEnabled=false; ctx.fillStyle='#000'; ctx.fillRect(0,0,VW,VH);
  ctx.drawImage(faceC,(VW-w)/2+((f*37)%11-5),(VH-h)/2+((f*23)%7-3),w,h);
  retro(L?L.ci:4,.5);
  if(t>.75){ ctx.fillStyle='#ff3b30'; ctx.font='bold 26px VT323, monospace'; ctx.textAlign='center'; ctx.fillText('DON’T ANSWER',VW/2+rnd(-2,2),VH-24+rnd(-1,1)); ctx.textAlign='left'; }
}

/* ---------- sự kiện kỳ quái: chỉ để dọa, không gây hại ---------- */
const WHISPERS=['IT KNOWS YOUR NAME','DON’T LOOK BACK','WHO HAS THE LIGHT?','SHE ISN’T BREATHING','YOU’VE BEEN HERE','THREE... PAUSE... TWO','IT’S BEHIND YOU','MINH MINH MINH MINH'];
const TAPES=['TAPE #1: "...it bleats like a goat, but it talks like a person."','TAPE #2: "The girl was outside my window. My room is upstairs."','TAPE #3: "It called me in my own voice."','TAPE #4: "Count again. Four of us came. Now there are five."','TAPE #5: "Silver bells. Only silver bells make it quiet."','TAPE #6: "...if anyone hears this tape, that wasn’t me."'];
function triggerEvent(kind){
  if(!L) return;
  const opts=progress.soft?['whisper','figure','tape']:['whisper','figure','tape','face'];
  kind=kind||opts[Math.random()*opts.length|0];
  if(kind==='figure'){
    // một bóng người đứng nhìn ở rìa đèn
    for(let i=0;i<30;i++){ const a=L.p.ang+rnd(-.35,.35), r=rnd(62,92), q={x:L.p.x+Math.cos(a)*r,y:L.p.y+Math.sin(a)*r}; if(!solidPx(q.x,q.y)&&los(L.p,q)){ L.ev={kind,t:1.5,dur:1.5,x:q.x,y:q.y}; Snd.reverse(.16); return; } }
    kind='whisper';
  }
  if(kind==='tape'){ caption(TAPES[(L.ci+L.got)%TAPES.length],5.5); Snd.static(1.4,.16); Snd.lullaby(.05); L.ev={kind,t:1,dur:1}; return; }
  if(kind==='face'){ L.ev={kind,t:.38,dur:.38}; Snd.static(.4,.28); Snd.reverse(.2); return; }
  L.ev={kind:'whisper',t:2.2,dur:2.2,text:WHISPERS[Math.random()*WHISPERS.length|0],x:VW/2,y:rnd(60,VH-60)}; Snd.reverse(.13);
}
function updateEvents(dt){
  if(L.ev){ L.ev.t-=dt; if(L.ev.kind==='figure'&&dist(L.ev,L.p)<38) L.ev.t=0; if(L.ev.t<=0) L.ev=null; }
  L.evT-=dt;
  if(L.evT<=0){ L.evT=rnd(34,55)-L.ci*4-L.got*2; if(L.m.state!=='chase'&&!L.ev) triggerEvent(); }
  const near=L.grace>0?0:clamp(1-(dist(L.m,L.p)-30)/130,0,1);
  L.staticT-=dt; if(near>.25&&L.staticT<=0){ L.staticT=rnd(.25,.7); Snd.static(.18,near*.09); }
  L.songT-=dt; if(L.songT<=0){ L.songT=rnd(40,70); if(L.m.state!=='chase') Snd.lullaby(.035); }
}
function glitchLevel(){
  const m=L.m, near=L.grace>0?0:clamp(1-(dist(m,L.p)-25)/120,0,1);
  return clamp(near*.55+(m.state==='chase'?.22:0)+(L.escape?.08:0)+(L.ev&&L.ev.kind!=='figure'?.35:0)+(shake>0?.2:0),0,1);
}
/* vẽ sau khi đã lọc màu, để chữ và hình vẫn đọc được */
function drawRetroOverlay(){
  const e=L.ev, cam=camera();
  if(e&&e.kind==='figure'){
    const x=Math.round((e.x-cam.x)/2)*2, y=Math.round((e.y-cam.y)/2)*2, flick=e.t<.3&&Math.floor(e.t*14)%2;
    if(!flick){ R(ctx,'#000',x-6,y-26,12,28); R(ctx,'#000',x-8,y-22,2,22); R(ctx,'#000',x+6,y-22,2,22); R(ctx,'#000',x-4,y-34,8,10); R(ctx,'#000',x-10,y-36,4,4); R(ctx,'#000',x+6,y-36,4,4); R(ctx,'#efe6d0',x-4,y-30,2,2); R(ctx,'#efe6d0',x+2,y-30,2,2); }
  }
  if(e&&e.kind==='face'){ lowFace(Math.floor((e.dur-e.t)*9)+3,.9,true); ctx.imageSmoothingEnabled=false; ctx.globalAlpha=.82; ctx.drawImage(faceC,0,0,VW,VH); ctx.globalAlpha=1; }
  if(e&&e.kind==='whisper'){ ctx.font='bold 20px VT323, monospace'; ctx.textAlign='center'; const jx=Math.round(rnd(-1,1)); ctx.fillStyle='#000'; ctx.fillText(e.text,e.x+jx+2,e.y+2); ctx.globalAlpha=clamp(Math.min(e.t,e.dur-e.t)*3,0,1); ctx.fillStyle='#e0302c'; ctx.fillText(e.text,e.x+jx,e.y); ctx.globalAlpha=1; ctx.textAlign='left'; }
}
function tapeStamp(sec){
  const s=Math.floor(sec); return `${(L.p.battery<25&&Math.floor(clock*2)%2)?'■':'▶'} PLAY  ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}  10/31/98`;
}
