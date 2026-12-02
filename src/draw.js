/* ====== VẼ ====== */
const R=(g,c,x,y,w=1,h=1)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
function E(g,c,x,y,rx,ry){ g.fillStyle=c; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,6.29); g.fill(); }
const tcache={};
function tileImg(ch,v,theme){
  const key=ch+v+theme; if(tcache[key]) return tcache[key];
  const c=document.createElement('canvas'); c.width=c.height=16; const g=c.getContext('2d'); const r=rng(v*911+ch.charCodeAt(0)*7+3);
  const speck=(col,n,w=1,h=1)=>{ for(let i=0;i<n;i++) R(g,col,r()*(17-w)|0,r()*(17-h)|0,w,h); };
  const pal={0:['#343b3c','#4b4d48','#262d31'],1:['#183626','#28543a','#10261e'],2:['#354035','#4a5441','#252d2a'],3:['#514432','#78633d','#342c25'],4:['#302a36','#514451','#1c1824']}[theme];
  const ground=()=>{
    R(g,pal[0],0,0,16,16);
    if(theme===1){ speck('#315e40',20,2,2); speck('#10251d',16,1,3); speck('#6a7544',4,1,1); }
    else if(theme===2){ speck('#454d3d',15,2,1); speck('#292e29',10,1,2); speck('#82704f',3,2,1); }
    else if(theme===3){ R(g,'#59462f',0,0,16,16); for(let y=1;y<16;y+=4){ R(g,'#81683f',0,y,16,1); speck('#aa8b50',4,2,1); } }
    else if(theme===4){ R(g,'#282330',0,0,16,16); speck('#49404e',16,2,2); speck('#756477',5,1,1); }
    else { speck(pal[1],14,2,1); speck(pal[2],12,1,2); }
  };
  const dirt=()=>{
    const soil=theme===3?'#59452f':theme===4?'#45404b':theme===0?'#51493d':theme===1?'#253a2d':'#3e4438';
    const fleck=theme===3?'#8a6c3e':theme===4?'#5a5160':theme===0?'#737168':'#526148';
    R(g,soil,0,0,16,16); speck(fleck,12,2,1); speck('#211f20',10,1,1);
    if(theme===3){ R(g,'#33291f',0,2,16,1); R(g,'#80633a',0,12,16,1); }
  };
  if(ch==='.') ground();
  else if(ch===':') dirt();
  else if(ch==='#'){
    if(theme===4){ R(g,'#211d28',0,0,16,16); speck('#393342',12,4,3); speck('#100e15',8,3,2); R(g,'#625664',v,2,6,1); R(g,'#403746',2,v+5,4,2); }
    else if(theme===1){ R(g,'#14271e',0,0,16,16); R(g,'#423728',7,9,3,7); E(g,'#0c2418',8,7,8,7); E(g,'#17452c',7+(v%2),5,6,5); E(g,'#2b6139',6,4,3,2); E(g,'#183c2b',12,7,3,3); speck('#091b13',10,2,2); }
    else if(theme===3){ R(g,'#322c25',0,0,16,16); R(g,'#514233',6,7,4,9); E(g,'#414232',8,7,9,7); E(g,'#696444',7,5,7,5); E(g,'#857247',5,4,3,2); speck('#a0874d',3,1,1); }
    else if(theme===2){ R(g,'#292e28',0,0,16,16); R(g,'#574434',7,9,3,7); E(g,'#203c2e',8,7,8,7); E(g,'#40583c',7,5,6,5); E(g,'#9b7952',5,4,3,2); speck('#b59b64',4,1,1); }
    else { R(g,'#232a2c',0,0,16,16); R(g,'#463c30',7,9,3,7); E(g,'#172d2a',8,7,8,7); E(g,'#355144',7,5,6,5); E(g,'#71806a',5,4,3,2); speck('#a59a7a',5,1,1); }
  }
  else if(ch==='~'){
    R(g,theme===0?'#172d3a':theme===3?'#27333a':'#192e37',0,0,16,16);
    R(g,theme===0?'#294757':'#29414b',0,3+(v%3),16,1); R(g,'#3e5860',2,9,8,1);
    R(g,'#83908a',4+(v%4),5,4,1); R(g,'#54717a',10,12,5,1); R(g,'#101c24',0,14,16,2);
    if(theme===0){ R(g,'#6c6856',0,0,16,2); R(g,'#777665',0,0,16,1); }
  }
  else if(ch==='='){
    R(g,theme===0?'#62503b':'#6b4f34',0,0,16,16);
    for(let y=0;y<16;y+=4){ R(g,'#342b24',0,y,16,1); R(g,'#8a7049',1,y+2,14,1); }
    speck('#a48a61',8,3,1); if(v===2) R(g,'#16283c',5,6,4,2);
    if(theme===0){ R(g,'#81765f',0,0,16,2); R(g,'#322d29',0,14,16,2); }
  }
  else if(ch==='W'){
    R(g,theme===3?'#463021':theme===2?'#4d4031':'#40382f',0,0,16,16);
    for(let y=0;y<16;y+=5){ R(g,theme===3?'#795333':'#71563a',0,y,16,3); R(g,'#2a211a',0,y+4,16,1); }
    speck('#231912',4,1,3);
    if(theme===3){ R(g,'#2a2923',2,3,3,3); R(g,'#2a2923',11,3,3,3); R(g,'#856642',7,8,2,7); }
  }
  else if(ch==='_'){
    R(g,theme===3?'#493928':theme===4?'#332e39':'#43372b',0,0,16,16);
    for(let x=0;x<16;x+=5) R(g,theme===3?'#352b20':'#30271f',x,0,1,16);
    speck('#66533a',8,1,3); if(v===1) E(g,'rgba(70,16,16,.35)',9,9,4,3);
    if(theme===4){ R(g,'#5b5362',0,14,16,2); R(g,'#25222d',2,4,3,2); }
  }
  else if(ch==='b'){
    if(theme===4){ ground(); E(g,'#38283c',8,10,8,5); E(g,'#775472',5,9,4,3); E(g,'#9f7595',11,8,3,3); R(g,'#d2a88f',7,4,2,2); }
    else if(theme===3){ ground(); R(g,'#897240',4,4,2,7); R(g,'#a18a4d',8,3,2,9); R(g,'#6f6138',12,5,2,6); R(g,'#c7a15a',9,2,1,2); }
    else { ground(); E(g,'#17301f',8,10,8,6); E(g,'#2c5c36',5,9,4,4); E(g,'#356b3f',11,8,4,4); E(g,'#3f7d49',8,6,4,3); speck('#6f9a5a',4,1,1); }
  }
  else if(ch==='l'){ ground(); R(g,'#5a3e27',1,5,13,9); R(g,'#714f31',1,5,13,2); R(g,'#3a2819',1,12,13,2); E(g,'#8a6440',13,9.5,3,4.5); E(g,'#120c08',13,9.5,2,3); R(g,'#3a2819',4,8,6,1); }
  else if(ch==='c'){ R(g,'#4a3a2b',0,0,16,16); R(g,'#120b07',1,0,14,16); R(g,'#7a5233',2,1,12,14); R(g,'#2c1c10',7,1,2,14); R(g,'#d6b06a',5,8,1,2); R(g,'#d6b06a',10,8,1,2); R(g,'#2c1c10',3,3,3,1); R(g,'#2c1c10',10,3,3,1); }
  else if(ch==='t'){
    dirt(); g.strokeStyle=theme===3?'#aa854c':'#c0a57c'; g.lineWidth=1;
    for(let i=0;i<4;i++){ const x=2+r()*10,y=2+r()*10; g.beginPath(); g.moveTo(x,y); g.lineTo(x+r()*8-3,y+r()*6-2); g.stroke(); }
    if(theme===2){ R(g,'#aaa28a',4,4,5,1); R(g,'#c9bb9a',5,5,1,3); R(g,'#aaa28a',9,4,3,1); }
  }
  else if(ch==='T'){
    R(g,'#191a18',0,0,16,16); R(g,'#373633',2,3,12,11); R(g,'#77684d',3,3,10,2);
    g.fillStyle='#625441'; g.beginPath(); g.moveTo(1,5); g.lineTo(8,0); g.lineTo(15,5); g.closePath(); g.fill();
    R(g,'#a58a61',7,5,2,9); R(g,'#17171a',6,8,4,6); R(g,'#be9b62',2,12,12,2);
  }
  else if(ch==='p'){
    R(g,'#29251f',0,0,16,16); E(g,'#11100f',8,9,7,5); E(g,'#575044',8,8,6,4);
    R(g,'#d54a2e',6,6,4,5); R(g,'#ef9b3b',7,4,2,5); R(g,'#f2cf76',8,5,1,2);
    R(g,'#503c2b',2,13,4,2); R(g,'#503c2b',10,13,4,2);
  }
  else if(ch==='F'){
    R(g,'#51422d',0,0,16,16); R(g,'#675336',2,0,2,16); R(g,'#55432a',7,0,2,16); R(g,'#78603a',12,0,2,16);
    for(let y=1;y<16;y+=5){ R(g,'#a38a4a',2,y,2,1); R(g,'#b39855',7,y+2,2,1); R(g,'#967c42',12,y,2,1); }
    R(g,'#382e25',0,14,16,2);
  }
  else if(ch==='x'){
    R(g,'#211c2c',0,0,16,16); R(g,'#625372',6,3,4,11); R(g,'#9384a0',7,1,2,2);
    R(g,'#d4bfd2',7,4,1,6); R(g,'#43394f',4,11,8,3); R(g,'#b0a1a7',3,13,10,1);
    R(g,'#382c40',1,5,3,6); R(g,'#71627e',2,4,1,2);
  }
  return tcache[key]=c;
}

/* nhân vật nhỏ */
function drawPerson(g,x,y,ang,walk,pal,s=1){
  const face=Math.cos(ang)>.5?1:Math.cos(ang)<-.5?-1:0, up=Math.sin(ang)<-.7, f=walk?Math.floor(clock*9)%2:0;
  g.save(); g.translate(Math.round(x),Math.round(y)); g.scale(s,s);
  R(g,'#0c0a10',-4,-1,3,6-f); R(g,'#0c0a10',1,-1,3,5+f);
  R(g,'#0c0a10',-6,-9,12,10); R(g,pal.c,-5,-8,10,8); R(g,pal.d,-5,-2,10,2);
  R(g,'#0c0a10',-5,-17,10,9); R(g,'#e8bf9c',-4,-16,8,7); R(g,pal.h,-4,-17,8,3); R(g,pal.h,-5,-15,1,pal.long?9:3); R(g,pal.h,4,-15,1,pal.long?9:3);
  if(up) R(g,pal.h,-4,-16,8,7); else { R(g,'#171019',-2+face*2,-13,1,2); R(g,'#171019',1+face*2,-13,1,2); }
  g.restore();
}
function drawQuestCharacter(g,x,y,ci){
  const palettes=[
    {c:'#33473a',d:'#1d2b24',h:'#4d503f',long:false},
    {c:'#51414a',d:'#30252e',h:'#ae795e',long:true},
    {c:'#354552',d:'#202b34',h:'#b5a285',long:false},
    {c:'#4b493c',d:'#302f28',h:'#45352e',long:true},
    {c:'#332832',d:'#1c171d',h:'#817566',long:true}
  ];
  const bob=Math.sin(clock*1.6)*.4, look=Math.sin(clock*.7)*.12;
  drawPerson(g,x,y+bob,Math.PI/2+look,false,palettes[ci],1.15);
  if(ci===0){
    R(g,'#242a22',x-7,y-20,14,4); R(g,'#667055',x-5,y-23,10,3); R(g,'#d7c27e',x+5,y-10,3,5); R(g,'#ffe19a',x+6,y-9,2,2);
  }else if(ci===1){
    R(g,'#462c2b',x-5,y-21,10,4); R(g,'#b64f43',x-4,y-22,8,2); R(g,'#393037',x+5,y-9,4,4); R(g,'#d3b27a',x+6,y-8,2,2);
  }else if(ci===2){
    R(g,'#202a30',x-6,y-21,12,4); R(g,'#56626a',x-5,y-23,10,3); R(g,'#c2a65e',x-2,y-13,4,4); R(g,'#e1c277',x-1,y-12,2,2);
  }else if(ci===3){
    R(g,'#34392e',x-7,y-20,14,5); R(g,'#515344',x-5,y-23,10,4); R(g,'#784a38',x+5,y-8,4,6); R(g,'#b9a37b',x+6,y-7,2,2);
  }else{
    R(g,'#211821',x-7,y-20,14,6); R(g,'#40313b',x-5,y-23,10,4); R(g,'#bdb39b',x+5,y-11,4,5); R(g,'#ede3c4',x+6,y-10,2,2);
  }
}
function drawPlayer(g,x,y,ang,walking){
  const face=Math.cos(ang)>.5?1:Math.cos(ang)<-.5?-1:0, up=Math.sin(ang)<-.7, step=walking&&Math.floor(clock*9)%2===0;
  g.save(); g.translate(Math.round(x),Math.round(y));

  R(g,'#10151a',-5,-7,4,10); R(g,'#10151a',1,-7,4,10);
  R(g,'#485158',-4,-7,3,8+(step?1:0)); R(g,'#485158',1,-7,3,8+(step?0:1));
  R(g,'#111216',-5,2+(step?1:0),5,2); R(g,'#111216',1,2+(step?0:1),5,2);
  R(g,'#091721',-7,-20,14,13); R(g,'#173c50',-6,-19,12,11);
  R(g,'#e6dfcc',-2,-19,5,10); R(g,'#8e3b32',0,-17,2,6); R(g,'#c7bca7',-3,-20,2,3); R(g,'#c7bca7',2,-20,2,3);
  R(g,'#0c2635',-9,-19,3,9+(step?1:0)); R(g,'#0c2635',6,-19,3,9+(step?0:1));
  R(g,'#e8c39c',-9,-10+(step?1:0),2,3); R(g,'#e8c39c',7,-10+(step?0:1),2,3);
  R(g,'#e8c39c',-2,-22,4,4);
  R(g,'#131217',-5,-31,10,10); R(g,'#efd0a5',-4,-30,8,8);
  R(g,'#cba454',-5,-32,10,4); R(g,'#dfbd68',-4,-33,8,2); R(g,'#cba454',-5,-29,2,6); R(g,'#cba454',3,-29,2,5);
  if(up){ R(g,'#cba454',-4,-30,8,7); }
  else if(face===0){ R(g,'#252128',-2,-27,1,2); R(g,'#252128',2,-27,1,2); R(g,'#c98e70',-1,-24,3,1); }
  else { R(g,'#252128',face>0?1:-2,-27,1,2); R(g,'#c98e70',face>0?3:-4,-25,2,1); }
  g.restore();
}
const VY_PAL={c:'#b23c50',d:'#7c2536',h:'#241a22',long:true};

function drawGoat(g,x,y,ang,moving,s=1){
  const flip=Math.cos(ang)<0?-1:1, phase=clock*12;
  const step=moving?Math.sin(phase):Math.sin(clock*1.7)*.12;
  const sway=moving?Math.sin(phase*.5)*.8:Math.sin(clock*1.4)*.35;
  const jaw=Math.max(0,Math.sin(clock*3.1))*(moving?1.5:.6);
  const shape=(fill,draw)=>{ g.fillStyle=fill; g.beginPath(); draw(); g.closePath(); g.fill(); };
  g.save(); g.translate(Math.round(x+sway),Math.round(y+Math.abs(step)*.25)); g.scale(flip*s,s);

  g.lineCap='round'; g.lineJoin='round';
  g.strokeStyle='#09070a'; g.lineWidth=5;
  for(const [hip,swing] of [[-4,-step],[4,step]]){
    g.beginPath(); g.moveTo(hip,-9); g.lineTo(hip+swing,-3); g.lineTo(hip+swing*1.5,4); g.stroke();
    R(g,'#1d1515',hip+swing-2,-4,3,7);
    R(g,'#080607',hip+swing*1.5-2,3,5,3);
    R(g,'#8b2025',hip+swing*1.5-1,4,2,1);
  }

  shape('#09070a',()=>{ g.moveTo(-7,-23); g.quadraticCurveTo(-12,-19,-10,-11); g.lineTo(-7,-7); g.lineTo(7,-7); g.lineTo(10,-12); g.quadraticCurveTo(11,-20,6,-24); g.closePath(); });
  shape('#211718',()=>{ g.moveTo(-7,-23); g.quadraticCurveTo(-4,-26,1,-24); g.quadraticCurveTo(8,-25,8,-17); g.lineTo(6,-8); g.quadraticCurveTo(0,-6,-6,-9); g.lineTo(-8,-15); g.closePath(); });
  shape('#392a27',()=>{ g.moveTo(-7,-22); g.quadraticCurveTo(-4,-25,0,-22); g.lineTo(2,-12); g.lineTo(-5,-10); g.closePath(); });
  shape('#171114',()=>{ g.moveTo(-8,-22); g.lineTo(-12,-19); g.lineTo(-10,-13); g.lineTo(-7,-17); g.closePath(); });
  shape('#171114',()=>{ g.moveTo(6,-23); g.lineTo(11,-20); g.lineTo(9,-14); g.lineTo(6,-17); g.closePath(); });

  g.strokeStyle='#130d10'; g.lineWidth=5;
  g.beginPath(); g.moveTo(-6,-19); g.quadraticCurveTo(-10,-14,-9,-8+step*1.2); g.stroke();
  g.beginPath(); g.moveTo(6,-19); g.quadraticCurveTo(10,-14,9,-8-step*1.2); g.stroke();
  R(g,'#4b302b',-11,-9+step*1.2,4,3); R(g,'#4b302b',7,-9-step*1.2,4,3);
  for(const x of [-11,-8,8,11]) R(g,'#c7b9a2',x,-7+(x<0?step:-step),1,3);

  for(const x of [-5,1,6]){
    R(g,'#511117',x,-20+(x%2),2,8+Math.abs(x)%3);
    R(g,'#a31d25',x,-18+(x%2),1,4+Math.abs(x)%2);
  }
  R(g,'#d33a32',-4,-18,1,2); R(g,'#d33a32',3,-13,1,2);
  R(g,'#8e2025',-2,-16,5,1); R(g,'#2c1719',-2,-12,7,1);
  R(g,'#c5b69d',-4,-18,2,1); R(g,'#c5b69d',3,-14,2,1);

  shape('#090609',()=>{ g.moveTo(-5,-31); g.quadraticCurveTo(-10,-33,-12,-39); g.quadraticCurveTo(-14,-44,-10,-47); g.quadraticCurveTo(-10,-40,-4,-38); g.lineTo(-1,-33); g.closePath(); });
  shape('#292023',()=>{ g.moveTo(-5,-31); g.quadraticCurveTo(-9,-34,-11,-40); g.quadraticCurveTo(-12,-43,-10,-45); g.quadraticCurveTo(-10,-39,-4,-36); g.closePath(); });
  shape('#090609',()=>{ g.moveTo(2,-32); g.quadraticCurveTo(8,-36,9,-42); g.quadraticCurveTo(11,-47,15,-46); g.quadraticCurveTo(11,-43,12,-38); g.lineTo(7,-32); g.closePath(); });
  shape('#332629',()=>{ g.moveTo(3,-32); g.quadraticCurveTo(8,-36,10,-42); g.quadraticCurveTo(12,-44,14,-45); g.quadraticCurveTo(10,-40,11,-37); g.lineTo(6,-32); g.closePath(); });
  g.strokeStyle='#a89a83'; g.lineWidth=1;
  g.beginPath(); g.moveTo(-8,-35); g.quadraticCurveTo(-12,-40,-10,-44); g.stroke();
  g.beginPath(); g.moveTo(6,-35); g.quadraticCurveTo(11,-39,13,-44); g.stroke();

  shape('#09070a',()=>{ g.moveTo(-6,-33); g.quadraticCurveTo(-9,-29,-7,-24); g.lineTo(-3,-21); g.lineTo(5,-22); g.lineTo(9,-26); g.quadraticCurveTo(8,-32,4,-34); g.closePath(); });
  shape('#82715e',()=>{ g.moveTo(-5,-32); g.quadraticCurveTo(-7,-29,-5,-25); g.lineTo(1,-23); g.lineTo(7,-26); g.lineTo(6,-31); g.quadraticCurveTo(1,-34,-5,-32); g.closePath(); });
  shape('#b2a28a',()=>{ g.moveTo(-3,-32); g.lineTo(2,-32); g.lineTo(5,-29); g.lineTo(1,-27); g.lineTo(-4,-28); g.closePath(); });
  shape('#342326',()=>{ g.moveTo(-7,-30); g.lineTo(-11,-28); g.lineTo(-8,-26); g.lineTo(-5,-28); g.closePath(); });
  shape('#342326',()=>{ g.moveTo(6,-30); g.lineTo(10,-28); g.lineTo(8,-25); g.lineTo(5,-28); g.closePath(); });
  R(g,'#13090d',-3,-30,4,4); R(g,'#13090d',3,-30,4,4);
  R(g,'#ff211d',-2,-29,2,2); R(g,'#ff211d',4,-29,2,2);
  R(g,'#ffd9a1',-1,-29,1,1); R(g,'#ffd9a1',5,-29,1,1);
  shape('#291719',()=>{ g.moveTo(1,-27); g.lineTo(9,-27); g.lineTo(10,-24); g.lineTo(4,-22); g.lineTo(0,-24); g.closePath(); });
  R(g,'#080609',5,-26,5,3); R(g,'#9b2528',7,-27,3,1);
  R(g,'#d8c8ab',6,-25,1,2); R(g,'#d8c8ab',9,-25,1,2);
  R(g,'#4b0d13',3,-22+jaw,7,2); R(g,'#090609',3,-21+jaw,7,2);
  R(g,'#dbc9aa',4,-21+jaw,1,2); R(g,'#dbc9aa',8,-21+jaw,1,2);
  R(g,'#a71e26',4,-20+jaw,1,4); R(g,'#671117',8,-19+jaw,1,3);
  R(g,'#de3730',5,-18+jaw,1,2);

  R(g,'#4d1218',-7,-25,1,6); R(g,'#a92329',-7,-22,1,4);
  R(g,'#7f171d',-4,-23,1,3); R(g,'#c12a2b',-4,-22,1,2);
  R(g,'#4d1218',8,-24,1,6); R(g,'#a92329',8,-21,1,3);
  R(g,'#d03a32',-7,-17,1,2); R(g,'#d03a32',8,-18,1,2);
  R(g,'#5c1118',-3,-10,1,5); R(g,'#a81d25',-3,-8,1,3);
  R(g,'#601018',4,-12,1,6); R(g,'#b52b2e',4,-10,1,3);
  R(g,'#cf3931',-2,-6,1,2); R(g,'#cf3931',5,-7,1,2);
  g.restore();
}

function camera(){
  return { x:clamp(L.p.x-VW/2,0,L.map.w*T-VW), y:clamp(L.p.y-VH/2,0,L.map.h*T-VH) };
}
function drawItem(g,icon,x,y){
  const b=Math.sin(clock*3+x)*1.5; y+=b;
  if(icon==='fuel'){ R(g,'#c0392b',x-5,y-5,10,11); R(g,'#7d251b',x-3,y-8,4,3); R(g,'#f2d16b',x-3,y-2,6,2); }
  if(icon==='map'){ R(g,'#e8d8a8',x-6,y-5,12,10); R(g,'#8a6d45',x-4,y-2,7,1); R(g,'#8a6d45',x-2,y+1,6,1); R(g,'#b8403a',x+2,y-3,2,2); }
  if(icon==='fuse'){ R(g,'#c9ced6',x-6,y-3,3,6); R(g,'#c9ced6',x+3,y-3,3,6); R(g,'#ffd166',x-3,y-2,6,4); }
  if(icon==='key'){ R(g,'#d99a4e',x-6,y-3,6,6); R(g,'#2a1d10',x-4,y-1,2,2); R(g,'#d99a4e',x,y-1,7,2); R(g,'#d99a4e',x+4,y+1,2,3); }
  if(icon==='bell'){ R(g,'#e6edf5',x-3,y-6,6,3); R(g,'#e6edf5',x-5,y-3,10,6); R(g,'#aab6c6',x-6,y+3,12,2); R(g,'#e6edf5',x-1,y+5,2,2); }
  if(icon==='flare'){ R(g,'#a92628',x-3,y-5,6,10); R(g,'#d94737',x-2,y-7,4,3); R(g,'#f1c374',x-1,y-8,2,2); R(g,'#67181d',x-2,y+4,4,2); }
  if(icon==='reel'){ E(g,'#3c3030',x,y,6,6); E(g,'#b47a4e',x,y,4,4); E(g,'#211a1a',x,y,2,2); R(g,'#d0b58a',x+4,y-2,4,2); }
  if(icon==='tags'){ R(g,'#9b8a68',x-5,y-4,9,7); R(g,'#d4c398',x-3,y-3,7,6); R(g,'#78674c',x+2,y+1,3,5); E(g,'#312c29',x,y-1,1,1); }
  if(icon==='medicine'){ R(g,'#8e302b',x-4,y-4,8,9); R(g,'#d7d0bc',x-3,y-3,6,6); R(g,'#527159',x-2,y-6,4,3); R(g,'#b4312d',x-1,y-1,2,4); R(g,'#b4312d',x-2,y,4,2); }
  if(icon==='charm'){ R(g,'#b7b9aa',x-1,y-6,2,3); E(g,'#d7d2bd',x,y,4,4); E(g,'#4e5960',x,y,2,2); R(g,'#a72a2a',x-1,y+4,2,3); }
}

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

function drawWorld(){
  const C=L.C, p=L.p, m=L.m, cam=camera(), cx=Math.round(cam.x), cy=Math.round(cam.y);
  ctx.save(); if(shake>0) ctx.translate(Math.round(rnd(-3,3)*Math.min(1,shake*2)),Math.round(rnd(-2,2)*Math.min(1,shake*2)));
  R(ctx,'#000',-5,-5,VW+10,VH+10);
  for(let y=Math.floor(cy/T);y<=Math.floor((cy+VH)/T);y++)for(let x=Math.floor(cx/T);x<=Math.floor((cx+VW)/T);x++){
    const c=tileAt(x,y), sx=x*T-cx, sy=y*T-cy;
    if(c!=='X') ctx.drawImage(tileImg(c,(x*7+y*13+(x*y)%3)%4,L.ci),sx,sy);
    if(c==='~'&&((x+y+Math.floor(clock*3))%5===0)){ ctx.fillStyle='rgba(190,205,194,.36)'; ctx.fillRect(sx+((Math.floor(clock*11)+x*3)%10),sy+5+(y%5),4,1); }
    if(c==='F'&&(Math.floor(clock*2+x+y)%9===0)){ ctx.fillStyle='rgba(193,157,86,.65)'; ctx.fillRect(sx+4+(x%5),sy+4+(y%7),1,3); }
  }
  // lối thoát
  const ex=L.map.exit.x*T+8-cx, ey=L.map.exit.y*T+8-cy;
  if(L.ci===0){ R(ctx,'#15151b',ex-14,ey-7,28,14); R(ctx,'#7a8899',ex-12,ey-9,24,12); R(ctx,'#2b3a4e',ex-8,ey-8,16,5); R(ctx,'#0b0b0f',ex-11,ey+3,6,5); R(ctx,'#0b0b0f',ex+5,ey+3,6,5); if(L.escape){ R(ctx,'#fff3b0',ex-14,ey-3,3,4); R(ctx,'#fff3b0',ex+11,ey-3,3,4);} }
  else if(L.ci===3){ R(ctx,'#110e0a',ex-16,ey-14,32,28); R(ctx,'#62462e',ex-13,ey-12,26,22); R(ctx,'#38271e',ex-10,ey-9,20,17); R(ctx,'#0b0809',ex-7,ey-4,14,13); for(let y=0;y<4;y++) R(ctx,'#91704a',ex-13,ey+5+y*3,26-y*4,1); R(ctx,'#d4ad61',ex+8,ey-2,2,2); if(L.escape) R(ctx,'#f1d27c',ex-2,ey+7,4,2); }
  else if(L.ci===4){ R(ctx,'#09080d',ex-18,ey-13,36,28); E(ctx,'#453a49',ex,ey-1,18,14); E(ctx,'#07070b',ex,ey+1,13,12); for(const x of [-14,-8,8,14]){ R(ctx,'#777083',ex+x,ey-13,2,8); R(ctx,'#302c37',ex+x-2,ey-6,5,3); } R(ctx,L.escape?'#9fffd0':'#19141d',ex-6,ey-6,12,17); if(L.escape){ R(ctx,'#d9f2cf',ex-9,ey-3,2,3); R(ctx,'#d9f2cf',ex+7,ey-3,2,3); } }
  else { R(ctx,'#8b8f9c',ex-12,ey-14,5,22); R(ctx,'#8b8f9c',ex+7,ey-14,5,22); R(ctx,'#a9adb8',ex-13,ey-18,26,5); R(ctx,L.escape?'#9fffd0':'#1a1216',ex-7,ey-13,14,21); }
  for(const it of L.items) if(!it.got) drawItem(ctx,C.icon,it.x*T+8-cx,it.y*T+8-cy);
  if(L.sideQuest&&L.sideQuest.accepted&&!L.sideQuest.turnedIn) for(const it of L.sideItems) if(!it.got) drawItem(ctx,C.sideQuest.icon,it.x*T+8-cx,it.y*T+8-cy);
  for(const b of L.bats) if(!b.got){ const x=b.x*T+8-cx,y=b.y*T+8-cy; R(ctx,'#101014',x-3,y-5,7,11); R(ctx,'#62d46b',x-2,y-3,5,7); R(ctx,'#e8e8e8',x-1,y-5,3,2); }
  for(const s of L.rocks) if(!s.got){ const x=s.x*T+8-cx,y=s.y*T+8-cy; E(ctx,'#101014',x,y+2,5,4); E(ctx,'#9aa0aa',x,y+1,4,3); }
  const actors=[];
  if(!p.hidden) actors.push({z:p.y,f:()=>{ E(ctx,'rgba(0,0,0,.4)',p.x-cx,p.y-cy+5,7,2.5); drawPlayer(ctx,p.x-cx,p.y-cy+1,p.ang,p.moving); }});
  for(const v of L.vy) if(!v.gone) actors.push({z:v.y,f:()=>{ const x=v.x-cx,y=v.y-cy; if(!v.tells.includes('shadow')) E(ctx,'rgba(0,0,0,.55)',x+4,y+6,9,3); drawPerson(ctx,x,y+1,Math.atan2(p.y-v.y,p.x-v.x),false,VY_PAL);
      if(!v.tells.includes('breath')&&(clock%2.2)<1){ const k=clock%2.2; ctx.globalAlpha=.55*(1-k); E(ctx,'#e8f2ff',x+6+k*7,y-12-k*5,1.5+k*3,1.5+k*2); ctx.globalAlpha=1; } }});
  if(L.sideCharacter&&!L.sideCharacter.gone) actors.push({z:L.sideCharacter.y*T+8,f:()=>{ const x=L.sideCharacter.x*T+8-cx,y=L.sideCharacter.y*T+8-cy; E(ctx,'rgba(0,0,0,.55)',x,y+5,8,3); drawQuestCharacter(ctx,x,y+1,L.ci); if(!L.sideQuest.accepted){ R(ctx,'#e4c879',x-2,y-40,5,5); R(ctx,'#e4c879',x-1,y-33,3,2); } }});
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
  for(let y=Math.max(0,Math.floor(cy/T));y<=Math.min(L.map.h-1,Math.floor((cy+VH)/T));y++)for(let x=Math.max(0,Math.floor(cx/T));x<=Math.min(L.map.w-1,Math.floor((cx+VW)/T));x++){
    const tile=tileAt(x,y);
    if(tile==='p') hole(x*T+8-cx,y*T+8-cy,26+Math.sin(clock*8)*3,.92);
    else if(tile==='x') hole(x*T+8-cx,y*T+8-cy,18,.74);
  }
  for(const it of L.items) if(!it.got) hole(it.x*T+8-cx,it.y*T+8-cy,16+Math.sin(clock*4)*3,.75);
  if(L.sideQuest&&L.sideQuest.accepted&&!L.sideQuest.turnedIn) for(const it of L.sideItems) if(!it.got) hole(it.x*T+8-cx,it.y*T+8-cy,13+Math.sin(clock*4)*2,.65);
  if(L.sideCharacter&&!L.sideCharacter.gone) hole(L.sideCharacter.x*T+8-cx,L.sideCharacter.y*T+8-cy-8,12,.45);
  for(const b of L.bats) if(!b.got) hole(b.x*T+8-cx,b.y*T+8-cy,9,.5);
  if(L.escape) hole(ex,ey,34,.9);
  // rọi trúng nó thì thấy cả thân trên, không bị cắt ngang bởi bóng cây
  if(p.light&&!p.hidden&&L.grace<=0&&dist(m,p)<130&&Math.abs(angDiff(Math.atan2(m.y-p.y,m.x-p.x),p.ang))<.55&&los(p,m)) hole(m.x-cx,m.y-cy-19,25,.75);
  ctx.drawImage(darkC,0,0);
  if(C.weather==='fog'){ for(let i=0;i<8;i++){ const x=((i*97+clock*(5+i)-cx*.5)%(VW+160)+VW+160)%(VW+160)-80, y=((i*61-cy*.5)%VH+VH)%VH, alpha=C.fog?.095:.055; const g=ctx.createRadialGradient(x,y,2,x,y,72); g.addColorStop(0,`rgba(170,185,200,${alpha})`); g.addColorStop(1,'rgba(170,185,200,0)'); ctx.fillStyle=g; ctx.fillRect(x-72,y-72,144,144); } }
  if(C.weather==='rain'){
    ctx.strokeStyle='rgba(162,185,194,.24)'; ctx.lineWidth=1; ctx.beginPath();
    for(let i=0;i<34;i++){ const x=(i*47+clock*(54+i%7))%(VW+24)-12,y=(i*71+clock*(88+i%5))%(VH+18)-9; ctx.moveTo(x,y); ctx.lineTo(x-3,y+8); }
    ctx.stroke();
  }
  if(C.weather==='embers'){
    for(let i=0;i<12;i++){ const x=(i*37+clock*(5+i%4))%VW,y=VH-((i*29+clock*(9+i%3))%VH); ctx.fillStyle=i%3?'rgba(207,118,54,.44)':'rgba(224,177,96,.58)'; ctx.fillRect(x,y,1,1); }
  }
  if(C.weather==='drips'&&Math.sin(clock*1.7)>.94){ const x=(Math.floor(clock*17)%VW),y=(Math.floor(clock*31)%28); ctx.fillStyle='rgba(186,174,197,.45)'; ctx.fillRect(x,y,1,3); ctx.fillRect(x-1,y+3,3,1); }

  /* --- những thứ phát sáng trong tối --- */
  const eyes=(x,y,col,al)=>{ ctx.globalAlpha=al; R(ctx,col,Math.round(x)-3,Math.round(y),2,2); R(ctx,col,Math.round(x)+2,Math.round(y),2,2); ctx.globalAlpha=1; };
  if(L.grace<=0&&dist(m,p)<175&&los(p,m)){
    const facing=Math.abs(angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang))<1.5;
    if(facing) eyes(m.x-cx+(Math.cos(m.ang)<0?-2:2),m.y-cy-28,m.state==='chase'?'#ff2a2a':'#ffd23f',(clock%3.7<.14)?0:1);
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
  if(L.sideQuest&&!L.sideQuest.turnedIn){
    const got=L.sideItems.filter(i=>i.got).length;
    const sideTarget=L.sideQuest.accepted&&got>=L.C.sideQuest.need?L.sideCharacter:L.sideQuest.accepted?L.sideItems.filter(i=>!i.got).sort((a,b)=>dist(a,p)-dist(b,p))[0]:L.sideCharacter;
    if(sideTarget) arrow({x:sideTarget.x*T+8,y:sideTarget.y*T+8},'#75d6b2',px,py,34);
  }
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
  canvas.width=288; canvas.height=160;
  const g=canvas.getContext('2d'), r=rng((CHAPTERS[chapter]?CHAPTERS[chapter].seed:11)+701);
  g.imageSmoothingEnabled=false;
  R(g,'#070a10',0,0,288,160);
  R(g,['#101522','#0d1414','#11110f','#17120f','#100e17'][chapter],0,0,288,99);
  R(g,'#d4cbb0',222,19,12,12); R(g,'#75746b',224,20,8,8);
  for(let layer=0;layer<3;layer++){
    const base=78+layer*8, col=['#10171b','#0b1112','#080a0b'][layer];
    for(let i=0;i<20;i++){
      const x=(i*47+layer*19)%312-12, h=20+(i*29+chapter*17+layer*13)%45;
      g.fillStyle=col; g.beginPath(); g.moveTo(x,base-h); g.lineTo(x+18,base+8); g.lineTo(x-18,base+8); g.fill();
      R(g,col,x-3,base,6,32);
    }
  }
  R(g,'#171716',0,87,288,73);

  if(chapter===1){
    g.fillStyle='#181b15'; g.beginPath(); g.moveTo(112,82); g.lineTo(176,82); g.lineTo(270,160); g.lineTo(18,160); g.closePath(); g.fill();
    for(let y=93;y<158;y+=12){ const half=31+(y-82)*1.1; R(g,'#32342a',144-half,y,half*2,1); }
    R(g,'#5c4531',42,39,34,39); R(g,'#987850',47,43,23,17); R(g,'#18120e',57,52,9,13);
    R(g,'#d3c4a0',53,47,3,2); R(g,'#d3c4a0',62,47,3,2);
    R(g,'#9b3029',56,77,4,2);
  }else if(chapter===2){
    R(g,'#22231f',0,94,288,66);
    for(let x=10;x<288;x+=28) { R(g,'#55483b',x,77,4,55); R(g,'#73604c',x+4,81,18,3); }
    R(g,'#71634f',105,53,78,50); R(g,'#332c25',111,59,66,44); R(g,'#8c7960',119,65,49,31);
    R(g,'#130f0d',134,66,25,37); R(g,'#c9b991',140,78,3,2);
    R(g,'#a6342b',127,103,43,3);
  }else if(chapter===3){
    R(g,'#25201c',0,89,288,71);
    R(g,'#594231',74,42,140,61); R(g,'#32251e',64,51,160,52);
    g.fillStyle='#211916'; g.beginPath(); g.moveTo(62,52); g.lineTo(145,20); g.lineTo(226,52); g.closePath(); g.fill();
    R(g,'#514137',119,62,52,42); R(g,'#110e0d',128,67,34,36);
    R(g,'#bd3327',130,107,30,3); R(g,'#ea4c35',132,111,26,2);
    R(g,'#080808',137,121,15,39); R(g,'#83251f',138,121,13,39);
    for(let y=124;y<158;y+=7) R(g,'#c1352c',138,y,13,2);
    R(g,'#a84332',102,73,4,4); R(g,'#a84332',182,73,4,4);
  }else{
    R(g,'#17131c',0,87,288,73);
    for(let y=88;y<151;y+=10) R(g,'#25202a',0,y,288,2);
    g.fillStyle='#050507'; g.beginPath(); g.moveTo(95,105); g.lineTo(143,55); g.lineTo(193,105); g.lineTo(193,160); g.lineTo(95,160); g.closePath(); g.fill();
    R(g,'#665848',91,102,7,58); R(g,'#665848',191,102,7,58);
    for(const x of [115,139,163]){ R(g,'#b9a36b',x,78,2,15); R(g,'#e1cc91',x-3,91,8,7); R(g,'#927b4d',x-4,98,10,2); }
    R(g,'#bd2825',136,119,15,2); R(g,'#72191d',132,129,24,5);
    R(g,'#d5c7a6',135,140,4,2); R(g,'#d5c7a6',149,140,4,2);
  }

  for(let i=0;i<170;i++){
    const x=r()*288|0,y=r()*160|0;
    R(g,r()<.55?'rgba(220,218,202,.22)':'rgba(0,0,0,.32)',x,y,1+r()*2|0,1);
  }
  const shade=g.createRadialGradient(144,78,28,144,78,190);
  shade.addColorStop(0,'rgba(0,0,0,0)'); shade.addColorStop(1,'rgba(0,0,0,.72)');
  g.fillStyle=shade; g.fillRect(0,0,288,160);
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
  R(g,'#0b1119',0,0,w,h); R(g,'#131c22',0,h-24,w,24);
  if(lit){ const gr=g.createRadialGradient(w/2,h/2,6,w/2,h/2,w*.55); gr.addColorStop(0,'rgba(255,236,180,.30)'); gr.addColorStop(1,'rgba(255,236,180,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); }
  if(!v.tells.includes('shadow')) E(g,'rgba(0,0,0,.75)',w/2+30,h-13,34,6);
  drawPerson(g,w/2,h-22,1.57,false,VY_PAL,4);
  if(lit&&v.tells.includes('eyes')){ R(g,'#ffe14a',w/2-8,h-22-52,5,8); R(g,'#ffe14a',w/2+3,h-22-52,5,8); }
  if(!v.tells.includes('breath')){ const k=(clock%2.2)/1.4; if(k<1){ g.globalAlpha=.65*(1-k); E(g,'#e8f2ff',w/2+17+k*28,h-61-k*9,4+k*11,3+k*7); g.globalAlpha=1; } }
}
