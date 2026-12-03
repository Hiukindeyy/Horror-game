# PROMPT CHO COPILOT — "The Call in the Woods": đưa game về đúng kết quả hiện tại

> **Cách dùng:** mở Copilot (chế độ Agent / Edit) trong repo `Horror-game`, dán **toàn bộ** phần
> "NHIỆM VỤ" bên dưới vào một tin nhắn duy nhất, rồi để nó sửa file và chạy build.
> Không cần giải thích thêm gì khác.
>
> **File game đã build (bản duy nhất, chơi offline được):** `docs/index.html`
> — mở trực tiếp bằng trình duyệt, hoặc copy đi đâu cũng chạy, không cần server.

---

## NHIỆM VỤ

Bạn đang làm việc trong repo game kinh dị pixel **"The Call in the Woods"** (JavaScript thuần,
không framework). Kiến trúc: `src/*.js` là các file nguồn, `build.sh` `cat` chúng lại, nhúng
audio/ảnh base64, và sinh ra **một** file `docs/index.html` tự chạy. Canvas logic **288×168**,
tile `T=16`, mọi màu bị `quantize()` ép về bảng màu 7 bước của chương.

Hãy áp dụng **đúng** các thay đổi dưới đây. Giữ nguyên kiến trúc, tên hàm, thứ tự nạp file và
API cũ; chỉ thay phần được chỉ định. Sau mỗi file: `node --check src/<file>.js`, cuối cùng chạy
`bash build.sh` và xác nhận `docs/index.html` được sinh lại, không lỗi console.

---

### 1. `src/data.js` — bản đồ rộng gần gấp đôi

Trong mảng `CHAPTERS`, đổi kích thước 5 chương (giữ nguyên `seed`, `speed`, `chase`, …):

| Chương | `w,h` cũ | `w,h` mới |
|---|---|---|
| The Old Bridge | 34,26 | **54,40** |
| The Whispering Woods | 40,30 | **62,44** |
| The Abandoned Camp | 44,32 | **66,48** |
| The Foggy Farm | 46,34 | **70,50** |
| The Lair | 48,36 | **74,54** |

Trong `makeMap`, lưới nút phải theo kích thước map thay vì cố định 4×4/5×4:

```js
const cols=Math.max(C.cave?5:4,Math.round(w/8.5)), rows=Math.max(4,Math.round(h/6.5)), nodes=[];
```

---

### 2. `src/draw.js`

#### 2a. `drawGoat` — thiết kế lại hoàn toàn: Baphomet (đầu dê trên thân người)

Thay **toàn bộ** hàm cũ. Chữ ký mới (thêm `alert`, `s`):

```js
function drawGoat(g,x,y,ang,moving,lit,chasing,alert=0,s=1)
```

Ba điểm nhấn phải đọc ra được ở cỡ 24×62 px: **sừng gãy**, **bàn tay người**, **mắt**.
Ba tông màu: `fur3='#170f0c'` (viền tối), `fur='#33271f'` (thân), `fur2='#7d6549'`
(mặt phẳng bắt sáng: tay, vai). Xương `bone='#d2c7ae'`, `bone2='#8f8470'`, `boneHi='#efe6cf'`;
da người `skin='#c9a68a'`, `skin2='#a07f65'`; máu `bl='#8e1218'`; mắt vàng `am='#ffd23f'`.

Yêu cầu từng phần:

1. **Giật khung (stutter)** thay cho trượt mượt: chân chỉ đổi thế **5 lần/giây**:
   `const st=moving?((Math.floor(clock*5)&1)?1:-1):0;`
2. **Chân sau digitigrade, gót nhô cao** (đùi → cổ chân nhô ra sau → ống chân → khoeo → móng chẻ).
3. **Thân**: ngực rộng 12×10, eo thon 9×7, hông 10×3; một dải sáng bờ ngực, một dải tối sườn.
4. **Tay**: hai tay người, **buông** khi bình thường — bên trái là **bàn tay người 5 ngón**
   (mu bàn tay `skin` + 4 ngón + ngón cái), bên phải là cẳng tay + **bàn móng chẻ** (`bone2`).
5. **Khi `alert > 0.55`: vươn cả hai tay ra trước** (đây là tư thế "đuổi/chộp"):
   - tay xa vươn **cao**, tông tối hơn (`fur`) để chìm sau, kết thúc bằng bàn móng chẻ `bone2`;
   - tay gần vươn **thấp**, tông sáng (`fur2`), kết thúc bằng **bàn tay người xoè 3 ngón duỗi
     về phía trước + ngón út + ngón cái**.
   - Bỏ hoàn toàn tư thế "tay dài quá mức treo lủng lẳng" của bản cũ.
6. **Hàm đớp**: `const chomp = alert>.55 && (Math.floor(clock*7)&1);` (7 lần/giây)
   - `chomp` = **há**: họng đen 7×5, cuống họng đỏ sẫm, **3 răng trên + 2 răng dưới**, hàm dưới
     tụt xuống, mép có 2 vệt máu;
   - `!chomp` = **ngậm**: khe 1px + 2 răng, hàm dưới bình thường.
7. **Mắt**: hốc trái rỗng đen; mắt phải:
   - đang trong đèn pin (`lit`): mống mắt vàng `am` + **đồng tử co thành thanh ngang** (mắt dê thật);
   - không `lit`: lòng trắng `#ddd3bb` + **đồng tử tròn** (như mắt người);
   - `chasing`: thêm viền đỏ `bl` + một chấm `#ff3b30` — "nó thôi giả vờ".
8. **Sừng**: một cái **cong đầy đủ** (3 đốt), một cái **gãy cụt** có mặt gãy trắng `boneHi` +
   **vòng dây thừng** (`#6b5a3a`) quấn quanh cái lành.
9. **Râu = tóc người**: 3 sợi rời, không phải chùm lông.
10. **Đúng một vệt máu** từ mép miệng. Xoá hết chi tiết cũ: thân gù, đốt sống lồi, xương sườn,
    vết rách ngực, "máu chảy từ mắt", "da mặt bị lột", "mắt giọt máu nhỏ giọt".

#### 2b. Gọi `drawGoat` — truyền mức "để ý"

Trong `drawWorld`, chỗ đẩy actor của Goatman:

```js
drawGoat(ctx,m.x-cx,m.y-cy,m.ang,m.wait<=0&&m.stun<=0,goatLit,m.state==='chase',
         m.state==='chase'?1:clamp(m.notice||0,0,1));
```

#### 2c. Camera cầm tay (`camFeel` + `tickCamera`) — cảm giác máy quay thật

1. Thêm state và hàm ngay sau `function camera()`:

```js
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
```

2. `drawWorld`: cộng nhích camera vào `cx/cy`:
   `const cx=Math.round(cam.x)+camFeel.ix, cy=Math.round(cam.y)+camFeel.iy;`
3. Độ tối nền nhân với iris (auto-iris): `const darkA=Math.min(.96,(C.cave?.92:.89)*camFeel.iris);`
4. `src/game.js` `update(dt)`: gọi `tickCamera(dt);` ngay sau `L.time+=dt;`.

#### 2d. Autotiling — nối mép giữa các loại địa hình

Thêm trước `drawWorld`:

1. Bảng `SEAM[5]` (mỗi chương một bộ màu): `bank`, `foam`, `edge`, `leaf`, `leaf2`, `dark`.
2. `tileFamily(c)`: `~`→water, `=`→bridge, `#`/`X`→tree, `W`/`_`/`c`→wood, `:`→path, `b`→bush,
   còn lại→grass. Thêm `openFam` = grass/path/wood/bush.
3. `drawTileSeams(cx,cy)` quét vùng nhìn thấy và vẽ:
   - **nước**: bờ tối + mép bọt sáng ở mọi phía giáp bờ (trừ bridge);
   - **cỏ giáp nước**: từng sợi cỏ rủ xuống mép nước (4–5 sợi mỗi phía);
   - **cỏ giáp đường mòn**: mép đường hơi tối, dither (`dth`) thay vì cắt cứng;
   - **cây**: tán lá phủ **ra ngoài** ô (3px) về phía ô trống — tạo khối, không phải ô vuông;
   - **tường**: đổ bóng 3px xuống/sang phải khi ô dưới/phải là sàn;
   - **bụi rậm**: viền tối 2px ở các cạnh không giáp bụi khác.
4. Gọi `drawTileSeams(cx,cy);` ngay sau vòng vẽ tile, **trước** lối thoát.

#### 2e. Tường có chiều cao (không còn là miếng sàn dán hình ván)

Trong vòng vẽ tile của `drawWorld`:

```js
const c=tileAt(x,y); if(c==='X') continue;
const X=x*T-cx, Y=y*T-cy, hg=c==='W'?7:0;
if(hg && tileAt(x,y+1)!=='W'){
  const fg=ctx.createLinearGradient(0,Y+T-hg,0,Y+T);
  fg.addColorStop(0,'#4e3722'); fg.addColorStop(.45,'#332515'); fg.addColorStop(1,'#160f09');
  ctx.fillStyle=fg; ctx.fillRect(X,Y+T-hg,T,hg);
  R(ctx,'#6e4d30',X,Y+T-hg,T,1);      // mép sáng
  R(ctx,'#2a1d13',X,Y+T-1,T,1);        // chân tối
}
ctx.drawImage(tileImg(c,(x*7+y*13+(x*y)%3)%4,L.ci),X,Y-hg);
```

#### 2f. `goatLit` — tính một lần, dùng cho cả đèn pin và mắt

```js
const goatLit=!!(p.light&&!p.hidden&&L.grace<=0&&dist(m,p)<130&&
                Math.abs(angDiff(Math.atan2(m.y-p.y,m.x-p.x),p.ang))<.55&&los(p,m));
```

- Lỗ đèn pin chiếu nó: `if(goatLit) hole(m.x-cx,m.y-cy-26,30,.75);`
  (dời lên `-26` cho khớp đầu mới cao hơn).
- **Ẩn 2 mắt phát sáng khi đang được chiếu**: `if(facing&&!goatLit) eyes(...)`, và dời mắt
  lên `-47` (đầu mới cao hơn): `m.y-cy-47`.

#### 2g. Chương 0 — hạ nhiệt ảnh cầu trong màn truyện

Trong `drawStoryScene`, **cả hai nhánh** vẽ `oldBridgeSceneImage` đều thêm ngay sau:

```js
grimBridge(ctx,320,180);
```

---

### 3. `src/art.js` — `grimBridge(g,W,H)`

Thêm hàm mới sau `scenePost`, gọi từ `drawStoryScene` (mục 2g). Ảnh cầu gỗ gốc giữ nguyên,
chỉ đè lên để đọc như **khung hình camera an ninh hỏng**, không phải tranh phong cảnh:

1. **Nhân tối + ngả lạnh** toàn khung: `globalCompositeOperation='multiply'`, gradient dọc
   `#8a95a3 → #626a79 → #4a5260`.
2. **Mây rách cắt ngang mặt trăng**: 2 dải ngang ở `H*.16`, `H*.27`, gradient trong suốt→đậm→trong suốt.
3. **Sương nằm ngang**, dày dần về cuối cầu: 5 dải ở `H*(.40+i*.075)`, alpha giảm dần.
4. **Đúng một quầng ấm**: đuôi xe ở `(W*.5, H*.88)`, `globalCompositeOperation='lighter'`,
   radial `rgba(255,120,50,.20)` → trong suốt.
5. **Vignette** bóp hai bên: radial từ `H*.30` (trong suốt) → `H*.86` (`rgba(2,3,6,.86)`).
6. **Hạt phim + dòng quét**: 520 hạt 1px (55% đen, 45% xám `200–245`), rồi scanline
   `rgba(0,0,0,.10)` mỗi 2px.

---

### 4. `src/fx.js` — màn nhảy hù

#### 4a. Ảnh miệng há (thay 2 ảnh mặt cũ)

Hai ảnh `GOAT_FACE`, `GOAT_FACE2` **xoá bỏ**, thay bằng **một** ảnh `GOAT_MOUTH` kích thước
**192×112** (JPEG base64 nhúng thẳng, không `fetch` để chạy được offline):

```js
const GOAT_MOUTH=new Image();
GOAT_MOUTH.src='data:image/jpeg;base64,…';
```

Nội dung ảnh: **mặt sọ dê macro phủ kín khung** — sọ trắng-xám chiếm gần hết, hốc mắt sâu,
sừng gãy ở mép trên; **hàm há rất to** ở nửa dưới, lộ **răng**, **lưỡi/họng sẫm**, viền môi
tím; tông xám-xanh để hoà với palette chương. Ảnh này được vẽ **trực tiếp** vào canvas 288×168
(không qua `lowFace`), nên nó **phủ kín khung** chứ không phải "mặt nhỏ ở giữa".

> Ảnh base64 hiện có nằm trong bản build `docs/index.html` (và `src/fx.js` của bản đang chạy):
> copy nguyên dòng `const GOAT_MOUTH=new Image();` + dòng `GOAT_MOUTH.src='data:…';`
> — đây là dữ liệu nhị phân, không viết lại bằng tay.

#### 4b. `lowFace` — thêm tham số `mouth`

Chữ ký mới: `function lowFace(frame,k,warp,mouth)`.
Khi `mouth` = true: vẽ **hàm há** (họng đen + răng trên/dưới + lưỡi) trong lúc "mặt" đang zoom;
khi false: giữ nguyên mặt đang cười như cũ.

#### 4c. `SCARE_STEPS` + `drawScare(t)` — nhịp 1,8 giây

Thay toàn bộ `drawScare`. Mốc: `OPEN=0.56, CHOMP=0.88, BACK=0.94, HOLD=1.30, END=1.72`.

```js
const SCARE_STEPS=[{t0:.12,z:1.16,tilt:-.045,fy:.56},{t0:.24,z:1.26,tilt:.05,fy:.59},
                   {t0:.34,z:1.36,tilt:-.04,fy:.63},{t0:.44,z:1.46,tilt:.035,fy:.67}];
```

Trình tự bắt buộc:

1. `t<0.12`: **đen tuyệt đối** (im lặng trước cú đớp), `scareBreath=0`.
2. **Tiếng thở ướt** ngay trước cú đớp: `t>0.30` → `GameAudio.wetBreath(.35)`;
   `t>0.50` → `GameAudio.wetBreath(.95)` (mỗi lần đúng một lần, dùng biến `scareBreath`).
3. `0.12–0.56`: **4 cú giật bậc** tới sát (z 1,16→1,46, mỗi bước nghiêng `tilt` khác nhau);
   mỗi cú "hạ cánh" chèn **một khung đen 18ms** + **flash trắng** `0.26`; jitter 6,5px lúc chạm,
   2,2px rồi 0,6px. Dùng `lowFace(..., mouth=true)` để mặt cũng đang há.
4. `0.56–0.88`: **HÁ MIỆNG — ảnh `GOAT_MOUTH` phủ kín khung** (z 1,03→1,18), jitter 9px ở 9%
   đầu rồi 0,9px; flash `0.30` ở khung đầu.
5. `0.88–0.94`: **sập hàm** = **một nhịp đen tuyệt đối** (không vẽ gì).
6. `0.94–1.30`: **cười sát mặt** — quay lại mặt sọ dê, z 1,62 (+ rung ±0,008), `fy=.76`,
   flash `0.34` ở 40ms đầu, vẫn **sát ống kính**.
7. `1.30–1.72`: **lùi khỏi ống kính** (z 1,62→1,24) và **tối dần** (alpha 0→0,88); chữ
   **DON'T ANSWER** hiện ở `1.30+0.05`.
8. Sau `1.72`: đứng yên z 1,24 để chuyển sang bảng chết.

Lớp phủ:

- **Bóng nuốt hai bên** (chỉ khi không dùng ảnh miệng): radial `rgba(0,0,0,.30)` → `rgba(2,2,5,.88)`.
- **Máu bò vào bốn góc** từ `t≥0.56`: radial `rgba(78,4,6,.52)` ở rìa.
- **`lensBlood(t)` gọi SAU lớp tối dần và TRƯỚC chữ** — máu nằm trên ống kính kể cả khi màn đã đen.

#### 4d. Máu trên ống kính (`lensBlood`) — tính thuần theo `t`, không cần state

```js
const LENS_DROPS=[[46,124,10,7,.58],[232,58,8,6,.60],[150,152,12,8,.63],
                  [22,46,5,4,.66],[262,116,6,5,.68],[96,20,4,3,.70]];
const LENS_RUNS=[[72,3,.94,1.0],[158,5,.98,.85],[216,3.5,1.02,.95]];
```

- **Vệt bắn lên ống kính** (từ `t=0.58`): mỗi vệt nở trong 0,07s — ellipse đỏ `rgba(96,8,12)`
  + ellipse tối ở giữa + **5 giọt văng** quanh nó (nhỏ dần).
- **3 vệt chảy từ mép TRÊN khung** (từ 0,94 / 0,98 / 1,02): dài theo bình phương thời gian
  tới ~128px, **lượn sóng** dọc (`Math.sin(yy*.07+x*.09)*1.7`), gradient đỏ sẫm, **giọt tròn
  phình** ở đầu vệt.

#### 4e. Sự kiện "mặt" cũ (`drawRetroOverlay`)

```js
if(e&&e.kind==='face'){ const el=e.dur-e.t; lowFace(Math.floor(el*9)+3,.9,true,el>.14); … }
```

---

### 5. `src/audio.js` — tiếng thở ướt (`wetBreath`)

Thêm hàm trước `// ---------- samples (Goatman voice etc.) ----------`:

```js
function wetBreath(close = 0.5) {
  if (!running()) return;
  const k = (state.reduced ? 0.4 : 1) * (0.45 + close * 0.65), t = now() + 0.01;
  noiseHit({ time: t, type: 'bandpass', freq: 240, freqEnd: 880, q: 1.1, vol: 0.30 * k, attack: 0.22, decay: 0.36 });
  noiseHit({ time: t + 0.05, type: 'bandpass', freq: 1450, freqEnd: 680, q: 6, vol: 0.17 * k, attack: 0.10, decay: 0.30 });
  noiseHit({ time: t + 0.21, type: 'bandpass', freq: 2300, q: 9, vol: 0.06 * k, attack: 0.02, decay: 0.18 });
  toneHit({ time: t, type: 'sine', freq: 76, freqEnd: 56, vol: 0.11 * k, attack: 0.18, decay: 0.48 });
}
```

Export thêm `wetBreath` trong object `return { … }` (cạnh `jumpScare, duck, unduck, creak, branchSnap`).

---

### 6. `src/game.js` — Goatman thông minh hơn một chút

1. `update(dt)`: thêm `tickCamera(dt);` ngay sau `L.time+=dt;`.
2. Trong `updateMonster`, nhánh `chase`:

```js
if(sees){ m.lost=0; m.lastSeen={x:p.x,y:p.y}; m.lastVel={x:p.vx||0,y:p.vy||0}; m.target=chaseAim(m,p,t); }
else {
  if(m.lost===0&&m.lastSeen){
    /* mất dấu: đoán hướng người chơi đang chạy, cắt góc thay vì chạy về chỗ cũ */
    const v=m.lastVel||{x:0,y:0}, th=Math.hypot(v.x,v.y);
    let ax=m.lastSeen.x, ay=m.lastSeen.y;
    if(th>28){ const lead=Math.min(46,th*.42); ax+=v.x/th*lead; ay+=v.y/th*lead; }
    m.target=SOLID.has(tileAt(Math.floor(ax/T),Math.floor(ay/T)))
      ? {x:m.lastSeen.x,y:m.lastSeen.y} : {x:ax,y:ay};
  }
  m.lost+=dt;
  const clue=chaseNoise(m);
  if(clue) m.target={x:clue.x,y:clue.y};
}
```

3. Truy lâu hơn: `startSearch(m.target,4.5)` → **`6`** và `startSearch(m.target,5)` → **`7`**.

---

### 7. `src/ui.js` — hàm đớp trong cú hù ở màn hình chờ

```js
lowFace(progress.soft?0:frame++,.9,!progress.soft,
        progress.soft?false:(frame>4&&(Math.floor((frame-4)/3)%2===0)));
```

---

### 8. Build & kiểm tra

1. `node --check` cho từng file đã sửa.
2. `bash build.sh` → sinh lại `docs/index.html` (một file, tự chạy offline).
3. Mở `docs/index.html`, vào màn chơi, kiểm tra: bản đồ rộng hơn + mép nước/cỏ/cây liền mạch;
   tường có chiều cao; camera nhích nhẹ khi đi/chạy; Goatman: tay buông khi chưa thấy bạn,
   **vươn 2 tay + hàm đớp** khi đã phát hiện; cú hù: 4 cú giật → **miệng phủ kín khung** →
   sập hàm → cười sát mặt → lùi + tối dần + **máu trên ống kính** + chữ DON'T ANSWER.

---

### Ràng buộc

- Không đổi tên/không xoá các hàm khác (`drawPlayer`, `paintTitle`, `drawScene`, `quantize`, …).
- Không thêm thư viện, không đổi `build.sh` ngoài việc nhúng ảnh mới nếu cần.
- Mọi màu vẫn phải đi qua `quantize()` của chương; **trừ** máu trên ống kính (vẽ sau bước lọc
  màu để giữ đỏ tươi).
- Không thêm file/thư mục mới vào build ngoài `src/*.js`.
