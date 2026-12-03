/* ====== LÕI GAME ====== */
const $=s=>document.querySelector(s);
const cv=$('#screen'), ctx=cv.getContext('2d'); ctx.imageSmoothingEnabled=false;
const [darkC,dk]=(()=>{ const c=document.createElement('canvas'); c.width=VW; c.height=VH; return [c,c.getContext('2d')]; })();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rnd=(a,b)=>a+Math.random()*(b-a);
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const SAVE='tieng-goi-trong-rung-v1';
let progress={unlocked:0,easy:false,soft:false,fx:true,best:null,ends:[],language:'en'};
try{ Object.assign(progress,JSON.parse(localStorage.getItem(SAVE))||{}); }catch(e){}
const persist=()=>{ try{ localStorage.setItem(SAVE,JSON.stringify(progress)); }catch(e){} };

let mode='title', L=null, clock=0, shake=0, flash=0;
let checkpointAutoElapsed=0, checkpointAutoPoll=0;

/* ---------- độ khó: tăng theo chương VÀ theo từng món đồ ---------- */
function tuning(){
  const C=L.C, p=L.got/C.need, esc=L.escape?1:0, e=progress.easy;
  return {
    speed:C.speed*(1+.28*p+.12*esc)*(e?.85:1),
    chase:Math.min(98,C.chase*(1+.1*p+.04*esc))*(e?.87:1),
    sight:C.sight*(1+.22*p)*(e?.8:1),
    hear:C.hear*(1+.25*p+.1*esc)*(e?.8:1),
    notice:C.notice*(1-.28*p)*(e?1.5:1),
    track:clamp(.12+.5*p+.25*esc,0,.85)*(e?.6:1),   // xác suất đi tuần về phía bạn
    drain:C.drain*(e?.65:1)
  };
}
const dangerLevel=()=>L.escape?5:Math.min(4,1+Math.floor(L.got/L.C.need*4));
function audioSurfaceForTile(tile){
  if(tile==='~') return 'water';
  if(tile==='=') return 'bridge';
  if(['_','W','c','l','T'].includes(tile)) return 'wood';
  if([':', '#','x','X'].includes(tile)) return 'gravel';
  return 'grass';
}

/* ---------- tạo màn ---------- */
function newLevel(ci,cp){
  clearLightFreezeState();
  const C=CHAPTERS[ci], map=makeMap(ci), r=rng((Math.random()*1e9)|0);
  const items=cp&&Array.isArray(cp.items)?cp.items.map(i=>({...i})):spread(map,C.need,r,[map.start,map.exit],11).map(p=>({x:p.x,y:p.y,got:false}));
  const bats=cp&&Array.isArray(cp.bats)?cp.bats.map(i=>({...i})):spread(map,C.batteries,r,[map.start,...items],6).map(p=>({x:p.x,y:p.y,got:false}));
  const rocks=cp&&Array.isArray(cp.rocks)?cp.rocks.map(i=>({...i})):spread(map,C.stones,r,[map.start,...items,...bats],5).map(p=>({x:p.x,y:p.y,got:false}));
  const side=C.sideQuest;
  const sideCharacter=side?(cp&&cp.sideCharacter?{...cp.sideCharacter}:spread(map,1,r,[map.start,map.exit,...items],7)[0]):null;
  const sideItems=side?(cp&&Array.isArray(cp.sideItems)?cp.sideItems.map(i=>({...i})):spread(map,side.need,r,[map.start,map.exit,...items,...bats,...rocks,sideCharacter],10).map(p=>({x:p.x,y:p.y,got:false}))):[];
  const sideQuest=side?(cp&&cp.sideQuest?{...cp.sideQuest}:{accepted:false,turnedIn:false}):null;
  L={ ci,C,map,items,bats,rocks, got:items.filter(i=>i.got).length, escape:false, time:cp&&Number.isFinite(cp.time)?cp.time:0,
    sideCharacter,sideItems,sideQuest,
    p:{x:map.start.x*T+8,y:map.start.y*T+8,ang:-.6,pitch:0,vx:0,vy:0,battery:100,light:true,stamina:100,stones:cp&&Number.isFinite(cp.stonesHeld)?clamp(cp.stonesHeld,0,5):1,breath:100,hidden:null,holding:false,gasp:0,tired:false,stepT:0,moving:false},
    m:null, noises:[], thrown:null, vy:[], vyDone:!!(cp&&cp.vyDone), vySpawned:false, follower:null, grace:C.grace*(progress.easy?1.5:1), lureT:rnd(14,24), ev:null, evT:rnd(20,30), caption:null, msg:null, decoyEyes:null, eyeT:12 };
  if(cp&&cp.at&&Number.isFinite(cp.at.x)&&Number.isFinite(cp.at.y)){ L.p.x=cp.at.x; L.p.y=cp.at.y; L.grace=7; }
  spawnMonster(true);
  if(cp&&cp.chose){ L.chose=cp.chose; if(cp.chose!=='alone') L.follower={x:L.p.x,y:L.p.y,trail:[]}; }
  if(L.got>=C.need) completeCollection(true);
}
function checkpoint(){
  L.cp={ items:L.items.map(i=>({...i})), bats:L.bats.map(i=>({...i})), rocks:L.rocks.map(i=>({...i})), sideItems:L.sideItems.map(i=>({...i})), sideCharacter:L.sideCharacter?{...L.sideCharacter}:null, sideQuest:L.sideQuest?{...L.sideQuest}:null, time:L.time, stonesHeld:L.p.stones, vyDone:L.vyDone, chose:L.chose, at:{x:L.p.x,y:L.p.y} };
}
function saveCheckpoint(reason,options){
  const saved=SaveSystem.save(reason,options);
  if(saved) checkpointAutoElapsed=0;
  return saved;
}
function captureCheckpoint(){
  const player=L.p;
  return {
    chapter:L.ci,
    player:{x:player.x,y:player.y,angle:player.ang,battery:player.battery,stamina:player.stamina,breath:player.breath,stones:player.stones,light:player.light,tired:player.tired},
    items:L.items.map(({x,y,got})=>({x,y,got:!!got})),
    batteries:L.bats.map(({x,y,got})=>({x,y,got:!!got})),
    rocks:L.rocks.map(({x,y,got})=>({x,y,got:!!got})),
    sideItems:L.sideItems.map(({x,y,got})=>({x,y,got:!!got})),
    ...(L.sideCharacter?{sideCharacter:{x:L.sideCharacter.x,y:L.sideCharacter.y,gone:!!L.sideCharacter.gone}}:{}),
    ...(L.sideQuest?{sideQuest:{accepted:!!L.sideQuest.accepted,turnedIn:!!L.sideQuest.turnedIn}}:{}),
    time:L.time,
    escape:!!L.escape,
    vyDone:!!L.vyDone,
    vySpawned:!!L.vySpawned,
    vy:L.vy.map(v=>{
      const asked={};
      for(const [key,value] of Object.entries(v.asked||{})) if(typeof value==='string') asked[key]=value;
      return {x:v.x,y:v.y,real:!!v.real,tells:Array.isArray(v.tells)?v.tells.filter(t=>typeof t==='string'):[],gone:!!v.gone,asked,name:typeof v.name==='string'?v.name:''};
    }),
    ...(['real','fake','alone'].includes(L.chose)?{chose:L.chose}:{})
  };
}
function validCheckpointItems(value,ci,expected){
  if(!Array.isArray(value)||value.length!==expected) return null;
  const C=CHAPTERS[ci];
  if(!value.every(i=>i&&Number.isInteger(i.x)&&Number.isInteger(i.y)&&i.x>=0&&i.x<C.w&&i.y>=0&&i.y<C.h&&typeof i.got==='boolean')) return null;
  return value.map(({x,y,got})=>({x,y,got}));
}
function validCheckpointVy(value,ci){
  if(!Array.isArray(value)) return null;
  const C=CHAPTERS[ci];
  if(!value.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<C.w*T&&v.y>=0&&v.y<C.h*T&&typeof v.real==='boolean'&&Array.isArray(v.tells)&&v.tells.every(t=>typeof t==='string')&&v.asked&&typeof v.asked==='object'&&!Array.isArray(v.asked))) return null;
  return value.map(v=>{
    const asked={};
    for(const [key,response] of Object.entries(v.asked)) if(typeof response==='string') asked[key]=response;
    return {x:v.x,y:v.y,real:v.real,tells:v.tells.slice(),gone:!!v.gone,asked,name:typeof v.name==='string'?v.name:''};
  });
}
function applyCheckpoint(data){
  if(!data||typeof data!=='object'||Array.isArray(data)||!Number.isInteger(data.chapter)||data.chapter<0||data.chapter>=CHAPTERS.length) throw new Error('Invalid checkpoint chapter');
  const ci=data.chapter, C=CHAPTERS[ci], source=data.player&&typeof data.player==='object'&&!Array.isArray(data.player)?data.player:{};
  const cp={};
  const items=validCheckpointItems(data.items,ci,C.need), batteries=validCheckpointItems(data.batteries,ci,C.batteries), rocks=validCheckpointItems(data.rocks,ci,C.stones), sideItems=validCheckpointItems(data.sideItems,ci,C.sideQuest?C.sideQuest.need:0);
  if(items) cp.items=items;
  if(batteries) cp.bats=batteries;
  if(rocks) cp.rocks=rocks;
  if(sideItems) cp.sideItems=sideItems;
  if(data.sideCharacter&&Number.isInteger(data.sideCharacter.x)&&Number.isInteger(data.sideCharacter.y)&&data.sideCharacter.x>=0&&data.sideCharacter.x<C.w&&data.sideCharacter.y>=0&&data.sideCharacter.y<C.h) cp.sideCharacter={x:data.sideCharacter.x,y:data.sideCharacter.y,gone:data.sideCharacter.gone===true};
  if(data.sideQuest&&typeof data.sideQuest==='object') cp.sideQuest={accepted:data.sideQuest.accepted===true,turnedIn:data.sideQuest.turnedIn===true};
  cp.time=Number.isFinite(data.time)&&data.time>=0?data.time:0;
  cp.stonesHeld=Number.isFinite(source.stones)?clamp(Math.round(source.stones),0,5):1;
  cp.vyDone=data.vyDone===true;
  if(['real','fake','alone'].includes(data.chose)) cp.chose=data.chose;
  const map=makeMap(ci), x=source.x, y=source.y;
  if(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<C.w*T&&y<C.h*T&&!SOLID.has(map.g[Math.floor(y/T)][Math.floor(x/T)])) cp.at={x,y};
  stopTitleIdleEvent();
  clearKeys();
  newLevel(ci,cp);
  const p=L.p;
  if(!cp.at){ p.x=L.map.start.x*T+8; p.y=L.map.start.y*T+8; spawnMonster(true); }
  if(Number.isFinite(source.angle)) p.ang=clamp(source.angle,-Math.PI,Math.PI);
  if(Number.isFinite(source.battery)) p.battery=clamp(source.battery,0,100);
  if(Number.isFinite(source.stamina)) p.stamina=clamp(source.stamina,0,100);
  if(Number.isFinite(source.breath)) p.breath=clamp(source.breath,0,100);
  if(Number.isFinite(source.stones)) p.stones=clamp(Math.round(source.stones),0,5);
  if(typeof source.light==='boolean') p.light=source.light&&p.battery>0;
  if(typeof source.tired==='boolean') p.tired=source.tired;
  p.hidden=null; p.holding=false; p.gasp=0; p.stepT=0; p.moving=false; p.vx=0; p.vy=0;
  if(typeof data.escape==='boolean') L.escape=data.escape;
  if(L.escape&&!Number.isFinite(L.pingT)) L.pingT=1.5;
  L.vyDone=data.vyDone===true;
  const vy=validCheckpointVy(data.vy,ci);
  if(vy) L.vy=vy;
  else if(!C.finale&&C.vy&&!L.vyDone&&L.got>=Math.min(C.vy,C.need-1)&&!L.vySpawned) spawnVy();
  L.vySpawned=typeof data.vySpawned==='boolean'?data.vySpawned:L.vy.length>0||L.vyDone;
  if(L.vy.length) L.vySpawned=true;
  L.grace=2;
  L.restoreFade=1.2;
  L.noises=[]; L.thrown=null; L.ev=null; L.caption=null; L.msg=null; L.decoyEyes=null;
  checkpoint();
  checkpointAutoElapsed=0; checkpointAutoPoll=0;
  resume();
  GameAudio.setThreat(0);
}
function checkpointIsSafe(){
  if(!L||mode!=='play'||!L.p||!L.m||L.dead||L.transition||scareT>0) return false;
  if(L.C.lightFreeze.enabled&&dist(L.m,L.p)<=L.C.lightFreeze.maxRange) return false;
  if(L.p.hidden||L.ev||L.m.state==='chase'||dist(L.m,L.p)<190) return false;
  return true;
}
function farTile(from,minPx){
  const pool=L.map.open.filter(o=>Math.hypot(o.x*T+8-from.x,o.y*T+8-from.y)>=minPx);
  const a=pool.length?pool:L.map.open; return a[Math.random()*a.length|0];
}
function spawnMonster(initial){
  const s=farTile(L.p,230);
  L.m={x:s.x*T+8,y:s.y*T+8,ang:0,state:'roam',path:[],target:null,wait:0,notice:0,lost:0,search:0,repath:0,stepT:0,stun:0,sawHide:false,sniff:0,lightSample:false,lightSampleTime:0,lightHeld:false,lightMode:'off',lightReleaseElapsed:0,lightDucked:false,lightGlitchT:0,currentSpeed:0,screamT:0,feintT:0,blinkT:0,breathT:0};
}

/* ---------- lưới ---------- */
const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=L.map.w||ty>=L.map.h)?'X':L.map.g[ty][tx];
const solidPx=(x,y)=>SOLID.has(tileAt(Math.floor(x/T),Math.floor(y/T)));
function move(e,dx,dy,rad){
  const hit=(x,y)=>solidPx(x-rad,y-rad)||solidPx(x+rad,y-rad)||solidPx(x-rad,y+rad)||solidPx(x+rad,y+rad);
  let moved=false;
  if(dx&&!hit(e.x+dx,e.y)){ e.x+=dx; moved=true; }
  if(dy&&!hit(e.x,e.y+dy)){ e.y+=dy; moved=true; }
  return moved;
}
function findPath(from,to){
  const w=L.map.w, s=Math.floor(from.x/T)+Math.floor(from.y/T)*w; let gx=Math.floor(to.x/T), gy=Math.floor(to.y/T);
  if(SOLID.has(tileAt(gx,gy))){ const n=[[0,1],[0,-1],[1,0],[-1,0]].find(([a,b])=>!SOLID.has(tileAt(gx+a,gy+b))); if(!n) return []; gx+=n[0]; gy+=n[1]; }
  const goal=gx+gy*w; if(s===goal) return [];
  const prev=new Int32Array(w*L.map.h).fill(-1); prev[s]=s; const q=[s];
  for(let h=0;h<q.length;h++){ const k=q[h]; if(k===goal) break; const x=k%w,y=k/w|0;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nk=x+a+(y+b)*w; if(!SOLID.has(tileAt(x+a,y+b))&&prev[nk]<0){ prev[nk]=k; q.push(nk); } } }
  if(prev[goal]<0) return [];
  const path=[]; for(let k=goal;k!==s;k=prev[k]) path.push({x:(k%w)*T+8,y:(k/w|0)*T+8});
  return path.reverse();
}
function los(a,b){
  const d=dist(a,b), n=Math.ceil(d/5);
  for(let i=1;i<n;i++){ const t=i/n; if(OPAQUE.has(tileAt(Math.floor((a.x+(b.x-a.x)*t)/T),Math.floor((a.y+(b.y-a.y)*t)/T)))) return false; }
  return true;
}
function castRay(x,y,a,len){
  const dx=Math.cos(a), dy=Math.sin(a);
  for(let d=3;d<len;d+=3){ if(OPAQUE.has(tileAt(Math.floor((x+dx*d)/T),Math.floor((y+dy*d)/T)))) return Math.min(len,d+9); }
  return len;
}

/* ---------- tiếng động ---------- */
function makeNoise(x,y,radius,quietRing){
  const t=tuning(); const R_=radius*t.hear;
  if(!quietRing) L.noises.push({x,y,r:R_,t:0});
  const m=L.m; if(!m||L.grace>0||m.stun>0||m.state==='chase') return;
  let d=Math.hypot(m.x-x,m.y-y); if(!los(m,{x,y})) d*=1.25;
  if(d<R_){ m.state='investigate'; m.target={x,y}; m.path=findPath(m,m.target); m.wait=0; }
}
function say(text,t=3.5){ L.msg={text,t}; }
function caption(text,t=3.2){ L.caption={text,t}; }

/* ---------- người chơi ---------- */
function updatePlayer(dt){
  const p=L.p, t=tuning(), startX=p.x, startY=p.y;
  p.vx=0; p.vy=0;
  if(p.light){ p.battery=Math.max(0,p.battery-t.drain*dt); if(p.battery<=0){ p.light=false; say('Battery dead! Find a spare.'); GameAudio.flashlight(false); } }
  if(p.gasp>0) p.gasp-=dt;
  const holding=!!keys.breath&&p.gasp<=0&&p.breath>0;
  if(p.holding!==holding) GameAudio.holdBreath(holding);
  p.holding=holding;
  if(p.holding){ p.breath-=(progress.easy?11:16)*dt; if(p.breath<=0){ p.breath=0; p.holding=false; GameAudio.holdBreath(false); p.gasp=2.2; say('You gasp for air!'); makeNoise(p.x,p.y,120); } }
  else p.breath=Math.min(100,p.breath+22*dt);
  if(keys.turnL) p.ang-=dt*2.35;
  if(keys.turnR) p.ang+=dt*2.35;
  p.ang=Math.atan2(Math.sin(p.ang),Math.cos(p.ang));
  const fwdV=(keys.up?1:0)-(keys.down?1:0), strV=(keys.right?1:0)-(keys.left?1:0);
  const dirC=Math.cos(p.ang), dirS=Math.sin(p.ang);
  let ix=dirC*fwdV-dirS*strV, iy=dirS*fwdV+dirC*strV;
  if(p.hidden){ p.moving=false; p.stamina=Math.min(100,p.stamina+16*dt); return; }
  p.moving=!!(ix||iy);
  const sneak=keys.sneak||p.holding;
  if(p.tired&&p.stamina>35) p.tired=false;
  const run=keys.run&&!sneak&&p.moving&&!p.tired;
  if(run){ p.stamina-=24*dt; if(p.stamina<=0){ p.stamina=0; p.tired=true; say('Out of breath...'); makeNoise(p.x,p.y,70); } }
  else p.stamina=Math.min(100,p.stamina+(p.moving?9:17)*dt);
  if(p.moving){
    const len=Math.hypot(ix,iy); ix/=len; iy/=len;
    const underfoot=tileAt(Math.floor(p.x/T),Math.floor(p.y/T));
    const sp=(run?102:sneak?31:p.tired?44:60)*(underfoot==='F'?.72:1)*dt;
    const before={x:p.x,y:p.y};
    move(p,ix*sp,0,4); move(p,0,iy*sp,4);
    if(mouse.t<=0) p.ang+=angDiff(Math.atan2(iy,ix),p.ang)*Math.min(1,dt*12);
    if(dist(before,p)>.05){
      p.stepT-=dt;
      const under=tileAt(Math.floor(p.x/T),Math.floor(p.y/T));
      if(p.stepT<=0){
        p.stepT=run?.24:sneak?.62:.4;
        let noiseRadius;
        if(run){ const mm=memory(); if(mm.runs<99999) mm.runs++; }
        if(under==='t'&&!sneak){ noiseRadius=run?190:130; GameAudio.branchSnap(0,noiseRadius/190); makeNoise(p.x,p.y,noiseRadius); caption('*SNAP* — you stepped on a dry branch',1.6); }
        else if(under==='F'){ noiseRadius=sneak?15:run?110:36; if(!sneak) makeNoise(p.x,p.y,noiseRadius); if(Math.random()<.14) caption('The corn rustles around you.',1.4); }
        else { noiseRadius=run?145:sneak?15:62; makeNoise(p.x,p.y,noiseRadius,sneak); }
        GameAudio.footstep(audioSurfaceForTile(under),sneak?'sneak':run?'run':'walk',0,clamp(noiseRadius/190,0,1));
      }
    }
  }
  if(dt>0){ p.vx=(p.x-startX)/dt; p.vy=(p.y-startY)/dt; }
  
  // tự nhặt pin và đá
  for(const b of L.bats) if(!b.got&&Math.hypot(b.x*T+8-p.x,b.y*T+8-p.y)<11){ b.got=true; p.battery=Math.min(100,p.battery+45); GameAudio.rustle(); say('+ Battery (flashlight recharged)'); saveCheckpoint('item',{force:true}); }
  for(const s of L.rocks) if(!s.got&&p.stones<5&&Math.hypot(s.x*T+8-p.x,s.y*T+8-p.y)<11){ s.got=true; p.stones++; GameAudio.rustle(); say('+ Rock (Q to throw)'); saveCheckpoint('item',{force:true}); }
  // tới lối thoát
  if(L.escape&&Math.hypot(L.map.exit.x*T+8-p.x,L.map.exit.y*T+8-p.y)<14) winChapter();
}
const HIDE_NAME={b:'the bush',l:'the hollow log',c:'the wardrobe'};
function nearInteract(){
  const p=L.p;
  if(p.hidden) return {type:'unhide',label:'Exit hiding'};
  for(const it of L.items) if(!it.got&&Math.hypot(it.x*T+8-p.x,it.y*T+8-p.y)<17) return {type:'item',it,label:'Pick up '+L.C.item};
  if(L.sideQuest&&L.sideQuest.accepted&&!L.sideQuest.turnedIn){
    for(const it of L.sideItems) if(!it.got&&Math.hypot(it.x*T+8-p.x,it.y*T+8-p.y)<17) return {type:'sideItem',it,label:'Pick up '+L.C.sideQuest.item};
  }
  if(L.sideCharacter&&!L.sideCharacter.gone&&dist({x:L.sideCharacter.x*T+8,y:L.sideCharacter.y*T+8},p)<24){
    const collected=L.sideItems.filter(i=>i.got).length, need=L.C.sideQuest.need;
    const label=!L.sideQuest.accepted?'Talk to '+L.C.sideQuest.giver:collected>=need?'Return items to '+L.C.sideQuest.giver:'Check in with '+L.C.sideQuest.giver;
    return {type:'sideCharacter',label};
  }
  for(const v of L.vy) if(!v.gone&&dist(v,p)<24) return {type:'vy',v,label:'Talk to "Vy"'};
  let best=null,bd=17;
  const tx=Math.floor(p.x/T), ty=Math.floor(p.y/T);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){ const c=tileAt(tx+i,ty+j); if(!HIDE_NAME[c]) continue; const d=Math.hypot((tx+i)*T+8-p.x,(ty+j)*T+8-p.y); if(d<bd+4){ bd=d; best={type:'hide',x:(tx+i)*T+8,y:(ty+j)*T+8,c,label:'Hide in '+HIDE_NAME[c]}; } }
  return best;
}
function doInteract(){
  if(mode!=='play') return; const a=nearInteract(); if(!a) return; const p=L.p, m=L.m;
  if(a.type==='hide'){
    m.sawHide=m.state==='chase'&&m.lost<.15&&dist(m,p)<95;
    p.hidden={x:a.x,y:a.y,c:a.c,fromX:p.x,fromY:p.y}; p.x=a.x; p.y=a.y; p.lightBefore=p.light; p.light=false; GameAudio.hide();
    const mm=memory(); mm.hides[a.c]=(mm.hides[a.c]||0)+1; persist();
    say(m.sawHide?'It SAW you go in!':'Hidden. Hold SPACE to hold your breath when it’s close.');
  } else if(a.type==='unhide'){ p.x=p.hidden.fromX; p.y=p.hidden.fromY; p.hidden=null; p.light=p.lightBefore&&p.battery>0; GameAudio.rustle(); }
  else if(a.type==='item'){
    a.it.got=true; L.got++; GameAudio.rustle(); shake=.25;
    // mỗi món đồ đánh thức một chuyện lạ
    setTimeout(()=>{ if(L&&mode==='play'&&!L.ev) triggerEvent(['tape','whisper','figure',progress.soft?'whisper':'face'][(L.got-1+L.ci)%4]); },1400);
    if(L.got>=L.C.need) completeCollection(false);
    else {
      say(`${L.C.items[0].toUpperCase()+L.C.items.slice(1)}: ${L.got}/${L.C.need}. It’s getting more aggressive...`,4);
      if(L.got===1) L.grace=Math.min(L.grace,3);
      playGoatmanVoice();
      // từ món thứ hai, nó được kéo về gần khu vực bạn
      if(L.got>=2&&dist(m,p)>260&&m.state!=='chase'){ const s=farTile(p,170); const near=L.map.open.filter(o=>{const d=Math.hypot(o.x*T-p.x,o.y*T-p.y); return d>150&&d<230;}); const q=near.length?near[Math.random()*near.length|0]:s; m.x=q.x*T+8; m.y=q.y*T+8; m.path=[]; m.state='roam'; }
      checkpoint();
    }
    if(!L.vySpawned&&!L.vyDone&&L.C.vy&&!L.C.finale&&L.got>=Math.min(L.C.vy,L.C.need-1)) spawnVy();
    saveCheckpoint('item',{force:true});
  } else if(a.type==='sideItem'){
    a.it.got=true; GameAudio.rustle(); shake=.12;
    const got=L.sideItems.filter(i=>i.got).length, quest=L.C.sideQuest;
    say(`${quest.item}: ${got}/${quest.need}`,3);
    if(got===quest.need){
      caption(quest.scare,3.8);
      const level=L;
      setTimeout(()=>{ if(L===level&&mode==='play'&&!L.ev) triggerEvent('figure'); },900);
      GameAudio.creak(0,.12);
    }
    checkpoint(); saveCheckpoint('item',{force:true});
  } else if(a.type==='sideCharacter'){
    const quest=L.C.sideQuest, got=L.sideItems.filter(i=>i.got).length;
    if(!L.sideQuest.accepted){
      L.sideQuest.accepted=true;
      say(`${quest.giver}: ${quest.intro}`,6);
      caption(`SIDE QUEST: ${quest.title}`,3.5);
      const level=L;
      setTimeout(()=>{ if(L===level&&mode==='play'&&!L.ev) triggerEvent('figure'); },2200);
      checkpoint(); saveCheckpoint('zone',{force:true});
    }else if(got>=quest.need){
      L.sideQuest.turnedIn=true; L.sideCharacter.gone=true;
      const reward=[];
      if(quest.reward.battery){ p.battery=Math.min(100,p.battery+quest.reward.battery); reward.push(`+${quest.reward.battery}% flashlight`); }
      if(quest.reward.stones){ const gained=Math.min(quest.reward.stones,5-p.stones); p.stones+=gained; if(gained) reward.push(`+${gained} rocks`); }
      say(`${quest.giver}: “Thank you. Take this.”${reward.length?` ${reward.join(', ')}.`:''} Side quest complete.`,5);
      GameAudio.rustle(); checkpoint(); saveCheckpoint('zone',{force:true});
    }else{
      say(`${quest.giver}: Bring back ${quest.need} ${quest.item}. (${got}/${quest.need})`,4);
    }
  } else if(a.type==='vy') talkVy(a.v);
}
function completeCollection(restoring){
  if(L.C.finale&&!L.vyDone){ spawnFinalVy(); say('All 6 bells. TWO voices that sound like Vy are calling. Follow the white arrow.',7); }
  else { startEscape(); }
  if(!restoring){ checkpoint(); playGoatmanVoice(); }
}
function startEscape(){
  L.escape=true; L.grace=0; say(`${L.C.exit.toUpperCase()}! It knows you’re trying to escape.`,6); shake=.6; L.pingT=1.5;
  saveCheckpoint('zone',{force:true});
}
function throwStone(){
  if(mode!=='play') return; const p=L.p;
  if(p.hidden){ say('You can’t throw while hiding.',2); return; }
  if(p.stones<=0){ say('You’re out of rocks.',2); return; }
  if(L.thrown) return;
  p.stones--; const len=castRay(p.x,p.y,p.ang,105)-12;
  const x1=p.x+Math.cos(p.ang)*Math.max(8,len), y1=p.y+Math.sin(p.ang)*Math.max(8,len), pan=clamp((x1-p.x)/120,-1,1);
  L.thrown={x0:p.x,y0:p.y,x1,y1,t:0}; GameAudio.rockThrow(pan);
}
function toggleLight(){
  if(mode!=='play'||L.p.hidden) return; const p=L.p;
  if(!p.light&&p.battery<=0){ say('The flashlight is dead.',2); return; }
  p.light=!p.light; GameAudio.flashlight(p.light); makeNoise(p.x,p.y,24,true);
}

/* ---------- GOATMAN ---------- */
function canSee(m,p){
  if(p.hidden) return false;
  const t=tuning(), d=dist(m,p);
  let range=t.sight*(p.light?1.35:.62)*(keys.sneak?.8:1);
  if(tileAt(Math.floor(p.x/T),Math.floor(p.y/T))==='t') range*=1;
  if(d<18) return los(m,p);
  const half=m.state==='chase'?2.4:1.05;
  return d<range&&Math.abs(angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang))<half&&los(m,p);
}
function pickRoam(){
  const m=L.m, p=L.p, t=tuning(); let q;
  if(Math.random()<Math.min(1,t.track+Math.min(.18,memory().deaths*.03))){ const near=L.map.open.filter(o=>Math.hypot(o.x*T-p.x,o.y*T-p.y)<110); q=near[Math.random()*near.length|0]; }
  if(!q) q=farTile(m,120);
  m.target={x:q.x*T+8,y:q.y*T+8}; m.path=findPath(m,m.target);
}
function chaseAim(m,p,t){
  const speed=Math.hypot(p.vx,p.vy);
  if(!p.moving||speed<18) return {x:p.x,y:p.y};
  const lead=clamp(dist(m,p)/Math.max(1,t.chase+speed)*.65,.12,.4);
  let dx=p.vx*lead, dy=p.vy*lead, length=Math.hypot(dx,dy);
  if(length>38){ dx*=38/length; dy*=38/length; }
  const target={x:p.x+dx,y:p.y+dy};
  return SOLID.has(tileAt(Math.floor(target.x/T),Math.floor(target.y/T)))?{x:p.x,y:p.y}:target;
}
function chaseNoise(m){
  let clue=null;
  for(const n of L.noises){
    if(n.beast||n.voice||n.t>.45||n.r<25||dist(m,n)>Math.min(n.r,210)) continue;
    if(!clue||n.t<clue.t) clue=n;
  }
  return clue;
}
function nextSearchTarget(m){
  const hx=Math.floor(m.hub.x/T), hy=Math.floor(m.hub.y/T), hides=[];
  for(let y=hy-5;y<=hy+5;y++)for(let x=hx-5;x<=hx+5;x++){
    const tile=tileAt(x,y);
    if(!HIDE_NAME[tile]||Math.hypot(x*T+8-m.hub.x,y*T+8-m.hub.y)>96) continue;
    const key=x+','+y;
    if(m.checkedHides.includes(key)) continue;
    m.checkedHides.push(key);
    const spots=SOLID.has(tile)?[[x,y-1],[x+1,y],[x,y+1],[x-1,y]]:[[x,y]];
    for(const [sx,sy] of spots) if(!SOLID.has(tileAt(sx,sy))){
      const habit=memory().hides[tile]||0;
      hides.push({x:sx*T+8,y:sy*T+8,w:habit*9});
    }
  }
  if(hides.length){
    hides.sort((a,b)=>(dist(m,a)-a.w)-(dist(m,b)-b.w));
    return hides[0];
  }
  const step=m.searchStep++, radius=24+(Math.floor(step/8)%3)*24, angle=(step%8)*Math.PI/4;
  const aim={x:m.hub.x+Math.cos(angle)*radius,y:m.hub.y+Math.sin(angle)*radius};
  let best=null,score=Infinity;
  for(const o of L.map.open){
    if(Math.hypot(o.x*T+8-m.hub.x,o.y*T+8-m.hub.y)>104) continue;
    const key=o.x+','+o.y;
    if(m.checkedSearch.includes(key)) continue;
    const x=o.x*T+8,y=o.y*T+8,cost=Math.hypot(x-aim.x,y-aim.y)+dist(m,{x,y})*.12;
    if(cost<score){ score=cost; best={x,y,key}; }
  }
  if(best){ m.checkedSearch.push(best.key); return {x:best.x,y:best.y}; }
  return null;
}
function follow(dt,speed){
  const m=L.m; if(!m.path.length) return true;
  const n=m.path[0], dx=n.x-m.x, dy=n.y-m.y, d=Math.hypot(dx,dy), s=speed*dt;
  if(d<=s){ m.x=n.x; m.y=n.y; m.path.shift(); } else { m.x+=dx/d*s; m.y+=dy/d*s; }
  if(d>.5) m.ang+=angDiff(Math.atan2(dy,dx),m.ang)*Math.min(1,dt*9);
  m.stepT-=dt;
  if(m.stepT<=0){ m.stepT=clamp(17/speed,.18,.55); const dd=dist(m,L.p); if(dd<230){ const v=.34*(1-dd/230), pan=clamp((m.x-L.p.x)/130,-1,1); GameAudio.footstep(audioSurfaceForTile(tileAt(Math.floor(m.x/T),Math.floor(m.y/T))),m.state==='chase'?'run':'walk',pan,v); if(dd<190) L.noises.push({x:m.x,y:m.y,r:13,t:0,beast:true}); } }
  return !m.path.length;
}
function beginChase(){
  const m=L.m; if(m.state==='chase') return;
  m.state='chase'; m.lost=0; m.lastSeen={x:L.p.x,y:L.p.y}; m.repath=0; m.notice=1; shake=.35; caption('IT SEES YOU. RUN!',2);
  m.screamT=1.15; m.feintT=3.4+Math.random()*4.2; m.wait=0;
  /* cắt hướng: nó không lao thẳng mà vòng sang sườn rồi mới áp sát */
  const side=Math.random()<.5?-1:1, off=60+Math.random()*55;
  const tx=L.p.x+Math.cos(L.p.ang+side*Math.PI/2)*off, ty=L.p.y+Math.sin(L.p.ang+side*Math.PI/2)*off;
  m.target=SOLID.has(tileAt(Math.floor(tx/T),Math.floor(ty/T)))?{x:L.p.x,y:L.p.y}:{x:tx,y:ty};
  m.path=findPath(m,m.target);
  GameAudio.roar(.85); playGoatmanVoice();
}
/* Chỉ áp dụng trong chương bật cơ chế: đèn ghìm tốc độ nhưng không dừng nó. */
function beamOnGoat(){
  const p=L&&L.p, m=L&&L.m;
  if(!p||!m||L.grace>0||!p.light||p.battery<=0||p.hidden) return false;
  return dist(m,p)<L.C.lightFreeze.maxRange&&Math.abs(angDiff(Math.atan2(m.y-p.y,m.x-p.x),p.ang))<.5&&los(p,m);
}
function resetLightFreeze(m,cfg){
  if(!m||!cfg) return;
  if(m.lightDucked){ GameAudio.unduck(cfg.unduckTime); m.lightDucked=false; }
  m.lightSample=false; m.lightSampleTime=0; m.lightHeld=false; m.lightMode='off';
  m.lightReleaseElapsed=0; m.lightGlitchT=0; m.currentSpeed=0;
}
function clearLightFreezeState(){
  if(L&&L.m&&L.C.lightFreeze) resetLightFreeze(L.m,L.C.lightFreeze);
}
function updateLightFreeze(dt,cfg){
  const m=L.m, rawLit=beamOnGoat();
  if(rawLit!==m.lightSample){ m.lightSample=rawLit; m.lightSampleTime=0; }
  else m.lightSampleTime+=dt;
  if(rawLit!==m.lightHeld&&m.lightSampleTime>=cfg.debounce){
    m.lightHeld=rawLit;
    m.lightReleaseElapsed=0;
    if(rawLit){
      m.lightMode='held'; m.lightGlitchT=0;
      GameAudio.duck(cfg.duckLevel,cfg.duckTime); m.lightDucked=true;
    }else{
      m.lightMode='warning'; m.lightGlitchT=cfg.glitchDuration;
      if(m.lightDucked){ GameAudio.unduck(cfg.unduckTime); m.lightDucked=false; }
      GameAudio.branchSnap(0,cfg.releaseCueVolume);
      GameAudio.setThreat(cfg.releaseThreat);
    }
  }
  if(m.lightHeld){
    m.lightMode='held';
    L.p.battery=Math.max(0,L.p.battery-dt*cfg.holdBatteryDrain);
    return cfg.creepMult;
  }
  if(m.lightMode==='warning'){
    m.lightReleaseElapsed+=dt;
    if(m.lightReleaseElapsed>=cfg.reactionDelay){ m.lightMode='ramp'; m.lightReleaseElapsed=0; }
    return cfg.creepMult;
  }
  if(m.lightMode==='ramp'){
    m.lightReleaseElapsed+=dt;
    const ramp=clamp(m.lightReleaseElapsed/cfg.lungeRamp,0,1);
    if(ramp>=1){ m.lightMode='lunge'; return cfg.lungeMult; }
    return cfg.creepMult+(cfg.lungeMult-cfg.creepMult)*ramp;
  }
  return m.lightMode==='lunge'?cfg.lungeMult:1;
}
/* Trí nhớ của Goatman: nó học cách bạn chơi qua các lần chết. */
function memory(){
  if(!progress.mem||typeof progress.mem!=='object') progress.mem={hides:{b:0,l:0,c:0},runs:0,deaths:0};
  const mm=progress.mem; if(!mm.hides||typeof mm.hides!=='object') mm.hides={b:0,l:0,c:0};
  if(!Number.isFinite(mm.runs)) mm.runs=0;
  if(!Number.isFinite(mm.deaths)) mm.deaths=0;
  return mm;
}
function updateMonster(dt){
  const m=L.m, p=L.p, t=tuning();
  if(m.screamT>0) m.screamT=Math.max(0,m.screamT-dt);
  const lightConfig=L.C.lightFreeze;
  let chaseMultiplier=1;
  if(lightConfig.enabled){
    if(m.lightGlitchT>0) m.lightGlitchT=Math.max(0,m.lightGlitchT-dt);
    const lightActive=m.state==='chase'&&!p.hidden&&L.grace<=0&&m.stun<=0;
    if(lightActive) chaseMultiplier=updateLightFreeze(dt,lightConfig);
    else resetLightFreeze(m,lightConfig);
    if(L.grace>0){ L.grace-=dt; return; }
    if(m.stun>0){ m.stun-=dt; return; }
  }else{
    if(L.grace>0){ L.grace-=dt; m.frozen=false; return; }
    if(m.stun>0){ m.stun-=dt; return; }
    if(beamOnGoat()){
      if(!m.frozen){ m.frozen=true; m.freezeT=0; m.path=[]; m.notice=1; }
      m.freezeT+=dt;
      p.battery=Math.max(0,p.battery-dt*lightConfig.holdBatteryDrain);
      if(!L.freezeHint){
        L.freezeHint=true;
        caption('It FREEZES in your light. Keep the beam on it — the battery is draining fast.',4.4);
        GameAudio.creak(0,.5);
      }
      m.currentSpeed=0;
      return;
    }
    if(m.frozen){ m.frozen=false; m.notice=Math.min(1,(m.notice||0)+.3); m.repath=0; }
  }
  const sees=canSee(m,p);
  if(m.state!=='chase'){
    if(sees){ const d=dist(m,p); m.notice+=dt/t.notice*(d<45?2.2:1); m.ang+=angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang)*Math.min(1,dt*3); if(m.notice>=1) beginChase(); }
    else m.notice=Math.max(0,m.notice-dt*.7);
  }
  const chaseSpeed=t.chase*chaseMultiplier;
  m.currentSpeed=m.state==='chase'?chaseSpeed:0;
  // khi đang trốn: nín thở nếu nó ở gần
  if(p.hidden&&m.state!=='chase'){
    const d=dist(m,p);
    if(d<38&&!p.holding){ m.sniff+=dt/(progress.easy?2:1.15); if(m.sniff>=1){ caught('It heard you breathing.'); return; } }
    else m.sniff=Math.max(0,m.sniff-dt*.8);
  } else m.sniff=0;

  if(m.state==='chase'){
    if(sees){ m.lost=0; m.lastSeen={x:p.x,y:p.y}; m.lastVel={x:p.vx||0,y:p.vy||0}; m.target=chaseAim(m,p,t); }
    else {
      if(m.lost===0&&m.lastSeen){
        /* mất dấu: đoán hướng bạn đang chạy, cắt góc thay vì chạy về chỗ cũ */
        const v=m.lastVel||{x:0,y:0}, th=Math.hypot(v.x,v.y);
        let ax=m.lastSeen.x, ay=m.lastSeen.y;
        if(th>28){ const lead=Math.min(46,th*.42); ax+=v.x/th*lead; ay+=v.y/th*lead; }
        m.target=SOLID.has(tileAt(Math.floor(ax/T),Math.floor(ay/T)))?{x:m.lastSeen.x,y:m.lastSeen.y}:{x:ax,y:ay};
      }
      m.lost+=dt;
      const clue=chaseNoise(m);
      if(clue) m.target={x:clue.x,y:clue.y};
    }
    /* thỉnh thoảng khựng lại nhìn rồi mới lao tiếp — không đoán trước được */
    m.feintT=(m.feintT||0)-dt;
    if(m.feintT<=0&&sees&&dist(m,p)>95&&Math.random()<dt*.4){ m.wait=.35+Math.random()*.6; m.feintT=3.2+Math.random()*4.2; }
    if(m.wait>0){
      m.wait-=dt; m.ang+=angDiff(Math.atan2(p.y-m.y,p.x-m.x),m.ang)*Math.min(1,dt*7);
    } else {
      m.repath-=dt; if(m.repath<=0){ m.repath=.28; if(!m.target) m.target={x:p.x,y:p.y}; m.path=findPath(m,m.target); }
      if(!m.path.length&&!p.hidden&&sees){ const d=dist(m,p)||1; move(m,(p.x-m.x)/d*chaseSpeed*dt,(p.y-m.y)/d*chaseSpeed*dt,3); }
      else follow(dt,chaseSpeed);
    }
    if(p.hidden){
      if(m.sawHide&&dist(m,p)<24){ caught('It saw where you hid.'); return; }
      if(!m.sawHide&&m.lost>1.2){ startSearch(m.target,6); }
    } else if(m.lost>3.6){ startSearch(m.target,7); }
  } else if(m.state==='investigate'){
    if(follow(dt,t.speed*1.28)) startSearch(m.target,3.2);
  } else if(m.state==='search'){
    m.search-=dt;
    if(m.wait>0){ m.wait-=dt; m.ang+=dt*2.3*(m.spin||1); }
    else if(follow(dt,t.speed)){
      m.wait=rnd(.5,1.3); m.spin=Math.random()<.5?-1:1;
      const target=nextSearchTarget(m);
      if(target) m.path=findPath(m,target);
    }
    if(m.search<=0){ m.state='roam'; m.path=[]; }
  } else { // roam
    if(m.wait>0){ m.wait-=dt; m.ang+=dt*1.4; }
    else if(!m.path.length) pickRoam();
    else if(follow(dt,t.speed)&&Math.random()<.5) m.wait=rnd(.6,2);
  }
  /* ở gần: tiếng thở ướt đặc quánh */
  m.breathT=(m.breathT||0)-dt;
  if(m.state==='chase'&&dist(m,p)<95&&m.breathT<=0){ m.breathT=2.4+Math.random()*2; GameAudio.wetBreath(clamp(1-dist(m,p)/130,.15,1)); }
  /* khuất tầm nhìn + ở xa: biến mất, rồi xuất hiện gần hơn kèm tiếng cành gãy */
  m.blinkT=Math.max(0,(m.blinkT||0)-dt);
  if(m.blinkT<=0&&L.grace<=0&&m.state!=='chase'&&!p.hidden&&dist(m,p)>200&&!los(p,m)){
    m.blinkT=28+Math.random()*22;
    /* 1/4 số lần: nó áp sát ngay sau lưng, chỉ còn tiếng thở và cành gãy */
    const near=Math.random()<.25;
    const q=farTile(p, near?(42+Math.random()*24):(110+Math.random()*70));
    if(q&&!SOLID.has(tileAt(q.x,q.y))){
      m.x=q.x*T+8; m.y=q.y*T+8; m.path=[]; m.state='investigate'; m.target={x:p.x,y:p.y}; m.path=findPath(m,m.target);
      GameAudio.branchSnap(clamp((m.x-p.x)/150,-1,1),near?.85:.55); playGoatmanVoice();
      if(near){ m.notice=.55; GameAudio.wetBreath(1); shake=Math.max(shake,.22); }
    }
  }
  if(!p.hidden&&dist(m,p)<10.5) caught(m.state==='chase'?'It caught up with you.':'You walked right into it in the dark.');
}
function startSearch(at,dur){ const m=L.m; m.state='search'; m.hub={x:at.x,y:at.y}; m.search=dur; m.wait=.8; m.spin=1; m.path=[]; m.notice=.2; m.sawHide=false; m.searchStep=0; m.checkedHides=[]; m.checkedSearch=[]; }

/* ---------- giọng dụ ---------- */
function updateLure(dt){
  if(!L.C.lure||L.grace>0||L.m.state==='chase') return;
  L.lureT-=dt; if(L.lureT>0) return;
  L.lureT=rnd(19,34)-L.got*1.6;
  const d=dist(L.m,L.p); if(d<60||L.p.hidden) return;
  const line=LURES[Math.random()*LURES.length|0];
  playGoatmanVoice();
  caption(`"Vy’s" voice from ${direction(L.m)}: ${line}`,4.2);
  L.noises.push({x:L.m.x,y:L.m.y,r:26,t:0,voice:true});
}
function direction(t){ const a=Math.atan2(t.y-L.p.y,t.x-L.p.x); return ['the east','the southeast','the south','the southwest','the west','the northwest','the north','the northeast'][(Math.round(a/(Math.PI/4))+8)%8]; }

/* ---------- "VY" ---------- */
function makeVy(real,tellCount,at){
  const tells=real?[]:['breath','shadow','eyes','memory'].sort(()=>Math.random()-.5).slice(0,tellCount);
  return {x:at.x*T+8,y:at.y*T+8,real,tells,gone:false,asked:{}};
}
function vySpot(minD,maxD,other){
  const pool=L.map.open.filter(o=>{ const d=Math.hypot(o.x*T-L.p.x,o.y*T-L.p.y); return d>minD&&d<maxD&&(!other||Math.hypot(o.x*T-other.x,o.y*T-other.y)>90); });
  return pool.length?pool[Math.random()*pool.length|0]:farTile(L.p,minD);
}
function spawnVy(){
  L.vySpawned=true; const v=makeVy(Math.random()<.4, L.ci===2?3:2, vySpot(90,200)); L.vy=[v];
  setTimeout(()=>{ if(L&&mode==='play') { say('Someone is waiting in the woods... (follow the white arrow)',5); if(!v.real) playGoatmanVoice(v); } },3800);
}
function spawnFinalVy(){
  L.vySpawned=true; const a=makeVy(true,0,vySpot(110,320)); const b=makeVy(false,1,vySpot(110,360,a));
  L.vy=Math.random()<.5?[a,b]:[b,a]; L.vy.forEach((v,i)=>v.name=i?'Second Vy':'First Vy');
}
function vyTransform(v,msg){
  v.gone=true; const m=L.m; m.x=v.x; m.y=v.y; m.path=[]; m.stun=progress.easy?3.2:2.2; L.grace=0; m.state='chase'; m.lastSeen={x:L.p.x,y:L.p.y}; m.target={x:L.p.x,y:L.p.y}; m.lost=0; m.sawHide=false;
  GameAudio.jumpScare(1); playGoatmanVoice(); shake=.8; if(!progress.soft) flash=.35; say(msg,4.5);
}

/* ---------- vòng cập nhật ---------- */
function update(dt){
  L.time+=dt;
  tickCamera(dt);
  if(L.restoreFade>0) L.restoreFade=Math.max(0,L.restoreFade-dt);
  updatePlayer(dt); if(mode!=='play') return;
  updateMonster(dt); if(mode!=='play') return;
  updateLure(dt);
  updateEvents(dt);
  const p=L.p, m=L.m;
  if(L.thrown){ const s=L.thrown; s.t+=dt*2.6; if(s.t>=1){ const d=Math.hypot(s.x1-p.x,s.y1-p.y), gain=clamp(.4*(1-d/300),.08,.4), pan=clamp((s.x1-p.x)/120,-1,1); GameAudio.rockImpact(audioSurfaceForTile(tileAt(Math.floor(s.x1/T),Math.floor(s.y1/T))),pan,gain);
    if(m.state==='chase'&&m.lost>1) startSearch({x:s.x1,y:s.y1},3.5);
    makeNoise(s.x1,s.y1,230); L.thrown=null; } }
  if(L.follower){ const f=L.follower; f.trail.push({x:p.x,y:p.y}); if(f.trail.length>26){ const q=f.trail.shift(); f.x=q.x; f.y=q.y; } }
  if(L.escape){ L.pingT-=dt; if(L.pingT<=0){ L.pingT=progress.easy?13:Math.max(6.5,11-L.ci); if(m.state!=='chase'&&!p.hidden){ m.state='investigate'; m.target={x:p.x,y:p.y}; m.path=findPath(m,m.target); playGoatmanVoice(); caption('A goat bellows... it’s tracking you.',2.5); } } }
  for(const n of L.noises) n.t+=dt; L.noises=L.noises.filter(n=>n.t<.9);
  if(L.msg){ L.msg.t-=dt; if(L.msg.t<=0) L.msg=null; }
  if(L.caption){ L.caption.t-=dt; if(L.caption.t<=0) L.caption=null; }
  updateGameAudio();
  // đôi mắt ảo ở rìa bóng tối, dày hơn ở chương sau
  L.eyeT-=dt; if(L.eyeT<=0){ L.eyeT=rnd(11,24)-L.ci*1.5; const a=p.ang+rnd(1.2,2.4)*(Math.random()<.5?-1:1), r=rnd(62,100); const q={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r}; if(los(p,q)&&!solidPx(q.x,q.y)) L.decoyEyes={...q,t:1.4}; }
  if(L.decoyEyes){ L.decoyEyes.t-=dt; const q=L.decoyEyes; if(q.t<=0||(p.light&&Math.abs(angDiff(Math.atan2(q.y-p.y,q.x-p.x),p.ang))<.45)) L.decoyEyes=null; }
  checkpointAutoElapsed+=dt; checkpointAutoPoll+=dt;
  if(checkpointAutoPoll>=1){ checkpointAutoPoll-=1; if(checkpointAutoElapsed>=25) saveCheckpoint('auto'); }
}
