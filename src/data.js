'use strict';
const T=16, VW=288, VH=168;

/* ====== ĐỘ KHÓ THEO CHƯƠNG ======
   speed: tốc độ tuần tra · chase: tốc độ rượt · sight: tầm nhìn · hear: độ thính
   notice: giây để nó nhận ra bạn · drain: pin tụt mỗi giây · grace: giây yên tĩnh đầu chương */
const CHAPTERS=[
 { name:'The Old Bridge', item:'gas can', items:'gas cans', icon:'fuel', need:3, w:44,h:34, seed:11,
   speed:30, chase:66, sight:76, hear:.75, notice:1.15, drain:.55, grace:25, batteries:5, stones:3, cabins:0, lure:false, vy:0, weather:'rain',
   sideQuest:{title:'The Last Call',giver:'Ranger Hale',item:'flare cartridges',icon:'flare',need:2,reward:{battery:28,stones:1},intro:'My radio died out by the creek. Bring back two flare cartridges before the fog swallows the bridge.',scare:'A flare burns red between the trees. No one is holding it.'},
   exit:'Get back to the car by the bridge',
   teach:['Move with WASD or the arrow keys. Hold SHIFT to run (very loud). Hold C to sneak.',
          'F turns the flashlight on or off. It helps you see, but it also helps IT see you.',
          'Press E next to a bush, hollow log or wardrobe to hide. When it comes close, HOLD SPACE to hold your breath.'],
   intro:['11:47 PM. The car dies right at the old bridge. Phone signal: none.',
          'Vy took her phone and went to find help. "Ten minutes," she joked. "If I don’t come back, feed Biscuit for me."',
          'It has been an hour. Find the 3 spare gas cans nearby, get the engine running... then go find Vy.'],
   outro:['The engine starts. The headlights sweep across the tree line.','Vy is standing there with her back to you. Then she walks straight into the woods.','You turn off the engine, grab your flashlight and follow.'] },
 { name:'The Whispering Woods', item:'map piece', items:'map pieces', icon:'map', need:4, w:50,h:38, seed:23,
   speed:35, chase:72, sight:86, hear:.9, notice:.95, drain:.7, grace:18, batteries:5, stones:4, cabins:0, lure:true, vy:0, weather:'fog',
   sideQuest:{title:'Lost Signal',giver:'Mara',item:'camera reels',icon:'reel',need:3,reward:{battery:35},intro:'I left my camera reels along the old trail. They caught something following us. Please find them.',scare:'The camera clicks by itself. Something is standing behind you.'},
   exit:'Reach the stone gate to the north',
   teach:['NEW: It can copy Vy’s voice to lure you closer. Don’t trust the calls.',
          'NEW: Press Q to throw a rock. It will go to check the noise.'],
   intro:['Every trail in these woods looks the same. Torn pieces of a map are pinned to the trees.',
          'Find all 4 pieces to learn the way to the camp up north.','Somewhere, Vy’s voice calls your name. Then it says it again, exactly the same way, beat for beat.'],
   outro:['The map leads to a summer camp that closed in 1998.','Someone has just carved into the gate: "IT CAN BORROW FACES."'] },
 { name:'The Abandoned Camp', item:'fuse', items:'fuses', icon:'fuse', need:5, w:54,h:40, seed:37,
   speed:39, chase:78, sight:94, hear:1.0, notice:.8, drain:.85, grace:14, batteries:5, stones:4, cabins:3, lure:true, vy:3, weather:'embers',
   sideQuest:{title:'The Last Shift',giver:'Guard Ellis',item:'dog tags',icon:'tags',need:3,reward:{stones:2,battery:15},intro:'The night guard hid his dog tags around the cabins. Bring them back. If you hear my voice outside, stay inside.',scare:'A cabin door slams shut. The guard is still standing beside you.'},
   exit:'Open the electric gate at the far end of camp',
   teach:['NEW: You may meet "Vy". She might be real. She might not.',
          'Check her breath in the cold air, her shadow, and her eyes under your light. Ask about shared memories. Press J for your journal.'],
   intro:['The camp gate has no power. You need 5 fuses to open it.','The night guard’s log reads: "Last night, TWO kids with the same name were standing at the door."'],
   outro:['The gate screeches and swings open.','The dirt road leads to a farm. It reeks of goat.'] },
 { name:'The Foggy Farm', item:'rusty key', items:'rusty keys', icon:'key', need:5, w:56,h:42, seed:51,
   speed:43, chase:84, sight:104, hear:1.12, notice:.65, drain:1.0, grace:10, batteries:4, stones:3, cabins:2, lure:true, vy:2, fog:true, weather:'fog',fields:true,
   sideQuest:{title:'Medicine for the Cellar',giver:'An',item:'medicine bottles',icon:'medicine',need:3,reward:{battery:35},intro:'I hid medicine in the barn before it came. Please bring the bottles back. Something keeps knocking under the floor.',scare:'Three knocks answer from beneath the dirt.'},
   exit:'Open the cellar door under the barn',
   teach:['NEW: Fog weakens your flashlight, and batteries are harder to find.','The fake is getting harder to spot. It makes fewer mistakes.'],
   intro:['The cellar door under the barn has 5 locks. Something is knocking from below.','Three knocks, a pause, then two. That is how Vy always knocks on your door.'],
   outro:['The last lock drops to the floor.','Stone stairs lead deep underground. There is candlelight below.'] },
 { name:'The Lair', item:'silver bell', items:'silver bells', icon:'bell', need:6, w:58,h:44, seed:77,
   speed:47, chase:90, sight:112, hear:1.22, notice:.55, drain:1.1, grace:8, batteries:5, stones:4, cabins:0, lure:true, vy:1, cave:true, weather:'drips',finale:true,
   sideQuest:{title:'The Caretaker’s Vow',giver:'The Caretaker',item:'silver charms',icon:'charm',need:3,reward:{stones:2,battery:20},intro:'I cannot silence the bells with empty hands. Bring me the three charms hidden in these tunnels.',scare:'A bell rings right beside your ear. Nothing is there.'},
   exit:'Run for the cave entrance',
   teach:['FINAL CHAPTER: Collect all 6 silver bells and two "Vys" will appear. Only ONE is real.'],
   intro:['Long ago, people hung silver bells to keep it in this cave. Someone has taken them all down.','Gather all 6 bells. Then find Vy. Then run.'],
   outro:[] }
];

/* Kỷ niệm: đáp án đúng luôn nằm trong lời dẫn hoặc sổ tay */
const MEMORIES=[
 {q:'What’s your dog’s name?', right:'Biscuit. You promised to feed him, remember?', wrong:['Pepper. Did you forget?','My dog...? Oh. Max.'], fact:'Vy’s dog is named Biscuit.'},
 {q:'How do you knock on my door?', right:'Three knocks, a pause, then two.', wrong:['Two knocks, a pause, then three.','I don’t knock. I call your name.'], fact:'Vy’s knock: three, pause, two.'},
 {q:'What scares you the most?', right:'Caterpillars. Don’t even mention them.', wrong:['The dark... I’m scared of the dark.','Nothing scares me. Come here.'], fact:'Vy isn’t scared of ghosts, only caterpillars.'},
 {q:'What did I give you for your last birthday?', right:'The duck keychain.', wrong:['A bracelet. It was lovely.','A present... a nice present. Come here, I’ll show you.'], fact:'For Vy’s birthday, you gave her a duck keychain.'}
];

const LURES=['"Minh... come here."','"I twisted my ankle..."','"Minh... come here."','"Don’t turn off the light. I can’t see you."','"It’s safe over here."','"Why are you hiding from me?"'];

/* ====== SINH BẢN ĐỒ (cố định theo hạt giống) ======
   # cây/đá  . đất  : lối mòn  ~ nước  = cầu  W tường  _ sàn nhà
   b bụi rậm  l khúc gỗ rỗng  c tủ  t cành khô  T lều  p lửa trại
   F ruộng ngô  x tinh thể hang động */
function rng(seed){ return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296; }
const SOLID=new Set(['#','~','W','c','l','T','x','X']);
const OPAQUE=new Set(['#','W','T','x','X','F']);
function makeMap(ci){
  const C=CHAPTERS[ci], w=C.w, h=C.h, r=rng(C.seed);
  const g=Array.from({length:h},()=>Array(w).fill('#'));
  const inB=(x,y)=>x>0&&y>0&&x<w-1&&y<h-1;
  const set=(x,y,c)=>{ if(inB(x,y)) g[y][x]=c; };
  const blob=(cx,cy,rx,ry,c)=>{ for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++) if((i/(rx+.4))**2+(j/(ry+.4))**2<=1) set(cx+i,cy+j,c); };
  // lưới các khoảng trống, xê dịch ngẫu nhiên
  const cols=C.cave?5:Math.min(6,Math.max(4,Math.round(w/10))), rows=Math.min(5,Math.max(4,Math.round(h/9))), nodes=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    nodes.push({i,j,x:Math.round(4+i*(w-9)/(cols-1)+(r()*3-1.5)), y:Math.round(4+j*(h-9)/(rows-1)+(r()*3-1.5))});
  }
  for(const n of nodes) blob(n.x,n.y,2+(r()*2|0),2+(r()*2|0),'.');
  const carve=(a,b,c,wd)=>{ let x=a.x,y=a.y; let guard=0;
    while((x!==b.x||y!==b.y)&&guard++<300){ for(let j=0;j<wd;j++)for(let i=0;i<wd;i++) set(x+i,y+j,c);
      if(x!==b.x&&(y===b.y||r()<.55)) x+=Math.sign(b.x-x); else y+=Math.sign(b.y-y); } };
  const at=(i,j)=>nodes[j*cols+i];
  // nối thành lưới có vòng lặp để luôn có đường chạy vòng
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    if(i<cols-1) carve(at(i,j),at(i+1,j),':',2);
    if(j<rows-1&&(i===0||i===cols-1||r()<.7)) carve(at(i,j),at(i,j+1),':',2);
  }
  // nhà gỗ: đặt quanh các nút
  const order=nodes.map((_,k)=>k).sort(()=>r()-.5).filter(k=>nodes[k].j<rows-1&&nodes[k].j>0).concat([1,2]);
  const cabinSpots=[];
  for(let k=0;k<C.cabins&&k<order.length;k++){
    const n=nodes[order[k]], barn=C.fields&&k===0, bw=barn?10:7, bh=barn?8:6;
    const x0=Math.max(1,Math.min(w-bw-1,n.x-Math.floor(bw/2))), y0=Math.max(1,Math.min(h-bh-1,n.y-Math.floor(bh/2)));
    for(let y=y0;y<y0+bh;y++)for(let x=x0;x<x0+bw;x++) set(x,y,(x===x0||x===x0+bw-1||y===y0||y===y0+bh-1)?'W':'_');
    const doorX=x0+Math.floor(bw/2);
    set(doorX,y0+bh-1,'_'); set(doorX,y0+bh,':'); set(doorX,y0+bh+1,':');
    if(barn){ set(doorX,y0+bh-1,'_'); set(x0+1,y0+1,'W'); set(x0+2,y0+1,'W'); set(x0+bw-2,y0+1,'W'); set(x0+bw-3,y0+1,'W'); }
    else { set(x0+1,y0+1,'c'); set(x0+bw-2,y0+bh-2,'c'); }
    cabinSpots.push({x:x0+Math.floor(bw/2),y:y0+Math.floor(bh/2)});
  }
  const start={x:at(0,rows-1).x, y:at(0,rows-1).y}, exit={x:at(cols-1,0).x, y:at(cols-1,0).y};
  const free=(x,y)=>inB(x,y)&&g[y][x]==='.';
  const walk=(x,y)=>inB(x,y)&&!SOLID.has(g[y][x]);
  // ao nước + chỗ trốn + cành khô
  const sprinkle=(c,n,test)=>{ let k=0,tries=0; while(k<n&&tries++<6000){ const x=1+(r()*(w-2)|0), y=1+(r()*(h-2)|0); if(test(x,y)&&Math.hypot(x-start.x,y-start.y)>3&&Math.hypot(x-exit.x,y-exit.y)>2){ g[y][x]=c; k++; } } };
  const roomy=(x,y)=>free(x,y)&&[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].every(([a,b])=>walk(x+a,y+b));
  if(ci===0) sprinkle('~',Math.round(w*h/90),roomy);
  else if(ci===1) sprinkle('~',Math.round(w*h/250),roomy);
  else if(ci===3) sprinkle('~',Math.round(w*h/260),roomy);
  if(ci===1) sprinkle('b',Math.round(w*h/24),free);
  else if(ci===4) sprinkle('b',Math.round(w*h/100),free);
  else sprinkle('b',Math.round(w*h/52),free);
  if(ci===1||ci===2) sprinkle('l',Math.round(w*h/130),roomy);
  else if(ci===3) sprinkle('l',Math.round(w*h/220),roomy);
  if(ci===0||ci===1||ci===2) sprinkle('t',Math.round(w*h/32),(x,y)=>walk(x,y)&&(g[y][x]==='.'||g[y][x]===':'));
  else if(ci===3) sprinkle('t',Math.round(w*h/75),(x,y)=>walk(x,y)&&(g[y][x]==='.'||g[y][x]===':'));
  if(C.fields){
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      if((g[y][x]==='.'||g[y][x]===':')&&((x%7===2&&y%5!==0)||(y%11===5&&x%3===0))) g[y][x]='F';
    }
    for(const n of nodes) for(let y=n.y-2;y<=n.y+2;y++) for(let x=n.x-2;x<=n.x+2;x++) if(g[y]&&g[y][x]==='F') g[y][x]='.';
  }
  if(ci===2){
    const camp=nodes[Math.floor(nodes.length/2)];
    if(camp){
      for(let radius=1;radius<=3;radius++) for(const [dx,dy] of [[radius,0],[-radius,0],[0,radius],[0,-radius],[radius,radius],[-radius,-radius]]){
        const x=camp.x+dx,y=camp.y+dy;
        if(g[y]&&['.',':'].includes(g[y][x])){ g[y][x]='p'; radius=4; break; }
      }
    }
    let tents=0;
    for(let n=0;n<nodes.length&&tents<3;n++){
      const tent=nodes[(n*7)%nodes.length];
      const candidates=[[4,0],[-4,0],[0,4],[0,-4],[4,2],[-4,-2],[3,3],[-3,-3],[5,0],[0,5]];
      for(const [dx,dy] of candidates){
        const x=tent.x+dx,y=tent.y+dy;
        if(g[y]&&g[y][x]==='#'&&Math.hypot(x-start.x,y-start.y)>5&&Math.hypot(x-exit.x,y-exit.y)>5){
          g[y][x]='T'; tents++; break;
        }
      }
    }
  }
  if(ci===4){
    let crystals=0;
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++) if(g[y][x]==='#'&&((x*13+y*7)%29===0)&&crystals<Math.round(w*h/160)){ g[y][x]='x'; crystals++; }
  }
  if(ci===0){ // dòng suối và cây cầu cũ
    const sy=Math.round(h*.5); for(let x=1;x<w-1;x++){ for(let y=sy;y<sy+2;y++) if(!'#Wc_'.includes(g[y][x])) g[y][x]=(x%12>=5&&x%12<=7)?'=':'~'; }
    for(let x=5;x<w-1;x+=12) for(let y=sy-3;y<sy+5;y++) for(let i=0;i<3;i++) if(x+i<w-1){ const c=g[y][x+i]; if('Wc_'.includes(c)) continue; if(y>=sy&&y<sy+2) g[y][x+i]='='; else if(SOLID.has(c)) g[y][x+i]=':'; }
  }
  // những ô đi được từ điểm xuất phát
  g[start.y][start.x]='.'; g[exit.y][exit.x]='.';
  const dist=new Int32Array(w*h).fill(-1), q=[start.x+start.y*w]; dist[q[0]]=0;
  for(let head=0;head<q.length;head++){ const k=q[head], x=k%w, y=k/w|0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a,ny=y+b,nk=nx+ny*w; if(walk(nx,ny)&&dist[nk]<0){ dist[nk]=dist[k]+1; q.push(nk); } } }
  const open=q.map(k=>({x:k%w,y:k/w|0,d:dist[k]})).filter(p=>'.:_pTxF'.includes(g[p.y][p.x]));
  return {w,h,g,start,exit,open,dist,nodes:nodes.filter(n=>dist[n.x+n.y*w]>=0),cabinSpots:cabinSpots.filter(p=>dist[p.x+p.y*w]>=0)};
}
/* rải n điểm cách xa nhau */
function spread(map,n,r,avoid,minD){
  const out=[]; const pool=map.open.filter(p=>p.d>8);
  let tries=0, need=minD;
  while(out.length<n&&tries++<4000){
    const p=pool[r()*pool.length|0];
    if(avoid.concat(out).every(o=>Math.hypot(o.x-p.x,o.y-p.y)>=need)) out.push(p);
    if(tries%300===0) need*=.8;
  }
  return out;
}
