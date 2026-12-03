# Prompt cho agent trong repo: nâng cấp "The Call in the Woods" thành FPS 3D retro

Dán nguyên khối dưới đây vào agent code (Codebuff / Claude Code / Cursor) khi mở repo này.

---

Bạn đang làm việc trong repo **The Call in the Woods** — một game kinh dị chạy hoàn toàn trong trình duyệt, offline. Hãy đọc kỹ cấu trúc hiện tại trước khi sửa: `src/*.js` + `build.sh` được nối thành **một file duy nhất `docs/index.html`** (không fetch mạng lúc chạy, mọi asset ảnh/âm thanh/model đều nhúng base64 trong `build.sh`). Đừng phá vỡ ràng buộc này.

## Mục tiêu
1. Chuyển game sang **góc nhìn thứ nhất (FPS)** với thế giới 3D raycasting (tường + floor casting có phối cảnh), giữ nguyên cốt truyện, sự kiện, AI, jump scare, checkpoint.
2. **Model 3D thật** cho Goatman và Vy (không dùng sprite 2D), render bằng **Three.js** rồi ghép vào khung hình raycast.
3. **Màu sắc** cho cây cối/đất/nước/vân gỗ bằng palette nhiều màu thay vì đơn sắc.
4. **Tay cầm đèn pin góc nhìn thứ nhất** là **model 3D thật** (không vẽ 2D).
5. Cho người chơi **xoay nhìn 360°** — kéo chuột/cảm ứng, không phụ thuộc pointer lock.

## Ràng buộc kỹ thuật
- Chỉ sửa/tạo file trong `src/`, `assets/`, `tools/`, `build.sh`, `README.md`. Build phải ra đúng một `docs/index.html` tự chạy offline.
- Mọi thư viện phải **vendor sẵn** trong repo: `assets/vendor/three.min.js` (r147) và `assets/vendor/GLTFLoader.js`, được nhúng inline trong `build.sh` (không dùng CDN/`import` mạng).
- Model: `assets/models/goatman.glb`, `vy.glb`, `viewmodel.glb` — nhúng base64 thành `GOATMAN_MODEL_SOURCE`, `VY_MODEL_SOURCE`, `VIEWMODEL_MODEL_SOURCE` trong `build.sh` (dùng `base64 ... | tr -d '\r\n'`).
- Script dựng model nằm ở `tools/make_art.py`, chạy được cả khi máy **không có Blender** (khi đó game dùng sprite sheet 8 hướng có sẵn: `assets/img/goat_idle.png`, `goat_reach.png`, `vy.png`) — luôn giữ fallback này.
- `node --check` cho toàn bộ `src/*.js` phải qua; `bash build.sh` phải chạy sạch.

## Việc cần làm

### A. Nền FPS raycasting (nếu chưa có)
- `src/draw.js`: cast tia theo cột (`VW` cột), sửa lỗi fisheye bằng khoảng cách vuông góc, vẽ tường theo `wallTexture`, vẽ sàn bằng floor casting phối cảnh (càng xa càng dày), `zbuf[]` lưu khoảng cách từng cột.
- `src/game.js`: di chuyển FPS (WASD, chạy, né), camera `p.ang`, `p.pitch` (giới hạn ±0.5), `p.moving`.
- `src/ui.js`: pointer lock khi click (nếu có), ESC mở pause.
- Ma trận phối cảnh phải khớp phép chiếu raycast: `fx=(VW/2)/tan(FOV/2)`, `fy=VH`, mắt cao 0.5 ô.

### B. Palette nhiều màu (`src/fx.js`)
- Thay bảng màu đơn sắc bằng `PALETTES`: 16 màu cho mỗi chương (rừng nhiều sắc lá, đất nâu, nước teal, gỗ nâu ấm...).
- `paletteLUT()` dựng LUT 32×32×32 một lần; `quantize()` tra LUT + dither Bayer để giữ tốc độ và vẻ retro.
- `wallTexture` nhánh cây `'#'`/`'b'` (5 sắc lá, thân nâu), `groundTexture` (cỏ, đất, ván, nước) phải có màu, không xám.

### C. Render model 3D bằng Three.js (`src/models3d.js`)
- Tạo renderer/canvas riêng `VW*2 × VH*2`, `alpha:true`, `outputEncoding=sRGB`; scene + camera phối cảnh đặt ở mắt người chơi, đèn ambient/hemisphere/point + directional "moon" có shadow map 512.
- `GLTFLoader().parse(b64buf(...))` cho Goatman/Vy, thay material theo tên (`model3dMaterial`, bảng `MODEL_PAL`), `frustumCulled=false`.
- Mỗi frame: cập nhật vị trí model theo world (bao gồm đổ bóng), render, đọc pixel, ghép từng cột vào canvas game theo `zbuf` (chỉ vẽ phần gần hơn tường/sàn). Scale Vy khoảng 0.72.
- **Tên material hay bị Blender thêm hậu tố `.001`** khi trùng tên: luôn `name.replace(/\.\d+$/,'')` trước khi tra `MODEL_PAL`. Viewmodel dùng bộ tên riêng `hskin`, `hjacket`, `hmetal`, `hlens`, `hgrip`, `hnail`... để không đụng model Vy.

### D. Tay cầm đèn pin 3D (`tools/make_art.py` + `src/models3d.js`)
- Trong Blender: dựng cẳng tay áo khoác (cổ tay áo + 2 nếp gấp), mu bàn tay + khối khớp, 4 ngón có đốt và móng bọc quanh ống đèn, ngón cái, đèn pin (thân, đầu côn, thấu kính, bezel, tay nắm). Xuất `assets/models/viewmodel.glb`.
- Render kiểm tra bằng camera viewmodel fov 55° dọc, nhìn -Z, đặt tay ở góc dưới-phải khung hình; nếu tay bị to/như quả bóng thì đẩy model ra xa (scale ~1.45 trong Three) chứ không phóng to.
- Trong game: **scene/camera riêng thứ hai** (fov 55, near 0.01), đèn ambient + key + rim; model có bob khi đi, lắc khi đứng; **thấu kính phát sáng** bằng sprite additive và **tắt sáng khi đèn pin tắt/hết pin**.
- Vẽ viewmodel sau thế giới nhưng **trước lớp bóng tối đèn pin**, scale 2× rồi thu nhỏ mượt (không pixel). Nếu Three không chạy thì fallback về hình 2D cũ.

### E. Xoay 360° (`src/ui.js`)
- Kéo chuột trái trên màn hình game để xoay ngang (yaw không giới hạn, chỉ pitch ±0.5). Kéo ngón tay trên màn hình cảm ứng cũng xoay được.
- Không khoá pointer lock khi người chơi đang kéo (theo dõi `dragMoved`, chỉ request lock khi click không kéo). Vẫn giữ pointer lock và phím ←/→ như cũ.

### F. Tài liệu
- `README.md`: cập nhật mục CONTROLS (kéo chuột/cảm ứng để nhìn 360°), giữ nguyên hướng dẫn build `bash build.sh` và ghi chú "code comments còn tiếng Việt".

## Kiểm tra trước khi xong
1. `for f in src/*.js; do node --check "$f"; done` sạch.
2. `bash build.sh` ra `docs/index.html` (~2.6 MB).
3. Mở `docs/index.html`: vào game (START → NEXT ×3 → START CHAPTER → Enter the woods), xác nhận `mode==='play'`.
4. Kiểm tra trong console: `VM3D.ready === true`, `VM3D.lensMat` tồn tại, `VM3D.glow.visible` theo đèn pin.
5. Kiểm tra 360°: kéo chuột 480px → `L.p.ang` thay đổi ~3.1 rad; kéo 3 lần liên tiếp vẫn xoay tiếp (wrap qua ±π).
6. Chụp màn hình trong game để chắc model 3D hiện đúng, không lỗi console (ngoài cảnh báo `pointer lock` vốn có của môi trường preview).

## Ghi chú
- Blender portable (nếu có) chạy bằng: `MSYS2_ARG_CONV_EXCL='*' /d/blender.exe -b --factory-startup -P tools/make_art.py -- "<thư mục xuất>"` rồi copy `<out>/assets/models/*.glb` vào repo và build lại.
- Ưu tiên giữ code cũ chạy được: mọi tính năng 3D phải có fallback 2D/sprite để game vẫn chơi được khi WebGL hoặc Blender không có.
- Đừng commit hộ nếu người dùng chưa yêu cầu.
