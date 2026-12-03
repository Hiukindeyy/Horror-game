/* ====== ART: tile, nhân vật, vật phẩm, lối thoát, cảnh truyện ======
   Phong cách analog horror: bảng màu hẹp, dither, viền tối tự động, chi tiết nhỏ bị hỏng/ẩm mốc.
   Lưu ý: màn chơi bị lọc quantize() trong fx.js, nên chi tiết phải dựa vào ĐỘ SÁNG, không dựa vào màu.
   Tránh dùng màu đỏ/vàng/xanh lá bão hòa cho thứ không phải tín hiệu (xem quantize). */
const px=(g,c,x,y)=>{ g.fillStyle=c; g.fillRect(x|0,y|0,1,1); };
const dth=(g,c,x,y,w,h,ph=0)=>{ g.fillStyle=c; for(let j=0;j<h;j++)for(let i=0;i<w;i++) if(((i+j+ph)&1)===0) g.fillRect(x+i,y+j,1,1); };
const mk=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; return [c,g]; };
function outline(c,col='#07060a'){
  const g=c.getContext('2d'), w=c.width, h=c.height, img=g.getImageData(0,0,w,h), d=img.data, o=new Uint8ClampedArray(d);
  const cr=parseInt(col.slice(1,3),16), cg=parseInt(col.slice(3,5),16), cb=parseInt(col.slice(5,7),16);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4; if(d[i+3]) continue;
    let near=false;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const xx=x+a, yy=y+b; if(xx>=0&&yy>=0&&xx<w&&yy<h&&d[(yy*w+xx)*4+3]>0){ near=true; break; } }
    if(near){ o[i]=cr; o[i+1]=cg; o[i+2]=cb; o[i+3]=255; }
  }
  img.data.set(o); g.putImageData(img,0,0); return c;
}
function glow(g,x,y,r,rgb,a){ const q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`rgba(${rgb},${a})`); q.addColorStop(1,`rgba(${rgb},0)`); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }

/* ---------- TILE ---------- */
const THEME=[
  {g:['#243d3a','#31524c','#17302c'],lf:['#0c1a1c','#16302f','#2a5551'],d:['#4b4338','#5d5446','#352e26']},
  {g:['#24402c','#325a3c','#17301f'],lf:['#0b1a11','#14301c','#2d5a36'],d:['#4d4234','#605241','#362d22']},
  {g:['#3d4430','#51593d','#2a3022'],lf:['#14180e','#242c18','#434d2b'],d:['#54483a','#685a48','#3a3128']},
  {g:['#4a5040','#5e6650','#363c2e'],lf:['#1c2018','#2c3326','#4d5744'],d:['#52483c','#665a4a','#3a3228']},
  {g:['#3a3342','#4b4256','#292330'],lf:['#17131c','#2b2433','#4d4260'],d:['#4a4250','#5c5364','#342e3a']}
];
const tcache={};
function tileImg(ch,v,theme){
  const key=ch+v+theme; if(tcache[key]) return tcache[key];
  const [c,g]=mk(16,16), r=rng(v*911+ch.charCodeAt(0)*7+theme*131+3), TH=THEME[theme], cave=theme===4;
  const rr=(a,b)=>a+(r()*(b-a+1)|0);
  const ground=()=>{
    R(g,TH.g[0],0,0,16,16);
    for(let i=0;i<5;i++) dth(g,TH.g[2],rr(0,11),rr(0,12),rr(3,5),rr(2,3),i);
    for(let i=0;i<4;i++) dth(g,TH.g[1],rr(0,11),rr(0,12),rr(2,4),rr(1,2),i+1);
    if(cave){
      for(let i=0;i<3;i++){ let x=rr(1,13), y=rr(1,12); g.fillStyle=TH.g[2]; for(let k=0;k<6;k++){ g.fillRect(x,y,1,1); x+=rr(-1,1); y+=rr(0,1); } }
      for(let i=0;i<3;i++){ const x=rr(1,13), y=rr(1,13); R(g,'#8d8574',x,y,2,1); px(g,'#4a4250',x+1,y+1); }
      if(v===2){ R(g,'#cfc6b0',3,9,5,1); R(g,'#9d9582',3,10,3,1); px(g,'#cfc6b0',8,8); }   // mảnh xương
    } else {
      for(let i=0;i<10;i++){ const x=rr(0,15), y=rr(3,15), h=rr(2,3); R(g,i%3?TH.g[1]:'#4a6a44',x,y-h,1,h); px(g,TH.g[2],x,y); }
      for(let i=0;i<3;i++) R(g,'#5a4630',rr(0,14),rr(0,14),2,1);                              // lá khô
      if(v===1){ R(g,'#2a2d30',10,10,3,2); R(g,'#6b6f72',10,10,2,1); }                          // viên sỏi
    }
  };
  const dirt=()=>{
    R(g,TH.d[0],0,0,16,16);
    for(let i=0;i<10;i++) R(g,TH.d[i%2+1],rr(0,14),rr(0,14),rr(1,3),1);
    for(let i=0;i<3;i++) dth(g,TH.d[2],rr(0,11),rr(0,12),rr(3,5),2,i);
    const y0=4+v*2; for(let x=0;x<16;x++){ px(g,TH.d[2],x,y0+((x>>2)&1)); px(g,TH.d[2],x,y0+8+((x>>3)&1)); }  // vệt bánh xe
    for(let i=0;i<4;i++){ const x=rr(0,15), y=rr(0,15); px(g,TH.g[1],x,y); px(g,TH.g[0],x,y+1); }
    if(v===1){ R(g,'#1f2428',4,6,7,4); R(g,'#2c3338',5,6,5,3); R(g,'#58606a',6,7,2,1); }       // vũng bùn
    if(v===3){ R(g,'#2a2118',5,5,2,3); R(g,'#2a2118',8,8,2,3); }                               // dấu chân
  };
  const tree=()=>{
    if(cave){
      R(g,'#15111a',0,0,16,16);
      const shards=[[0,0,9,0,6,7,0,5,'#2b2433'],[7,2,16,0,16,8,10,10,'#241e2b'],[0,8,6,6,9,16,0,16,'#2f2738'],[9,9,16,7,16,16,8,16,'#221c29']];
      for(const [a,b,c2,d,e,f,g2,h,col] of shards){ g.fillStyle=col; g.beginPath(); g.moveTo(a,b); g.lineTo(c2,d); g.lineTo(e,f); g.lineTo(g2,h); g.fill(); }
      for(let i=0;i<5;i++) R(g,'#4a4060',rr(0,13),rr(0,13),rr(2,4),1);
      for(let i=0;i<4;i++){ let x=rr(1,14), y=rr(0,6); g.fillStyle='#0a0810'; for(let k=0;k<7;k++){ g.fillRect(x,y,1,1); x+=rr(-1,1); y++; } }
      dth(g,'#0a0810',0,10,16,6,v);
      if(v===1) R(g,'#6a1218',rr(2,12),rr(2,8),1,rr(3,6));
      return;
    }
    R(g,TH.lf[0],0,0,16,16);
    for(let i=0;i<46;i++){                                                                         // cụm lá lởm chởm
      const x=rr(0,15), y=rr(0,15), lit=(x+y<17)&&r()<.7, col=lit?TH.lf[2]:TH.lf[1];
      px(g,col,x,y); px(g,col,x+1,y); if(r()<.6) px(g,col,x,y+1); if(r()<.35) px(g,col,x-1,y);
      if(r()<.5) px(g,TH.lf[0],x+1,y+1);
    }
    for(let i=0;i<5;i++) dth(g,TH.lf[0],rr(0,11),rr(2,13),rr(3,5),rr(2,3),i);
    for(let i=0;i<8;i++){ const x=rr(1,14), y=rr(1,12); R(g,TH.lf[2],x,y,1,1); R(g,TH.lf[2],x+1,y-1,1,1); }
    if(v%2===0){ R(g,'#150f0b',7,11,3,5); R(g,'#3a2a1e',7,11,1,5); R(g,'#4a3626',9,12,1,2); }
    if(v===3){ R(g,'#8c8f86',9,3,1,2); R(g,'#c9c6b4',9,3,1,1); }                                // vỏ cây bạch dương bong
  };
  const water=()=>{
    R(g,'#16304a',0,0,16,16);
    for(let y=0;y<16;y+=2) dth(g,'#102842',0,y,16,1,(y>>1)+v);
    for(let i=0;i<4;i++){ const x=rr(0,10), y=rr(1,14), w=rr(3,6); R(g,'#2f5a82',x,y,w,1); R(g,'#4e82aa',x+1,y,w-2,1); }
    px(g,'#b9d4e4',rr(2,12),rr(2,12)); px(g,'#8fb4cc',rr(2,12),rr(2,12));
    if(v===2){ R(g,'#0a1a2a',0,0,16,3); R(g,'#2a3a2a',rr(2,12),rr(0,2),1,3); }
  };
  const bridge=()=>{
    R(g,'#0c1c2c',0,0,16,16);
    for(let k=0;k<4;k++){
      const y=k*4, wob=(v+k)%3-1;
      if(v===2&&k===2){ R(g,'#16304a',0,y,16,3); px(g,'#4e82aa',5,y+1); continue; }
      R(g,'#6b4f34',0,y,16,3); R(g,'#8a6a46',0,y,16,1); R(g,'#3f2d1d',0,y+2,16,1);
      for(let i=0;i<4;i++) px(g,'#4a3523',rr(0,15),y+1);
      px(g,'#a08a6a',1,y+1); px(g,'#a08a6a',14,y+1);                                              // đinh
      if(k===1) R(g,'#2a1c10',6+wob,y,1,3);                                                       // vết nứt
    }
    if(v===0) R(g,'#16283c',4,6,5,1);
  };
  const wall=()=>{
    R(g,'#2a1d13',0,0,16,16);
    for(let k=0;k<3;k++){ const y=k*5+((k&1)?0:0);
      R(g,'#5b3f28',0,y,16,4); R(g,'#7a5638',0,y,16,1); R(g,'#3a2a1b',0,y+3,16,1);
      for(let i=0;i<5;i++) px(g,'#46321f',rr(0,15),y+rr(1,2));
      if(k===1) R(g,'#46321f',rr(2,10),y+1,3,1);
    }
    R(g,'#1c140d',0,15,16,1);
    if(v===1){ dth(g,'#3d5a38',0,0,5,3,0); }
    if(v===2){ R(g,'#16100a',rr(3,11),1,1,12); }
    px(g,'#9a8a6e',2,2); px(g,'#9a8a6e',13,7);
  };
  const floor=()=>{
    R(g,'#3a2d21',0,0,16,16);
    for(let x=0;x<16;x+=4){ R(g,x%8?'#4c3b2b':'#44342a',x,0,3,16); R(g,'#1d150e',x+3,0,1,16); }
    for(let i=0;i<6;i++) px(g,'#2a2018',rr(0,15),rr(0,15));
    for(let i=0;i<3;i++) R(g,'#5d4a36',rr(0,13),rr(0,15),rr(1,2),1);
    if(v===1){ E(g,'#4a0d12',9,9,4,3); E(g,'#6a141a',8,8,2,2); R(g,'#4a0d12',3,10,6,1); R(g,'#4a0d12',1,11,3,1); }  // vũng máu + vệt kéo
    if(v===3){ R(g,'#1d150e',2,3,5,1); R(g,'#1d150e',3,5,4,1); R(g,'#1d150e',2,7,6,1); }                       // vết cào
  };
  const bush=()=>{
    ground();
    R(g,'#0b1a11',2,8,12,7);
    for(let i=0;i<48;i++){ const x=rr(1,14), y=rr(4,14), lit=y<9&&r()<.6; px(g,lit?'#3c6a42':(r()<.5?'#1d3f27':'#14301c'),x,y); if(r()<.5) px(g,lit?'#5f9a58':'#285030',x+1,y); if(r()<.4) px(g,'#0b1a11',x,y+1); }
    for(let i=0;i<3;i++){ let x=rr(3,12), y=rr(8,13); for(let k=0;k<5;k++){ px(g,'#7a6a50',x,y); x+=r()<.5?1:-1; y-=1; } }
    dth(g,'#0b1a11',1,11,14,4,v);
    R(g,'#4a3626',6,14,1,2); R(g,'#4a3626',10,14,1,2);
  };
  const log=()=>{
    ground();
    R(g,'#1d130b',1,4,14,11); R(g,'#5b3d26',1,5,13,9); R(g,'#7a5434',1,5,13,2); R(g,'#2f1f13',1,12,13,2);
    for(let x=2;x<12;x+=3) R(g,'#43301e',x,7,1,5);
    R(g,'#4a6a3a',3,4,4,1); R(g,'#4a6a3a',8,4,2,1);
    E(g,'#8e6a44',13,9.5,3,5); E(g,'#6b4a2e',13,9.5,2,4); E(g,'#0a0604',13,9.5,1.6,3);
    R(g,'#9a9a8a',11,8,2,1); px(g,'#9a9a8a',12,10);
  };
  const wardrobe=()=>{
    R(g,'#3a2d21',0,0,16,16);
    R(g,'#0a0604',0,0,16,16); R(g,'#6a4a2e',1,1,14,14); R(g,'#8a6440',1,1,14,1); R(g,'#2a1a0e',1,14,14,1);
    R(g,'#2a1a0e',7,1,2,14);
    R(g,'#4e361f',2,3,5,10); R(g,'#4e361f',9,3,5,10); R(g,'#7a5836',2,3,5,1); R(g,'#7a5836',9,3,5,1);
    R(g,'#a8905a',6,8,1,2); R(g,'#a8905a',9,8,1,2);
    R(g,'#0a0604',7,4,2,3);                                                                      // khe hở, như có ai nhìn ra
    R(g,'#2a1a0e',3,5,1,5); R(g,'#2a1a0e',4,6,1,4); R(g,'#2a1a0e',11,4,1,6);                    // vết cào
    dth(g,'#0a0604',0,13,16,3,v);
  };
  const twig=()=>{
    dirt();
    for(let i=0;i<4;i++){
      let x=rr(2,12), y=rr(2,12); const dx=r()<.5?1:-1;
      for(let k=0;k<rr(5,8);k++){ px(g,k%3?'#b8a47c':'#8a7a58',x,y); x+=dx; if(k%2) y+=rr(-1,1); }
    }
  };
  ({'.':ground,':':dirt,'#':tree,'~':water,'=':bridge,'W':wall,'_':floor,'b':bush,'l':log,'c':wardrobe,'t':twig}[ch]||ground)();
  return tcache[key]=c;
}

/* ---------- NGƯỜI ---------- */
const PALS={
  me:{key:'me',j:'#2f5870',js:'#1e3b4d',jl:'#4a7a94',sh:'#d9d0b6',p:'#3b414d',ps:'#262a33',b:'#14110e',bl:'#3a342c',h:'#6a4a2e',hl:'#8f6a45',pack:'#5d4a2c',packs:'#3e301c',torch:true},
  vy:{key:'vy',j:'#a8344a',js:'#6f2133',jl:'#d0586c',sh:'#e8dcc8',p:'#2a2e3d',ps:'#1a1c28',b:'#17141a',bl:'#3a3340',h:'#241a22',hl:'#40303c',long:true}
};
const VY_PAL=PALS.vy;
const PEOPLE={};
function personFrame(pal,dir,f){
  const key=pal.key+dir+f; if(PEOPLE[key]) return PEOPLE[key];
  const [c,g]=mk(30,48); g.translate(15,44);
  const SK='#e6bb95', SS='#bd8f6d', SKS='#8a6650', EY='#141019', LIP='#a5615c';
  const st=f===1?1:f===2?-1:0;                       // chân: 1 trước, -1 sau
  const back=dir==='u', side=dir==='s';
  /* bóng mờ dưới chân */
  g.globalAlpha=.3; E(g,'#000',0,2,7,2.2); g.globalAlpha=1;
  /* ---- CHÂN ---- */
  const leg=(x,sw,l,front)=>{
    R(g,pal.ps,x-1,-13-l,4,10);                       // đùi (tối)
    R(g,pal.p,x,-12-l,2,9);                            // đùi (sáng)
    if(front&&side) R(g,pal.jl,x,-12-l,1,3);
    R(g,pal.p,x,-4-l,3,3);                              // ống chân
    R(g,pal.ps,x+2,-4-l,1,3);
    R(g,'#2a211a',x,-2-l,3,1);                            // gấu quần
    R(g,pal.b,x-1+sw,-3-l,4,3);                           // giày
    R(g,pal.bl,x-1+sw,-3-l,4,1);                          // ánh sáng trên giày
    R(g,'#0a0807',x-1+sw,-1-l,4,1);                        // đế
  };
  if(side){ leg(-3,st>0?1:0,st>0?1:0,false); leg(1,st<0?1:0,st<0?1:0,true); }
  else { leg(-4,st>0?1:0,st>0?1:0,false); leg(0,st<0?1:0,st<0?1:0,true); }
  /* ---- BA LÔ: chỉ thấy khi nhìn từ sau / ngang ---- */
  if(pal.pack&&(back||side)){
    const bx=side?-7:-3;
    R(g,'#1d150c',bx-1,-22,7,10);                            // viền tối
    R(g,pal.packs,bx,-21,5,8);
    R(g,pal.pack,bx+1,-20,3,6);
    R(g,pal.packs,bx+1,-22,3,2); R(g,pal.pack,bx+1,-22,3,1);      // cuộn trên
    R(g,pal.packs,bx+1,-18,3,1); R(g,pal.packs,bx+1,-15,3,1);
    R(g,'#9a7a44',bx+2,-17,2,1);                                // khóa
  }
  /* ---- THÂN: áo khoác ---- */
  R(g,pal.js,-5,-25,10,13);
  R(g,pal.j,-5,-25,8,13);
  R(g,pal.jl,-5,-25,2,11);                                // viền sáng bên trái
  R(g,pal.js,4,-24,1,11);                                  // viền tối bên phải
  R(g,'#090a0d',0,-22,1,8);                                 // khóa kéo
  R(g,pal.sh,-3,-26,6,2);                                    // cổ áo
  R(g,pal.sh,-4,-25,2,1); R(g,pal.sh,2,-25,2,1);
  R(g,pal.b,-5,-14,10,2);                                    // thắt lưng
  R(g,'#b49a5e',0,-14,2,2);                                   // khóa lưng
  R(g,pal.js,-4,-13,8,1);                                     // gấu áo
  if(!side&&pal.pack&&!back){ R(g,pal.packs,-3,-25,1,8); R(g,pal.packs,2,-25,1,8); }   // quai ba lô phía trước
  /* ---- TAY ---- */
  const arm=(x,sw,front)=>{
    R(g,front?pal.j:pal.js,x,-24,2,8);
    R(g,pal.js,x+1,-24,1,8);
    R(g,pal.js,x,-17,2,2);                                   // cổ tay
    R(g,SK,x-1+sw,-16,3,2);                                    // bàn tay
    R(g,SKS,x-1+sw,-15,3,1);
  };
  if(side) arm(3,st>0?-1:0,true);
  else { arm(-8,st<0?-1:0,false); arm(5,st>0?1:0,true); }
  /* ---- ĐÈN PIN TRÊN TAY ---- */
  if(pal.torch){
    if(side){ R(g,'#8c949c',4,-17,5,2); R(g,'#c9d2da',4,-17,5,1); R(g,'#fff6c0',8,-17,1,2); }
    else { R(g,'#8c949c',5,-15,2,5); R(g,'#c9d2da',5,-15,2,1); R(g,'#fff6c0',5,-11,2,1); }
  }
  /* ---- ĐẦU ---- */
  R(g,SS,-1,-27,2,2);                                        // cổ
  if(side){
    R(g,SS,-4,-33,9,8);
    R(g,SK,-4,-34,8,8);
    R(g,SS,-4,-26,8,1);                                       // cằm tối
    R(g,EY,2,-30,1,2); R(g,'#f7edda',2,-30,1,1);
    R(g,SKS,4,-28,2,1); R(g,LIP,3,-27,2,1);
    R(g,SK,-5,-31,1,2);                                        // tai
    R(g,pal.h,-5,-37,8,3); R(g,pal.hl,-3,-37,4,1);
    R(g,pal.h,-6,-34,3,4);
    if(pal.long){ R(g,pal.h,-7,-34,3,11); R(g,pal.hl,-5,-33,1,5); }
    else { R(g,pal.h,-5,-33,1,2); }
  } else {
    R(g,SS,-3,-33,9,8);
    R(g,SK,-3,-34,8,8);
    R(g,SS,-3,-26,8,1);
    R(g,SK,-4,-31,1,2); R(g,SK,4,-31,1,2);                      // tai
    if(!back){
      R(g,EY,-2,-30,1,2); R(g,EY,1,-30,1,2);
      R(g,'#f7edda',-2,-30,1,1); R(g,'#f7edda',1,-30,1,1);         // đốm sáng mắt
      R(g,'#3a2a24',-2,-32,1,1); R(g,'#3a2a24',1,-32,1,1);           // lông mày
      R(g,SKS,-1,-28,2,1);                                          // mũi
      R(g,LIP,-1,-27,2,1);                                           // miệng
      R(g,pal.h,-5,-37,10,3);                                        // tóc mái
      R(g,pal.hl,-3,-37,5,1);
      R(g,pal.h,-5,-34,2,3); R(g,pal.h,4,-34,2,3);
      if(pal.long){ R(g,pal.h,-6,-34,2,8); R(g,pal.h,5,-34,2,8); R(g,pal.h,-6,-27,2,3); R(g,pal.h,5,-27,2,3); R(g,pal.hl,-4,-33,1,4); }
      else { R(g,pal.h,-5,-34,1,2); R(g,pal.h,4,-34,1,2); }
    } else {
      R(g,pal.h,-5,-37,10,11);                                       // nhìn từ sau: tóc phủ kín
      R(g,pal.hl,-3,-37,5,1); R(g,pal.hl,-4,-33,1,4);
      if(pal.long){ R(g,pal.h,-6,-34,3,13); R(g,pal.h,4,-34,3,13); R(g,pal.hl,-5,-30,1,6); }
    }
  }
  outline(c);
  return PEOPLE[key]=c;
}
function drawPerson(g,x,y,ang,walk,pal,s=1){
  const cs=Math.cos(ang), face=cs>.5?1:cs<-.5?-1:0, up=Math.sin(ang)<-.7;
  const f=walk?[1,0,2,0][Math.floor(clock*8)%4]:0;
  const dir=up?'u':face!==0?'s':'d', fl=face<0?-1:1;
  g.save(); g.translate(Math.round(x),Math.round(y)); g.scale(fl*s,s);
  g.drawImage(personFrame(pal,dir,f),-15,-40);
  g.restore();
}
function drawPlayer(g,x,y,ang,walking){ drawPerson(g,x,y,ang,walking,PALS.me,1); }

/* ---------- VẬT PHẨM ---------- */
const ICONS={};
function itemSprite(icon){
  if(ICONS[icon]) return ICONS[icon];
  const [c,g]=mk(18,20);
  if(icon==='fuel'){
    R(g,'#a8372a',3,6,12,12); R(g,'#d4574a',3,6,12,1); R(g,'#6f2018',13,7,2,11); R(g,'#6f2018',3,17,12,1);
    R(g,'#7f2a20',5,8,8,1); R(g,'#7f2a20',5,15,8,1); R(g,'#7f2a20',5,8,1,8); R(g,'#7f2a20',12,8,1,8);      // gờ dập nổi
    R(g,'#d9b84a',5,11,8,3); R(g,'#2a1d10',6,12,1,1); R(g,'#2a1d10',8,12,2,1); R(g,'#2a1d10',11,12,1,1);
    R(g,'#8d939b',10,2,4,4); R(g,'#c4c9cf',10,2,4,1); R(g,'#a8372a',10,1,4,2);
    R(g,'#8d939b',4,3,5,2); R(g,'#07060a',5,4,3,1);
    for(let i=0;i<6;i++) px(g,'#4a1710',4+((i*7)%10),7+((i*5)%10));
  } else if(icon==='map'){
    R(g,'#d6c595',2,3,14,13); R(g,'#e8dcb4',2,3,14,1); R(g,'#a89868',2,15,14,1);
    for(let i=0;i<4;i++) R(g,'#d6c595',1+i*4,15+(i%2),3,1);                                                // mép rách
    R(g,'#b8a674',9,3,1,13); R(g,'#b8a674',2,9,14,1);                                                      // nếp gấp
    R(g,'#5a4528',4,5,5,1); R(g,'#5a4528',4,7,3,1); R(g,'#5a4528',11,11,4,1); R(g,'#5a4528',11,13,2,1);
    R(g,'#9d2a22',5,11,3,1); R(g,'#9d2a22',6,10,1,3); px(g,'#9d2a22',5,10); px(g,'#9d2a22',7,12);
    R(g,'#3a2a14',13,3,3,2); px(g,'#3a2a14',12,4);                                                         // góc cháy
    R(g,'#b8c0c8',8,1,2,3); R(g,'#9d2a22',8,0,2,2);                                                        // đinh ghim
  } else if(icon==='fuse'){
    R(g,'#8d939b',5,2,8,3); R(g,'#c4c9cf',5,2,8,1); R(g,'#8d939b',5,15,8,3); R(g,'#c4c9cf',5,15,8,1);
    R(g,'#cfd6dc',6,5,6,10); R(g,'#eef2f5',6,5,1,10); R(g,'#9aa4ac',11,5,1,10);
    R(g,'#d9a63a',9,5,1,3); R(g,'#d9a63a',8,8,2,1); R(g,'#d9a63a',8,9,1,3); R(g,'#d9a63a',9,12,1,3);      // dây tóc
    R(g,'#3a2a14',7,10,1,2); px(g,'#fff3b0',9,9);
    R(g,'#5a4a3a',4,18,10,1);
  } else if(icon==='key'){
    R(g,'#a8672f',2,2,7,7); R(g,'#07060a',4,4,3,3); R(g,'#d19a58',2,2,5,1); R(g,'#d19a58',2,2,1,5);
    R(g,'#a8672f',8,5,9,2); R(g,'#d19a58',8,5,9,1);
    R(g,'#a8672f',13,7,2,4); R(g,'#a8672f',10,7,2,3); R(g,'#a8672f',16,7,1,3);
    for(let i=0;i<7;i++) px(g,'#5a3318',2+((i*5)%14),2+((i*3)%7));
    px(g,'#5a3318',11,6); px(g,'#5a3318',14,9);
  } else if(icon==='bell'){
    R(g,'#cfd8e2',5,3,8,8); R(g,'#cfd8e2',4,6,10,5); R(g,'#f3f8ff',5,4,2,6); R(g,'#8b97a6',11,5,2,6);
    R(g,'#cfd8e2',3,11,12,3); R(g,'#f3f8ff',3,11,12,1); R(g,'#8b97a6',3,13,12,1);
    R(g,'#8d939b',8,0,2,4); px(g,'#07060a',8,1);
    R(g,'#4a5560',8,14,2,3); R(g,'#8b97a6',8,14,1,2);
    dth(g,'#7f948d',5,8,8,2,0);
  }
  outline(c);
  return ICONS[icon]=c;
}
function drawItem(g,icon,x,y){
  const b=Math.sin(clock*3+x)*1.5, c=itemSprite(icon);
  g.drawImage(c,Math.round(x-9),Math.round(y+b-12));
}
let BATSPR, ROCKSPR;
function drawBattery(g,x,y){
  if(!BATSPR){ const [c,q]=mk(10,16); R(q,'#cfd2d6',3,0,4,2); R(q,'#3a3f44',1,2,8,12); R(q,'#555b61',1,2,2,12); R(q,'#62d46b',1,5,8,4); R(q,'#caffd0',2,5,2,1); R(q,'#07120a',4,6,1,2); R(q,'#07120a',3,7,3,1); R(q,'#22262a',1,13,8,1); outline(c); BATSPR=c; }
  g.drawImage(BATSPR,Math.round(x-5),Math.round(y-9+Math.sin(clock*3+x)*.8));
}
function drawRock(g,x,y){
  if(!ROCKSPR){ const [c,q]=mk(14,10); R(q,'#6e747c',2,2,9,6); R(q,'#8e949c',3,1,6,3); R(q,'#b4bac2',4,1,3,1); R(q,'#4a5058',3,6,8,2); R(q,'#3a3f46',9,4,2,3); R(q,'#2a2e34',6,3,1,3); outline(c); ROCKSPR=c; }
  g.drawImage(ROCKSPR,Math.round(x-7),Math.round(y-7));
}

/* ---------- LỐI THOÁT ---------- */
function exitGlow(g,x,y,w,h){ R(g,'#9fffd0',x,y,w,h); dth(g,'#5fd5a0',x,y,w,h,0); R(g,'#d8ffe8',x+(w>>1)-1,y,2,h); }
function drawExit(g,x,y,ci,esc){
  if(ci===0){                                  // chiếc xe chết máy bên cầu
    const blink=esc&&Math.floor(clock*5)%2;
    R(g,'#07060a',x-16,y-13,32,24);
    R(g,'#2b3342',x-14,y-5,28,11); R(g,'#3f4b60',x-14,y-5,28,2); R(g,'#1a1f29',x-14,y+4,28,2);
    R(g,'#222a37',x-10,y-12,20,8); R(g,'#10161f',x-8,y-11,16,6); R(g,'#41546a',x-7,y-10,4,1); R(g,'#41546a',x-6,y-9,3,1);
    R(g,'#07060a',x+1,y-11,1,2); R(g,'#07060a',x+2,y-9,1,2); R(g,'#07060a',x+3,y-8,2,1);                     // kính nứt
    R(g,esc?'#ff4a3a':'#7e1b1d',x-14,y-4,5,3); R(g,esc?'#ff4a3a':'#7e1b1d',x+9,y-4,5,3);
    if(esc){ R(g,blink?'#fff3b0':'#9a9070',x-9,y-4,2,2); R(g,blink?'#fff3b0':'#9a9070',x+7,y-4,2,2); }
    R(g,'#cfc9b0',x-4,y,8,3); R(g,'#5a5648',x-3,y+1,6,1);
    R(g,'#0a0b0e',x-13,y+6,5,4); R(g,'#0a0b0e',x+8,y+6,5,4);
    R(g,'#4a4a42',x-11,y-4,2,1);
  } else if(ci===1){                           // cổng đá khắc dấu sừng
    R(g,'#07060a',x-14,y-20,28,30);
    for(const sx of [-13,7]){ R(g,'#6c6f73',x+sx,y-16,7,24); R(g,'#8a8d92',x+sx,y-16,2,24); R(g,'#4a4d52',x+sx+5,y-16,2,24); R(g,'#8a8d92',x+sx-1,y-19,9,4);
      for(let k=0;k<5;k++) R(g,'#3a3d42',x+sx+(k%3)*2,y-12+k*4,2,1); }
    R(g,'#5a5d62',x-10,y-20,20,3);
    R(g,'#c9c6b4',x-1,y-17,2,2); R(g,'#c9c6b4',x-4,y-18,2,1); R(g,'#c9c6b4',x+2,y-18,2,1);                      // dấu sừng
    if(esc) exitGlow(g,x-6,y-14,12,22);
    else { R(g,'#050407',x-6,y-14,12,22); for(let b=-5;b<=5;b+=3) R(g,'#3a3338',x+b,y-14,1,22); R(g,'#4a3a38',x-6,y-6,12,1); R(g,'#4a3a38',x-6,y+2,12,1); R(g,'#a8372a',x-2,y-3,2,1); }
  } else if(ci===2){                           // cổng điện
    R(g,'#07060a',x-15,y-20,30,30);
    for(const sx of [-14,8]){ R(g,'#7a7f88',x+sx,y-15,6,23); R(g,'#a4a9b2',x+sx,y-15,2,23); R(g,'#4e535c',x+sx+4,y-15,2,23); }
    R(g,'#4e535c',x-13,y-18,26,3); R(g,'#a4a9b2',x-13,y-18,26,1);
    R(g,'#1a1d22',x-14,y-8,6,6); R(g,'#8a9099',x-13,y-7,4,4); px(g,'#a8372a',x-12,y-6);
    R(g,esc?'#9fffd0':'#7e1b1d',x+9,y-21,4,3);
    if(esc){ exitGlow(g,x-7,y-14,14,22); R(g,'#3a3f48',x-8,y-14,2,22); }
    else { R(g,'#050407',x-8,y-14,16,22); for(let b=-7;b<=7;b+=2) R(g,'#5a5f68',x+b,y-14,1,22); R(g,'#5a5f68',x-8,y-6,16,1); R(g,'#5a5f68',x-8,y+2,16,1); R(g,'#a8372a',x-1,y-5,1,1); }
  } else if(ci===3){                           // cửa hầm dưới nhà kho
    R(g,'#07060a',x-15,y-19,30,29);
    R(g,'#4b3524',x-14,y-18,28,5); R(g,'#2a1d13',x-14,y-14,28,1);
    R(g,'#3a2a1b',x-14,y-13,28,20); R(g,'#5a4026',x-13,y-12,12,18); R(g,'#5a4026',x+1,y-12,12,18);
    for(let k=0;k<4;k++){ R(g,'#2a1d13',x-13,y-9+k*4,12,1); R(g,'#2a1d13',x+1,y-9+k*4,12,1); }
    R(g,'#07060a',x-1,y-13,2,20);
    if(esc){ R(g,'#07060a',x-13,y-12,26,18); exitGlow(g,x-9,y-10,18,14); for(let k=0;k<3;k++) R(g,'#6a6f72',x-9,y-6+k*4,18,1); }
    else { for(const b of [-10,-4,2,8]){ R(g,'#2a2d30',x+b,y-4,5,1); R(g,'#8a9099',x+b+1,y-1,3,4); R(g,'#4a4d52',x+b+1,y-1,3,1); } R(g,'#6a1218',x-12,y+6,24,1); }
  } else {                                     // cửa hang
    R(g,'#07060a',x-15,y-20,30,31);
    g.fillStyle='#2b2433'; g.beginPath(); g.moveTo(x-15,y+10); g.lineTo(x-14,y-8); g.lineTo(x-9,y-18); g.lineTo(x,y-21); g.lineTo(x+9,y-17); g.lineTo(x+14,y-8); g.lineTo(x+15,y+10); g.fill();
    g.fillStyle='#4a4060'; g.fillRect(x-10,y-18,5,1); g.fillRect(x+3,y-19,6,1); g.fillRect(x-14,y-8,1,6);
    g.fillStyle='#050407'; g.beginPath(); g.moveTo(x-9,y+10); g.lineTo(x-9,y-6); g.lineTo(x-4,y-14); g.lineTo(x+4,y-14); g.lineTo(x+9,y-6); g.lineTo(x+9,y+10); g.fill();
    if(esc) { g.fillStyle='#9fffd0'; g.beginPath(); g.moveTo(x-8,y+10); g.lineTo(x-8,y-5); g.lineTo(x-4,y-13); g.lineTo(x+4,y-13); g.lineTo(x+8,y-5); g.lineTo(x+8,y+10); g.fill(); dth(g,'#5fd5a0',x-8,y-13,16,23,0); }
    for(const k of [-8,-3,3,8]) R(g,'#cfc6b0',x+k,y-14,1,3);                                                    // nanh đá
  }
}

/* ---------- CẢNH TRUYỆN (chương 2-5), 320x180, không bị quantize ---------- */
function sceneSky(g,cols,horizon,W){
  const bay=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let y=0;y<horizon;y++) for(let x=0;x<W;x++){
    const t=y/horizon*(cols.length-1), i=Math.min(cols.length-2,t|0), fr=t-i;
    g.fillStyle=cols[fr>(bay[(x&3)+(y&3)*4]+.5)/16?i+1:i]; g.fillRect(x,y,1,1);
  }
}
function pine(g,x,base,h,col,hi){
  const top=base-h, tier=Math.max(5,h/6|0);
  for(let y=top;y<base;y++){
    const t=(y-top)/h, saw=((y-top)%tier)/tier, hw=Math.max(1,(t*(h*.22)+1)*(.55+.45*saw));
    g.fillStyle=col; g.fillRect(Math.round(x-hw),y,Math.round(hw*2),1);
    if(hi&&saw<.2) { g.fillStyle=hi; g.fillRect(Math.round(x-hw),y,2,1); }
  }
  g.fillStyle=col; g.fillRect(x-1,base-1,3,6);
}
function mist(g,W,y,h,a,seed){
  const r=rng(seed);
  for(let i=0;i<9;i++){ const x=r()*W, w=60+r()*120; const q=g.createLinearGradient(0,y,0,y+h); q.addColorStop(0,'rgba(170,185,190,0)'); q.addColorStop(.5,`rgba(170,185,190,${a})`); q.addColorStop(1,'rgba(170,185,190,0)'); g.fillStyle=q; g.fillRect(x-w/2,y,w,h); }
}
function scenePost(g,W,H,seed,bias){
  const r=rng(seed);
  for(let i=0;i<260;i++){ g.fillStyle=r()<.5?'rgba(225,222,205,.2)':'rgba(0,0,0,.3)'; g.fillRect(r()*W|0,r()*H|0,1+(r()*3|0),1); }
  for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(0,y,W,1); }
  const v=g.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.62); v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,.6)'); g.fillStyle=v; g.fillRect(0,0,W,H);
  for(let i=0;i<3;i++){ const y=(r()*(H-14))|0, h=1+(r()*5|0), dx=((r()-.5)*16)|0; g.drawImage(g.canvas,0,y,W,h,dx,y,W,h); }   // rách băng
  g.fillStyle='rgba(120,10,10,.08)'; g.fillRect(0,0,W,H);
}
/* Hạ nhiệt ảnh cầu: tối, lạnh, sương, mây cắt ngang trăng, hạt phim.
   Mục đích: đọc như một khung hình camera an ninh hỏng, không phải tranh phong cảnh. */
function grimBridge(g,W,H){
  // 1. nhân tối + ngả lạnh toàn khung
  g.globalCompositeOperation='multiply';
  const m=g.createLinearGradient(0,0,0,H);
  m.addColorStop(0,'#8a95a3'); m.addColorStop(.55,'#626a79'); m.addColorStop(1,'#4a5260');
  g.fillStyle=m; g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';
  // 2. mây rách cắt ngang mặt trăng
  for(let i=0;i<2;i++){ const y=H*(.16+i*.11), hh=H*(.035+i*.018);
    const cg=g.createLinearGradient(0,y-hh,0,y+hh);
    cg.addColorStop(0,'rgba(18,22,30,0)'); cg.addColorStop(.5,`rgba(18,22,30,${.72-i*.22})`); cg.addColorStop(1,'rgba(18,22,30,0)');
    g.fillStyle=cg; g.fillRect(0,y-hh,W,hh*2); }
  // 3. sương nằm ngang, dày dần về phía cuối cầu
  for(let i=0;i<5;i++){ const y=H*(.40+i*.075), hh=H*.05;
    const fg=g.createLinearGradient(0,y-hh,0,y+hh);
    fg.addColorStop(0,'rgba(146,164,176,0)'); fg.addColorStop(.5,`rgba(146,164,176,${.19-i*.028})`); fg.addColorStop(1,'rgba(146,164,176,0)');
    g.fillStyle=fg; g.fillRect(0,y-hh,W,hh*2); }
  // 4. đúng một quầng ấm: đuôi xe
  g.globalCompositeOperation='lighter';
  const rg=g.createRadialGradient(W*.5,H*.88,2,W*.5,H*.88,W*.28);
  rg.addColorStop(0,'rgba(255,120,50,.20)'); rg.addColorStop(1,'rgba(255,90,30,0)');
  g.fillStyle=rg; g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';
  // 5. vignette bóp hai bên
  const vg=g.createRadialGradient(W*.5,H*.52,H*.30,W*.5,H*.52,W*.86);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(.62,'rgba(0,0,0,.34)'); vg.addColorStop(1,'rgba(2,3,6,.86)');
  g.fillStyle=vg; g.fillRect(0,0,W,H);
  // 6. hạt + dòng quét
  for(let i=0;i<520;i++){ const b=Math.random()<.55?0:200+Math.random()*45;
    g.fillStyle=`rgba(${b},${b},${b*.95},${.05+Math.random()*.10})`;
    g.fillRect(Math.random()*W|0,Math.random()*H|0,1,1); }
  g.fillStyle='rgba(0,0,0,.10)'; for(let y=0;y<H;y+=2) g.fillRect(0,y,W,1);
}

function drawScene(canvas,ch){
  const W=320,H=180; canvas.width=W; canvas.height=H;
  const g=canvas.getContext('2d'); g.imageSmoothingEnabled=false;
  const r=rng(CHAPTERS[ch].seed+701);
  const SK=[['#04060a','#0a1620','#14282e','#24464a'],['#07070c','#15131b','#2c2024','#4a332c'],['#0b0d0f','#1b2022','#343c3b','#586360'],['#06040a','#14080f','#2a0e1a','#481626']][ch-1];
  const horizon=[104,100,106,0][ch-1], tree=['#050a0a','#080b0c','#0a0f0e','#050307'][ch-1];
  if(ch<4){
    sceneSky(g,SK,horizon+10,W);
    if(ch!==3){ glow(g,248,34,40,'210,220,200',.22); E(g,'#d6d4bd',248,34,12,12); E(g,'#b9b8a2',244,31,4,3); E(g,'#a9a891',252,38,3,2); }
    for(let i=0;i<50;i++) px(g,r()<.5?'#6a7a80':'#a0aeb0',r()*W,r()*horizon*.6);
    for(let layer=0;layer<3;layer++){
      const cols=['#0b1415','#08100f','#050a0a'], base=horizon-8+layer*9;
      for(let i=0;i<26;i++){ const x=(i*37+layer*23)%(W+30)-15, h=26+(i*29+layer*13)%34+layer*10; pine(g,x,base,h,cols[layer],layer===0?'#12201f':null); }
      if(layer===0) mist(g,W,base-24,30,.1,ch);
    }
    R(g,'#0a0c0b',0,horizon,W,H-horizon);
    for(let y=horizon;y<H;y++){ g.fillStyle=`rgba(0,0,0,${(y-horizon)/(H-horizon)*.5})`; g.fillRect(0,y,W,1); }
    for(let i=0;i<400;i++){ g.fillStyle=['#1a2420','#10181a','#222a22'][i%3]; g.fillRect(r()*W|0,horizon+r()*(H-horizon)|0,1+(r()*2|0),1); }
  }
  if(ch===1){                                   // rừng thì thầm: cây cổ thụ ghim mảnh bản đồ
    g.fillStyle='#16110e'; g.beginPath(); g.moveTo(140,horizon+20); g.lineTo(150,horizon-60); g.lineTo(158,horizon-80); g.lineTo(170,horizon-60); g.lineTo(184,horizon+20); g.lineTo(196,horizon+34); g.lineTo(130,horizon+34); g.fill();
    g.strokeStyle='#16110e'; g.lineWidth=3;
    for(const [x0,y0,x1,y1] of [[152,horizon-60,100,horizon-100],[168,horizon-64,230,horizon-104],[156,horizon-76,130,horizon-120],[166,horizon-78,196,horizon-124]]){ g.beginPath(); g.moveTo(x0,y0); g.lineTo((x0+x1)/2+8,(y0+y1)/2-6); g.lineTo(x1,y1); g.stroke(); }
    R(g,'#2a1e16',150,horizon-50,2,60); R(g,'#2a1e16',172,horizon-40,2,50);
    for(const [x,y,rot] of [[148,horizon-40,-.15],[164,horizon-20,.1],[174,horizon-48,.2],[156,horizon-4,-.08]]){
      g.save(); g.translate(x,y); g.rotate(rot); R(g,'#d6c595',0,0,12,15); R(g,'#a89868',0,13,12,2); R(g,'#5a4528',2,3,6,1); R(g,'#5a4528',2,6,4,1); R(g,'#9d2a22',7,9,3,1); R(g,'#b8c0c8',5,-1,2,3); R(g,'#9d2a22',5,-2,2,2); g.restore(); }
    g.fillStyle='#1f1b16'; g.beginPath(); g.moveTo(120,horizon+16); g.lineTo(132,horizon-2); g.lineTo(188,horizon-2); g.lineTo(240,H); g.lineTo(80,H); g.fill();      // lối mòn
    for(let i=0;i<40;i++){ const y=horizon+4+r()*(H-horizon-6), hw=(y-horizon)*.8+8; dth(g,i%2?'#2f2a22':'#15110d',150+(r()-.5)*hw*1.6-4,y,3+r()*8,1+(r()*2|0),i); }
    px(g,'#ffd23f',102,horizon-8); px(g,'#ffd23f',106,horizon-8); R(g,'#050808',101,horizon-8,1,24); R(g,'#050808',103,horizon-14,3,30);   // đôi mắt trong rừng
  } else if(ch===2){                            // trại hè bỏ hoang
    for(const [x,w] of [[24,60],[236,70]]){ R(g,'#2a1d13',x,horizon-30,w,40); R(g,'#3a2a1b',x,horizon-30,w,3); g.fillStyle='#16100a'; g.beginPath(); g.moveTo(x-6,horizon-30); g.lineTo(x+w/2,horizon-52); g.lineTo(x+w+6,horizon-30); g.fill();
      R(g,'#07060a',x+8,horizon-20,12,14); R(g,'#07060a',x+w-20,horizon-20,12,14); R(g,'#4a3a2a',x+8,horizon-13,12,1); }
    R(g,'#d9b84a',260,horizon-18,8,8); R(g,'#07060a',263,horizon-18,1,8); R(g,'#07060a',260,horizon-14,8,1); glow(g,264,horizon-14,18,'220,180,70',.2);
    for(const x of [100,220]){ R(g,'#3a2a1b',x,horizon-66,6,90); R(g,'#4a3a2b',x-1,horizon-66,2,90); }
    R(g,'#3a2a1b',100,horizon-52,126,5); R(g,'#4a3a2b',100,horizon-52,126,1);
    R(g,'#2a1d13',134,horizon-50,56,24); R(g,'#5a4a36',135,horizon-49,54,3); R(g,'#c9b991',140,horizon-42,14,1); R(g,'#c9b991',160,horizon-42,20,1); R(g,'#c9b991',143,horizon-36,28,1); R(g,'#8a2a22',150,horizon-34,3,1);
    R(g,'#07060a',138,horizon-50,1,-8); R(g,'#07060a',184,horizon-50,1,-8);
    g.strokeStyle='#6a6f76'; g.lineWidth=1; for(let k=0;k<3;k++){ const y0=horizon-36+k*8; g.beginPath(); g.moveTo(104,y0); g.quadraticCurveTo(163,y0+5,222,y0); g.stroke(); for(let x=110;x<220;x+=9){ const yy=y0+Math.sin((x-104)/118*3.14)*2.5; px(g,'#8a8f96',x,yy-1); px(g,'#8a8f96',x,yy+1); } }     // dây thép gai
    R(g,'#07060a',0,horizon+30,W,2);
    for(const x of [30,70]){ R(g,'#16100a',x,horizon+8,3,34); } R(g,'#16100a',28,horizon+8,46,3); R(g,'#8a8f96',36,horizon+11,1,20); R(g,'#8a8f96',58,horizon+11,1,12); R(g,'#2a2018',34,horizon+31,6,2); R(g,'#2a2018',56,horizon+22,6,2);   // xích đu lệch
    g.fillStyle='#14110e'; g.beginPath(); g.moveTo(128,H); g.lineTo(150,horizon+14); g.lineTo(178,horizon+14); g.lineTo(206,H); g.fill();
  } else if(ch===3){                            // nông trại sương mù
    R(g,'#17120f',0,horizon-4,W,H);
    g.fillStyle='#1c1612'; g.fillRect(180,horizon-70,50,74); R(g,'#2a2018',180,horizon-70,3,74); g.beginPath(); g.moveTo(176,horizon-70); g.lineTo(205,horizon-84); g.lineTo(234,horizon-70); g.fill();
    g.fillStyle='#2a2018'; g.beginPath(); g.moveTo(60,horizon+4); g.lineTo(60,horizon-40); g.lineTo(70,horizon-62); g.lineTo(130,horizon-62); g.lineTo(150,horizon-40); g.lineTo(150,horizon+4); g.fill();
    g.fillStyle='#18110d'; g.beginPath(); g.moveTo(52,horizon-38); g.lineTo(106,horizon-82); g.lineTo(158,horizon-38); g.fill();
    R(g,'#3a2a1b',60,horizon-38,90,2);
    R(g,'#07060a',92,horizon-34,28,38); R(g,'#4a3523',92,horizon-34,1,38); R(g,'#4a3523',119,horizon-34,1,38); R(g,'#07060a',96,horizon-58,16,14); R(g,'#4a3523',96,horizon-58,16,1);
    R(g,'#8a8f96',86,horizon-30,1,10); R(g,'#e8b84a',84,horizon-20,5,6); R(g,'#fff0b0',85,horizon-19,3,3); glow(g,86,horizon-17,40,'240,180,70',.3);
    for(let k=0;k<5;k++){ R(g,'#2a1d13',92+k*5,horizon+4,3,8); } R(g,'#6a1218',92,horizon+12,28,2); glow(g,106,horizon+13,26,'160,20,24',.28);        // hầm có ánh đỏ
    for(let x=0;x<W;x+=14){ R(g,'#2a2018',x,horizon+14,3,18); } R(g,'#2a2018',0,horizon+18,W,2); R(g,'#2a2018',0,horizon+25,W,2);
    R(g,'#2a2018',246,horizon+8,2,40); R(g,'#2a2018',236,horizon+16,22,2); R(g,'#16100a',243,horizon+4,8,6); R(g,'#2a2018',240,horizon+10,16,10);    // bù nhìn
    for(const [x,y] of [[262,horizon-6],[270,horizon-12],[255,horizon-14]]){ R(g,'#050505',x,y,6,1); px(g,'#050505',x+1,y-1); px(g,'#050505',x+4,y-1); }
    mist(g,W,horizon-10,50,.1,7); mist(g,W,horizon+20,60,.12,9);
  } else {                                      // hang ổ
    sceneSky(g,['#10070c','#1c0a14','#2c0e1a','#3a1220'],H,W);
    g.fillStyle='#0b060c'; g.beginPath(); g.moveTo(0,0); g.lineTo(0,H); g.lineTo(46,H); g.lineTo(40,110); g.lineTo(66,70); g.lineTo(60,0); g.fill();
    g.beginPath(); g.moveTo(W,0); g.lineTo(W,H); g.lineTo(W-52,H); g.lineTo(W-44,100); g.lineTo(W-70,60); g.lineTo(W-64,0); g.fill();
    for(let i=0;i<9;i++){ const x=70+i*22+(i%2)*6, h=14+(i*13)%30; g.fillStyle='#0b060c'; g.beginPath(); g.moveTo(x-6,0); g.lineTo(x+6,0); g.lineTo(x,h); g.fill(); }
    g.fillStyle='#0a0509'; g.beginPath(); g.moveTo(130,150); g.lineTo(140,60); g.lineTo(160,18); g.lineTo(180,60); g.lineTo(190,150); g.fill();       // bóng khổng lồ có sừng
    g.strokeStyle='#0a0509'; g.lineWidth=5; g.beginPath(); g.moveTo(144,40); g.quadraticCurveTo(110,10,100,44); g.stroke(); g.beginPath(); g.moveTo(176,40); g.quadraticCurveTo(210,10,222,46); g.stroke();
    glow(g,160,72,30,'60,10,20',.5); R(g,'#c9262a',150,66,4,2); R(g,'#c9262a',166,66,4,2);
    R(g,'#17101a',0,140,W,40); for(let x=0;x<W;x+=9) R(g,'#221822',x,140+(x*7)%5,6,1);
    E(g,'#4a0a10',160,162,70,10); E(g,'#6a1218',150,160,40,5); E(g,'#2a0a0e',160,164,30,3);
    for(const x of [92,128,194,230]){ R(g,'#8d939b',x,0,1,30+(x%3)*8); }
    for(const [x,n] of [[128,0],[194,1]]){ const y=30+(n?8:0); R(g,'#cfd8e2',x-4,y,9,8); R(g,'#f3f8ff',x-3,y+1,2,6); R(g,'#8b97a6',x+2,y+1,2,6); R(g,'#cfd8e2',x-6,y+8,13,3); glow(g,x,y+6,16,'210,225,240',.2); }
    for(const x of [78,102,218,242]){ R(g,'#d6c8a6',x,150,5,10); R(g,'#e8dcc0',x,150,5,2); R(g,'#ffcf66',x+2,146,1,4); glow(g,x+2,147,24,'240,170,60',.35); }
    for(const [x,y] of [[84,166],[210,170],[250,164],[60,172]]){ R(g,'#d2c7ae',x,y,9,7); R(g,'#9d9582',x,y+5,9,2); R(g,'#07060a',x+1,y+2,2,2); R(g,'#07060a',x+5,y+2,2,2); R(g,'#07060a',x+3,y+5,1,1); }
    glow(g,160,160,80,'160,20,24',.1);
  }
  scenePost(g,W,H,ch*13+5);
}
