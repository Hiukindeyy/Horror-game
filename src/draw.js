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
function drawGoat(g,x,y,ang,moving,lit,chasing,alert=0,frozen=false,s=1){
  const flip=Math.cos(ang)<0?-1:1;
  // giật khung: chân chỉ đổi thế 5 lần/giây thay vì trượt mượt
  const st=frozen?((Math.floor(clock*L.C.lightFreeze.heldFps)&1)?1:-1):moving?((Math.floor(clock*5)&1)?1:-1):0;
  const reach=alert>.55;                          // đã nhận ra -> chìa tay ra
  const chomp=reach&&!frozen&&(Math.floor(clock*7)&1);  // hàm đớp (đứng hình thì ngậm)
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


/* ---------- THỜI TIẾT: mưa chương 1, bụi/tép sáng các chương khác ---------- */
function drawWeather(cx,cy){
  const ci=L.ci;
  if(ci===0){
    ctx.strokeStyle='rgba(186,204,216,.26)'; ctx.lineWidth=1; ctx.beginPath();
    for(let i=0;i<64;i++){
      const t=(clock*230+i*97)%(VH+60), x=((i*67+clock*30*(i%3+1)*.3)%(VW+80))-40, y=t-30;
      ctx.moveTo(x,y); ctx.lineTo(x-2.9,y+9);
    }
    ctx.stroke();
    ctx.fillStyle='rgba(200,216,226,.22)';
    for(let i=0;i<14;i++){
      const t=(clock*230+i*151)%(VH+60), x=((i*83+clock*90)%(VW+40))-20;
      if(t>0&&t<VH&&(((clock*26+i)|0)%4)===0) ctx.fillRect(x|0,(t|0)+1,2,1);
    }
    return;
  }
  const n=ci===1?16:ci===2?10:ci===3?8:18;
  const col=ci===1?'170,230,120':ci===2?'220,182,96':ci===3?'170,196,190':'190,150,240';
  for(let i=0;i<n;i++){
    const sp=.06+((i*7)%4)*.02, a=clock*sp+i*1.9, r=42+((i*53)%64);
    const x=(Math.sin(a)*r+i*61+clock*6)+(VW>>1)-cx*.35;
    const y=(Math.cos(a*.8)*r*.6+i*47+clock*4)+(VH>>1)-cy*.35;
    const wx=((x%(VW+30))+VW+30)%(VW+30)-15, wy=((y%(VH+30))+VH+30)%(VH+30)-15;
    const tw=.5+.5*Math.sin(clock*3.2+i*2.4);
    ctx.fillStyle=`rgba(${col},${(.18+.3*tw).toFixed(3)})`;
    ctx.fillRect(wx|0,wy|0,1,1);
    if(i%5===0){ ctx.fillStyle=`rgba(${col},.10)`; ctx.fillRect((wx|0)-2,(wy|0)-2,5,5); }
  }
}
/* ---------- ÁNH ẤM + BỤI LƠ LỬNG TRONG CHÙM ĐÈN PIN ---------- */
function drawBeamWarmth(px,py){
  const p=L.p; if(!p||!p.light||p.hidden) return;
  const len=Math.min(160,castRay(p.x,p.y,p.ang,160));
  const a=.06+.05*Math.sin(clock*2.2);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(px,py-4,4,px,py-4,len);
  g.addColorStop(0,`rgba(255,232,178,${(a*1.6).toFixed(3)})`);
  g.addColorStop(.55,`rgba(255,214,150,${a.toFixed(3)})`);
  g.addColorStop(1,'rgba(255,206,140,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(px,py-4);
  for(let i=0;i<=24;i++){
    const ang=p.ang-.5+.9*i/24, d=castRay(p.x,p.y,ang,len);
    ctx.lineTo(px+Math.cos(ang)*d,py+Math.sin(ang)*d-4);
  }
  ctx.closePath(); ctx.fill();
  for(let i=0;i<10;i++){
    const t=(i*.137+clock*.08)%1, ang=p.ang-.42+((i*29)%40)/40*.84, d=8+t*len*.8;
    const x=px+Math.cos(ang)*d, y=py+Math.sin(ang)*d-4-Math.sin(clock*1.4+i)*3;
    ctx.fillStyle=`rgba(255,240,206,${(.14+.14*Math.sin(clock*2.5+i*1.7)).toFixed(3)})`;
    ctx.fillRect(x|0,y|0,1,1);
  }
  ctx.restore();
}

/* =====================================================================
   GÓC NHÌN THỨ NHẤT — RAYCASTING KIỂU BĂNG CASSETTE THẬP NIÊN 90
   Thế giới vẫn là lưới tile 2D cũ; phần này dựng nó thành 3D.
   ===================================================================== */
const FPS_FOV=Math.PI/3;                       // 60°, kiểu FPS cũ
const zbuf=new Float32Array(VW);
const WALLTEX={}, BB={}, GOAT3D={};
/* ---------- ATLAS KHUNG CẢNH: Blender render thật, lọc retro theo chương ----------
   1 ảnh 4x2 ô 256px, mỗi ô lấy mẫu xuống 32px đúng như texture thập niên 90.
   Có mẫu thật thì dùng, chưa tải xong thì vẽ texture thủ công cũ. */
const SCENE_ATLAS_IMG=new Image(), ATLAS_TEX={};
const ATLAS_COLS=4, ATLAS_ROWS=2;
const ATLAS_SLOT={plank:0,bark:1,rock:2,rockfloor:3,grass:4,dirt:5,water:6,board:7};
let sceneAtlasReady=false;
if(typeof SCENE_ATLAS_SOURCE==='string'&&SCENE_ATLAS_SOURCE){
  SCENE_ATLAS_IMG.onload=()=>{
    sceneAtlasReady=true;
    for(const k in WALLTEX) delete WALLTEX[k];
    for(const k in GTEX) delete GTEX[k];
    for(const k in ATLAS_TEX) delete ATLAS_TEX[k];
  };
  SCENE_ATLAS_IMG.src=SCENE_ATLAS_SOURCE;
}
function themeFactor(ci){
  const hx=(THEME[ci]||THEME[0]).g[1];
  const r=parseInt(hx.slice(1,3),16)/255, g2=parseInt(hx.slice(3,5),16)/255, b=parseInt(hx.slice(5,7),16)/255;
  const l=(r*.3+g2*.59+b*.11)||.3;
  return [.56+.44*(r/l),.56+.44*(g2/l),.56+.44*(b/l)];
}
function atlasCanvas(name,ci){
  const key='a'+name+ci; if(ATLAS_TEX[key]) return ATLAS_TEX[key];
  if(!sceneAtlasReady||!SCENE_ATLAS_IMG.naturalWidth) return null;
  const slot=ATLAS_SLOT[name]; if(slot===undefined) return null;
  const tw=SCENE_ATLAS_IMG.width/ATLAS_COLS, th=SCENE_ATLAS_IMG.height/ATLAS_ROWS;
  const [c,g]=mk(32,32);
  /* PS1: lấy texel gắt (nearest), không làm mượt ảnh atlas */
  g.imageSmoothingEnabled=false;
  g.drawImage(SCENE_ATLAS_IMG,(slot%ATLAS_COLS)*tw,Math.floor(slot/ATLAS_COLS)*th,tw,th,0,0,32,32);
  const img=g.getImageData(0,0,32,32), d=img.data, f=themeFactor(ci);
  /* giảm tông màu + dither Bayer + bẩn ở mép texel => chất texture 32px đời PS1 */
  for(let y=0;y<32;y++) for(let x=0;x<32;x++){
    const i=(y*32+x)*4, bd=BAYER[(x&3)+(y&3)*4]*17;
    const edge=Math.min(x,y,31-x,31-y), k=edge<2?.7:(edge<4?.88:1);
    const gr=(Math.sin(x*12.9898+y*78.233)*43758.5453)%1, grain=(gr-Math.floor(gr)-.5)*10;
    for(let ch=0;ch<3;ch++){
      let v=d[i+ch]*f[ch]+bd+grain;
      v=Math.round(v/48)*48;               /* 6 mức sáng */
      d[i+ch]=Math.max(0,Math.min(255,v*k));
    }
  }
  g.putImageData(img,0,0);
  return ATLAS_TEX[key]={canvas:c,data:d};
}
function wallAtlasName(ch,ci){ return ci===4?'rock':(ch==='#'||ch==='b')?'bark':'plank'; }
function groundAtlasName(fam,ci){
  if(ci===4&&(fam==='grass'||fam==='dirt')) return 'rockfloor';
  return fam==='water'?'water':fam==='path'?'dirt':(fam==='bridge'||fam==='wood')?'board':'grass';
}
function wallTexture(ch,ci){
  const key=ch+ci; if(WALLTEX[key]) return WALLTEX[key];
  const atl=atlasCanvas(wallAtlasName(ch,ci),ci);
  if(atl) return WALLTEX[key]=atl.canvas;
  const [c,g]=mk(32,32), TH=THEME[ci]||THEME[0], r=rng(ch.charCodeAt(0)*977+ci*131+7);
  const rr=(a,b)=>a+(r()*(b-a+1)|0);
  const planks=(base,hi,lo,crack)=>{
    R(g,base,0,0,32,32);
    for(let y=0;y<32;y+=8){ R(g,hi,0,y,32,1); R(g,lo,0,y+7,32,1); }
    for(let x=0;x<32;x+=16) for(let y=0;y<32;y+=8) R(g,lo,x+(y%16?8:0),y,1,7);
    for(let i=0;i<36;i++) px(g,r()<.5?hi:lo,rr(0,31),rr(0,31));
    if(crack) for(let i=0;i<3;i++) R(g,lo,rr(2,26),rr(1,24),1,rr(3,9));
  };
  if(ch==='W') planks('#6b4c30','#9a7048','#33241a',true);
  else if(ch==='_') planks('#5a4632','#806544','#2a2018',true);
  else if(ch==='=') planks('#7c5a38','#a8845a','#42301f',false);
  else if(ch==='c') planks('#7a5532','#a67a4a','#3a2818',true);
  else if(ch==='l') planks('#5a4028','#7d5c3a','#2a1d13',true);
  else if(ch==='#'||ch==='b'){
    R(g,'#0b170f',0,0,32,32);
    const LEAF=['#14351f','#1d4a2a','#2a5f33','#3f7544','#5a8a4a'];
    for(let i=0;i<64;i++){ const x=rr(0,29), y=rr(0,29), w=rr(3,6), h=rr(3,6), k=(x+y<30)?rr(2,4):rr(0,2); R(g,LEAF[k],x,y,w,h); }
    for(let i=0;i<10;i++) px(g,'#0a140d',rr(0,31),rr(0,31));
    for(let i=0;i<7;i++) R(g, i<4?'#2a1c12':'#3f2c1b',rr(0,28),0,rr(2,3),32);
    for(let i=0;i<5;i++) R(g,'#5c4328',rr(1,27),rr(4,26),1,rr(3,9));
    for(let i=0;i<18;i++) px(g, r()<.45?'#7a5c33':'#12301d', rr(0,31),rr(0,31));
    if(r()<.4) R(g,'#8a6a3e',rr(2,26),rr(2,26),1,2);
  } else if(ch==='~'){
    R(g,'#102a40',0,0,32,32);
    for(let y=0;y<32;y+=3) dth(g,'#0a1a2a',0,y,32,1,(y/3)|0);
    for(let i=0;i<10;i++){ const y=rr(0,29), x=rr(0,23), w=rr(4,9); R(g,'#2c567e',x,y,w,1); R(g,'#4c82ac',x+1,y,w-2,1); }
    for(let i=0;i<22;i++) px(g,'#8fb4cc',rr(0,31),rr(0,31));
  } else { R(g,'#06070a',0,0,32,32); for(let i=0;i<46;i++) px(g,'#14161b',rr(0,31),rr(0,31)); }
  return WALLTEX[key]=c;
}
function fpsHorizon(){ const p=L.p; return Math.round(VH*.5+clamp(p.pitch||0,-.5,.5)*VH*.9); }
function projectPoint(wx,wy,hz){
  const p=L.p, dx=wx-p.x, dy=wy-p.y, dp=Math.hypot(dx,dy), d=dp/T;
  if(d<.15) return null;
  let rel=Math.atan2(dy,dx)-p.ang; rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  if(Math.abs(rel)>FPS_FOV*.6) return null;
  const sx=VW/2+Math.tan(rel)/Math.tan(FPS_FOV/2)*(VW/2);
  const unit=VH/d;
  return {x:sx,y:fpsHorizon()+unit*.5-hz*unit,d,unit,rel};
}
/* ---- sprite sheet dựng bằng Blender (8 hướng) ---- */
const GOAT_IDLE_IMG=new Image(), GOAT_REACH_IMG=new Image(), VY_IMG=new Image();
if(typeof GOAT_IDLE_SHEET_SOURCE==='string') GOAT_IDLE_IMG.src=GOAT_IDLE_SHEET_SOURCE;
if(typeof GOAT_REACH_SHEET_SOURCE==='string') GOAT_REACH_IMG.src=GOAT_REACH_SHEET_SOURCE;
if(typeof VY_SHEET_SOURCE==='string') VY_IMG.src=VY_SHEET_SOURCE;
function sheetFrame(img,idx,cols){ return {img,idx,cols}; }
function viewFrame(ox,oy,facing){
  const p=L.p;
  let rel=facing-Math.atan2(p.y-oy,p.x-ox);
  rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  return ((Math.round(rel/(Math.PI/4))%8)+8)%8;
}
/* ---- GOATMAN nhìn chính diện (billboard) ---- */
function goatFrame(kind){
  if(GOAT3D[kind]) return GOAT3D[kind];
  const [c,g]=mk(56,108); g.translate(28,104);
  const fur='#2f2419', fur2='#78603f', fur3='#150e0a', bone='#cfc4a9', bone2='#8b8068', boneHi='#efe6cf', dark='#080609', bl='#8e1218', am='#ffd23f';
  const sw=kind==='walk1'?1:kind==='walk2'?-1:0, reach=kind==='reach';
  const leg=(x,ph)=>{
    R(g,fur3,x-4,-26,8,18); R(g,fur,x-4,-26,1,18);
    R(g,bone2,x-5,-28,10,4);
    R(g,fur3,x-3,-12+ph,6,8); R(g,bone2,x-4,-6+ph,8,4);
    R(g,dark,x-4,-2+ph,8,1);
  };
  leg(-10,sw>0?1:0); leg(4,sw<0?1:0);
  R(g,bone2,-15,-64,30,8);                                   // vai gù
  R(g,bone,-14,-60,28,36);                                   // ngực xương
  R(g,bone2,-14,-58,6,32);
  R(g,bone2,9,-56,5,30);
  R(g,fur3,-11,-33,22,2);
  R(g,fur,-11,-31,22,9);
  for(let i=0;i<4;i++){ R(g,'#2a2018',-8,-55+i*7,16,2); R(g,bone,-8,-55+i*7,16,1); }
  R(g,'#3d2c1d',-2,-52,2,24);
  R(g,dark,-14,-26,3,3); R(g,dark,11,-26,3,3);
  const arm=(x,ph)=>{
    R(g,bone2,x,-62,6,28); R(g,bone,x+(x<0?0:4),-62,2,28);
    R(g,'#b08a68',x,-37+ph,6,7); R(g,'#8a6650',x,-31+ph,6,2);
    R(g,'#d7c8ac',x+1,-35+ph,1,1); R(g,'#d7c8ac',x+4,-35+ph,1,1);
  };
  if(reach){
    R(g,bone2,-25,-58,10,8); R(g,bone,-25,-60,10,2);
    R(g,'#b08a68',-32,-56,8,9);
    for(let i=0;i<3;i++) R(g,'#c9a98a',-34,-59+i*3,8,2);
    R(g,bone2,16,-56,11,8); R(g,bone,18,-58,8,2);
    R(g,bone2,25,-58,7,11); R(g,boneHi,25,-58,7,1);
    R(g,dark,27,-54,2,3);
  } else { arm(-19,sw>0?2:0); arm(13,sw<0?2:0); }
  R(g,fur,-7,-74,14,12); R(g,fur3,-7,-74,3,12);
  R(g,bone,-12,-90,24,22);
  R(g,bone2,-12,-70,24,3);
  R(g,'#7d7466',-12,-90,24,1);
  R(g,bone,-10,-80,20,10);
  R(g,dark,-10,-72,20,2);
  R(g,dark,-10,-85,8,6); R(g,dark,2,-85,8,6);
  R(g,bl,-10,-86,8,1); R(g,bl,2,-86,8,1);
  if(reach||sw){ R(g,am,-8,-83,3,3); R(g,am,5,-83,3,3); R(g,'#fff3c0',-7,-83,1,1); R(g,'#fff3c0',6,-83,1,1); }
  R(g,dark,-2,-77,4,2);
  if(reach){
    R(g,'#0a0806',-9,-74,18,6); R(g,'#3a0a0c',-8,-72,16,4);
    for(let i=0;i<6;i++) R(g,bone,-8+i*3,-74,1,2);
    for(let i=0;i<5;i++) R(g,bone2,-7+i*3,-68,1,2);
  } else {
    R(g,'#0a0806',-9,-74,18,1);
    for(let i=0;i<6;i++) R(g,bone,-9+i*3,-75,1,2);
  }
  R(g,fur3,-7,-70,1,7); R(g,fur3,-2,-70,1,8); R(g,fur3,3,-70,1,6);
  R(g,bone2,-16,-94,6,6); R(g,bone,-21,-99,7,5); R(g,bone2,-25,-103,5,5); R(g,boneHi,-25,-103,4,2);
  R(g,bone2,-17,-100,3,3); R(g,boneHi,-17,-100,2,1);
  R(g,bone,12,-100,7,8); R(g,boneHi,12,-100,7,2); R(g,bone2,12,-93,7,2);
  R(g,fur2,-19,-89,4,3); R(g,fur2,10,-89,4,3);
  R(g,bl,-4,-70,1,3); R(g,bl,-3,-67,1,2);
  outline(c,'#050407');
  return GOAT3D[kind]=c;
}
function goatKind(m){
  if(!m) return 'idle';
  if(m.state==='chase') return dist(m,L.p)<52?'reach':((Math.floor(clock*5)&1)?'walk1':'walk2');
  if(m.frozen) return 'idle';
  return (Math.floor(clock*2.6)&1)?'walk1':'walk2';
}
function batteryBB(){ if(BB.bat) return BB.bat; const [c,g]=mk(14,20); drawBattery(g,7,11); return BB.bat=c; }
function rockBB(){ if(BB.rock) return BB.rock; const [c,g]=mk(14,10); drawRock(g,7,6); return BB.rock=c; }
function exitBB(esc){
  const key='exit'+L.ci+esc; if(BB[key]) return BB[key];
  const [c,g]=mk(84,76); drawExit(g,42,52,L.ci,esc);
  return BB[key]=c;
}
function drawBillboards(horizon){
  const p=L.p, C=L.C, list=[];
  const push=(wx,wy,cv,worldH,lift,alpha)=>{
    const pr=projectPoint(wx,wy,0); if(!pr) return;
    const cw=cv.img?cv.img.width/cv.cols:cv.width, ch=cv.img?cv.img.height:cv.height;
    const hPx=Math.max(2,pr.unit*worldH), wPx=Math.max(1,hPx*cw/ch);
    list.push({x:pr.x,floor:pr.y,d:pr.d,cv,cw,ch,wPx,hPx,lift:(lift||0)*pr.unit,alpha:alpha===undefined?1:alpha});
  };
  for(const it of L.items) if(!it.got) push(it.x*T+8,it.y*T+8,itemSprite(C.icon),.5,.2+Math.sin(clock*2.2+it.x*1.3)*.04,1);
  for(const b of L.bats) if(!b.got) push(b.x*T+8,b.y*T+8,batteryBB(),.36,.12,1);
  for(const r of L.rocks) if(!r.got) push(r.x*T+8,r.y*T+8,rockBB(),.22,.05,1);
  if(!M3D.drawnVy){
    const vySprite=()=>(VY_IMG.complete&&VY_IMG.naturalWidth)?sheetFrame(VY_IMG,0,8):personFrame(VY_PAL,'u',(Math.floor(clock*3)&1)?1:0);
    if(L.sideCharacter&&!L.sideCharacter.gone) push(L.sideCharacter.x*T+8,L.sideCharacter.y*T+8,vySprite(),1.15,0,1);
    for(const v of L.vy) if(!v.gone) push(v.x,v.y,vySprite(),1.15,0,1);
    if(L.follower) push(L.follower.x,L.follower.y,vySprite(),1.15,0,1);
  }
  if(L.m&&L.grace<=0&&!M3D.drawnGoat){
    const kind=goatKind(L.m), img=kind==='reach'?GOAT_REACH_IMG:GOAT_IDLE_IMG;
    if(img.complete&&img.naturalWidth) push(L.m.x,L.m.y,sheetFrame(img,viewFrame(L.m.x,L.m.y,L.m.ang),8),2.07,0,1);
    else push(L.m.x,L.m.y,goatFrame(kind),2.07,0,1);
  }
  if(L.thrown){ const s=L.thrown; push(s.x0+(s.x1-s.x0)*s.t,s.y0+(s.y1-s.y0)*s.t,rockBB(),.16,Math.sin(clamp(s.t,0,1)*Math.PI)*.55,1); }
  push(L.map.exit.x*T+8,L.map.exit.y*T+8,exitBB(!!L.escape),1.3,0,1);
  list.sort((a,b)=>b.d-a.d);
  for(const s of list){
    const x0=s.x-s.wPx/2, x1=s.x+s.wPx/2;
    const topY=s.floor-s.hPx-s.lift;
    const fog=Math.min(.82,s.d/18);
    for(let sx=Math.max(0,Math.floor(x0)); sx<Math.min(VW,Math.ceil(x1)); sx++){
      if(s.d>=zbuf[sx]) continue;
      const u=(sx-x0)/(x1-x0);
      const srcX=clamp(Math.floor(u*s.cw),0,s.cw-1);
      const srcImg=s.cv.img||s.cv, srcOff=s.cv.img?s.cv.idx*s.cw:0;
      ctx.globalAlpha=s.alpha*(1-fog*.55);
      ctx.drawImage(srcImg,srcOff+srcX,0,1,s.ch,sx,topY,1,s.hPx);
    }
    ctx.globalAlpha=1;
  }
}
/* ---------- SÀN PHỐI CẢNH: floor casting cổ điển ---------- */
const GTEX={};
function groundTexture(fam,ci){
  const key=fam+ci; if(GTEX[key]) return GTEX[key];
  const atl=atlasCanvas(groundAtlasName(fam,ci),ci);
  if(atl) return GTEX[key]=atl.data;
  const [c,g]=mk(32,32), TH=THEME[ci]||THEME[0], r=rng(fam.length*911+ci*37+3);
  const rr=(a,b)=>a+(r()*(b-a+1)|0);
  if(fam==='water'){
    R(g,'#123a42',0,0,32,32);
    for(let y=0;y<32;y+=3) R(g,'#0b262e',0,y,32,1);
    for(let i=0;i<24;i++){ const y=rr(0,30), x=rr(0,24), w=rr(4,8); R(g,'#245e66',x,y,w,1); R(g,'#4a929a',x+1,y,w-2,1); }
    for(let i=0;i<26;i++) px(g,'#8fc0c4',rr(0,31),rr(0,31));
  } else if(fam==='plank'){
    R(g,'#3a2718',0,0,32,32);
    for(let y=0;y<32;y+=8){ R(g,'#5c4026',0,y,32,6); R(g,'#241708',0,y+6,32,2); for(let i=0;i<7;i++) px(g,'#7a5a34',rr(0,31),y+rr(0,4)); }
    for(let x=0;x<32;x+=16) R(g,'#241708',x,0,1,32);
    for(let i=0;i<16;i++) px(g,'#1a1008',rr(0,31),rr(0,31));
  } else if(fam==='dirt'){
    R(g,'#463424',0,0,32,32);
    for(let i=0;i<70;i++) px(g,r()<.5?'#5e4630':'#302417',rr(0,31),rr(0,31));
    for(let i=0;i<8;i++) R(g,'#241a10',rr(0,28),rr(0,31),rr(2,5),1);
    for(let i=0;i<10;i++) px(g,r()<.5?'#8a7350':'#6b5638',rr(0,31),rr(0,31));
  } else {
    R(g,'#1c3822',0,0,32,32);
    const BLADE=['#2a5f33','#3f7544','#5a8a4a','#6f9a4e'];
    for(let i=0;i<120;i++){ const x=rr(0,31), y=rr(0,31); px(g,BLADE[rr(0,3)],x,y); if(r()<.3) px(g,'#14351f',x+1,y); }
    for(let i=0;i<14;i++){ let x=rr(2,29), y=rr(2,29); for(let k=0;k<5;k++){ px(g,BLADE[rr(1,3)],x,y); x+=rr(-1,1); y-=1; } }
    for(let i=0;i<4;i++) R(g,'#5a4630',rr(0,26),rr(0,30),rr(2,4),1);
    for(let i=0;i<3;i++) R(g,'#7a5c33',rr(0,26),rr(0,30),rr(1,3),1);
  }
  return GTEX[key]=g.getImageData(0,0,32,32).data;
}
let floorImg=null, floorCanvas=null, floorCtx=null;
/* sương dày kiểu PS1: màn sương ở đường chân trời + vài lớp trôi ngang */
function drawFog(horizon){
  const band=ctx.createLinearGradient(0,horizon-VH*.34,0,horizon+VH*.5);
  band.addColorStop(0,'rgba(10,16,20,0)');
  band.addColorStop(.38,'rgba(14,22,26,.34)');
  band.addColorStop(.55,'rgba(12,19,23,.42)');
  band.addColorStop(1,'rgba(8,13,17,0)');
  ctx.fillStyle=band; ctx.fillRect(0,0,VW,VH);
  for(let i=0;i<4;i++){
    const y=Math.round(horizon-VH*.26+i*VH*.13+Math.sin(clock*.27+i*1.7)*3);
    const a=.028+i*.011+Math.sin(clock*.9+i)*.008;
    ctx.fillStyle=`rgba(150,172,180,${Math.max(0,a).toFixed(3)})`;
    ctx.fillRect(0,y,VW,5+i*3);
  }
  /* hạt sương lơ lửng gần camera */
  for(let i=0;i<26;i++){
    const x=(i*97+(clock*7|0)*(1+(i%3)))%VW, y=(i*41+(clock*11|0))%VH;
    ctx.fillStyle='rgba(190,205,210,.10)'; ctx.fillRect(x,y,1,1);
  }
}

function drawFloor(horizon){
  if(!floorCanvas){ floorCanvas=document.createElement('canvas'); floorCanvas.width=VW; floorCanvas.height=VH; floorCtx=floorCanvas.getContext('2d'); }
  if(!floorImg) floorImg=floorCtx.createImageData(VW,VH);
  const data=floorImg.data; data.fill(0);
  const p=L.p, ci=L.ci, planeLen=Math.tan(FPS_FOV/2);
  const dirX=Math.cos(p.ang), dirY=Math.sin(p.ang);
  const planeX=-dirY*planeLen, planeY=dirX*planeLen;
  const ox=p.x/T, oy=p.y/T, posZ=VH*.5;
  const TEX={g:groundTexture('grass',ci),d:groundTexture('dirt',ci),w:groundTexture('water',ci),p:groundTexture('plank',ci)};
  for(let y=Math.max(0,horizon);y<VH;y++){
    const rowDist=posZ/Math.max(1,y-horizon);
    const dx=rowDist*planeX*2/VW, dy=rowDist*planeY*2/VW;
    let wx=ox+rowDist*(dirX-planeX), wy=oy+rowDist*(dirY-planeY);
    const fog=Math.min(.9,rowDist/13), shade=(1-fog*.72)*(.42+.58*(VH-y)/Math.max(1,VH-horizon));
    const row=y*VW*4;
    for(let x=0;x<VW;x++){
      const tx=Math.floor(wx), ty=Math.floor(wy), ch=tileAt(tx,ty);
      const fam=tileFamily(ch);
      const td=fam==='water'?TEX.w:fam==='path'?TEX.d:fam==='bridge'||fam==='wood'?TEX.p:TEX.g;
      const u=((wx-tx)*32)&31, v=((wy-ty)*32)&31;
      const si=(v*32+u)*4;
      const i=row+x*4;
      data[i]=td[si]*shade; data[i+1]=td[si+1]*shade; data[i+2]=td[si+2]*shade; data[i+3]=255;
      wx+=dx; wy+=dy;
    }
  }
  floorCtx.putImageData(floorImg,0,0);
  ctx.drawImage(floorCanvas,0,Math.max(0,horizon),VW,VH-Math.max(0,horizon),0,Math.max(0,horizon),VW,VH-Math.max(0,horizon));
}
/* ---------- VIEWMODEL: tay cầm đèn pin ở góc màn hình ---------- */
function drawViewmodel(){
  const p=L.p;
  if(!p) return;
  const g=ctx;
  const on=!!(p.light&&p.battery>0);
  const move=p.moving&&!p.hidden;
  const bob=move?Math.round(Math.sin(clock*7.5)):Math.round(Math.sin(clock*1.7)*.4);
  const sway=move?Math.round(Math.sin(clock*3.7)*1.6):0;
  const bx=VW-80+sway, by=VH-42+bob;
  /* tay áo khoác */
  R(g,'#1b2733',bx+10,by+18,28,16);
  R(g,'#2f4a5c',bx+10,by+18,28,3);
  R(g,'#0f171f',bx+10,by+30,28,4);
  R(g,'#3a566b',bx+12,by+16,24,3);
  /* cổ tay + bàn tay */
  R(g,'#e6bb95',bx+2,by+8,13,13);
  R(g,'#bd8f6d',bx+2,by+19,13,2);
  R(g,'#b08a68',bx+6,by+4,11,6);
  R(g,'#e6bb95',bx+4,by+1,13,4);              // ngón cái quàng qua đèn
  R(g,'#bd8f6d',bx+4,by+4,13,1);
  /* thân đèn */
  R(g,'#0c0f12',bx-16,by-9,22,9);
  R(g,'#2a3138',bx-16,by-9,22,2);
  R(g,'#141a1f',bx-16,by-2,22,2);
  R(g,'#3d4752',bx-18,by-10,3,11);             // vành trước
  /* đầu đèn + thấu kính */
  R(g,'#454f59',bx-22,by-11,5,13);
  if(on){
    R(g,'#e8f0f6',bx-22,by-9,2,9);
    R(g,'#fff6c0',bx-22,by-7,2,5);
    const k=.10+.06*Math.sin(clock*5.3);
    g.globalAlpha=k; const hg=g.createRadialGradient(bx-21,by-5,1,bx-21,by-5,26);
    hg.addColorStop(0,'rgba(255,240,190,.9)'); hg.addColorStop(1,'rgba(255,220,160,0)');
    g.fillStyle=hg; g.fillRect(bx-47,by-31,52,52); g.globalAlpha=1;
  } else {
    R(g,'#1a1d21',bx-22,by-11,5,13);
    R(g,'#2a2f36',bx-22,by-9,2,9);
  }
  /* dây đeo + bóng tay */
  R(g,'#33291c',bx+4,by+22,10,4);
  g.globalAlpha=.16; R(g,'#000',bx-24,by+18,48,9); g.globalAlpha=1;
}
function drawWorld(){
  const p=L.p, C=L.C;
  const m=L.m;
  ctx.save();
  if(shake>0) ctx.translate(Math.round(rnd(-2.4,2.4)*Math.min(1,shake*2)),Math.round(rnd(-1.8,1.8)*Math.min(1,shake*2)));
  if(camFeel&&camFeel.ix) ctx.translate(Math.round(camFeel.x*1.4),Math.round(camFeel.y*1.4));
  const horizon=fpsHorizon();
  /* ---- trần: trời đêm + trăng + sao theo hướng thế giới ---- */
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const bearing=(wx,wy)=>wrap(Math.atan2(wy-p.y,wx-p.x)-p.ang);
  const projX=a=>VW/2+Math.tan(clamp(a,-1.2,1.2))/Math.tan(FPS_FOV/2)*(VW/2);
  const sky=ctx.createLinearGradient(0,-10,0,horizon);
  sky.addColorStop(0,'#020307'); sky.addColorStop(.62,'#080d12'); sky.addColorStop(1,'#182027');
  ctx.fillStyle=sky; ctx.fillRect(-10,-10,VW+20,horizon+10);
  const moon=bearing(3200,-2600);
  if(Math.abs(moon)<1.2){
    const mx=projX(moon), my=horizon*.42;
    const mg=ctx.createRadialGradient(mx,my,4,mx,my,VH*.2);
    mg.addColorStop(0,'rgba(214,222,204,.24)'); mg.addColorStop(1,'rgba(180,200,190,0)');
    ctx.fillStyle=mg; ctx.fillRect(mx-VH*.2,my-VH*.2,VH*.4,VH*.4);
    E(ctx,'#d8dcc8',mx,my,9,9); E(ctx,'#c3c8b4',mx-3,my-2,2.4,1.6);
  }
  const sr=rng(4242);
  for(let i=0;i<70;i++){
    const wx=(sr()-.5)*9000, wy=(sr()-.5)*9000, a=bearing(wx,wy);
    if(Math.abs(a)>1.15) continue;
    const x=projX(a), y=(sr()*horizon*.75)|0, tw=Math.sin(clock*1.7+i*2.3);
    if(tw<-.3) continue;
    ctx.fillStyle=`rgba(226,232,214,${(.12+.35*(tw*.5+.5)).toFixed(3)})`;
    ctx.fillRect(x|0,y|0,1,1);
  }
  /* ---- sàn: gradient + vạch sâu + hạt bụi ---- */
  const fl=ctx.createLinearGradient(0,horizon,0,VH+10);
  fl.addColorStop(0,'#0b0d0e'); fl.addColorStop(1,'#030405');
  ctx.fillStyle=fl; ctx.fillRect(-10,horizon,VW+20,VH-horizon+10);
  for(let i=1;i<=9;i++){
    const y=horizon+Math.pow(i/9,2.1)*(VH-horizon);
    ctx.fillStyle=`rgba(120,132,130,${(.05*(1-i/11)).toFixed(3)})`;
    ctx.fillRect(-10,Math.round(y),VW+20,1);
  }
  for(let i=0;i<40;i++){ const y=horizon+((i*53)%(VH-horizon)); ctx.fillStyle='rgba(0,0,0,.18)'; ctx.fillRect((i*67+((clock*18)|0))%VW,y,1,1); }
  drawFloor(horizon);
  /* ---- raycast tường ---- */
  const planeLen=Math.tan(FPS_FOV/2), dirX=Math.cos(p.ang), dirY=Math.sin(p.ang);
  const planeX=-dirY*planeLen, planeY=dirX*planeLen;
  const ox=p.x/T, oy=p.y/T;
  for(let sx=0;sx<VW;sx++){
    const camX=2*sx/VW-1;
    const rx=dirX+planeX*camX, ry=dirY+planeY*camX;
    let mapX=Math.floor(ox), mapY=Math.floor(oy);
    const ddx=Math.abs(1/(rx||1e-6)), ddy=Math.abs(1/(ry||1e-6));
    let stepX, stepY, sdx, sdy;
    if(rx<0){ stepX=-1; sdx=(ox-mapX)*ddx; } else { stepX=1; sdx=(mapX+1-ox)*ddx; }
    if(ry<0){ stepY=-1; sdy=(oy-mapY)*ddy; } else { stepY=1; sdy=(mapY+1-oy)*ddy; }
    let side=0, ch='#', guard=0;
    while(guard++<90){
      if(sdx<sdy){ sdx+=ddx; mapX+=stepX; side=0; } else { sdy+=ddy; mapY+=stepY; side=1; }
      ch=tileAt(mapX,mapY);
      if(SOLID.has(ch)) break;
    }
    const hit=side===0?(mapX-ox+(1-stepX)/2)/(rx||1e-6):(mapY-oy+(1-stepY)/2)/(ry||1e-6);
    const perp=clamp(hit,.09,60);
    zbuf[sx]=perp;
    const lineH=VH/perp, top=horizon-lineH/2;
    let wallX=side===0?oy+perp*ry:ox+perp*rx;
    wallX-=Math.floor(wallX);
    const texX=clamp(Math.floor(wallX*32),0,31);
    ctx.drawImage(wallTexture(ch,L.ci),texX,0,1,32,sx,top,1,lineH);
    const fogA=Math.min(.92,perp/13)+(side?.08:0);
    ctx.fillStyle=`rgba(9,15,19,${fogA.toFixed(3)})`; ctx.fillRect(sx,top,1,lineH);
  }
  drawFog(horizon);
  drawModels3d();
  drawBillboards(horizon);
  drawWeather(p.x,p.y);
  if(!drawViewmodel3d()) drawViewmodel();
  /* ---- bóng tối kiểu ống kính đèn pin ---- */
  const lit=!!(p.light&&!p.hidden&&p.battery>0);
  const iris=(camFeel&&camFeel.iris)||1;
  if(typeof p.beamYaw!=='number') p.beamYaw=p.ang;
  p.beamYaw+=angDiff(p.ang,p.beamYaw)*.22;
  const beamShift=clamp((p.beamYaw-p.ang)/(FPS_FOV/2),-1,1)*VW*.34;
  const darkA=clamp((C.cave?.90:.87)*iris,.76,.94);
  dk.globalCompositeOperation='source-over';
  dk.clearRect(0,0,VW,VH);
  dk.fillStyle=`rgba(2,3,9,${darkA.toFixed(3)})`; dk.fillRect(0,0,VW,VH);
  dk.globalCompositeOperation='destination-out';
  const amb=dk.createRadialGradient(VW/2,horizon+VH*.1,10,VW/2,horizon+VH*.1,VH*1.15);
  amb.addColorStop(0,'rgba(0,0,0,.42)'); amb.addColorStop(.55,'rgba(0,0,0,.18)'); amb.addColorStop(1,'rgba(0,0,0,0)');
  dk.fillStyle=amb; dk.fillRect(0,0,VW,VH);
  if(lit){
    const flick=(p.battery<25&&Math.random()<.22)?.35:1;
    const cx2=VW/2+beamShift+Math.sin(clock*2.6)*1.2, cy2=horizon+VH*.22;
    const len=VH*(.74+(p.hidden?.1:0));
    const cone=dk.createRadialGradient(cx2,cy2,4,cx2,cy2,len);
    cone.addColorStop(0,`rgba(0,0,0,${(.9*flick).toFixed(3)})`);
    cone.addColorStop(.4,`rgba(0,0,0,${(.8*flick).toFixed(3)})`);
    cone.addColorStop(1,'rgba(0,0,0,0)');
    dk.fillStyle=cone;
    dk.beginPath(); dk.ellipse(cx2,cy2,len*.5,len*.82,0,0,6.29); dk.fill();
  }
  dk.globalCompositeOperation='source-over';
  ctx.drawImage(darkC,0,0);
  /* ánh ấm trong chùm đèn */
  if(lit){
    ctx.globalCompositeOperation='lighter';
    const wg=ctx.createRadialGradient(VW/2+beamShift,horizon+VH*.16,4,VW/2+beamShift,horizon+VH*.16,VH*.62);
    wg.addColorStop(0,'rgba(255,232,186,.055)'); wg.addColorStop(.55,'rgba(255,212,152,.022)'); wg.addColorStop(1,'rgba(255,200,140,0)');
    ctx.fillStyle=wg; ctx.fillRect(0,0,VW,VH);
    ctx.globalCompositeOperation='source-over';
  }
  /* ---- những thứ phát sáng trong tối ---- */
  if(m&&L.grace<=0&&dist(m,p)<150){
    const litGoat=beamOnGoat();
    if(litGoat||m.state==='chase'||dist(m,p)<60){
      const pr=projectPoint(m.x,m.y,1.55);
      if(pr){
        const chase=m.state==='chase';
        const a=clamp(1.4-dist(m,p)/150,0,1)*(litGoat?1:.7)*(.7+.3*Math.sin(clock*7));
        const rr=Math.max(1.2,pr.unit*.022), gap=Math.max(2,pr.unit*.03);
        ctx.globalAlpha=a;
        ctx.fillStyle=chase?'#ff3b2c':'#ffcf4a';
        ctx.fillRect(pr.x-gap-rr/2,pr.y-rr/2,rr,rr);
        ctx.fillRect(pr.x+gap-rr/2,pr.y-rr/2,rr,rr);
        const gg=ctx.createRadialGradient(pr.x,pr.y,0,pr.x,pr.y,Math.max(6,pr.unit*.16));
        gg.addColorStop(0,chase?'rgba(255,60,40,.22)':'rgba(255,190,70,.22)');
        gg.addColorStop(1,'rgba(255,190,70,0)');
        ctx.fillStyle=gg; ctx.fillRect(pr.x-42,pr.y-42,84,84);
        ctx.globalAlpha=1;
      }
    }
  }
  if(L.decoyEyes){
    const q=L.decoyEyes, pr=projectPoint(q.x,q.y,.55);
    if(pr){
      const a=clamp(q.t,0,.75), rr=Math.max(1.2,pr.unit*.02), gap=Math.max(2,pr.unit*.03);
      ctx.globalAlpha=a; ctx.fillStyle='#ffd23f';
      ctx.fillRect(pr.x-gap-rr/2,pr.y-rr/2,rr,rr); ctx.fillRect(pr.x+gap-rr/2,pr.y-rr/2,rr,rr);
      ctx.globalAlpha=1;
    }
  }
  const ex=projectPoint(L.map.exit.x*T+8,L.map.exit.y*T+8,.7);
  if(ex){
    const pulse=.28+.18*Math.sin(clock*3);
    ctx.globalAlpha=L.escape?pulse:.10;
    const gg=ctx.createRadialGradient(ex.x,ex.y,0,ex.x,ex.y,Math.max(8,ex.unit*.3));
    gg.addColorStop(0,'rgba(120,255,190,.55)'); gg.addColorStop(1,'rgba(120,255,190,0)');
    ctx.fillStyle=gg; ctx.fillRect(ex.x-40,ex.y-40,80,80);
    ctx.globalAlpha=1;
  }
  /* la bàn: vạch màu ở đáy khung */
  const mark=(wx,wy,col)=>{
    const a=bearing(wx,wy); if(Math.abs(a)>FPS_FOV*.5) return;
    const x=projX(a);
    ctx.fillStyle=col; ctx.fillRect(x-1,VH-13,2,3);
  };
  mark(L.map.exit.x*T+8,L.map.exit.y*T+8,L.escape?'#8ff0c0':'#6a7a70');
  const nearestItem=L.items.filter(i=>!i.got).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if(nearestItem) mark(nearestItem.x*T+8,nearestItem.y*T+8,'#ffd166');
  if(m&&m.state==='chase') mark(m.x,m.y,'#ff5a4a');
  /* ---- viền đỏ khi bị đuổi + trạng thái trốn ---- */
  if(m&&L.grace<=0){
    const dangerV=m.state==='chase'?.5+.15*Math.sin(clock*12):clamp(1-dist(m,p)/130,0,1)*.3;
    const vg=ctx.createRadialGradient(VW/2,VH/2,VH*.3,VW/2,VH/2,VW*.62);
    vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(${dangerV>.02?150:0},0,0,${(.35+dangerV).toFixed(3)})`);
    ctx.fillStyle=vg; ctx.fillRect(0,0,VW,VH);
  }
  if(p.hidden){
    ctx.fillStyle='rgba(0,0,0,.9)';
    if(p.hidden.c==='c'){ for(let y=0;y<VH;y+=20) ctx.fillRect(0,y,VW,4); }
    else { for(let i=0;i<26;i++){ const side=i%2, x=side?VW-(i*13)%50:(i*13)%50; E(ctx,'rgba(6,20,10,.92)',x,(i*47)%VH,26,15); } }
  }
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
function paintTitle(W,H){
  const g=ctx;
  /* trời đêm nhiều lớp */
  const sky=g.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#03040a'); sky.addColorStop(.55,'#0a1018'); sky.addColorStop(.8,'#122028'); sky.addColorStop(1,'#1a2a2e');
  g.fillStyle=sky; g.fillRect(0,0,W,H);
  /* sao lấp lánh */
  const r=rng(9101);
  for(let i=0;i<90;i++){
    const x=r()*W, y=r()*H*.55, t=Math.sin(clock*1.5+i*2.1);
    if(t<-.2) continue;
    g.fillStyle=`rgba(226,232,214,${(.18+.4*(t*.5+.5)).toFixed(3)})`;
    g.fillRect(x|0,y|0,1,1);
  }
  /* trăng + quầng sáng + vết lõm */
  const mx=W*.72, my=H*.24;
  const halo=g.createRadialGradient(mx,my,4,mx,my,W*.16);
  halo.addColorStop(0,'rgba(214,222,204,.30)'); halo.addColorStop(.45,'rgba(170,190,180,.08)'); halo.addColorStop(1,'rgba(150,180,170,0)');
  g.fillStyle=halo; g.fillRect(mx-W*.16,my-W*.16,W*.32,W*.32);
  E(g,'#d8dcc8',mx,my,11,11);
  E(g,'#c3c8b4',mx-3,my-2,3,2); E(g,'#b4baa6',mx+3,my+3,2,1.5); E(g,'#e6e8d6',mx+2,my-4,2,1.4);
  /* mây rách cắt ngang trăng */
  for(let i=0;i<3;i++){
    const y=my-4+i*5, cg=g.createLinearGradient(mx-W*.13,0,mx+W*.13,0);
    cg.addColorStop(0,'rgba(6,9,12,0)'); cg.addColorStop(.5,`rgba(6,9,12,${.8-i*.2})`); cg.addColorStop(1,'rgba(6,9,12,0)');
    g.fillStyle=cg; g.fillRect(mx-W*.14,y,W*.28,4);
  }
  /* ba lớp rừng thông + sương giữa các lớp */
  for(let layer=0;layer<3;layer++){
    const cols=['#0a1418','#060d10','#030708'], base=H*.62+layer*H*.13;
    for(let i=0;i<24;i++){
      const x=((i*41+layer*23)%(W+60))-30, hh=H*(.18+.11*((i*29+layer*13)%7)/6)+layer*H*.05;
      pine(g,x,base,hh,cols[layer],layer===0?'#16262b':null);
    }
    if(layer===0){
      mist(g,W,base-H*.09,H*.16,.10,3);
      for(let i=0;i<3;i++) mist(g,W,base-H*.05+i*H*.05,H*.10,.06,9+i);
    }
  }
  /* mặt đất + sương mù sát đất */
  const by=H*.815;
  g.fillStyle='#05080a'; g.fillRect(0,by+9,W,H-by-9);
  for(let y=by+9;y<H;y++){ g.fillStyle=`rgba(0,0,0,${((y-by)/(H-by)*.5).toFixed(3)})`; g.fillRect(0,y,W,1); }
  for(let i=0;i<26;i++){ g.fillStyle='rgba(130,150,158,.10)'; g.fillRect((i*67+clock*9)%W|0,by+12+((i*23)%(H-by)),6+(i%3)*4,1); }
  /* cầu gỗ vắt qua sông + chiếc xe chết máy */
  const bx=W*.18;
  for(let k=0;k<6;k++){ const y=by-4+k*13; g.fillStyle='#2a1e14'; g.fillRect(bx,y,46,3); g.fillStyle='#4a3522'; g.fillRect(bx,y,46,1); }
  g.fillStyle='#1a1611'; g.fillRect(bx-3,by-6,3,26); g.fillRect(bx+46,by-6,3,26);
  g.strokeStyle='#33281d'; g.lineWidth=2; g.beginPath(); g.moveTo(bx-4,by-2); g.lineTo(bx+50,by-2); g.moveTo(bx-4,by+8); g.lineTo(bx+50,by+8); g.stroke();
  const cx2=bx+22, cy2=by-10;
  g.fillStyle='#0b0d10'; g.fillRect(cx2-9,cy2-5,18,7);
  g.fillStyle='#141a1f'; g.fillRect(cx2-6,cy2-10,12,6);
  g.fillStyle='#2a3640'; g.fillRect(cx2-5,cy2-9,4,1);
  g.fillStyle='#0a0b0d'; g.fillRect(cx2-10,cy2+1,3,3); g.fillRect(cx2+7,cy2+1,3,3);
  const lampOn=Math.sin(clock*.9)>.2;
  g.fillStyle=lampOn?'#ff6a2e':'#7a1b12'; g.fillRect(cx2+9,cy2-4,3,2);
  g.fillStyle=lampOn?'#ffd9b0':'#3a1410'; g.fillRect(cx2+11,cy2-4,1,2);
  /* Goatman trong rừng: cứ ~13 giây hiện 3,5 giây */
  const k=clock%13;
  if(k<3.5){
    const a=Math.min(1,Math.sin(k/3.5*Math.PI)*1.6), x=W*.44, y=H*.66;
    g.globalAlpha=a;
    g.fillStyle='#020305'; g.fillRect(x,y-26,7,30); g.fillRect(x+2,y-34,4,9);
    g.fillRect(x-1,y-37,3,6); g.fillRect(x+5,y-37,3,6);
    g.fillRect(x+3,y-30,2,2);
    g.globalAlpha=a*.9; R(g,'#ffcf4a',x+3,y-30,1,1); R(g,'#ffcf4a',x+6,y-30,1,1);
    const eyeA=.45+.45*Math.sin(clock*7);
    g.globalAlpha=a*eyeA; g.fillStyle='rgba(255,196,60,.5)'; g.fillRect(x+2,y-31,6,4);
    g.globalAlpha=1;
  }
  /* đom đóm */
  for(let i=0;i<16;i++){
    const x=(Math.sin(clock*.4+i*2.1)*.5+.5)*W, y=H*.55+(Math.cos(clock*.3+i*1.7)*.5+.5)*H*.35;
    const a=Math.max(0,Math.sin(clock*1.6+i*2.3))*.55;
    if(a<=0) continue;
    const gg=g.createRadialGradient(x,y,0,x,y,4);
    gg.addColorStop(0,`rgba(214,236,150,${a.toFixed(3)})`); gg.addColorStop(1,'rgba(214,236,150,0)');
    g.fillStyle=gg; g.fillRect(x-4,y-4,8,8);
  }
  scenePost(g,W,H,7,0);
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
