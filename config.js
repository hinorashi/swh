/**
 * config.js — Cấu hình thiết kế nhà ở
 * Chỉnh sửa file này để thay đổi kích thước, màu sắc và bố cục.
 * Đơn vị: mét (m) | Màu: hex number (0xRRGGBB)
 */

export const config = {

  // ── Môi trường / Cảnh ──────────────────────────────────────────────────────
  scene: {
    background:      0x1a1a2e,
    fogNear:         40,
    fogFar:          80,
    gridSize:        40,
    gridDivisions:   40,
    gridColorCenter: 0x444444,
    gridColorGrid:   0x333333,
    sun: {
      position:  { x: 15, y: 25, z: 15 },
      color:     0xfff5e0,
      intensity: 1.2
    },
    ambient: {
      color:     0xffffff,
      intensity: 0.5
    },
    hemisphere: {
      sky:       0x87ceeb,
      ground:    0x3a7a3a,
      intensity: 0.4
    }
  },

  // ── Khoảng đất (hình thang vuông) ─────────────────────────────────────────
  // Góc vuông ở đáy-trái; cửa nhà hướng ra cạnh dọc (trục Z).
  //
  //   Z=0  ←─────── longSide = 13.2m ───────→
  //         A(0,0) ─────────────── B(13.2, 0)
  //         │                           ╲
  //         │                            ╲  depth = 16.7m
  //         │                             ╲
  //         D(0,16.7) ──────── C(10.8, 16.7)
  //   Z=16.7 ←── shortSide = 10.8m ──→
  //
  land: {
    longSide:    13.2,   // cạnh dài  (mặt tiền, z = 0)
    shortSide:   10.8,   // cạnh ngắn (mặt sau,  z = depth)
    depth:       16.7,   // chiều sâu lô đất (= chiều cao hình thang)
    margin:       1.0,   // khoảng cách từ móng nhà đến rìa đất
    color:       0x2d5a27,
    borderColor: 0xffff00
  },

  // ── Thông số vật liệu chung ────────────────────────────────────────────────
  building: {
    wallThickness:  0.2,
    floorThickness: 0.15,
    wallColor:      0xddd8c8,
    floorColor:     0x888888
  },

  // ── Các tầng ───────────────────────────────────────────────────────────────
  // Tọa độ phòng (x, z): relative to house origin
  //   house origin = góc trái-trước của nhà = (land.margin, land.margin)
  //   HW = land.longSide - 2 × margin = 13.2 - 2 = 11.2m  (tự tính bởi builder)
  //   HD = land.depth    - 2 × margin = 16.7 - 2 = 14.7m  (tự tính bởi builder)
  floors: [
    {
      index:           1,
      wallHeight:      3.0,
      ceilingOpacity:  0.45,
      rooms: [
        {
          id:    'living',
          name:  'Phòng khách',
          type:  'room',
          color: 0xe8d5b0,
          x: 0,    z: 0,
          w: 11.2, d: 5.0     // w = HW (full chiều rộng nhà)
        },
        {
          id:    'kitchen',
          name:  'Bếp + Ăn',
          type:  'room',
          color: 0xf4a460,
          x: 0,   z: 5.0,
          w: 6.5, d: 4.5
        },
        {
          id:        'stair',
          name:      'Cầu thang',
          type:      'stair',
          color:     0xcd853f,
          stepColor: 0xb8733c,
          stepCount: 12,
          x: 6.5,  z: 5.0,
          w: 2.82, d: 4.5
        },
        {
          id:    'wc_common',
          name:  'WC chung',
          type:  'room',
          color: 0x87ceeb,
          x: 9.32, z: 5.0,
          w: 1.88, d: 4.5
        },
        {
          id:    'master_bed',
          name:  'Phòng ngủ master',
          type:  'room',
          color: 0x6495ed,
          x: 0,   z: 9.5,
          w: 7.8, d: 5.2
        },
        {
          id:    'wc_master',
          name:  'WC master',
          type:  'room',
          color: 0x87ceeb,
          x: 7.8, z: 9.5,
          w: 3.4, d: 5.2
        }
      ],
      doors: [
        {
          id:      'front_door',
          label:   '🚪 Cửa chính',
          // x = cạnh trái cửa (relative to house origin)
          // = HW/2 - doorWidth/2 = 11.2/2 - 2.0/2 = 4.6
          x:       4.6,
          z:       0,          // mặt tiền (z = 0)
          width:   2.0,
          height:  2.4,
          color:   0xcc4444,
          opacity: 0.8
        }
      ]
    },
    {
      index:          2,
      wallHeight:     2.8,
      ceilingOpacity: 0.65,
      rooms: [],               // chờ bố trí
      doors: [],
      label: 'Tầng 2 (chờ thiết kế)'
    }
  ],

  // ── Cây xanh (tọa độ tuyệt đối trong hệ đất) ─────────────────────────────
  trees: [
    { x:  0.4, z:  3 },
    { x:  0.4, z:  8 },
    { x:  0.4, z: 13 },
    { x: 12.5, z:  3 },
    { x: 12.5, z: 10 }
  ],

  // ── Camera ────────────────────────────────────────────────────────────────
  camera: {
    fov:  50,
    near: 0.1,
    far:  200
  }
};
