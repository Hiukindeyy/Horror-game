# Model review menu — spec + prompt cho Copilot

Tài liệu này chứa:
1. **Prompt** để dán thẳng vào Copilot Chat (agent mode) trong repo này.
2. **Toàn bộ code** cần thêm, kèm vị trí chèn chính xác.
3. **Checklist kiểm tra** sau khi Copilot sửa xong.

Repo: game kinh dị chạy offline trong trình duyệt, build bằng `bash build.sh`:
`src/*.js` + `src/shell.html` → một file duy nhất `docs/index.html` (asset nhúng base64).

---

## 1. Prompt (copy từ đây)

```text
You are working on "The Call in the Woods", a browser horror game in this repo.
The whole game is a single concatenated script: build.sh joins src/shell.html,
src/data.js, src/i18n.js, src/save.js, src/audio.js, the base64 assets,
src/game.js, src/draw.js, src/models3d.js, src/art.js, src/fx.js and src/ui.js
into docs/index.html. Everything runs offline; there are no modules, no imports,
no new dependencies, and no network requests.

TASK
Add a "Character models" review screen to the main menu that shows the actual
in-game 3D art of the two characters (the Goatman and Vy): a dark stage where the
low-poly GLB models turn slowly, with a name label under each one and a short
description. Three views: "The Goatman", "Vy", "Both" (default), plus a "Back"
button that returns to the title screen.

HARD CONSTRAINTS
- Do not add libraries, do not use import/export, do not fetch anything.
- Reuse the existing three.js renderer and models already loaded by
  src/models3d.js (M3D.renderer, M3D.scene, M3D.camera, M3D.goat, M3D.vy,
  M3D.canvas, M3D.mixer/clips, M3D.vyMixer/vyClips, initModels3d()).
- Do not change gameplay, AI, audio or the model files.
- Globals available in the bundle: VW=288, VH=168, clock, tr(), M3D, mode,
  setGoatAnim(), setVyAnim(), restoreModelReview().
- Keep the game working after leaving the review: restore fog, model visibility,
  Goatman scale, light intensities, and clear the render interval.
- Style must match the existing pixel-art UI (monospace, hard edges,
  image-rendering:pixelated, scanlines).

IMPLEMENTATION (exact, 4 files)
Follow the patches in PROMPT-model-review.md section 2 of this repo; they are
complete and tested. Insert:
  A. src/models3d.js — MREV, drawModelReview(cv, which), restoreModelReview(),
     immediately BEFORE `let m3dVis=null, m3dVisFrame=-1;`
  B. src/ui.js — reviewTimer/reviewWhich/reviewCanvas module state; stopModelReview()
     call at the top of showTitle(); the "Character models" menu button; the
     optional `sel` support in panel(); the cleanup line at the end of the
     `if(!cls.includes('title'))` block in panel(); and modelReview() right
     before continueCheckpoint().
  C. src/i18n.js — the Vietnamese strings listed in section 2C.
  D. src/shell.html — the .models / .model-stage / .model-canvas CSS block
     after .title-art-canvas.

VERIFY
- node --check src/models3d.js src/ui.js src/i18n.js
- bash build.sh   (must print no errors and rewrite docs/index.html)
- Open docs/index.html, press the new "Character models" button, switch between
  The Goatman / Vy / Both, confirm the models render and rotate, then Back and
  start a chapter: the game must run with fog and normal lighting.
Report exactly what you changed and anything you could not verify.
```

---

## 2. Code chính xác

### 2A. `src/models3d.js`

Chèn **ngay trước** dòng:

```js
let m3dVis=null, m3dVisFrame=-1;
```

Đoạn code:

```js
/* ---------- MODEL REVIEW Ở MENU: xoay nhân vật trên sân khấu tối ---------- */
const MREV={ready:false,fog:null};
function drawModelReview(cv,which){
  const g=cv.getContext('2d'), W=cv.width, H=cv.height;
  const bg=g.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#060b0f'); bg.addColorStop(.6,'#0a1317'); bg.addColorStop(1,'#020405');
  g.fillStyle=bg; g.fillRect(0,0,W,H);
  const spot=g.createRadialGradient(W*.5,H*.38,4,W*.5,H*.38,W*.55);
  spot.addColorStop(0,'rgba(150,185,205,.28)'); spot.addColorStop(.5,'rgba(70,100,115,.09)'); spot.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=spot; g.fillRect(0,0,W,H);
  g.fillStyle='rgba(0,0,0,.55)';
  g.beginPath(); g.ellipse(W*.5,H*(which===2?.84:.9),W*.3,H*.05,0,0,Math.PI*2); g.fill();
  if(!initModels3d()||!M3D.renderer||!M3D.goat||!M3D.vy){
    g.fillStyle='#7f8674'; g.font='9px monospace'; g.textAlign='center';
    g.fillText(M3D.failed?'MODEL KHÔNG TẢI ĐƯỢC':'ĐANG TẢI MODEL…',W/2,H/2);
    return false;
  }
  const sc=M3D.scene, goat=M3D.goat, vy=M3D.vy, cam=M3D.camera;
  if(!MREV.ready){ MREV.fog=sc.fog; MREV.ready=true; }
  sc.fog=null;                                   // sân khấu không sương
  const both=which===2, spin=clock*.5;
  goat.visible=which===0||both; vy.visible=which===1||both;
  goat.position.set(both?.7:0,0,both?.1:0);
  goat.rotation.set(0,Math.PI/2+spin,0);
  vy.position.set(both?-.7:0,0,both?.1:0);
  vy.rotation.set(0,Math.PI/2+spin+.7,0);
  if(both){ goat.scale.setScalar(.86); }
  else if(which===0) goat.scale.setScalar(1);
  /* tư thế idle để khoe rig, không đứng A-pose */
  if(M3D.mixer&&M3D.clips&&M3D.clips.idle&&M3D.animName!=='idle') setGoatAnim('idle');
  if(M3D.vyMixer&&M3D.vyClips&&M3D.vyClips.idle&&M3D.vyAnimName!=='idle') setVyAnim('idle');
  if(M3D.mixer) M3D.mixer.update(1/120);
  if(M3D.vyMixer) M3D.vyMixer.update(1/120);
  if(M3D.moon){
    M3D.moon.position.set(-2.6,3.8,2.6);
    M3D.moon.target.position.set(0,1,0); M3D.moon.target.updateMatrixWorld();
    M3D.moon.intensity=1.05;
  }
  if(M3D.torch){ M3D.torch.position.set(2.2,1.7,2.0); M3D.torch.intensity=1.5; }
  cam.up.set(0,1,0);
  if(both){ cam.position.set(0,1.0,2.75); cam.lookAt(0,.9,0); }
  else if(which===0){ cam.position.set(0,1.0,2.5); cam.lookAt(0,.9,0); }
  else { cam.position.set(0,.9,1.95); cam.lookAt(0,.8,0); }
  cam.updateProjectionMatrix();                  // trả lại phối cảnh chuẩn (không lật Y)
  M3D.renderer.render(sc,cam);
  g.imageSmoothingEnabled=false;
  g.drawImage(M3D.canvas,0,0,M3D.canvas.width,M3D.canvas.height,0,0,W,H);
  g.imageSmoothingEnabled=true;
  /* nhãn tên dưới chân — pixel font, không anti-alias */
  g.font='8px monospace'; g.textAlign='center'; g.textBaseline='top';
  g.fillStyle='rgba(6,9,11,.72)';
  const ly=H*.92;
  if(both){
    g.fillRect(W*.1,ly-1,W*.24,10); g.fillRect(W*.66,ly-1,W*.3,10);
    g.fillStyle='#b9b6aa'; g.fillText(tr('Vy').toUpperCase(),W*.22,ly); g.fillText(tr('The Goatman').toUpperCase(),W*.81,ly);
  } else {
    const label=tr(which===0?'The Goatman':'Vy').toUpperCase(), lw=label.length*5+10;
    g.fillRect(W/2-lw/2,ly-1,lw,10);
    g.fillStyle='#b9b6aa'; g.fillText(label,W/2,ly+1);
  }
  return true;
}
function restoreModelReview(){
  if(!MREV.ready){ if(M3D.goat) M3D.goat.visible=false; if(M3D.vy) M3D.vy.visible=false; return; }
  MREV.ready=false;
  if(M3D.scene&&MREV.fog) M3D.scene.fog=MREV.fog;
  if(M3D.goat) M3D.goat.visible=false;
  if(M3D.vy) M3D.vy.visible=false;
  if(M3D.goat) M3D.goat.scale.setScalar(1);
  if(M3D.moon) M3D.moon.intensity=.78;
  if(M3D.torch) M3D.torch.intensity=.5;
}
```

### 2B. `src/ui.js`

**(1) State** — sau dòng:

```js
let titleIdleTimer=0, titleScareTimer=0, titleFaceTimer=0, titleArtTimer=0, titleScareActive=false;
```

thêm:

```js
let reviewTimer=0, reviewWhich=2, reviewCanvas=null;
```

**(2) `showTitle()`** — thêm `stopModelReview();` ngay sau `stopTitleIdleEvent();`.

**(3) Nút menu** — chèn trước `b.push({label:'Chapters',fn:chapterSelect});`:

```js
  b.push({label:'Character models',fn:()=>modelReview(2)});
```

**(4) `panel()`** — hỗ trợ highlight đúng nút đang xem. Thay:

```js
  let i=Math.max(0,els.findIndex(e=>!e.disabled)); const opened=performance.now();
```

bằng:

```js
  let i=Math.max(0,buttons.findIndex(b=>b.sel));
  if(!els[i]||els[i].disabled) i=Math.max(0,els.findIndex(e=>!e.disabled));
  const opened=performance.now();
```

**(5) `panel()`** — dọn interval khi mở panel khác. Cuối block:

```js
  if(!cls.includes('title')){
    clearInterval(titleArtTimer); titleArtTimer=0;
    document.body.classList.remove('title-screen');
  }
```

thêm dòng:

```js
  if(!cls.includes('models')) stopModelReview();
```

**(6) Hàm review** — chèn ngay **trước** `function continueCheckpoint(){`:

```js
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
```

### 2C. `src/i18n.js`

Thêm vào object `VI_TEXT` (ngay sau `'How to play':'Cách chơi',`):

```js
  'Character models':'Xem model nhân vật',
  'CHARACTER MODELS':'MODEL NHÂN VẬT',
  'The Goatman':'Goatman',
  'Two of them':'Cả hai',
  'Both':'Cả hai',
  'The Hunter. Animations: idle, walk, run, stalk, attack, stagger, scream.':'Kẻ Săn. Animation: đứng, đi, chạy, rình, vồ, choáng, gào.',
  'Low-poly body: bone, second maw in the gut, torn rags.':'Thân low-poly: xương trần, mõm thứ hai trên bụng, giẻ rách.',
  'The Voice. Animations: idle, walk, run, fear.':'Giọng Nói. Animation: đứng, đi, chạy, sợ.',
  'Smaller than the Goatman on purpose: she is human.':'Cố ý nhỏ hơn Goatman: cô ấy là người.',
  'Same palette, same light as in the woods.':'Cùng bảng màu và ánh sáng như trong rừng.',
  'The Goatman is taller. Vy is the one you came for.':'Goatman cao hơn. Vy mới là người bạn đi tìm.',
  'Low-poly Goatman model turning slowly':'Model low-poly Goatman đang xoay chậm',
  'Low-poly Vy model turning slowly':'Model low-poly Vy đang xoay chậm',
  'Low-poly Goatman and Vy models turning slowly':'Model low-poly Goatman và Vy đang xoay chậm',
```

### 2D. `src/shell.html`

Chèn ngay **sau** block `.title-art-canvas{ ... }`:

```css
.models #card{width:min(600px,100%)}
.models #card h2{font-size:clamp(22px,3.4vw,30px);letter-spacing:.06em}
.model-stage{
  position:relative;
  margin:12px 0 4px;
  overflow:hidden;
  border:1px solid #33403f;
  background:#020405;
  box-shadow:inset 0 0 50px #000,0 0 24px rgba(120,150,170,.08);
}
.model-stage::after{
  position:absolute;
  inset:0;
  content:"";
  pointer-events:none;
  background:
    repeating-linear-gradient(0deg,transparent 0 2px,rgba(255,255,255,.055) 2px 3px),
    radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55));
}
.model-canvas{
  display:block;
  width:100%;
  height:auto;
  image-rendering:pixelated;
  filter:saturate(1.15) contrast(1.1);
}
.models .btns{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.models .btns button{width:100%}
```

---

## 3. Checklist kiểm tra

- [ ] `node --check src/models3d.js src/ui.js src/i18n.js` không lỗi.
- [ ] `bash build.sh` chạy sạch, `docs/index.html` được ghi lại.
- [ ] Menu chính có nút **Character models**; bấm vào mở panel, không có lỗi console mới.
- [ ] Panel hiện 2 model 3D, xoay chậm, có nhãn **VY** / **THE GOATMAN**; nút **Both** đang được highlight.
- [ ] Bấm **Vy** / **The Goatman** đổi góc máy; nút tương ứng được highlight; nút **Back** (và Esc) quay về menu.
- [ ] Sau khi Back: sương trong scene được phục hồi, model ẩn, Goatman scale = 1, interval đã dừng.
- [ ] Vào chơi một chương sau khi xem model: game chạy bình thường, model hiện đúng, không lỗi.

## 4. Ghi chú kỹ thuật (dễ sai khi port)

- Scene 3D đang dùng chung cho gameplay: **bắt buộc** lưu/khôi phục `M3D.scene.fog`, `visible`, `scale`, `moon.intensity`, `torch.intensity`.
- `M3D.camera.projectionMatrix` bị `setModel3dCamera()` ghi đè (phối cảnh lật Y) khi chơi; trong review phải gọi `cam.updateProjectionMatrix()` trước khi render, nếu không model sẽ bị lật ngược.
- Model Vy đã được scale 0.72 lúc load; đừng scale lại (chỉ Goatman bị đổi scale 0.86 khi xem "Both").
- Không gọi `mixer.update(dt)` lớn trong review; chỉ `1/120` để giữ tư thế idle và không trôi animation.
- Runtime render 60 ms/lần ở 288×168; nếu máy yếu, tăng `setInterval(tick,60)` lên 80–100.
