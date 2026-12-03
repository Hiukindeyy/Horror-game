/* ====== GIAO DIỆN, ĐIỀU KHIỂN, MÀN HÌNH ====== */
const keys={}, mouse={x:0,y:0,t:0};
const fpsScreen=$('#screen');
let pointerLook=false, dragLook=false, dragMoved=0, dragX=0, dragY=0, touchLook=null;
document.addEventListener('pointerlockchange',()=>{ pointerLook=document.pointerLockElement===fpsScreen; });
/* Kéo chuột để nhìn quanh — dùng được cả khi trình duyệt không cho pointer lock. */
addEventListener('mousedown',e=>{
  if(e.button!==0||pointerLook||mode!=='play'||!L||!L.p||e.target!==fpsScreen) return;
  dragLook=true; dragMoved=0; dragX=e.clientX; dragY=e.clientY;
});
addEventListener('mouseup',()=>{ dragLook=false; });
addEventListener('mousemove',e=>{
  if(mode!=='play'||!L||!L.p) return;
  if(pointerLook){
    L.p.ang+=(e.movementX||0)*.0026;
    L.p.pitch=clamp((L.p.pitch||0)-(e.movementY||0)*.0016,-.5,.5);
    return;
  }
  if(!dragLook) return;
  const dx=e.clientX-dragX, dy=e.clientY-dragY;
  dragX=e.clientX; dragY=e.clientY; dragMoved+=Math.abs(dx)+Math.abs(dy);
  L.p.ang+=dx*.0065;
  L.p.pitch=clamp((L.p.pitch||0)-dy*.0035,-.5,.5);
});
/* Cảm ứng: kéo trên màn hình game để xoay 360°. */
fpsScreen.addEventListener('touchstart',e=>{
  if(mode!=='play'||!L||!L.p) return;
  const t=e.touches[0]; if(t) touchLook={x:t.clientX,y:t.clientY};
},{passive:true});
fpsScreen.addEventListener('touchmove',e=>{
  if(!touchLook||mode!=='play'||!L||!L.p) return;
  const t=e.touches[0]; if(!t) return;
  const dx=t.clientX-touchLook.x, dy=t.clientY-touchLook.y;
  touchLook={x:t.clientX,y:t.clientY};
  L.p.ang+=dx*.008;
  L.p.pitch=clamp((L.p.pitch||0)-dy*.005,-.5,.5);
  e.preventDefault();
},{passive:false});
fpsScreen.addEventListener('touchend',()=>{ touchLook=null; },{passive:true});
fpsScreen.addEventListener('click',()=>{
  if(mode!=='play'||!L||!L.p||pointerLook) return;
  if(dragMoved>6){ dragMoved=0; return; }
  try{ if(fpsScreen.requestPointerLock) fpsScreen.requestPointerLock(); }catch(e){}
});
let uiKey=null, portrait=null, scareT=0, scareReason='';
let titleIdleTimer=0, titleScareTimer=0, titleFaceTimer=0, titleArtTimer=0, titleScareActive=false;
let reviewTimer=0, reviewWhich=2, reviewCanvas=null;
let audioPrimed=false;
let lightFreezeDebug=false;
let goatmanAudioReady=Promise.resolve(false), goatmanVoiceHandle=null, goatmanVoiceOrigin=null, goatmanVoiceRequest=0;
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'turnL',KeyA:'left',ArrowRight:'turnR',KeyD:'right',ShiftLeft:'run',ShiftRight:'run',KeyC:'sneak',Space:'breath'};
const savedVolumes=progress.volumes&&typeof progress.volumes==='object'&&!Array.isArray(progress.volumes)?progress.volumes:{};
function volumePercent(value){
  const n=Number(value);
  return value!==null&&Number.isFinite(n)?clamp(n,0,100):100;
}
progress.volumes={
  master:volumePercent(savedVolumes.master),
  effects:volumePercent(savedVolumes.effects),
  ambience:volumePercent(savedVolumes.ambience),
  voice:volumePercent(savedVolumes.voice),
};
function applyAudioVolumes(){
  const volumes=progress.volumes;
  GameAudio.setMasterVolume(volumes.master/100);
  GameAudio.setVolume('sfx',volumes.effects/100);
  for(const bus of ['amb','drone','heart']) GameAudio.setVolume(bus,volumes.ambience/100);
  GameAudio.setVolume('voice',volumes.voice/100);
}
function initGameAudio(){
  if(audioPrimed) return goatmanAudioReady;
  audioPrimed=true;
  GameAudio.init();
  applyAudioVolumes();
  GameAudio.setReducedScares(!!progress.soft);
  goatmanAudioReady=(async()=>await GameAudio.loadBuffer('goatman',GOATMAN_AUDIO_SOURCE))();
  return goatmanAudioReady;
}
function stopGoatmanVoice(){
  goatmanVoiceRequest++;
  if(goatmanVoiceHandle) goatmanVoiceHandle.stop();
  goatmanVoiceHandle=null; goatmanVoiceOrigin=null;
}
function playGoatmanVoice(origin=null){
  if(!audioPrimed) return;
  const request=++goatmanVoiceRequest;
  if(goatmanVoiceHandle) goatmanVoiceHandle.stop();
  goatmanVoiceHandle=null; goatmanVoiceOrigin=origin;
  goatmanAudioReady.then(loaded=>{
    if(!loaded||request!==goatmanVoiceRequest||!L||!L.p) return;
    const source=goatmanVoiceOrigin||L.m;
    if(!source) return;
    const pos=GameAudio.spatial(source.x-L.p.x,source.y-L.p.y);
    /* mỗi lần một cao độ khác + lớp gào tổng hợp bên dưới -> không còn một tiếng đơn điệu */
    const rate=.84+Math.random()*.3;
    const handle=GameAudio.playPositional('goatman',{pan:pos.pan,distance:pos.distance,rate});
    GameAudio.roar(clamp(1-pos.distance*.5,.35,1));
    if(!handle) return;
    goatmanVoiceHandle=handle;
    handle.source.addEventListener('ended',()=>{
      if(goatmanVoiceHandle===handle){ goatmanVoiceHandle=null; goatmanVoiceOrigin=null; }
    },{once:true});
  });
}
function updateGoatmanVoice(){
  if(!goatmanVoiceHandle||!L||!L.p) return;
  const source=goatmanVoiceOrigin||L.m;
  if(!source) return;
  const pos=GameAudio.spatial(source.x-L.p.x,source.y-L.p.y);
  goatmanVoiceHandle.update({pan:pos.pan,distance:pos.distance});
}
function updateGameAudio(){
  if(!L||!L.m||!L.p){ GameAudio.setThreat(0); return; }
  const pos=GameAudio.spatial(L.m.x-L.p.x,L.m.y-L.p.y);
  const searching=L.m.state==='investigate'||L.m.state==='search';
  let threat=L.m.state==='chase'?.65+.35*pos.gain:searching?.2+.2*pos.gain:0;
  const freeze=L.C.lightFreeze;
  if(freeze.enabled&&L.m.state==='chase'){
    if(L.m.lightHeld) threat=Math.min(threat,freeze.heldThreat);
    else if(L.m.lightMode==='warning'||L.m.lightMode==='ramp'||L.m.lightMode==='lunge') threat=freeze.releaseThreat;
  }
  GameAudio.setThreat(L.grace>0&&L.m.state!=='chase'?0:threat);
}
function clearKeys(){ for(const k in keys) keys[k]=false; if(audioPrimed) GameAudio.holdBreath(false); document.querySelectorAll('#pad button,.quick-slot').forEach(b=>b.classList.remove('held')); }
for(const event of ['pointerdown','touchstart','keydown','click']){
  document.addEventListener(event,()=>{
    initGameAudio();
  },{passive:true});
}
function stopTitleIdleEvent(){
  clearTimeout(titleIdleTimer); titleIdleTimer=0;
  clearTimeout(titleScareTimer); titleScareTimer=0;
  clearInterval(titleFaceTimer); titleFaceTimer=0;
  clearInterval(titleArtTimer); titleArtTimer=0;
  stopGoatmanVoice();
  titleScareActive=false;
  const scene=$('#idleScare');
  if(scene){ scene.hidden=true; scene.classList.remove('soft'); }
  const start=$('#startGameButton');
  if(start) start.classList.remove('idle-target');
  $('#idleTap').hidden=true;
}
function scheduleTitleIdleEvent(){
  clearTimeout(titleIdleTimer);
  titleIdleTimer=setTimeout(()=>{
    if(mode!=='title'||titleScareActive) return;
    titleScareActive=true;
    const scene=$('#idleScare'), face=$('#idleFace'), g=face.getContext('2d');
    scene.hidden=false;
    scene.classList.toggle('soft',!!progress.soft);
    GameAudio.jumpScare(1); playGoatmanVoice();
    let frame=0;
    const paint=()=>{
      lowFace(progress.soft?0:frame++,.9,!progress.soft,progress.soft?false:(frame>4&&(Math.floor((frame-4)/3)%2===0)));
      g.imageSmoothingEnabled=false;
      g.clearRect(0,0,face.width,face.height);
      g.drawImage(faceC,0,0,face.width,face.height);
    };
    paint();
    titleFaceTimer=setInterval(paint,110);
    const start=$('#startGameButton'), tap=$('#idleTap');
    if(start){
      start.classList.add('idle-target');
      const box=start.getBoundingClientRect();
      tap.style.left=`${box.left+box.width/2}px`;
      tap.style.top=`${box.top-24}px`;
      tap.hidden=false;
    }
    titleScareTimer=setTimeout(()=>{
      if(mode!=='title') return stopTitleIdleEvent();
      const button=$('#startGameButton');
      stopTitleIdleEvent();
      if(button) button.click();
    },4200);
  },180000);
}
for(const event of ['pointerdown','pointermove','keydown','wheel','touchstart']){
  document.addEventListener(event,()=>{
    if(mode==='title'&&!titleScareActive) scheduleTitleIdleEvent();
  },{passive:true});
}
addEventListener('keydown',e=>{
  if(e.code==='F3'){ e.preventDefault(); lightFreezeDebug=!lightFreezeDebug; return; }
  const formControlFocused=e.target instanceof HTMLSelectElement||(e.target instanceof HTMLInputElement&&e.target.type==='range');
  if(KEYMAP[e.code]&&(mode==='play'||e.code!=='Space')&&!formControlFocused) e.preventDefault();
  if(e.code==='KeyM'){ toggleMute(); return; }
  if(mode==='play'){
    if(KEYMAP[e.code]){ keys[KEYMAP[e.code]]=true; if(e.code==='Space'&&!e.repeat) GameAudio.holdBreath(true); }
    if(e.repeat) return;
    if(e.code==='Enter'&&e.target instanceof HTMLButtonElement) return;
    if(e.code==='KeyE'||e.code==='Enter'){ e.preventDefault(); doInteract(); }
    else if(e.code==='KeyF') toggleLight();
    else if(e.code==='KeyQ') throwStone();
    else if(e.code==='Escape'||e.code==='KeyP') pause();
    else if(e.code==='KeyJ') journal();
  } else if(uiKey&&(!formControlFocused||e.code==='Escape')){
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','Enter','Space','KeyE','Escape'].includes(e.code)){ e.preventDefault(); if(!e.repeat||e.code.startsWith('Arrow')) uiKey(e.code); }
  }
});
addEventListener('keyup',e=>{ if(KEYMAP[e.code]) keys[KEYMAP[e.code]]=false; if(e.code==='Space') GameAudio.holdBreath(false); });
addEventListener('blur',()=>{ clearKeys(); if(mode==='play') pause(); });
cv.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse') return; const r=cv.getBoundingClientRect(); mouse.x=(e.clientX-r.left)/r.width*VW; mouse.y=(e.clientY-r.top)/r.height*VH; mouse.t=2.5; });

for(const b of document.querySelectorAll('[data-hold]')){
  const k=b.dataset.hold;
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); keys[k]=true; if(k==='breath') GameAudio.holdBreath(true); b.classList.add('held'); try{ b.setPointerCapture(e.pointerId); }catch(_){} });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(ev,()=>{ keys[k]=false; if(k==='breath') GameAudio.holdBreath(false); b.classList.remove('held'); });
}
for(const b of document.querySelectorAll('[data-toggle]')) b.addEventListener('pointerdown',e=>{ e.preventDefault(); const k=b.dataset.toggle; keys[k]=!keys[k]; if(k==='run'&&keys.run){ keys.sneak=false; } if(k==='sneak'&&keys.sneak) keys.run=false; document.querySelectorAll('[data-toggle]').forEach(x=>x.classList.toggle('held',!!keys[x.dataset.toggle])); });
for(const [id,fn] of [['#tAct',doInteract],['#tThrow',throwStone],['#tLight',toggleLight]]) $(id).addEventListener('pointerdown',e=>{ e.preventDefault(); fn(); });
for(const b of document.querySelectorAll('[data-quick]')){
  const actions={
    use:doInteract,
    light:toggleLight,
    throw:throwStone,
    sneak:()=>{ keys.sneak=!keys.sneak; if(keys.sneak) keys.run=false; document.querySelectorAll('[data-toggle]').forEach(x=>x.classList.toggle('held',!!keys[x.dataset.toggle])); b.classList.toggle('held',keys.sneak); }
  };
  b.addEventListener('click',()=>actions[b.dataset.quick]());
}
let muted=false; function toggleMute(){ muted=GameAudio.toggleMute(); if(muted) stopGoatmanVoice(); $('#bMute').textContent=tr(muted?'Sound: off':'Sound: on'); }
$('#bMute').onclick=e=>{ e.target.blur(); toggleMute(); };
$('#bPause').onclick=e=>{ e.target.blur(); if(mode==='play') pause(); };
$('#bFull').onclick=e=>{ e.target.blur(); try{ if(document.fullscreenElement) document.exitFullscreen(); else { const p=document.documentElement.requestFullscreen(); p&&p.catch(()=>{}); } }catch(_){} };

/* bảng chữ có nút bấm */
function panel({title,sub,lines=[],list,buttons=[],cls='',extra}){
  if(!cls.includes('title')){
    clearInterval(titleArtTimer); titleArtTimer=0;
    document.body.classList.remove('title-screen');
  }
  if(!cls.includes('models')) stopModelReview();
  const o=$('#overlay'); o.hidden=false; o.className=cls; const c=$('#card'); c.innerHTML=''; portrait=null;
  const add=(tag,text,k)=>{ const e=document.createElement(tag); if(text!==undefined) e.textContent=text; if(k) e.className=k; c.appendChild(e); return e; };
  if(sub) add('div',tr(sub),'sub');
  if(title) add(cls.includes('title')?'h1':'h2',tr(title));
  if(extra) extra(c);
  for(const t of lines) add('p',tr(t));
  if(list){ const ul=add('ul'); for(const t of list){ const li=document.createElement('li'); li.textContent=tr(t); ul.appendChild(li); } }
  const w=add('div',undefined,'btns'); const els=[];
  for(const b of buttons){ const e=document.createElement('button'); e.type='button'; if(b.id) e.id=b.id; e.textContent=tr(b.label); e.disabled=!!b.disabled; e.onclick=()=>{ initGameAudio(); b.fn(); }; w.appendChild(e); els.push(e); }
  let i=Math.max(0,buttons.findIndex(b=>b.sel));
  if(!els[i]||els[i].disabled) i=Math.max(0,els.findIndex(e=>!e.disabled));
  const opened=performance.now();
  const sel=()=>els.forEach((e,k)=>e.classList.toggle('sel',k===i));
  els.forEach((e,k)=>e.addEventListener('pointerenter',()=>{ i=k; sel(); })); sel(); c.scrollTop=0;
  uiKey=code=>{
    if(!els.length) return; const n=els.length; const stepTo=d=>{ for(let k=0;k<n;k++){ i=(i+d+n)%n; if(!els[i].disabled) break; } sel(); els[i].scrollIntoView({block:'nearest'}); };
    if(['ArrowDown','ArrowRight','KeyS','KeyD'].includes(code)) stepTo(1);
    else if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(code)) stepTo(-1);
    else if(code==='Enter'||code==='Space'||code==='KeyE'){ if(performance.now()-opened>350) els[i].click(); }
    else if(code==='Escape'){ const back=buttons.findIndex(b=>b.back); if(back>=0) els[back].click(); }
  };
}
function closePanel(){ $('#overlay').hidden=true; uiKey=null; portrait=null; clearKeys(); document.activeElement&&document.activeElement.blur(); }
function resume(){ closePanel(); mode='play'; document.body.classList.add('playing'); GameAudio.resume(); }
function story(pages,sub,title,done,i=0,sceneIndex=-1){
  mode='panel';
  let n=0, timer=null; const text=tr(pages[i]);
  const next=()=>{ if(n<text.length){ n=text.length; line.textContent=text; clearInterval(timer); return; } clearInterval(timer); i<pages.length-1?story(pages,sub,title,done,i+1,sceneIndex):done(); };
  const extra=sceneIndex<0?undefined:c=>{
    const frame=document.createElement('div'); frame.className='story-scene-frame';
    const scene=document.createElement('canvas'); scene.className='story-scene'; scene.setAttribute('role','img'); scene.setAttribute('aria-label',`${tr(title)} pixel-art scene`);
    drawStoryScene(scene,sceneIndex);
    frame.appendChild(scene); c.appendChild(frame);
  };
  panel({sub,title,extra,lines:[''],cls:'story',buttons:[{label:'Next',fn:next}]});
  const line=$('#card p'); line.setAttribute('aria-label',text);
  timer=setInterval(()=>{ if(!line.isConnected){ clearInterval(timer); return; } n+=1; line.textContent=text.slice(0,n); if(n>=text.length) clearInterval(timer); },26);
}
function showTitle(){
  clearLightFreezeState();
  stopTitleIdleEvent();
  stopModelReview();
  mode='title'; L=null; GameAudio.setThreat(0); document.body.classList.remove('playing'); document.body.classList.add('title-screen');
  const b=[];
  if(SaveSystem.has()){
    const info=SaveSystem.info();
    if(info&&Number.isInteger(info.chapter)&&info.chapter>=0&&info.chapter<CHAPTERS.length){
      b.push({label:`Continue · Chapter ${info.chapter+1} - ${SaveSystem.formatAge(info.ageMs)}`,fn:continueCheckpoint});
      b.push({label:'Delete checkpoint',fn:deleteCheckpoint});
    }
    else SaveSystem.clear();
  }
  if(progress.unlocked>0) b.push({label:`Start Chapter ${Math.min(progress.unlocked,4)+1}`,fn:()=>beginChapter(Math.min(progress.unlocked,4),true)});
  b.push({id:'startGameButton',label:progress.unlocked?'New game':'Start game',fn:()=>beginChapter(0,true)});
  b.push({label:'Character models',fn:()=>modelReview(2)});
  b.push({label:'Chapters',fn:chapterSelect});
  b.push({label:'How to play',fn:()=>howTo(showTitle)});
  b.push({label:'Settings',fn:()=>settings(showTitle)});
  panel({title:'The Call in the Woods',cls:'title',extra:c=>{
    const art=document.createElement('div'); art.className='title-art';
    const face=document.createElement('canvas'); face.className='title-art-canvas'; face.width=192; face.height=112; face.setAttribute('role','img'); face.setAttribute('aria-label',tr('A pixelated Goatman skull in the static'));
    art.appendChild(face); c.appendChild(art);
  },lines:['If you hear someone call your name in the woods, don’t answer.','A horror game with jump scares. Headphones recommended.'],buttons:b});
  const face=$('.title-art-canvas'), g=face.getContext('2d');
  let frame=0;
  const paint=()=>{
    const calm=progress.soft||matchMedia('(prefers-reduced-motion: reduce)').matches;
    lowFace(calm?0:frame++,.4,!calm);
    g.imageSmoothingEnabled=false;
    g.clearRect(0,0,face.width,face.height);
    g.drawImage(faceC,0,0,face.width,face.height);
    if(!calm){
      for(let i=0;i<150;i++){
        g.fillStyle=Math.random()<.58?'rgba(255,255,255,.72)':'rgba(0,0,0,.85)';
        g.fillRect(Math.random()*face.width|0,Math.random()*face.height|0,1,1);
      }
      for(let i=0;i<3;i++){
        g.fillStyle=Math.random()<.5?'rgba(235,235,225,.6)':'rgba(0,0,0,.85)';
        g.fillRect(Math.random()*face.width|0,Math.random()*face.height|0,12+Math.random()*84|0,1);
      }
    }
  };
  paint();
  titleArtTimer=setInterval(paint,180);
  scheduleTitleIdleEvent();
}
/* ---------- xem lại model nhân vật ngay trong menu ---------- */
function stopModelReview(){
  clearInterval(reviewTimer); reviewTimer=0;
  if(reviewCanvas){ restoreModelReview(); reviewCanvas=null; }
}
function modelReview(which=2){
  stopModelReview();
  reviewWhich=which;
  const title=which===0?'The Goatman':which===1?'Vy':'Two of them';
  const lines=which===0?
    ['The Hunter. Animations: idle, walk, run, stalk, attack, stagger, scream.','Low-poly body: bone, second maw in the gut, torn rags.']:
    which===1?
    ['The Voice. Animations: idle, walk, run, fear.','Smaller than the Goatman on purpose: she is human.']:
    ['Same palette, same light as in the woods.','The Goatman is taller. Vy is the one you came for.'];
  mode='panel';
  panel({sub:'CHARACTER MODELS',title,cls:'models',
    extra:c=>{
      const stage=document.createElement('div'); stage.className='model-stage';
      const cv=document.createElement('canvas'); cv.width=VW; cv.height=VH; cv.className='model-canvas';
      cv.setAttribute('role','img');
      cv.setAttribute('aria-label',tr(which===0?'Low-poly Goatman model turning slowly':which===1?'Low-poly Vy model turning slowly':'Low-poly Goatman and Vy models turning slowly'));
      stage.appendChild(cv); c.appendChild(stage);
      reviewCanvas=cv;
      const tick=()=>{ if(!cv.isConnected){ stopModelReview(); return; } drawModelReview(cv,reviewWhich); };
      tick();
      reviewTimer=setInterval(tick,60);
    },
    lines,
    buttons:[
      {label:'The Goatman',sel:which===0,fn:()=>modelReview(0)},
      {label:'Vy',sel:which===1,fn:()=>modelReview(1)},
      {label:'Both',sel:which===2,fn:()=>modelReview(2)},
      {label:'Back',back:true,fn:()=>{ stopModelReview(); showTitle(); }}
    ]});
  document.body.classList.add('title-screen');   // giữ nền rừng tối phía sau
}
function continueCheckpoint(){
  stopTitleIdleEvent();
  if(!SaveSystem.resume()) showTitle();
}
function deleteCheckpoint(){
  if(!SaveSystem.has()) return showTitle();
  confirmCheckpointAction('Delete checkpoint?', 'Only the mid-chapter checkpoint will be erased. Unlocked chapters will remain.', 'Delete checkpoint', showTitle);
}
function confirmCheckpointAction(title,message,actionLabel,onConfirm){
  stopTitleIdleEvent();
  mode='panel';
  panel({title,lines:[message],buttons:[
    {label:actionLabel,fn:()=>{ SaveSystem.clear(); onConfirm(); }},
    {label:'Cancel',back:true,fn:showTitle}
  ]});
}
function chapterSelect(){
  const b=CHAPTERS.map((c,i)=>({label:i<=progress.unlocked?`${i+1}. ${c.name}  ·  ${'☠'.repeat(i+1)}`:`${i+1}. ??? (beat chapter ${i} to unlock)`,disabled:i>progress.unlocked,fn:()=>beginChapter(i,true)}));
  b.push({label:'Back',back:true,fn:showTitle});
  panel({title:'Chapters',buttons:b});
}
function howTo(back){
  panel({title:'How to play',list:['Move: WASD or arrow keys. Run: hold SHIFT. Sneak: hold C.','E: pick up, hide, talk. F: flashlight. Q: throw a rock. SPACE: hold your breath.','Move the mouse to aim your flashlight.','J: journal. ESC: pause. M: mute.','Red rings are its footsteps. Pink rings are the fake voice. A yellow bar over your head means it’s about to spot you.','In Chapter 3, during a chase, the flashlight slows it but does not stop it. When the beam leaves it (or you press F), it warns before lunging.',
'The yellow arrow points to the nearest item. The green arrow points to the exit.','Every item you pick up makes it faster, sharper and more likely to hunt near you.'],buttons:[{label:'Back',back:true,fn:back}]});
}
function settings(back){
  panel({title:'Settings',lines:['Easy mode: it is slower and hears less. Your battery and breath last longer.'],extra:c=>{
    const controls=document.createElement('div'); controls.className='volume-controls';
    const languageRow=document.createElement('label'); languageRow.className='volume-row language-row';
    const languageName=document.createElement('span'); languageName.textContent=tr('Language');
    const language=document.createElement('select'); language.className='language-select'; language.setAttribute('aria-label',tr('Language'));
    for(const [value,label] of [['en','English'],['vi','Tiếng Việt']]){
      const option=document.createElement('option'); option.value=value; option.textContent=tr(label); language.appendChild(option);
    }
    language.value=progress.language;
    language.addEventListener('change',()=>{
      progress.language=language.value;
      setGameLanguage(progress.language);
      persist();
      applyLanguage();
      settings(back);
    });
    languageRow.append(languageName,language); controls.appendChild(languageRow);
    const options=[
      ['master','Master volume'],
      ['effects','Effects'],
      ['ambience','Ambience'],
      ['voice','Goatman voice'],
    ];
    for(const [key,label] of options){
      const row=document.createElement('label'); row.className='volume-row';
      const name=document.createElement('span'); name.textContent=tr(label);
      const range=document.createElement('input'); range.type='range'; range.min='0'; range.max='100'; range.step='1';
      range.value=progress.volumes[key]; range.setAttribute('aria-label',tr(label));
      const output=document.createElement('output'); output.textContent=`${range.value}%`;
      range.addEventListener('input',()=>{
        const value=volumePercent(range.value);
        progress.volumes[key]=value;
        output.textContent=`${value}%`;
        applyAudioVolumes();
      });
      range.addEventListener('change',persist);
      row.append(name,range,output); controls.appendChild(row);
    }
    c.appendChild(controls);
  },buttons:[
    {label:`Easy mode: ${progress.easy?'ON':'OFF'}`,fn:()=>{ progress.easy=!progress.easy; persist(); settings(back); }},
    {label:`Reduced scares (calmer, quieter): ${progress.soft?'ON':'OFF'}`,fn:()=>{ progress.soft=!progress.soft; GameAudio.setReducedScares(progress.soft); persist(); settings(back); }},
    {label:`VHS effects (glitches, grain): ${progress.fx?'ON':'OFF'}`,fn:()=>{ progress.fx=!progress.fx; persist(); applyFx(); settings(back); }},
    {label:'Back',back:true,fn:back}]});
}
function applyFx(){ document.body.classList.toggle('crt',progress.fx!==false); }
function beginChapter(i,confirmCheckpoint=false){
  if(confirmCheckpoint&&SaveSystem.has()) return confirmCheckpointAction('Start a new chapter?', 'Starting a new chapter will erase your current checkpoint. Unlocked chapters will remain.', 'Start chapter', ()=>beginChapter(i));
  SaveSystem.clear();
  initGameAudio(); stopGoatmanVoice(); GameAudio.setReducedScares(!!progress.soft);
  Promise.resolve(GameAudio.resume()).then(()=>GameAudio.swell(3));
  const C=CHAPTERS[i];
  const go=()=>{ newLevel(i); checkpoint(); resume(); say(`Find ${C.need} ${C.items}. Follow the yellow arrow.`,5); saveCheckpoint('chapter-start',{force:true}); };
  story(C.intro,`CHAPTER ${i+1} / 5  ·  Difficulty ${'☠'.repeat(i+1)}`,C.name,()=>{ mode='panel'; panel({sub:`CHAPTER ${i+1}`,title:'Before you go',list:[...C.teach,`Goal: collect ${C.need} ${C.items}, then ${C.exit[0].toLowerCase()+C.exit.slice(1)}.`],buttons:[{label:'Enter the woods',fn:go}]}); },0,i);
}
function pause(){
  if(mode!=='play') return; mode='panel'; clearKeys(); GameAudio.pause();
  panel({title:'Paused',lines:[`Chapter ${L.ci+1}: ${L.C.name}. Collected ${L.got}/${L.C.need} ${L.C.items}.`],buttons:[
    {label:'Resume',back:true,fn:resume},{label:'Journal',fn:()=>journal(true)},{label:'How to play',fn:()=>howTo(()=>{ mode='play'; pause(); })},{label:'Settings',fn:()=>settings(()=>{ mode='play'; pause(); })},
    {label:'Restart chapter',fn:()=>beginChapter(L.ci)},{label:'Main menu',fn:showTitle}]});
}
function journal(fromPause){
  mode='panel'; clearKeys();
  GameAudio.rustle();
  panel({title:'Journal',sub:'WHAT YOU KNOW ABOUT VY AND ABOUT IT',list:[...MEMORIES.map(m=>m.fact),'The real Vy’s breath fogs in the cold.','The real Vy casts a shadow.','The real Vy’s eyes don’t shine yellow under your light.'],buttons:[{label:'Close',back:true,fn:()=>{ if(fromPause){ mode='play'; pause(); } else resume(); }}]});
}

/* gặp "Vy" */
function talkVy(v,said,lit=false){
  mode='panel'; clearKeys();
  const opening=v.real?'"Minh? Oh my god, is it really you...? Wait, don’t come closer yet. Ask me something first."':'"Minh! I’ve been looking everywhere for you. Come here, I know the way out."';
  const b=[{label:lit?'Lower the light':'Shine light on face',fn:()=>{ if(!lit&&L.p.battery<=0) return talkVy(v,'Your flashlight is dead.',false); talkVy(v,said,!lit); }}];
  MEMORIES.forEach((mem,i)=>{ if(Object.keys(v.asked).length>=2&&!(i in v.asked)) return; b.push({label:`Ask: ${mem.q}`,fn:()=>{ if(!(i in v.asked)) v.asked[i]=v.tells.includes('memory')?mem.wrong[Math.random()*mem.wrong.length|0]:mem.right; talkVy(v,v.asked[i],lit); }}); });
  b.push({label:'Trust: "Come with me."',fn:()=>trustVy(v)});
  b.push({label:'Don’t trust. Back away!',fn:()=>rejectVy(v)});
  b.push({label:'Not sure yet (step away)',back:true,fn:()=>{ L.p.x+=Math.sign(L.p.x-v.x||1)*3; resume(); }});
  panel({sub:L.C.finale?`${v.name.toUpperCase()}: ONLY ONE OF THE TWO IS REAL`:'LOOK CLOSELY AT WHO’S IN FRONT OF YOU',cls:'vy',extra:c=>{ const k=document.createElement('canvas'); k.width=200; k.height=112; c.appendChild(k); portrait={canvas:k,v,lit}; drawPortrait(k,v,lit); },lines:[said?(said.startsWith('Your flashlight')?said:`"${said.replace(/"/g,'')}"`):opening,`You only have time for 2 questions (asked: ${Object.keys(v.asked).length}).`],buttons:b});
}
function trustVy(v){
  if(L.C.finale){
    L.vyDone=true; L.vy.forEach(o=>o.gone=true);
    if(v.real){ L.follower={x:L.p.x,y:L.p.y,trail:[]}; L.chose='real'; resume(); startEscape(); checkpoint(); saveCheckpoint('zone',{force:true}); say('She grabs your hand. "Run!"',4); }
    else { L.follower={x:L.p.x,y:L.p.y,trail:[]}; L.chose='fake'; resume(); startEscape(); checkpoint(); saveCheckpoint('zone',{force:true}); say('She smiles and follows close behind you.',4); }
    return;
  }
  if(v.real){ v.gone=true; L.vyDone=true; L.p.battery=100; L.p.stones=Math.min(5,L.p.stones+3); resume(); say('It’s really Vy! "Take this battery and these rocks. I’ll lead it away. Meet me up ahead!"',6); const q=farTile(L.p,250); L.m.x=q.x*T+8; L.m.y=q.y*T+8; L.m.state='roam'; L.m.path=[]; L.grace=9; checkpoint(); saveCheckpoint('zone',{force:true}); GameAudio.rustle(); }
  else { L.vyDone=true; v.gone=true; resume(); caught('That was not Vy.'); }
}
function rejectVy(v){
  if(L.C.finale){
    resume();
    if(v.real){ v.gone=true; say('She starts crying and runs into the dark...',4); }
    else vyTransform(v,'Her face splits open. IT’S THE GOATMAN! RUN!');
    if(!L.vy.some(o=>!o.gone)){ L.vyDone=true; L.chose='alone'; startEscape(); checkpoint(); saveCheckpoint('zone',{force:true}); }
    return;
  }
  L.vyDone=true; resume();
  if(v.real){ v.gone=true; say('"You don’t recognize me?" She turns away, hurt. That was the real Vy.',5); checkpoint(); saveCheckpoint('zone',{force:true}); }
  else { vyTransform(v,'Her face splits open. IT’S THE GOATMAN! RUN!'); L.p.stones=Math.min(5,L.p.stones+1); }
}

/* bị bắt */
function caught(reason){
  if(mode!=='play') return; { const mm=memory(); mm.deaths++; persist(); }
  clearLightFreezeState();
  mode='scare'; scareT=1.8; scareReason=reason; clearKeys(); GameAudio.jumpScare(1); playGoatmanVoice(); GameAudio.setThreat(0); document.body.classList.remove('playing');
}
function deathScreen(){
  mode='panel'; const ci=L.ci, cp=L.cp;
  const hasSaved=SaveSystem.has();
  panel({title:'It got you',cls:'dead',lines:[scareReason],buttons:[
    {label:hasSaved?'Retry from saved checkpoint':`Retry from checkpoint (${cp?cp.items.filter(i=>i.got).length:0}/${CHAPTERS[ci].need} items)`,fn:()=>{ if(SaveSystem.has()){ if(!SaveSystem.resume()) showTitle(); return; } newLevel(ci,cp); L.cp=cp; if(cp&&cp.at) relocate(); if(!L.C.finale&&L.C.vy&&!L.vyDone&&L.got>=L.C.vy) spawnVy(); resume(); }},
    {label:'Restart chapter',fn:()=>beginChapter(ci)},{label:'Main menu',fn:showTitle}]});
}
function relocate(){ const m=L.m; if(dist(m,L.p)<230){ const q=farTile(L.p,260); m.x=q.x*T+8; m.y=q.y*T+8; } L.grace=Math.max(L.grace,7); }
function winChapter(){
  if(mode!=='play') return; clearLightFreezeState(); mode='panel'; document.body.classList.remove('playing'); GameAudio.setThreat(0);
  SaveSystem.clear();
  const i=L.ci, C=L.C, mins=`${Math.floor(L.time/60)}m ${Math.floor(L.time%60)}s`;
  if(C.finale) return ending(L.chose||'alone',mins);
  progress.unlocked=Math.max(progress.unlocked,i+1); persist();
  const after=()=>panel({sub:`YOU SURVIVED CHAPTER ${i+1}`,title:C.name,lines:[`Time: ${mins}.`,`Unlocked Chapter ${i+2}: ${CHAPTERS[i+1].name}. It will be harder.`],buttons:[{label:'Next chapter',fn:()=>beginChapter(i+1)},{label:'Main menu',fn:showTitle}]});
  story(C.outro,`CHAPTER ${i+1} COMPLETE`,C.name,()=>{ mode='panel'; after(); },0,i);
}
function ending(kind,mins){
  const E_={
    real:{t:'TRUE ENDING: Daybreak',p:['You both burst out of the cave as the sky begins to lighten. Silver bells ring behind you, and the cave falls silent.','In the car, Vy hangs her duck keychain from the mirror. Neither of you says a word. You don’t need to.']},
    fake:{t:'BAD ENDING: The Passenger',p:['The two of you leave the woods at dawn. You drive her all the way home.','That night, someone knocks on your door. Two knocks. A pause. Three.','Only now do you remember: the whole way home, she never took a breath.']},
    alone:{t:'ENDING: Alone',p:['You escape the cave at daybreak. Alone.','A voice calls your name from the woods. This time, you can’t tell whether it’s really Vy.']}
  }[kind];
  if(!progress.ends.includes(kind)) progress.ends.push(kind); persist();
  story(E_.p,'END OF CHAPTER 5',E_.t,()=>{ mode='panel'; panel({sub:'YOU FINISHED THE GAME',title:E_.t,lines:[`Final chapter time: ${mins}.`,`Endings found: ${progress.ends.length}/3.`],buttons:[{label:'Replay final chapter',fn:()=>beginChapter(4)},{label:'Main menu',fn:showTitle}]}); },0,4);
}

/* HUD */
const hudCache={};
function setT(id,v){ v=tr(v); if(hudCache[id]!==v){ hudCache[id]=v; $(id).textContent=v; } }
function setW(id,v){ $(id).style.width=clamp(v,0,100)+'%'; }
function updateHUD(){
  const p=L.p;
  setT('#hChap',`Chapter ${L.ci+1}: ${L.C.name}`);
  setT('#hTape',tapeStamp(L.time));
  setT('#hMapSector',L.C.name.toUpperCase());
  drawMiniMap();
  const goal=L.escape?L.C.exit:(L.C.finale&&L.got>=L.C.need)?'Find the real Vy':`${L.C.items}: ${L.got}/${L.C.need}`; setT('#hGoal',goal[0].toUpperCase()+goal.slice(1));
  if(L.C.sideQuest){
    const quest=L.C.sideQuest, got=L.sideItems.filter(i=>i.got).length;
    const status=L.sideQuest.turnedIn?'COMPLETE':!L.sideQuest.accepted?`Find ${quest.giver}`:got>=quest.need?`Return to ${quest.giver}`:`${quest.item}: ${got}/${quest.need}`;
    setT('#hSideQuest',`Optional — ${quest.title}: ${status}`);
  }else setT('#hSideQuest','');
  setT('#hDanger',`Danger ${'▮'.repeat(dangerLevel())}${'▯'.repeat(5-dangerLevel())}`);
  setW('#fBat',p.battery); setW('#fSta',p.stamina); setW('#fBre',p.breath);
  setT('#hStones',`Rocks: ${p.stones}`);
  const a=nearInteract(); const pr=$('#prompt'); pr.hidden=!a; if(a) setT('#prompt',`[E] ${a.label}`);
  const ms=$('#msg'); ms.hidden=!L.msg; if(L.msg) setT('#msg',L.msg.text);
  const cp=$('#caption'); cp.hidden=!L.caption; if(L.caption) setT('#caption',L.caption.text);
}

function drawLightFreezeDebug(){
  if(!lightFreezeDebug||mode!=='play'||!L) return;
  const m=L.m, cfg=L.C.lightFreeze;
  const lines=[
    `LIGHT FREEZE [F3] ${cfg.enabled?'ON':'OFF'}`,
    `goatLit: ${beamOnGoat()}`,
    `state: ${m.lightMode}`,
    `speed: ${m.currentSpeed.toFixed(1)}  distance: ${dist(m,L.p).toFixed(1)}`
  ];
  ctx.save(); ctx.font='8px monospace'; ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillStyle='rgba(0,0,0,.82)'; ctx.fillRect(3,3,150,lines.length*11+6);
  ctx.fillStyle='#f0e9d2'; lines.forEach((line,i)=>ctx.fillText(line,6,6+i*11));
  ctx.restore();
}

let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000); last=now; clock+=dt;
  updateGoatmanVoice();
  if(shake>0) shake-=dt; if(flash>0) flash-=dt*1.5;
  if(progress.noShake) shake=0; if(progress.noFlash) flash=0;
  if(mode==='play'){ update(dt); if(mode==='play'){ drawWorld(); retro(L.ci,glitchLevel()); drawRetroOverlay(); if(L.restoreFade>0){ ctx.fillStyle=`rgba(0,0,0,${clamp(L.restoreFade/1.2,0,1)})`; ctx.fillRect(0,0,VW,VH); } updateHUD(); drawLightFreezeDebug(); } }
  else if(mode==='scare'){ scareT-=dt; drawScare(1.8-scareT); if(scareT<=0) deathScreen(); }
  else if(!L){ drawTitle(); retro(0,(clock%9)<.5?.45:.04); }
  else if(portrait) drawPortrait(portrait.canvas,portrait.v,portrait.lit);
  requestAnimationFrame(frame);
}
function applyLanguage(){
  progress.language=progress.language==='vi'?'vi':'en';
  setGameLanguage(progress.language);
  document.documentElement.lang=progress.language;
  document.title=tr('The Call in the Woods');
  document.querySelectorAll('[data-i18n]').forEach(node=>{ node.textContent=tr(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(node=>{ node.setAttribute('aria-label',tr(node.dataset.i18nAria)); });
  $('#bMute').textContent=tr(muted?'Sound: off':'Sound: on');
  for(const id of Object.keys(hudCache)) delete hudCache[id];
  if(L) updateHUD();
}
SaveSystem.configure({capture:captureCheckpoint,apply:applyCheckpoint,isSafe:checkpointIsSafe});
applyLanguage(); applyFx(); showTitle(); requestAnimationFrame(frame);
/* mất focus: nhả phím và tạm dừng, tránh chạy tiếp khi đang ở tab khác */
window.addEventListener('blur',()=>{ clearKeys(); if(mode==='play') pause(); last=performance.now(); });
document.addEventListener('visibilitychange',()=>{ last=performance.now(); if(document.hidden) clearKeys(); });
