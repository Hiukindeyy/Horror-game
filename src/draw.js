/* ====== VẼ ====== */
const R=(g,c,x,y,w=1,h=1)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
function E(g,c,x,y,rx,ry){ g.fillStyle=c; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,6.29); g.fill(); }
/* tile, người, vật phẩm, lối thoát, cảnh truyện: xem src/art.js */

function drawMiniMap(){
  const c=$('#miniMap'), g=c.getContext('2d');
  g.clearRect(0,0,c.width,c.height);
  R(g,'#080b0b',0,0,c.width,c.height);
  const size=7, left=16, top=10, px=Math.floor(L.p.x/T), py=Math.floor(L.p.y/T);
  const tileColors={'.':'#455344',':':'#716145','#':'#172a20','~':'#274552',W:'#454243',F:'#67533a',t:'#293a2d',p:'#865a32',x:'#615276',X:'#29242e',b:'#31412b',l:'#443b2d',c:'#49413b'};
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    const tx=px+dx, ty=py+dy, x=left+(dx+4)*size, y=top+(dy+4)*size;
    if(tx<0||ty<0||tx>=L.map.w||ty>=L.map.h) continue;
    const tile=tileAt(tx,ty);
    R(g,tileColors[tile]||'#252824',x,y,size-1,size-1);
    if(tile==='~'||tile==='F'||tile==='#'){
      R(g,tile==='~'?'#55707a':tile==='F'?'#a1814b':'#34513b',x+2,y+2,2,1);
    }else if(tile==='x') R(g,'#a899bf',x+3,y+1,1,2);
  }
  const marker=(x,y,color,r=2)=>{
    g.fillStyle=color; g.beginPath(); g.arc(left+(x-px)*size+size/2,top+(y-py)*size+size/2,r,0,Math.PI*2); g.fill();
  };
  if(L.escape){
    const e=L.map.exit;
    if(Math.abs(e.x-px)<=4&&Math.abs(e.y-py)<=4){
      const x=left+(e.x-px+4)*size+2, y=top+(e.y-py+4)*size+2;
      R(g,'#f0c05e',x,y,4,4);
    }
  }
  if(L.sideCharacter&&!L.sideCharacter.gone&&Math.abs(L.sideCharacter.x-px)<=4&&Math.abs(L.sideCharacter.y-py)<=4) marker(L.sideCharacter.x,L.sideCharacter.y,'#75d6b2',2);
  for(const v of L.vy) if(!v.gone&&Math.abs(Math.floor(v.x/T)-px)<=4&&Math.abs(Math.floor(v.y/T)-py)<=4) marker(v.x/T,v.y/T,'#75d6b2',2);
  const m=L.m, player=L.p;
  if(L.grace<=0&&!player.hidden&&dist(m,player)<76&&los(player,m)){
    const threatColor=matchMedia('(prefers-reduced-motion: reduce)').matches?'#d64a43':clock%0.8<0.4?'#f05b4e':'#8c2928';
    marker(m.x/T,m.y/T,threatColor,2.5);
  }
  const cx=left+4*size+size/2, cy=top+4*size+size/2;
  g.save(); g.translate(cx,cy); g.rotate(player.ang);
  g.fillStyle=player.hidden?'#8fbdad':'#f0c05e';
  g.beginPath(); g.moveTo(4,0); g.lineTo(-3,-2.5); g.lineTo(-3,2.5); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle='rgba(190,185,160,.45)'; g.lineWidth=1; g.strokeRect(left-.5,top-.5,size*9+1,size*9+1);
  for(let y=2;y<c.height;y+=4) R(g,'rgba(0,0,0,.12)',1,y,c.width-2,1);
}

function drawGoat(g,x,y,ang,moving,s=1){
  const flip=Math.cos(ang)<0?-1:1, f=moving?Math.sin(clock*13):0, f2=moving?Math.cos(clock*13):0;
  const jo=(moving?1:0)+(Math.sin(clock*9)>.55?1:0), tw=(Math.floor(clock*6)%13===0)?1:0, lean=moving?2:1;
  const fur='#2b211d', fur2='#3f3129', fur3='#1a1311', dk='#0d0908', hl='#5c4a3b';
  const bone='#d2c7ae', bone2='#8f8470', bl='#8e1218', bl2='#c9262a';
  g.save(); g.translate(Math.round(x),Math.round(y)); g.scale(flip*s,s);
  // chân dê gập ngược, gầy, bẩn
  for(const [bx,ph] of [[-4,f],[3,-f]]){
    R(g,dk,bx-1,-19,5,9); R(g,fur,bx,-18,3,8);
    R(g,fur2,bx-1+(ph>0?1:0),-11,3,4);
    R(g,dk,bx-1+ph*2,-8,3,7); R(g,fur3,bx+ph*2,-7,1,5);
    R(g,dk,bx-2+ph*2,-1,4,3); R(g,bone2,bx-2+ph*2,1,1,1);
  }
  R(g,bl,-2,-3,2,1); R(g,bl,4,-2,1,1);                       // dấu chân dính máu
  // thân gù, lưng nhô xương sống, sườn lòi ra
  R(g,dk,-8-lean+tw,-34,15,17); R(g,fur,-7-lean+tw,-33,13,15);
  R(g,fur2,-5-lean,-32,6,5); R(g,hl,-6-lean,-31,2,1); R(g,hl,-2-lean,-30,1,1);
  for(let k=0;k<4;k++) R(g,bone2,-9-lean,-33+k*3,2,2);       // đốt sống
  R(g,bl,-3-lean,-28,5,8); R(g,dk,-2-lean,-27,3,6);          // vết rách ngực
  for(let k=0;k<3;k++){ R(g,bone,-3-lean,-27+k*2,4,1); }      // xương sườn
  R(g,bl2,-1-lean,-25,1,2); R(g,bl,2-lean,-20,1,3+((clock*2)%1>.5?1:0));
  R(g,fur3,-7,-19,13,3); R(g,fur,-6,-17,2,3); R(g,fur,0,-17,2,4); R(g,fur,3,-17,2,2); // lông tua rua
  // tay dài quá mức, treo lủng lẳng
  R(g,dk,5,-33,3,22+f2*2); R(g,fur,5,-33,2,21+f2*2); R(g,fur2,5,-27,2,2);
  R(g,bone,5,-12+f2*2,1,5); R(g,bone,7,-12+f2*2,1,4); R(g,bl,5,-13+f2*2,3,2); R(g,bl2,6,-9+f2*2,1,2);
  R(g,dk,-11-lean,-31,3,19-f2*2); R(g,fur,-10-lean,-31,2,18-f2*2); R(g,fur2,-10-lean,-24,2,2);
  R(g,bone,-11-lean,-13-f2*2,1,4); R(g,bone,-9-lean,-13-f2*2,1,5); R(g,bl,-11-lean,-14-f2*2,3,2);
  // cổ vặn
  R(g,dk,-1,-37,7,5); R(g,fur,0,-36,5,4); R(g,bone2,-1,-35,1,2);
  // đầu sọ dê: không đối xứng, nghiêng, hàm há
  const hx=tw?1:0;
  R(g,dk,-5+hx,-46,14,13); R(g,bone,-4+hx,-45,12,10); R(g,bone2,-4+hx,-39,12,3); R(g,'#f0e6cf',-2+hx,-45,5,2);
  R(g,bone2,6+hx,-35,9,4); R(g,bone,6+hx,-37,8,3); R(g,dk,12+hx,-37,1,1);  // mõm dài
  R(g,dk,-2+hx,-40,3,3); R(g,dk,4+hx,-41,3,3);                           // hốc mắt
  R(g,'#ff382f',-1+hx,-39,2,2); R(g,'#ffe9c2',-1+hx,-39,1,1); R(g,'#ff382f',5+hx,-40,2,2);
  R(g,bl,-2+hx,-37,1,3+jo); R(g,bl2,4+hx,-38,1,4+jo*2);                 // máu chảy từ mắt
  R(g,bl,-4+hx,-44,3,5); R(g,'#3b0a0d',-3+hx,-43,2,3); R(g,bl2,-3+hx,-40,1,2); // da mặt bị lột
  R(g,'#6e5f50',2+hx,-44,1,3);                                           // vết nứt
  // hàm dưới tuột xuống, răng người
  R(g,dk,7+hx,-34,8,3+jo); R(g,bl,8+hx,-33,6,1);
  for(let k=0;k<4;k++){ R(g,bone,7+hx+k*2,-34,1,2); R(g,bone,8+hx+k*2,-32+jo,1,1); }
  R(g,bone2,7+hx,-32+jo,8,1); R(g,bone2,9+hx,-31+jo,5,1);
  R(g,bl2,10+hx,-30+jo,1,3+(((clock*3)%1)*6|0)); R(g,bl,12+hx,-30+jo,1,2);  // máu nhỏ giọt
  // sừng: một cái cong đầy đủ, một cái gãy
  R(g,bone2,-4+hx,-48,3,3); R(g,bone,-6+hx,-51,3,3); R(g,bone2,-9+hx,-53,3,2); R(g,bone,-11+hx,-52,2,2);
  R(g,bone,4+hx,-48,3,3); R(g,bone2,5+hx,-50,2,2); R(g,bl2,4+hx,-48,4,1); R(g,bl,6+hx,-47,1,4);
  // tai rủ
  R(g,fur2,-8+hx,-41,4,2); R(g,fur,-11+hx,-40,4,2); R(g,'#6d3a38',-10+hx,-41,2,1);
  g.restore();
}

function camera(){
  return { x:clamp(L.p.x-VW/2,0,L.map.w*T-VW), y:clamp(L.p.y-VH/2,0,L.map.h*T-VH) };
}
function drawWorld(){
  const C=L.C, p=L.p, m=L.m, cam=camera(), cx=Math.round(cam.x), cy=Math.round(cam.y);
  ctx.save(); if(shake>0) ctx.translate(Math.round(rnd(-3,3)*Math.min(1,shake*2)),Math.round(rnd(-2,2)*Math.min(1,shake*2)));
  R(ctx,'#000',-5,-5,VW+10,VH+10);
  for(let y=Math.floor(cy/T);y<=Math.floor((cy+VH)/T);y++)for(let x=Math.floor(cx/T);x<=Math.floor((cx+VW)/T);x++){
    const c=tileAt(x,y); if(c!=='X') ctx.drawImage(tileImg(c,(x*7+y*13+(x*y)%3)%4,L.ci),x*T-cx,y*T-cy);
  }
  // lối thoát
  const ex=L.map.exit.x*T+8-cx, ey=L.map.exit.y*T+8-cy;
  drawExit(ctx,ex,ey,L.ci,L.escape);
  for(const it of L.items) if(!it.got) drawItem(ctx,C.icon,it.x*T+8-cx,it.y*T+8-cy);
  for(const b of L.bats) if(!b.got) drawBattery(ctx,b.x*T+8-cx,b.y*T+8-cy);
  for(const s of L.rocks) if(!s.got) drawRock(ctx,s.x*T+8-cx,s.y*T+8-cy);
  const actors=[];
  if(!p.hidden) actors.push({z:p.y,f:()=>{ E(ctx,'rgba(0,0,0,.4)',p.x-cx,p.y-cy+5,7,2.5); drawPlayer(ctx,p.x-cx,p.y-cy+1,p.ang,p.moving); }});
  for(const v of L.vy) if(!v.gone) actors.push({z:v.y,f:()=>{ const x=v.x-cx,y=v.y-cy; if(!v.tells.includes('shadow')) E(ctx,'rgba(0,0,0,.55)',x+4,y+6,9,3); drawPerson(ctx,x,y+1,Math.atan2(p.y-v.y,p.x-v.x),false,VY_PAL);
      if(!v.tells.includes('breath')&&(clock%2.2)<1){ const k=clock%2.2; ctx.globalAlpha=.55*(1-k); E(ctx,'#e8f2ff',x+6+k*7,y-12-k*5,1.5+k*3,1.5+k*2); ctx.globalAlpha=1; } }});
  if(L.follower) actors.push({z:L.follower.y,f:()=>drawPerson(ctx,L.follower.x-cx,L.follower.y-cy+1,p.ang,p.moving,VY_PAL)});
  if(L.grace<=0) actors.push({z:m.y,f:()=>{ E(ctx,'rgba(0,0,0,.45)',m.x-cx,m.y-cy+5,9,3); drawGoat(ctx,m.x-cx,m.y-cy,m.ang,m.wait<=0&&m.stun<=0); }});
  actors.sort((a,b)=>a.z-b.z).forEach(a=>a.f());
  if(L.thrown){ const s=L.thrown; E(ctx,'#cfd3da',s.x0+(s.x1-s.x0)*s.t-cx,s.y0+(s.y1-s.y0)*s.t-cy-Math.sin(s.t*3.14)*22,2,2); }

  /* --- bóng tối + đèn pin --- */
  dk.globalCompositeOperation='source-over'; dk.clearRect(0,0,VW,VH);
  dk.fillStyle=`rgba(2,3,9,${C.cave?.92:.89})`; dk.fillRect(0,0,VW,VH);
  dk.globalCompositeOperation='destination-out';
  const px=p.x-cx, py=p.y-cy;
  const fan=(a0,a1,len,n,alpha)=>{
    const g=dk.createRadialGradient(px,py-4,6,px,py-4,len); g.addColorStop(0,`rgba(0,0,0,${alpha})`); g.addColorStop(.65,`rgba(0,0,0,${alpha*.8})`); g.addColorStop(1,'rgba(0,0,0,0)');
    dk.fillStyle=g; dk.beginPath(); dk.moveTo(px,py-4);
    for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n, d=castRay(p.x,p.y,a,len); dk.lineTo(px+Math.cos(a)*d,py+Math.sin(a)*d-4); }
    dk.closePath(); dk.fill();
  };
  fan(0,Math.PI*2,p.hidden?(C.fog?52:64):(C.fog?44:54),72,p.hidden?.75:.82);
  if(p.light&&!p.hidden){
    let len=C.fog?112:C.cave?128:150; let a=1;
    if(p.battery<25){ len*=.55+p.battery/55; if(Math.random()<.06) a=.25; }
    if(L.grace<=0&&dist(m,p)<75&&Math.random()<.09) a=.2;
    fan(p.ang-.55,p.ang+.55,len,46,a*.55); fan(p.ang-.34,p.ang+.34,len*1.08,32,a*.85);
  }
  const hole=(x,y,rad,al)=>{ const g=dk.createRadialGradient(x,y,1,x,y,rad); g.addColorStop(0,`rgba(0,0,0,${al})`); g.addColorStop(1,'rgba(0,0,0,0)'); dk.fillStyle=g; dk.fillRect(x-rad,y-rad,rad*2,rad*2); };
  for(const it of L.items) if(!it.got) hole(it.x*T+8-cx,it.y*T+8-cy,16+Math.sin(clock*4)*3,.75);
  for(const b of L.bats) if(!b.got) hole(b.x*T+8-cx,b.y*T+8-cy,9,.5);
  if(L.escape) hole(ex,ey,34,.9);
  // rọi trúng nó thì thấy cả thân trên, không bị cắt ngang bởi bóng cây
  if(p.light&&!p.hidden&&L.grace<=0&&dist(m,p)<130&&Math.abs(angDiff(Math.atan2(m.y-p.y,m.x-p.x),p.ang))<.55&&los(p,m)) hole(m.x-cx,m.y-cy-24,28,.75);
  ctx.drawImage(darkC,0,0);
  if(C.fog){ for(let i=0;i<7;i++){ const x=((i*97+clock*(5+i)-cx*.5)%(VW+160)+VW+160)%(VW+160)-80, y=((i*61-cy*.5)%VH+VH)%VH; const g=ctx.createRadialGradient(x,y,2,x,y,70); g.addColorStop(0,'rgba(170,185,200,.085)'); g.addColorStop(1,'rgba(170,185,200,0)'); ctx.fillStyle=g; ctx.fillRect(x-70,y-70,140,140); } }

  /* --- những thứ phát sáng trong tối --- */
  const eyes=(x,y,col,al)=>{ ctx.globalAlpha=al; R(ctx,col,Math.round(x)-3,Math.round(y),2,2); R(ctx,col,Math.round(x)+2,Math.round(y),2,2); ctx.globalAlpha=1; };
  if(L.grace<=0&&dist(m,p)<175&&los(p,m)){
    const facing=Math.abs(angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang))<1.5;
    if(facing) eyes(m.x-cx+(Math.cos(m.ang)<0?-3:3),m.y-cy-39,m.state==='chase'?'#ff2a2a':'#ffd23f',(clock%3.7<.14)?0:1);
  }
  if(L.decoyEyes) eyes(L.decoyEyes.x-cx,L.decoyEyes.y-cy-18,'#ffd23f',clamp(L.decoyEyes.t,0,.75));
  for(const v of L.vy) if(!v.gone&&v.tells.includes('eyes')&&p.light&&!p.hidden&&dist(v,p)<110&&Math.abs(angDiff(Math.atan2(v.y-p.y,v.x-p.x),p.ang))<.5&&los(p,v)) eyes(v.x-cx,v.y-cy-12,'#ffe14a',1);
  // gợn sóng tiếng động
  for(const n of L.noises){ const k=n.t/.9; ctx.strokeStyle=n.beast?`rgba(255,90,70,${.55*(1-k)})`:n.voice?`rgba(255,150,210,${.7*(1-k)})`:`rgba(190,210,255,${.28*(1-k)})`; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(n.x-cx,n.y-cy,4+n.r*(n.beast||n.voice?1:.55)*k,0,6.29); ctx.stroke(); }
  // vệt cảnh báo nó sắp nhận ra bạn
  if(m.notice>.03&&m.state!=='chase'&&L.grace<=0){ const x=px,y=py-30; R(ctx,'#000',x-13,y-1,26,5); R(ctx,'#ffb02e',x-12,y,Math.round(24*clamp(m.notice,0,1)),3); }
  if(m.sniff>.02){ R(ctx,'#000',px-13,py-31,26,5); R(ctx,'#ff4040',px-12,py-30,Math.round(24*clamp(m.sniff,0,1)),3); }
  // la bàn: chỉ hướng món đồ gần nhất, người, hoặc lối thoát
  let tgt=null, col='#ffd166';
  if(L.escape){ tgt={x:L.map.exit.x*T+8,y:L.map.exit.y*T+8}; col='#8ff0c0'; }
  else { const live=L.vy.filter(v=>!v.gone); const left=L.items.filter(i=>!i.got).map(i=>({x:i.x*T+8,y:i.y*T+8}));
    if(live.length&&(L.C.finale||!left.length)){ tgt=live.sort((a,b)=>dist(a,p)-dist(b,p))[0]; col='#ffffff'; } else tgt=left.sort((a,b)=>dist(a,p)-dist(b,p))[0];
    if(!L.C.finale) for(const v of live) arrow(v,'#ffffff',px,py,30); }
  if(tgt) arrow(tgt,col,px,py,24);
  // viền đỏ khi bị đuổi
  const danger=m.state==='chase'?.5+.15*Math.sin(clock*12):L.grace>0?0:clamp(1-dist(m,p)/130,0,1)*.3;
  const vg=ctx.createRadialGradient(VW/2,VH/2,VH*.3,VW/2,VH/2,VW*.62); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(${danger>.02?150:0},0,0,${.35+danger})`); ctx.fillStyle=vg; ctx.fillRect(0,0,VW,VH);
  if(p.hidden){ ctx.fillStyle='rgba(0,0,0,.9)'; if(p.hidden.c==='c'){ for(let y=0;y<VH;y+=20) ctx.fillRect(0,y,VW,4); } else { for(let i=0;i<26;i++){ const side=i%2, x=side?VW-(i*13)%50:(i*13)%50; E(ctx,'rgba(6,20,10,.92)',x,(i*47)%VH,26,15); } } }
  if(flash>0){ ctx.fillStyle=`rgba(255,235,220,${flash})`; ctx.fillRect(0,0,VW,VH); }
  ctx.restore();
}
function arrow(t,col,px,py,rad){
  if(Math.hypot(t.x-L.p.x,t.y-L.p.y)<45) return;
  const a=Math.atan2(t.y-L.p.y,t.x-L.p.x);
  ctx.save(); ctx.translate(px+Math.cos(a)*rad,py-5+Math.sin(a)*rad); ctx.rotate(a); ctx.globalAlpha=.7; ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(5,0); ctx.lineTo(-2,-3); ctx.lineTo(-2,3); ctx.fill(); ctx.restore(); ctx.globalAlpha=1;
}

function drawTitle(){
  ctx.save(); ctx.scale(VW/384,VH/224); paintTitle(384,224); ctx.restore();
}
function paintTitle(VW,VH){
  const g=ctx.createLinearGradient(0,0,0,VH); g.addColorStop(0,'#04050c'); g.addColorStop(1,'#16222e'); ctx.fillStyle=g; ctx.fillRect(0,0,VW,VH);
  E(ctx,'#d9dccb',312,44,20,20); E(ctx,'#bfc3b2',305,38,5,4);
  for(let layer=0;layer<3;layer++){ const col=['#101a22','#0a1117','#04070a'][layer]; for(let i=0;i<22;i++){ const x=((i*41+layer*17)%(VW+40))-20, h=50+((i*53+layer*29)%46)+layer*8, base=150+layer*34; ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(x,base-h); ctx.lineTo(x+17,base); ctx.lineTo(x-17,base); ctx.fill(); ctx.fillRect(x-17,base-1,34,60); }
    if(layer===1){ const k=(clock%9); if(k<3.2){ ctx.globalAlpha=Math.min(1,Math.sin(k/3.2*3.14)*1.6); R(ctx,'#ffd23f',72,150,2,2); R(ctx,'#ffd23f',78,150,2,2); ctx.globalAlpha=1; } } }
}
let oldBridgeSceneImage;
const pendingOldBridgeCanvases=new Set();
function drawStoryScene(canvas,chapter){
  if(chapter===0){
    canvas.width=320; canvas.height=180;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    let loadImage=false;
    if(!oldBridgeSceneImage){
      oldBridgeSceneImage=new Image();
      oldBridgeSceneImage.onload=()=>{
        for(const pendingCanvas of pendingOldBridgeCanvases){
          if(pendingCanvas.width!==320||pendingCanvas.height!==180) continue;
          const pendingCtx=pendingCanvas.getContext('2d');
          pendingCtx.imageSmoothingEnabled=false;
          pendingCtx.drawImage(oldBridgeSceneImage,0,0,320,180);
        }
        pendingOldBridgeCanvases.clear();
      };
      oldBridgeSceneImage.onerror=()=>{ console.error('Failed to load Chapter 1 story scene:',oldBridgeSceneImage.src); pendingOldBridgeCanvases.clear(); };
      loadImage=true;
    }
    if(oldBridgeSceneImage.complete&&oldBridgeSceneImage.naturalWidth>0){
      ctx.drawImage(oldBridgeSceneImage,0,0,320,180);
    }else{
      ctx.fillStyle='#060709'; ctx.fillRect(0,0,320,180);
      pendingOldBridgeCanvases.add(canvas);
      if(loadImage) oldBridgeSceneImage.src='old-bridge-320x180.png';
    }
    return;
  }
  drawScene(canvas,chapter);
}
/* mặt Goatman cho màn hù và chân dung */
function drawFace(g,w,h,k){
  const sx=w/96, sy=h/56;
  R(g,'#020305',0,0,w,h);
  g.save(); g.scale(sx,sy); g.translate(rnd(-2,2)*k,rnd(-1,1)*k);
  const block=(c,x,y,bw,bh)=>R(g,c,x,y,bw,bh);
  for(let y=0;y<56;y+=2) for(let x=0;x<96;x+=2){
    const noise=(x*17+y*31+x*y*3)%29;
    if(noise===0) block('#201519',x,y,2,2);
    else if(noise===7) block('#101116',x,y,2,2);
  }

  // Uneven hooked horns make the silhouette feel less mask-like.
  block('#171319',23,1,10,19);
  block('#171319',62,2,12,18);
  block('#4a4145',27,2,5,4); block('#746762',24,6,6,4); block('#655b5a',22,10,7,5); block('#4a4145',26,15,9,5);
  block('#4a4145',66,3,5,4); block('#746762',68,7,6,4); block('#655b5a',67,11,7,5); block('#4a4145',62,16,9,5);
  block('#aaa093',28,3,2,4); block('#c8bba4',25,7,2,4); block('#b9aa94',24,12,2,3);
  block('#aaa093',68,4,2,4); block('#c8bba4',70,8,2,4); block('#b9aa94',69,13,2,3);
  block('#722126',24,7,3,3); block('#aa292e',23,10,2,4); block('#782027',69,9,3,3); block('#b42c31',70,12,2,4);

  // A long, black neck and pointed ears frame the bone-white skull.
  block('#050407',38,42,21,14); block('#171319',41,43,15,13);
  block('#0b090d',16,21,12,7); block('#0b090d',68,21,12,7);
  block('#d2c7b1',18,22,8,4); block('#d2c7b1',70,22,8,4);
  block('#eee4cf',13,20,5,3); block('#eee4cf',78,20,5,3);

  // Shadowed outline and angular planes of the skull.
  block('#0b090d',18,17,60,26); block('#17131a',22,13,52,31);
  block('#625b58',29,10,38,7); block('#b7ad9c',32,9,32,8); block('#e2d7c2',36,10,24,5);
  block('#777066',24,16,48,18); block('#d2c7b1',27,16,42,18);
  block('#eee4cf',33,16,30,13); block('#c9beaa',24,20,8,10); block('#d9ceba',64,20,8,10);
  block('#a59b8c',26,30,44,8); block('#d3c8b4',30,29,36,9);
  block('#736b63',32,37,32,7); block('#b9ae9d',34,37,28,8);
  block('#e2d7c2',39,44,18,5); block('#6e6560',42,49,12,3);

  // Empty sockets, with a thin blood-red rim and pinprick eyes.
  block('#8d312f',27,19,19,2); block('#8d312f',50,19,19,2);
  block('#211a20',27,21,19,13); block('#211a20',50,21,19,11);
  block('#050407',29,22,15,11); block('#050407',52,22,15,9);
  block('#792128',29,20,12,1); block('#792128',54,20,12,1);
  block('#a52a30',34,25,4,1); block('#a52a30',57,24,4,1);
  block('#ff473b',36,26,3,2); block('#ff473b',59,25,3,2);
  block('#fff0d8',37,26,1,1); block('#fff0d8',60,25,1,1);
  block('#7f1c25',27,25,1,5); block('#a62930',28,31,1,3);
  block('#7f1c25',68,25,1,4); block('#a62930',67,30,1,3);

  // Cracked nasal bridge and a wide, irregular tooth-filled grin.
  block('#928879',45,20,6,11); block('#c9beaa',46,21,4,11);
  block('#4e4545',42,30,12,5); block('#09070a',44,31,8,3);
  block('#8c2028',43,32,5,1); block('#cf3434',45,33,2,1);
  block('#211217',33,37,30,11); block('#6f2528',35,37,25,2);
  block('#060508',36,39,24,7);
  for(let x=37;x<60;x+=4) block('#e6dcc8',x,38+(x%3===0?0:1),2,3);
  block('#efe3cc',39,38,2,5); block('#efe3cc',55,38,2,5);
  for(let x=39;x<58;x+=5) block('#bfb4a3',x,45,2,2);
  block('#8f2028',40,46,15,1); block('#c13232',43,48,8,1);
  block('#a8262b',34,49,1,4); block('#c43a34',33,52,1,2);
  block('#8f2028',60,48,1,3); block('#c13232',61,50,1,2);
  block('#711b22',30,34,2,1); block('#b52d31',65,35,2,1);

  // Pixel cracks and bone chips keep the face rough instead of polished.
  block('#81776c',31,15,2,4); block('#81776c',30,18,3,2);
  block('#9e9381',63,31,3,2); block('#8d8275',65,33,2,3);
  block('#f1e7d4',39,13,3,1); block('#d8cdbb',56,15,2,1);
  block('#382a2d',31,34,4,2); block('#382a2d',61,34,4,2);
  block('#b32a30',31,16,2,1); block('#d23b35',32,18,1,2); block('#861d27',34,21,1,2);
  block('#a7252c',63,16,2,1); block('#d23b35',63,18,1,2); block('#861d27',61,21,1,2);
  block('#6e1d24',39,34,1,1); block('#af292e',56,35,1,1);
  g.restore();
}
function drawPortrait(canvas,v,lit){
  const g=canvas.getContext('2d'); g.imageSmoothingEnabled=false; const w=canvas.width,h=canvas.height;
  const S=2.6, fy=h-14;   // tỉ lệ và vị trí chân của sprite Vy trong khung
  R(g,'#0b1119',0,0,w,h); R(g,'#131c22',0,h-24,w,24);
  if(lit){ const gr=g.createRadialGradient(w/2,h/2,6,w/2,h/2,w*.55); gr.addColorStop(0,'rgba(255,236,180,.30)'); gr.addColorStop(1,'rgba(255,236,180,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); }
  if(!v.tells.includes('shadow')) E(g,'rgba(0,0,0,.75)',w/2+14,fy+4,26,5);
  drawPerson(g,w/2,fy,1.57,false,VY_PAL,S);
  if(lit&&v.tells.includes('eyes')){ R(g,'#ffe14a',w/2-11,fy-Math.round(31*S),5,6); R(g,'#ffe14a',w/2+6,fy-Math.round(31*S),5,6); }
  if(!v.tells.includes('breath')){ const k=(clock%2.2)/1.4; if(k<1){ g.globalAlpha=.65*(1-k); E(g,'#e8f2ff',w/2+12+k*28,fy-Math.round(28*S)-k*9,4+k*11,3+k*7); g.globalAlpha=1; } }
}
