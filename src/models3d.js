/* ================= RENDERER 3D THẬT (Three.js) =================
   Goatman & Vy được load từ .glb, chiếu bằng đúng ma trận phối cảnh
   của raycast (focal px khác nhau ngang/dọc như engine quang sai cũ),
   render vào canvas 288x168 rồi ghép từng cột vào canvas game theo zbuf.
   Nếu WebGL/three/glb không có thì tự rơi về sprite billboard cũ. */
const M3D_SS=2;
const M3D={ready:false,tried:false,failed:false,renderer:null,scene:null,camera:null,canvas:null,goat:null,vy:null,torch:null,drawnGoat:false,drawnVy:false};
const MODEL_PAL={
  bone:'#cfc4a9',bone2:'#8b8068',boneHi:'#efe6cf',fur:'#2f2419',dark:'#080609',ember:'#ffd23f',
  vboots:'#161412',vjeans:'#2a3040',vjacket:'#2c4050',vjacket2:'#4a6a84',vshirt:'#a8344a',
  vskin:'#e6bb95',vskin2:'#bd8f6d',vtorch:'#0c0f12',vlens:'#fff2c8',veye:'#120c0e',vhair:'#1b1216',
  skin:'#c9bda2',skinDk:'#8d8168',skinHi:'#e6dcc2',hide:'#4a3a2a',hide2:'#6b5539',sinew:'#6d3a2c',
  boneDk:'#9c8f76',claw:'#1d1813',vjacketDk:'#22323f',vjeans2:'#4a5a78',vsole:'#0d0b09',
  vmetal:'#8d9298',vwhite:'#ddd8cc',vlip:'#b06a62',vhair2:'#3a2a30',
  vmetalDk:'#2a2f35',vgrip:'#15120f',vnail:'#d8b79a',
  hskin:'#c9946a',hskin2:'#9c6b48',hjacket:'#2b3f4d',hjacket2:'#54748a',hjacketDk:'#22323f',
  hmetal:'#585f66',hmetalDk:'#2c3136',hlens:'#fff1c4',hgrip:'#15120f',hnail:'#c9a686'
};
function b64buf(s){
  const bin=atob(s), n=bin.length, a=new Uint8Array(n);
  for(let i=0;i<n;i++) a[i]=bin.charCodeAt(i);
  return a.buffer;
}
function model3dMaterial(m){
  const name=((m&&m.name)||'').replace(/\.\d+$/,'');
  const hex=MODEL_PAL[name]||'#cfc4a9';
  if(name==='ember'||name==='vlens'||name==='veye'||name==='hlens'){ const b=new THREE.MeshBasicMaterial({color:new THREE.Color(hex)}); b.name=name; return b; }
  const l=new THREE.MeshLambertMaterial({color:new THREE.Color(hex),flatShading:false}); l.name=name; return l;
}
function prepareModel3d(root){
  root.traverse(o=>{
    if(!o.isMesh) return;
    const src=Array.isArray(o.material)?o.material:[o.material];
    const out=src.map(model3dMaterial);
    o.material=Array.isArray(o.material)?out:out[0];
    o.frustumCulled=false; o.castShadow=true; o.receiveShadow=true;
    if(o.geometry){ o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox(); }
  });
  return root;
}
function initModels3d(){
  if(M3D.tried) return M3D.ready;
  M3D.tried=true;
  try{
    if(typeof THREE==='undefined'||typeof GOATMAN_MODEL_SOURCE!=='string'||typeof VY_MODEL_SOURCE!=='string') throw new Error('no three/glb');
    const cv=document.createElement('canvas');
    cv.width=VW*M3D_SS; cv.height=VH*M3D_SS;
    const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:false,powerPreference:'low-power'});
    r.setPixelRatio(1); r.setSize(VW*M3D_SS,VH*M3D_SS,false); r.setClearColor(0x000000,0);
    r.shadowMap.enabled=true; r.shadowMap.type=THREE.BasicShadowMap;
    if('outputEncoding' in r) r.outputEncoding=THREE.sRGBEncoding;
    const sc=new THREE.Scene();
    const cam=new THREE.PerspectiveCamera(53.13,VW/VH,.05,80); cam.matrixAutoUpdate=true;
    sc.add(new THREE.AmbientLight(0x7d8ba6,.05));
    sc.add(new THREE.HemisphereLight(0x9fb4d0,.26));
    const torch=new THREE.PointLight(0xffe3b8,.5,14,1.6); sc.add(torch);
    const moon=new THREE.DirectionalLight(0xc9d6ea,.78); moon.position.set(-4,8,3);
    moon.castShadow=true; moon.shadow.mapSize.set(512,512);
    moon.shadow.camera.left=-3.2; moon.shadow.camera.right=3.2; moon.shadow.camera.top=3.6; moon.shadow.camera.bottom=-3.2;
    moon.shadow.camera.near=.2; moon.shadow.camera.far=24; moon.shadow.bias=-.0025;
    sc.add(moon); sc.add(moon.target);
    M3D.moon=moon;
    M3D.renderer=r; M3D.scene=sc; M3D.camera=cam; M3D.canvas=cv; M3D.torch=torch;
    const loader=new THREE.GLTFLoader();
    loader.parse(b64buf(GOATMAN_MODEL_SOURCE),'',gl=>{
      M3D.goat=prepareModel3d(gl.scene); sc.add(M3D.goat); M3D.ready=true;
    },()=>{ M3D.failed=true; });
    loader.parse(b64buf(VY_MODEL_SOURCE),'',gl=>{
      M3D.vy=prepareModel3d(gl.scene); gl.scene.visible=false; gl.scene.scale.setScalar(.72); sc.add(M3D.vy);
    },()=>{});
  }catch(e){ M3D.failed=true; }
  return M3D.ready;
}
function setModel3dCamera(){
  const cam=M3D.camera,p=L.p;
  const fx=(VW/2)/Math.tan(FPS_FOV/2), fy=VH, n=.05, f=80;
  cam.projectionMatrix.set(
    2*fx/VW,0,0,0,
    0,2*fy/VH,0,0,
    0,0,-(f+n)/(f-n),-2*f*n/(f-n),
    0,0,-1,0);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.position.set(p.x/T,.5,p.y/T);
  const cp=Math.cos(p.pitch||0), sp=Math.sin(p.pitch||0);
  cam.up.set(0,1,0);
  cam.lookAt(cam.position.x+Math.cos(p.ang)*cp,cam.position.y+sp,cam.position.z+Math.sin(p.ang)*cp);
}
function placeModel3d(obj,x,y,ang){
  obj.position.set(x/T,0,y/T);
  obj.rotation.set(0,Math.PI/2-ang,0);
  obj.visible=true;
}
/* ---------- VIEWMODEL 3D: tay cầm đèn pin ---------- */
const VM3D={tried:false,ready:false,renderer:null,scene:null,camera:null,canvas:null,model:null,lensMat:null,ox:0.085,oy:-0.055,oz:0.03};
function initViewmodel3d(){
  if(VM3D.tried) return VM3D.ready;
  VM3D.tried=true;
  try{
    if(typeof THREE==='undefined'||typeof VIEWMODEL_MODEL_SOURCE!=='string') throw new Error('no viewmodel');
    const cv=document.createElement('canvas');
    cv.width=VW*M3D_SS; cv.height=VH*M3D_SS;
    const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:false,powerPreference:'low-power'});
    r.setPixelRatio(1); r.setSize(VW*M3D_SS,VH*M3D_SS,false); r.setClearColor(0x000000,0);
    if('outputEncoding' in r) r.outputEncoding=THREE.sRGBEncoding;
    const sc=new THREE.Scene();
    const cam=new THREE.PerspectiveCamera(55,VW/VH,.01,6);
    sc.add(new THREE.AmbientLight(0x93a2b8,.32));
    const key=new THREE.DirectionalLight(0xffe9c8,1.0); key.position.set(-.9,1.2,.9); sc.add(key);
    const rim=new THREE.DirectionalLight(0x9fc0e0,.3); rim.position.set(.8,-.2,.4); sc.add(rim);
    const gc=document.createElement('canvas'); gc.width=gc.height=32;
    const gx=gc.getContext('2d');
    const grd=gx.createRadialGradient(16,16,0,16,16,16);
    grd.addColorStop(0,'rgba(255,248,220,1)'); grd.addColorStop(.4,'rgba(255,216,150,.55)'); grd.addColorStop(1,'rgba(255,190,110,0)');
    gx.fillStyle=grd; gx.fillRect(0,0,32,32);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true}));
    glow.scale.set(.04,.04,1); glow.position.set(.072,-.087,-.687); VM3D.glow=glow;
    VM3D.renderer=r; VM3D.scene=sc; VM3D.camera=cam; VM3D.canvas=cv;
    new THREE.GLTFLoader().parse(b64buf(VIEWMODEL_MODEL_SOURCE),'',gl=>{
      const m=prepareModel3d(gl.scene); sc.add(m); VM3D.model=m;
      m.scale.setScalar(1.45);
      if(VM3D.glow) m.add(VM3D.glow);
      m.traverse(o=>{ if(o.isMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; ms.forEach(x=>{ if(x&&x.name==='hlens') VM3D.lensMat=x; }); } });
      VM3D.ready=true;
    },()=>{});
  }catch(e){}
  return VM3D.ready;
}
function drawViewmodel3d(){
  if(mode!=='play'||!L||!L.p) return false;
  if(!initViewmodel3d()) return false;
  const p=L.p, vm=VM3D;
  const move=p.moving&&!p.hidden;
  const bob=move?Math.sin(clock*7.5):Math.sin(clock*1.7)*.4;
  const sway=move?Math.sin(clock*3.7)*1.4:Math.sin(clock*.9)*.3;
  vm.model.position.set(vm.ox+sway*.006,vm.oy+bob*.008,vm.oz);
  vm.model.rotation.set(bob*.012,sway*.008,0);
  const on=!!(p.light&&p.battery>0);
  if(vm.lensMat) vm.lensMat.color.setHex(on?0xfff1c4:0x4a4a44);
  if(vm.glow) vm.glow.visible=on;
  vm.renderer.render(vm.scene,vm.camera);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(vm.canvas,0,0,VW*M3D_SS,VH*M3D_SS,0,0,VW,VH);
  ctx.imageSmoothingEnabled=false;
  return true;
}
let m3dVis=null, m3dVisFrame=-1;
function drawModels3d(){
  M3D.drawnGoat=false; M3D.drawnVy=false;
  if(mode!=='play'||!L||!L.p) return;
  if(!initModels3d()) return;
  const p=L.p, items=[];
  if(L.m&&L.grace<=0&&M3D.goat){
    const m=L.m, chase=m.state==='chase';
    placeModel3d(M3D.goat,m.x,m.y,m.ang);
    M3D.goat.position.y=(m.currentSpeed>0?Math.sin(clock*8)*.05:Math.sin(clock*1.7)*.015);
    M3D.goat.rotation.x=chase?.22:0;
    items.push({x:m.x,y:m.y,h:2.2,goat:true});
  } else if(M3D.goat) M3D.goat.visible=false;
  if(M3D.vy){
    let v=null;
    if(L.sideCharacter&&!L.sideCharacter.gone) v={x:L.sideCharacter.x*T+8,y:L.sideCharacter.y*T+8};
    if(!v) for(const o of L.vy) if(!o.gone){ v={x:o.x,y:o.y}; break; }
    if(!v&&L.follower) v={x:L.follower.x,y:L.follower.y};
    if(v){
      const ang=Math.atan2(p.y-v.y,p.x-v.x);
      placeModel3d(M3D.vy,v.x,v.y,ang);
      M3D.vy.position.y=Math.sin(clock*5.2)*.02;
      items.push({x:v.x,y:v.y,h:1.45,vy:true});
    } else M3D.vy.visible=false;
  }
  if(!items.length) return;
  if(!m3dVis) m3dVis=new Uint8Array(VW); else m3dVis.fill(0);
  const vis=m3dVis, ca=Math.cos(p.ang), sa=Math.sin(p.ang);
  let anyGoat=false, anyVy=false;
  for(const it of items){
    const pr=projectPoint(it.x,it.y,0); if(!pr) continue;
    const perp=((it.x-p.x)*ca+(it.y-p.y)*sa)/T;
    const half=Math.max(6,pr.unit*it.h*.30);
    const x0=Math.max(0,Math.floor(pr.x-half)), x1=Math.min(VW-1,Math.ceil(pr.x+half));
    let on=false;
    for(let x=x0;x<=x1;x++) if(perp<=zbuf[x]+.45){ vis[x]=1; on=true; }
    if(on){ if(it.goat) anyGoat=true; if(it.vy) anyVy=true; }
  }
  if(!anyGoat&&!anyVy) return;
  setModel3dCamera();
  const t=M3D.torch; if(t){ t.position.copy(M3D.camera.position); }
  const moon=M3D.moon, focus=items[0];
  if(moon&&focus){
    const fx=focus.x/T, fz=focus.y/T;
    moon.position.set(fx-3.2,7,fz+2.4);
    moon.target.position.set(fx,1,fz);
    moon.target.updateMatrixWorld();
  }
  M3D.renderer.render(M3D.scene,M3D.camera);
  let run=-1;
  for(let x=0;x<=VW;x++){
    const v=x<VW&&vis[x];
    if(v&&run<0) run=x;
    else if(!v&&run>=0){
      ctx.imageSmoothingEnabled=true;
      ctx.drawImage(M3D.canvas,run*M3D_SS,0,(x-run)*M3D_SS,VH*M3D_SS,run,0,x-run,VH);
      ctx.imageSmoothingEnabled=false;
      if(anyGoat) M3D.drawnGoat=true;
      if(anyVy) M3D.drawnVy=true;
      run=-1;
    }
  }
}
