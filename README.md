# Demo Thiết Kế Nhà 3D — Three.js

Ứng dụng thiết kế nhà ở dạng **declarative**: toàn bộ thông số kích thước, màu sắc và bố cục phòng được khai báo trong một file cấu hình duy nhất, không cần động vào code engine.

---

## Cấu trúc project

```
swh/
├── index.html      # Giao diện + khởi tạo Three.js
├── config.js       # ⭐ File cấu hình — chỉnh sửa tại đây
├── builder.js      # Engine render (đọc config, build scene)
└── .github/
    └── instructions/
        └── xung-ho.instructions.md
```

---

## Khởi chạy

> Bắt buộc chạy qua HTTP server (không mở file trực tiếp) do trình duyệt chặn ES module imports với giao thức `file://`.

### Cách 1 — Python (khuyên dùng, không cần cài thêm)

```bash
cd d:/project/swh
python -m http.server 5500
```

Mở trình duyệt tại: **http://localhost:5500**

### Cách 2 — Node.js (`npx`)

```bash
cd d:/project/swh
npx serve .
```

### Cách 3 — VS Code Extension

Cài **Live Server** (Ritwick Dey), nhấn **Go Live** ở góc dưới phải VS Code.

---

## Hướng dẫn cấu hình (`config.js`)

### 1. Khoảng đất

```js
land: {
  longSide:  13.2,   // cạnh dài mặt tiền (m)
  shortSide: 10.8,   // cạnh ngắn mặt sau (m)
  depth:     16.7,   // chiều sâu lô đất (m)
  margin:     1.0,   // khoảng cách móng nhà đến rìa đất (m)
  color:     0x2d5a27,
  borderColor: 0xffff00
}
```

> Chiều rộng nhà (`HW`) và chiều sâu nhà (`HD`) được tự tính:  
> `HW = longSide − 2 × margin`  
> `HD = depth − 2 × margin`

---

### 2. Thêm / sửa / xóa phòng

Mỗi phòng là một object trong `floors[<index>].rooms`:

```js
{
  id:    'living',        // định danh duy nhất
  name:  'Phòng khách',  // nhãn hiển thị trên 3D
  type:  'room',         // 'room' | 'stair'
  color: 0xe8d5b0,       // màu sàn (hex)
  x: 0,    z: 0,         // tọa độ góc trái-trước (relative to house origin)
  w: 11.2, d: 5.0        // chiều rộng × chiều sâu (m)
}
```

**Kiểu đặc biệt — cầu thang** (`type: 'stair'`):

```js
{
  id:        'stair',
  name:      'Cầu thang',
  type:      'stair',
  color:     0xcd853f,   // màu bệ
  stepColor: 0xb8733c,   // màu bậc
  stepCount: 12,         // số bậc
  x: 6.5, z: 5.0,
  w: 2.82, d: 4.5
}
```

---

### 3. Thêm cửa

```js
doors: [
  {
    id:      'front_door',
    label:   '🚪 Cửa chính',
    x:       4.6,    // cạnh trái cửa (relative to house origin)
    z:       0,      // z = 0 → mặt tiền; z = HD → mặt hậu
    width:   2.0,    // (m)
    height:  2.4,    // (m)
    color:   0xcc4444,
    opacity: 0.8
  }
]
```

---

### 4. Thêm tầng

Mỗi tầng là một object trong mảng `floors`. Tầng được xếp chồng tự động theo thứ tự:

```js
floors: [
  {
    index:          1,
    wallHeight:     3.0,      // chiều cao tường (m)
    ceilingOpacity: 0.45,     // độ trong suốt của trần (0 = ẩn, 1 = đục)
    rooms:  [ /* danh sách phòng */ ],
    doors:  [ /* danh sách cửa */ ]
  },
  {
    index:          2,
    wallHeight:     2.8,
    ceilingOpacity: 0.65,
    rooms:  [],
    doors:  [],
    label:  'Tầng 2 (chờ thiết kế)'  // hiển thị khi rooms rỗng
  }
]
```

---

### 5. Cây xanh

```js
trees: [
  { x: 0.4, z: 3 },   // tọa độ tuyệt đối trong hệ đất
  { x: 12.5, z: 10 }
]
```

---

### 6. Ánh sáng & cảnh

```js
scene: {
  background: 0x1a1a2e,   // màu nền
  fogNear: 40,
  fogFar:  80,
  sun: {
    position:  { x: 15, y: 25, z: 15 },
    color:     0xfff5e0,
    intensity: 1.2
  }
}
```

---

## Điều khiển camera (trong trình duyệt)

| Thao tác | Hành động |
|---|---|
| Chuột trái kéo | Xoay cảnh |
| Chuột phải kéo | Di chuyển ngang (Pan) |
| Scroll | Zoom in / out |
| Nút **Mặt bằng** | Nhìn từ trên xuống |
| Nút **Mặt đứng** | Nhìn mặt tiền |
| Nút **Phối cảnh** | Nhìn 3D tổng thể |

---

## Chế độ chỉnh sửa (Edit Mode)

Nhấn nút **✏️ Chỉnh sửa** để vào edit mode. Các tính năng:

| Thao tác | Hành động |
|---|---|
| Kéo object (cây, bể cá…) | Di chuyển trên mặt đất |
| Chuột phải vào object | Xóa object |
| Kéo thả từ palette | Thêm cây / bể cá / cổng / cột trụ mới |
| Kéo neo 🟠 (cam) | Di chuyển cửa đi / cửa sổ dọc theo tường |
| Kéo neo 🔵 (xanh) | Dịch chuyển vách ngăn |
| Scroll | Zoom trong khi kéo |

> Neo cửa/cửa sổ không thể kéo ra ngoài bức tường mà nó thuộc về.

Các thay đổi vị trí được lưu vào **localStorage** và khôi phục tự động khi mở lại.

---

## Tooltip kích thước

Khi di chuột qua bất kỳ mesh nào (tường, cửa, cửa sổ, sàn phòng…), một **popup** hiện lên hiển thị kích thước theo đơn vị mét:

- **Tường**: Dài × Cao
- **Cửa đi / cửa sổ**: Rộng × Cao (+ Bậu nếu có)
- **Phòng / sàn**: Rộng × Sâu

Tooltip hoạt động cả trong view mode lẫn edit mode.

---

## Xuất cấu hình

Nhấn **💾 Xuất config.js** để tải về file `config.js` phản ánh đúng trạng thái hiện tại (vị trí cây, cửa, vách đã chỉnh sửa). File này có thể thay thế trực tiếp `config.js` trong project.

---

## Khai báo cửa / cửa sổ (chi tiết)

Trong `floors[i].exteriorOpenings`:

```js
{
  wall:    'front',   // 'front' | 'back' | 'left' | 'right'
  type:    'door',    // 'door' | 'window' | 'opening'
  at:      4.6,       // vị trí cạnh trái (m, relative to house origin theo trục tường)
  width:   2.0,       // chiều rộng (m)
  height:  2.4,       // chiều cao (m)
  sillH:   0,         // chiều cao bậu cửa sổ (m), 0 với cửa đi
  color:   0xcc4444,
  opacity: 0.8,
  label:   '🚪 Cửa chính'  // (tuỳ chọn) nhãn nổi phía trên
}
```

Trong `floors[i].partitions` (vách ngăn nội thất):

```js
{
  axis:  'x',      // 'x' → vách chạy ngang | 'z' → vách chạy dọc
  at:    5.2,      // vị trí vách (m) vuông góc với axis
  start: 0,        // điểm đầu (m) dọc theo axis
  end:   8.9,      // điểm cuối (m) dọc theo axis
  openings: [      // cửa ngách trong vách
    { type:'door', at:3.0, width:0.9, height:2.1, sillH:0 }
  ]
}
```
