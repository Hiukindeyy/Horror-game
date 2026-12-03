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

/* GOATMAN — Baphomet: đầu dê trên một cơ thể người.
   Ba điểm nhấn: sừng gãy, bàn tay người, mắt.
   lit: đang nằm trong đèn pin -> đồng tử co thành thanh ngang (mắt dê thật).
   chasing: nó thôi giả vờ -> đồng tử giãn tròn trở lại, viền đỏ.
   alert: 0..1 mức nó đã để ý bạn. Từ 0,55 trở lên nó vươn hai tay ra trước
   và hàm đớp liên tục theo nhịp 7 lần/giây.
   3 tông: fur3 = viền tối, fur = thân, fur2 = mặt phẳng bắt sáng (tay, vai). */
function drawGoat(g,x,y,ang,moving,lit,chasing,alert=0,s=1){
  const flip=Math.cos(ang)<0?-1:1;
  // giật khung: chân chỉ đổi thế 5 lần/giây thay vì trượt mượt
  const st=moving?((Math.floor(clock*5)&1)?1:-1):0;
  const reach=alert>.55;                          // đã nhận ra -> chìa tay ra
  const chomp=reach&&(Math.floor(clock*7)&1);     // hàm đớp
  const fur='#33271f', fur2='#7d6549', fur3='#170f0c';
  const bone='#d2c7ae', bone2='#8f8470', boneHi='#efe6cf';
  const skin='#c9a68a', skin2='#a07f65';
  const bl='#8e1218', am='#ffd23f';
  g.save(); g.translate(Math.round(x),Math.round(y)+3); g.scale(flip*s,s);

  /* ---- chân sau: digitigrade, gót nhô cao ---- */
  R(g,fur,-7-st,-23,5,8);                     // đùi
  R(g,fur3,-3-st,-23,1,8);
  R(g,fur2,-8,-16,4,3);                       // cổ chân nhô ra sau
  R(g,fur,-7,-14,3,10);                       // ống chân
  R(g,fur3,-7,-5,3,2);                        // khoeo
  R(g,bone2,-8,-3,4,3);                       // móng chẻ
  R(g,'#0a0806',-7,-2,1,1);

  /* ---- chân trước ---- */
  R(g,fur,1+st,-23,5,8);
  R(g,fur3,5+st,-23,1,8);
  R(g,fur2,1,-16,4,3);
  R(g,fur,2,-14,3,10);
  R(g,fur3,2,-5,3,2);
  R(g,bone2,1,-3,4,3);
  R(g,'#0a0806',3,-2,1,1);

  /* ---- thân: ngực rộng, eo thon, hông hẹp ---- */
  R(g,fur,-6,-39,12,10);                      // ngực
  R(g,fur,-4,-30,9,7);                        // eo
  R(g,fur,-5,-24,10,3);                       // hông
  R(g,fur2,-6,-39,2,8);                       // bờ ngực bắt sáng
  R(g,fur3,5,-38,1,9);                        // sườn tối

  if(reach){
    /* ---- tay xa: vươn cao hơn, tông tối hơn để chìm sau tay gần ---- */
    R(g,fur,5,-41,5,4);
    R(g,fur,10,-40,5,4);
    R(g,fur,14,-39,4,4);
    R(g,bone2,18,-41,3,4);                    // bàn móng
    R(g,boneHi,18,-41,3,1);
    R(g,'#0a0806',19,-39,1,2);

    /* ---- tay gần: vươn thấp, bàn tay người xoè ngón về phía trước ---- */
    R(g,fur2,6,-37,5,4);
    R(g,fur2,10,-36,5,4);
    R(g,fur,14,-35,4,4);
    R(g,skin,17,-36,4,4);                     // mu bàn tay
    R(g,skin2,17,-33,4,1);
    R(g,skin,21,-36,3,1); R(g,skin,21,-35,3,1); R(g,skin,21,-34,3,1);   // ba ngón duỗi tới
    R(g,skin,20,-33,2,1);                                               // ngón út
    R(g,skin,17,-32,2,2);                                               // ngón cái
  } else {
    /* ---- tay buông: bàn tay NGƯỜI bên trái, móng chẻ bên phải ---- */
    R(g,fur2,-9,-38,3,15);
    R(g,fur3,-9,-30,1,7);
    R(g,skin,-10,-23,5,5);
    R(g,skin2,-10,-19,5,1);
    for(let i=0;i<4;i++) R(g,skin,-10+i,-18,1,4);
    R(g,skin,-7,-17,1,3);

    R(g,fur2,7,-39,3,20);
    R(g,fur3,9,-32,1,12);
    R(g,bone2,7,-19,5,4);
    R(g,'#0a0806',8,-17,1,2); R(g,'#0a0806',10,-17,1,2);
  }

  /* ---- cổ: gầy, hơi chúi về trước ---- */
  R(g,fur,-1,-44,5,6);
  R(g,fur3,-1,-44,1,6);

  /* ---- đầu: sọ dê, nhỏ hơn bờ vai ---- */
  R(g,bone,-1,-53,9,8);
  if(!chomp) R(g,bone2,-1,-46,9,3);           // hàm dưới (khi ngậm)
  R(g,'#7d7466',-1,-53,9,1);                  // đỉnh sọ tối
  R(g,bone,8,-49,5,4);                        // mõm dài
  if(!chomp) R(g,bone2,8,-46,5,1);
  R(g,'#0a0806',12,-48,1,1);                  // lỗ mũi

  /* ---- mắt: hốc trái rỗng, mắt phải là mắt NGƯỜI ---- */
  R(g,'#050407',1,-50,3,3);
  if(lit){
    R(g,am,4,-50,4,3);                        // mống mắt vàng nhạt
    R(g,'#100c14',4,-49,4,1);                 // đồng tử = thanh ngang
  } else {
    R(g,'#ddd3bb',4,-50,4,3);                 // lòng trắng
    R(g,'#100c14',5,-49,2,2);                 // đồng tử tròn, như mắt người
  }
  if(chasing){
    R(g,bl,3,-51,6,1);
    R(g,'#ff3b30',5,-49,2,2);                 // nó thôi giả vờ
  }

  /* ---- miệng: há ra đớp, hoặc khe khép có răng ---- */
  if(chomp){
    R(g,'#0a0806',8,-46,7,5);                 // họng
    R(g,'#3a0a0c',9,-44,5,3);
    R(g,bone,9,-46,1,1); R(g,bone,11,-46,1,1); R(g,bone,13,-46,1,1);   // răng trên
    R(g,bone,9,-42,1,1); R(g,bone,11,-42,1,1);                          // răng dưới
    R(g,bone2,8,-41,7,2);                     // hàm dưới tụt xuống
    R(g,'#7d7466',8,-41,7,1);
    R(g,bl,12,-45,1,2); R(g,bl,9,-40,2,1);    // máu mép miệng
  } else {
    R(g,'#0a0806',9,-46,4,1);
    R(g,bone,9,-46,1,1); R(g,bone,11,-46,1,1);
  }

  /* ---- râu dê, nhưng là tóc người: ba sợi rời ---- */
  R(g,fur3,8,-44,1,4); R(g,fur3,10,-44,1,3); R(g,fur3,12,-44,1,2);

  /* ---- sừng: một cong, một gãy; vòng dây thừng quanh cái lành ---- */
  R(g,bone2,-2,-55,3,3); R(g,bone,-5,-57,4,3); R(g,bone2,-8,-58,3,2);
  R(g,boneHi,-8,-58,2,1);
  R(g,bone,6,-56,3,4);                        // sừng cụt
  R(g,boneHi,6,-56,3,1);                      // mặt gãy lộ xương trắng
  R(g,'#6b5a3a',5,-58,5,1); R(g,'#6b5a3a',5,-57,1,2);

  /* ---- tai dê rủ ---- */
  R(g,fur2,-4,-52,3,2); R(g,fur,-6,-51,3,2);

  /* ---- đúng một vệt máu, từ mép miệng ---- */
  R(g,bl,11,-45,1,2);

  g.restore();
}

function camera(){
  return { x:clamp(L.p.x-VW/2,0,L.map.w*T-VW), y:clamp(L.p.y-VH/2,0,L.map.h*T-VH) };
}
/* ---------- CẢM GIÁC MÁY QUAY CẦM TAY ----------
   Camera nhích 1px theo nhịp thở và nhịp bước, rung khi bị săn, và có
   "auto-iris": bật/tắt đèn pin thì mắt máy quay tự chỉnh sáng thay vì nhảy ngay. */
const camFeel={x:0,y:0,ix:0,iy:0,iris:1,spike:0,lastLight:false};
function tickCamera(dt){
  if(!L||!L.p) return;
  const p=L.p, moving=p.moving&&!p.hidden;
  const running=moving&&keys.run&&!keys.sneak&&!p.tired;
  const amp=moving?(running?1.7:1):.4, f=running?11:8.4;
  const bx=Math.sin(clock*f*.5)*.8*amp;
  const by=Math.abs(Math.sin(clock*f))*1.2*amp;
  const threat=(L.m&&L.grace<=0&&!p.hidden)?clamp(1-dist(L.m,p)/150,0,1):0;
  const jx=(Math.random()-.5)*threat*1.1, jy=(Math.random()-.5)*threat*1.1;
  const k=Math.min(1,dt*9);
  camFeel.x+=(bx+jx-camFeel.x)*k;
  camFeel.y+=(by+jy-camFeel.y)*k;
  camFeel.ix=Math.round(camFeel.x);
  camFeel.iy=Math.round(camFeel.y);
  const lit=!!(p.light&&!p.hidden&&p.battery>0);
  if(lit!==camFeel.lastLight){ camFeel.spike=lit?.34:-.2; camFeel.lastLight=lit; }
  camFeel.spike*=Math.max(0,1-dt*2.2);
  const target=clamp((lit?1:1.1)-camFeel.spike,.7,1.18);
  camFeel.iris+=(target-camFeel.iris)*Math.min(1,dt*4);
}

/* ---------- AUTOTILING: nối mép giữa các loại địa hình ---------- */
const SEAM=[
 {bank:'#0a1a28',foam:'#6f9ab0',edge:'#2b2a20',leaf:'#0b1a14',leaf2:'#244a3a',dark:'#080b0c'},
 {bank:'#08160e',foam:'#6f9a86',edge:'#2b2a20',leaf:'#0b1a11',leaf2:'#2d5a36',dark:'#07090a'},
 {bank:'#120d08',foam:'#9a8a70',edge:'#332c22',leaf:'#14180e',leaf2:'#434d2b',dark:'#080706'},
 {bank:'#0d1012',foam:'#9aa8ac',edge:'#2f322c',leaf:'#1c2018',leaf2:'#4d5744',dark:'#08090a'},
 {bank:'#0b0810',foam:'#8f7fa0',edge:'#241e2b',leaf:'#17131c',leaf2:'#4d4260',dark:'#060409'}
];
function tileFamily(c){
  if(c==='~') return 'water';
  if(c==='=') return 'bridge';
  if(c==='#'||c==='X') return 'tree';
  if(c==='W'||c==='_'||c==='c') return 'wood';
  if(c===':') return 'path';
  if(c==='b') return 'bush';
  return 'grass';
}
const openFam=a=>a==='grass'||a==='path'||a==='wood'||a==='bush';
function drawTileSeams(cx,cy){
  const S=SEAM[L.ci]||SEAM[0];
  const x0=Math.floor(cx/T)-1, x1=Math.floor((cx+VW)/T)+1;
  const y0=Math.floor(cy/T)-1, y1=Math.floor((cy+VH)/T)+1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const c=tileAt(x,y); if(c==='X') continue;
    const f=tileFamily(c), X=x*T-cx, Y=y*T-cy, h=(x*7+y*13)&3;
    const n=tileFamily(tileAt(x,y-1)), s=tileFamily(tileAt(x,y+1));
    const w=tileFamily(tileAt(x-1,y)), e=tileFamily(tileAt(x+1,y));
    if(f==='water'){
      const bank=a=>a!=='water'&&a!=='bridge';
      if(bank(n)){ R(ctx,S.bank,X,Y,16,3); R(ctx,S.foam,X,Y+2,16,1); }
      if(bank(s)){ R(ctx,S.bank,X,Y+13,16,3); R(ctx,S.foam,X,Y+13,16,1); }
      if(bank(w)){ R(ctx,S.bank,X,Y,3,16); R(ctx,S.foam,X+2,Y,1,16); }
      if(bank(e)){ R(ctx,S.bank,X+13,Y,3,16); R(ctx,S.foam,X+13,Y,1,16); }
    } else if(f==='grass'){
      if(n==='water'){ for(let i=0;i<5;i++) R(ctx,S.leaf,X+2+((i*5+h)&11),Y+1,1,2+((i+h)&1)); }
      if(s==='water'){ for(let i=0;i<5;i++) R(ctx,S.leaf,X+2+((i*5+h)&11),Y+12,1,2+((i+h)&1)); }
      if(w==='water'){ for(let i=0;i<4;i++) R(ctx,S.leaf,X+1,Y+2+((i*5+h)&11),2,1); }
      if(e==='water'){ for(let i=0;i<4;i++) R(ctx,S.leaf,X+13,Y+2+((i*5+h)&11),2,1); }
      if(h===0) R(ctx,'#5a5a52',X+6,Y+6,2,1);
      if(n==='path') dth(ctx,S.edge,X,Y,16,2,0);
      if(s==='path') dth(ctx,S.edge,X,Y+14,16,2,1);
      if(w==='path') dth(ctx,S.edge,X,Y,2,16,0);
      if(e==='path') dth(ctx,S.edge,X+14,Y,2,16,1);
    } else if(f==='tree'){
      const over=(bx,by,bw,bh)=>{ dth(ctx,S.leaf2,bx,by,bw,bh,0); dth(ctx,S.leaf,bx,by+1,bw,bh,1); };
      if(openFam(n)) over(X,Y-3,16,3);
      if(openFam(s)) over(X,Y+16,16,3);
      if(openFam(w)) over(X-3,Y,3,16);
      if(openFam(e)) over(X+16,Y,3,16);
    } else if(c==='W'){
      if(tileAt(x,y+1)==='_') dth(ctx,S.dark,X,Y+16,16,3,0);
      if(tileAt(x+1,y)==='_') dth(ctx,S.dark,X+16,Y,3,16,1);
    } else if(f==='bush'){
      if(n!=='bush') dth(ctx,S.dark,X,Y,16,2,0);
      if(s!=='bush') dth(ctx,S.dark,X,Y+14,16,2,1);
      if(w!=='bush') dth(ctx,S.dark,X,Y,2,16,0);
      if(e!=='bush') dth(ctx,S.dark,X+14,Y,2,16,1);
    }
  }
}

function drawWorld(){
  const C=L.C, p=L.p, m=L.m, cam=camera(), cx=Math.round(cam.x)+camFeel.ix, cy=Math.round(cam.y)+camFeel.iy;
  ctx.save(); if(shake>0) ctx.translate(Math.round(rnd(-3,3)*Math.min(1,shake*2)),Math.round(rnd(-2,2)*Math.min(1,shake*2)));
  R(ctx,'#000',-5,-5,VW+10,VH+10);
  for(let y=Math.floor(cy/T);y<=Math.floor((cy+VH)/T);y++)for(let x=Math.floor(cx/T);x<=Math.floor((cx+VW)/T);x++){
    const c=tileAt(x,y); if(c==='X') continue;
    const X=x*T-cx, Y=y*T-cy, hg=c==='W'?7:0;
    /* tường có chiều cao: mặt đứng nhìn về phía camera + đỉnh dời lên,
       nên khối nhà đọc ra khối chứ không còn là miếng sàn dán hình ván */
    if(hg && tileAt(x,y+1)!=='W'){
      const fg=ctx.createLinearGradient(0,Y+T-hg,0,Y+T);
      fg.addColorStop(0,'#4e3722'); fg.addColorStop(.45,'#332515'); fg.addColorStop(1,'#160f09');
      ctx.fillStyle=fg; ctx.fillRect(X,Y+T-hg,T,hg);
      R(ctx,'#6e4d30',X,Y+T-hg,T,1);
      R(ctx,'#2a1d13',X,Y+T-1,T,1);
    }
    ctx.drawImage(tileImg(c,(x*7+y*13+(x*y)%3)%4,L.ci),X,Y-hg);
  }
  drawTileSeams(cx,cy);
  // lối thoát
  const ex=L.map.exit.x*T+8-cx, ey=L.map.exit.y*T+8-cy;
  drawExit(ctx,ex,ey,L.ci,L.escape);
  for(const it of L.items) if(!it.got) drawItem(ctx,C.icon,it.x*T+8-cx,it.y*T+8-cy);
  for(const b of L.bats) if(!b.got) drawBattery(ctx,b.x*T+8-cx,b.y*T+8-cy);
  for(const s of L.rocks) if(!s.got) drawRock(ctx,s.x*T+8-cx,s.y*T+8-cy);
  const goatLit=!!(p.light&&!p.hidden&&L.grace<=0&&dist(m,p)<130&&Math.abs(angDiff(Math.atan2(m.y-p.y,m.x-p.x),p.ang))<.55&&los(p,m));
  const actors=[];
  if(!p.hidden) actors.push({z:p.y,f:()=>{ E(ctx,'rgba(0,0,0,.4)',p.x-cx,p.y-cy+5,7,2.5); drawPlayer(ctx,p.x-cx,p.y-cy+1,p.ang,p.moving); }});
  for(const v of L.vy) if(!v.gone) actors.push({z:v.y,f:()=>{ const x=v.x-cx,y=v.y-cy; if(!v.tells.includes('shadow')) E(ctx,'rgba(0,0,0,.55)',x+4,y+6,9,3); drawPerson(ctx,x,y+1,Math.atan2(p.y-v.y,p.x-v.x),false,VY_PAL);
      if(!v.tells.includes('breath')&&(clock%2.2)<1){ const k=clock%2.2; ctx.globalAlpha=.55*(1-k); E(ctx,'#e8f2ff',x+6+k*7,y-12-k*5,1.5+k*3,1.5+k*2); ctx.globalAlpha=1; } }});
  if(L.follower) actors.push({z:L.follower.y,f:()=>drawPerson(ctx,L.follower.x-cx,L.follower.y-cy+1,p.ang,p.moving,VY_PAL)});
  if(L.grace<=0) actors.push({z:m.y,f:()=>{ E(ctx,'rgba(0,0,0,.45)',m.x-cx,m.y-cy+5,9,3); drawGoat(ctx,m.x-cx,m.y-cy,m.ang,m.wait<=0&&m.stun<=0,goatLit,m.state==='chase',m.state==='chase'?1:clamp(m.notice||0,0,1)); }});
  actors.sort((a,b)=>a.z-b.z).forEach(a=>a.f());
  if(L.thrown){ const s=L.thrown; E(ctx,'#cfd3da',s.x0+(s.x1-s.x0)*s.t-cx,s.y0+(s.y1-s.y0)*s.t-cy-Math.sin(s.t*3.14)*22,2,2); }

  /* --- bóng tối + đèn pin --- */
  dk.globalCompositeOperation='source-over'; dk.clearRect(0,0,VW,VH);
  const darkA=Math.min(.96,(C.cave?.92:.89)*camFeel.iris); dk.fillStyle=`rgba(2,3,9,${darkA})`; dk.fillRect(0,0,VW,VH);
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
  if(goatLit) hole(m.x-cx,m.y-cy-26,30,.75);
  ctx.drawImage(darkC,0,0);
  if(C.fog){ for(let i=0;i<7;i++){ const x=((i*97+clock*(5+i)-cx*.5)%(VW+160)+VW+160)%(VW+160)-80, y=((i*61-cy*.5)%VH+VH)%VH; const g=ctx.createRadialGradient(x,y,2,x,y,70); g.addColorStop(0,'rgba(170,185,200,.085)'); g.addColorStop(1,'rgba(170,185,200,0)'); ctx.fillStyle=g; ctx.fillRect(x-70,y-70,140,140); } }

  /* --- những thứ phát sáng trong tối --- */
  const eyes=(x,y,col,al)=>{ ctx.globalAlpha=al; R(ctx,col,Math.round(x)-3,Math.round(y),2,2); R(ctx,col,Math.round(x)+2,Math.round(y),2,2); ctx.globalAlpha=1; };
  if(L.grace<=0&&dist(m,p)<175&&los(p,m)){
    const facing=Math.abs(angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang))<1.5;
    if(facing&&!goatLit) eyes(m.x-cx+(Math.cos(m.ang)<0?-3:3),m.y-cy-47,m.state==='chase'?'#ff2a2a':'#ffd23f',(clock%3.7<.14)?0:1);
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
function drawFirstPersonWorld(){
  const p=L.p, m=L.m, fov=1.12, focal=VW/(2*Math.tan(fov/2)), horizon=VH*.39+camFeel.iy;
  const cameraHeight=28, wallHeight=44, maxDistance=480, rayCount=144;
  const stepX=VW/rayCount, rays=[];
  const floorColors={'.':'#35402d',':':'#56472f','~':'#203640','=':'#51432f',W:'#453526','_':'#493a2a',c:'#392e26',l:'#30291f',b:'#283226',t:'#292b1c','#':'#17231a',X:'#211a25',F:'#403624'};
  const shade=(color,power)=>{
    const n=parseInt(color.slice(1),16), r=n>>16, g=(n>>8)&255, b=n&255;
    return `rgb(${Math.round(r*power)},${Math.round(g*power)},${Math.round(b*power)})`;
  };
  const rayAt=(x)=>{
    const offset=Math.atan(((x/VW)*2-1)*Math.tan(fov/2));
    const angle=p.ang+offset, dx=Math.cos(angle), dy=Math.sin(angle);
    let previousX=Math.floor(p.x/T), previousY=Math.floor(p.y/T);
    let tree=null;
    for(let d=3;d<maxDistance;d+=2){
      const wx=p.x+dx*d, wy=p.y+dy*d, tx=Math.floor(wx/T), ty=Math.floor(wy/T), tile=tileAt(tx,ty);
      if(tile==='#'){
        if(!tree) tree={distance:d,wx,wy,side:tx!==previousX?'x':'y'};
        previousX=tx; previousY=ty;
        continue;
      }
      if(SOLID.has(tile)){
        return {offset,angle,dx,dy,distance:d,corrected:d*Math.cos(offset),tile,wx,wy,side:tx!==previousX?'x':'y',tree};
      }
      previousX=tx; previousY=ty;
    }
    return {offset,angle,dx,dy,distance:maxDistance,corrected:maxDistance,tile:'.',wx:p.x+dx*maxDistance,wy:p.y+dy*maxDistance,side:'x',tree};
  };

  const sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#030507'); sky.addColorStop(1,L.C.cave?'#17111d':'#111814');
  ctx.fillStyle=sky; ctx.fillRect(0,0,VW,VH);
  const ground=ctx.createLinearGradient(0,horizon,0,VH);
  ground.addColorStop(0,'#11150f'); ground.addColorStop(1,'#030403');
  ctx.fillStyle=ground; ctx.fillRect(0,horizon,VW,VH-horizon);

  for(let y=Math.ceil(horizon+1);y<VH;y+=2){
    const rowDistance=cameraHeight*focal/(y-horizon);
    for(let i=0;i<rayCount;i++){
      const offset=Math.atan((((i+.5)*stepX/VW)*2-1)*Math.tan(fov/2));
      const angle=p.ang+offset, distance=rowDistance/Math.cos(offset);
      const tile=tileAt(Math.floor((p.x+Math.cos(angle)*distance)/T),Math.floor((p.y+Math.sin(angle)*distance)/T));
      const lightRange=L.C.fog?112:L.C.cave?128:150;
      const lit=p.light&&!p.hidden&&distance<lightRange&&Math.abs(offset)<.58;
      const brightness=(p.hidden?.1:.38)+(lit?.58*(1-distance/lightRange):0);
      ctx.fillStyle=shade(floorColors[tile]||'#35402d',brightness);
      ctx.fillRect(i*stepX,y,stepX+1,2);
    }
  }

  for(let i=0;i<rayCount;i++){
    const x=(i+.5)*stepX, ray=rayAt(x), corrected=Math.max(1,ray.corrected);
    rays.push(ray);
    const lightRange=L.C.fog?112:L.C.cave?128:150;
    const lit=p.light&&!p.hidden&&corrected<lightRange&&Math.abs(ray.offset)<.58;
    const brightness=(p.hidden?.07:.24)+(lit?.58*(1-corrected/lightRange):0);
    if(SOLID.has(ray.tile)){
      const top=Math.max(0,horizon-(wallHeight-cameraHeight)*focal/corrected);
      const bottom=Math.min(VH,horizon+cameraHeight*focal/corrected);
      const texture=((Math.floor(ray.wx)%T)*3+(Math.floor(ray.wy)%T)*5+i*7)%17;
      ctx.fillStyle=shade(floorColors[ray.tile]||'#28251f',brightness+.13);
      ctx.fillRect(i*stepX,top,stepX+1,bottom-top);
      if(texture<4){
        ctx.fillStyle=shade(ray.tile==='W'?'#9a805a':'#758067',brightness+.18);
        ctx.fillRect(i*stepX,top,Math.max(1,stepX*.22),bottom-top);
      }
      if(ray.tile==='~'){
        ctx.fillStyle=shade('#7395a0',brightness+.2);
        ctx.fillRect(i*stepX,top+Math.max(0,bottom-top)*.48,stepX,1);
      }
      ctx.fillStyle=`rgba(0,0,0,${clamp(corrected/520,.12,.8)})`;
      ctx.fillRect(i*stepX,top,stepX+1,bottom-top);
    }
    if(ray.tree){
      const treeDistance=Math.max(1,ray.tree.distance*Math.cos(ray.offset));
      const treeTop=Math.max(0,horizon-(70-cameraHeight)*focal/treeDistance);
      const treeBottom=Math.min(VH,horizon+cameraHeight*focal/treeDistance);
      const wallU=Math.floor(((ray.tree.side==='x'?ray.tree.wy:ray.tree.wx)%T+T)%T);
      const lit=p.light&&!p.hidden&&treeDistance<150&&Math.abs(ray.offset)<.58;
      const treeShade=(lit?.68:.48)*(1-clamp(treeDistance/700,0,.7));
      if(wallU<3||wallU>13){
        ctx.fillStyle=shade('#273628',treeShade);
        ctx.fillRect(i*stepX,treeTop,stepX+1,Math.max(2,(treeBottom-treeTop)*.3));
      }else if(wallU>=6&&wallU<=10){
        ctx.fillStyle=shade('#392b1e',treeShade+.12);
        ctx.fillRect(i*stepX,treeTop+(treeBottom-treeTop)*.22,stepX+1,treeBottom-(treeTop+(treeBottom-treeTop)*.22));
        ctx.fillStyle=shade('#766047',treeShade+.16);
        ctx.fillRect(i*stepX,treeTop+(treeBottom-treeTop)*.22,1,treeBottom-(treeTop+(treeBottom-treeTop)*.22));
      }
    }
  }

  const entities=[];
  for(const item of L.items) if(!item.got) entities.push({x:item.x*T+8,y:item.y*T+8,kind:'item',icon:L.C.icon});
  for(const battery of L.bats) if(!battery.got) entities.push({x:battery.x*T+8,y:battery.y*T+8,kind:'battery'});
  for(const rock of L.rocks) if(!rock.got) entities.push({x:rock.x*T+8,y:rock.y*T+8,kind:'rock'});
  for(const vy of L.vy) if(!vy.gone) entities.push({x:vy.x,y:vy.y,kind:'person'});
  if(L.follower) entities.push({x:L.follower.x,y:L.follower.y,kind:'person'});
  if(L.sideCharacter&&!L.sideCharacter.gone) entities.push({x:L.sideCharacter.x*T+8,y:L.sideCharacter.y*T+8,kind:'person'});
  entities.push({x:m.x,y:m.y,kind:'goat'});
  entities.sort((a,b)=>dist(b,p)-dist(a,p));
  for(const entity of entities){
    const dx=entity.x-p.x, dy=entity.y-p.y, distance=Math.hypot(dx,dy);
    const angle=angDiff(Math.atan2(dy,dx),p.ang), forward=distance*Math.cos(angle);
    if(forward<8||Math.abs(angle)>fov*.55) continue;
    const sx=VW/2+Math.tan(angle)*focal, rayIndex=clamp(Math.floor(sx/stepX),0,rayCount-1);
    if(forward>rays[rayIndex].corrected+8) continue;
    const groundY=horizon+cameraHeight*focal/forward, scale=focal/forward;
    const lightRange=L.C.fog?112:L.C.cave?128:150;
    const visibleInBeam=p.light&&!p.hidden&&forward<lightRange&&Math.abs(angle)<.58;
    const alpha=visibleInBeam?clamp(.65+(1-forward/lightRange)*.5,0,1):clamp(.42-forward/900,.12,.42);
    ctx.save(); ctx.globalAlpha=alpha;
    if(entity.kind==='goat'){
      drawGoat(ctx,sx,groundY,m.ang,m.state==='chase'||m.state==='investigate',visibleInBeam,m.state==='chase',m.state==='chase'?1:clamp(m.notice||0,0,1),clamp(scale*.78,.35,4));
    }else if(entity.kind==='person'){
      drawPerson(ctx,sx,groundY,Math.atan2(p.y-entity.y,p.x-entity.x),false,VY_PAL,clamp(scale*1.35,.35,4));
    }else{
      ctx.save(); ctx.translate(sx,groundY); ctx.scale(clamp(scale*.72,.35,4),clamp(scale*.72,.35,4));
      if(entity.kind==='item') drawItem(ctx,entity.icon,0,0);
      else if(entity.kind==='battery') drawBattery(ctx,0,0);
      else drawRock(ctx,0,0);
      ctx.restore();
    }
    ctx.restore();
  }

  if(L.thrown){
    const rock=L.thrown, x=rock.x0+(rock.x1-rock.x0)*rock.t, y=rock.y0+(rock.y1-rock.y0)*rock.t;
    const d=Math.hypot(x-p.x,y-p.y), a=angDiff(Math.atan2(y-p.y,x-p.x),p.ang);
    if(d>8&&Math.abs(a)<fov*.5){
      const sx=VW/2+Math.tan(a)*focal, sy=horizon+cameraHeight*focal/(d+12)-Math.sin(rock.t*Math.PI)*18;
      drawRock(ctx,sx,sy);
    }
  }

  if(p.light&&!p.hidden){
    const glow=ctx.createRadialGradient(VW/2,horizon+8,2,VW/2,horizon+8,VH*.65);
    glow.addColorStop(0,'rgba(226,214,164,.09)'); glow.addColorStop(1,'rgba(226,214,164,0)');
    ctx.fillStyle=glow; ctx.fillRect(0,horizon,VW,VH-horizon);
  }
  if(p.hidden){
    ctx.fillStyle='rgba(0,0,0,.72)'; ctx.fillRect(0,0,VW,VH);
    ctx.fillStyle='rgba(18,25,18,.8)'; ctx.fillRect(0,VH*.36,VW,VH*.08);
  }
  const danger=m.state==='chase'?clamp(1-dist(m,p)/220,0,1):0;
  if(danger){
    const vignette=ctx.createRadialGradient(VW/2,VH/2,VH*.25,VW/2,VH/2,VW*.68);
    vignette.addColorStop(0,'rgba(0,0,0,0)'); vignette.addColorStop(1,`rgba(145,15,12,${danger*.55})`);
    ctx.fillStyle=vignette; ctx.fillRect(0,0,VW,VH);
  }
  if(flash>0){ ctx.fillStyle=`rgba(255,235,220,${flash})`; ctx.fillRect(0,0,VW,VH); }
  ctx.fillStyle='rgba(220,215,195,.36)'; ctx.fillRect(VW/2-2,VH/2,4,1); ctx.fillRect(VW/2,VH/2-2,1,4);
  ctx.fillStyle='#100e0b'; ctx.fillRect(VW-44,VH-28,44,28);
  ctx.fillStyle='#51412b'; ctx.fillRect(VW-38,VH-24,28,8);
  ctx.fillStyle='#c1ab72'; ctx.fillRect(VW-29,VH-23,12,4);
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
          grimBridge(pendingCtx,320,180);
        }
        pendingOldBridgeCanvases.clear();
      };
      oldBridgeSceneImage.onerror=()=>{ console.error('Failed to load Chapter 1 story scene:',oldBridgeSceneImage.src); pendingOldBridgeCanvases.clear(); };
      loadImage=true;
    }
    if(oldBridgeSceneImage.complete&&oldBridgeSceneImage.naturalWidth>0){
      ctx.drawImage(oldBridgeSceneImage,0,0,320,180);
      grimBridge(ctx,320,180);
    }else{
      ctx.fillStyle='#060709'; ctx.fillRect(0,0,320,180);
      pendingOldBridgeCanvases.add(canvas);
      if(loadImage) oldBridgeSceneImage.src=__BRIDGE_IMG__;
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
