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
  //   Z=0  ←──────── longSide = 13.2m ────────→
  //         A(0,0) ──────────────────── B(13.2, 0)
  //         │                               ╲
  //         │   Nhà (HW=8.9m an toàn)        ╲  depth = 16.7m
  //         │                                 ╲
  //         D(0,16.7) ─────────── C(10.8, 16.7)
  //   Z=16.7 ←── shortSide = 10.8m ──→
  //
  // Builder tự tính HW an toàn:
  //   tại z = depth−margin = 15.7m, cạnh phải đất = 10.945m
  //   HW = 10.945 − 2×margin = 8.945 → làm tròn xuống = 8.9m
  land: {
    longSide:    13.2,   // cạnh dài  (mặt tiền, z = 0)
    shortSide:   10.8,   // cạnh ngắn (mặt sau,  z = depth)
    depth:       16.7,   // chiều sâu lô đất (= chiều cao hình thang)
    margin:       1.0,   // khoảng cách từ móng nhà đến rìa đất
    originAtBack: true,  // true → (0,0,0) = góc vuông + cạnh dài; nhà trải về Z âm
    color:       0x2d5a27,
    borderColor: 0xffff00
  },

  // ── Thông số vật liệu chung ────────────────────────────────────────────────
  building: {
    wallThickness:  0.2,
    floorThickness: 0.15,
    wallColor:      0xddd8c8,
    floorColor:     0x888888,
    flipZ:          true    // true → cửa chính hướng về cạnh dài (z = depth)
  },

  // ── Các tầng ───────────────────────────────────────────────────────────────
  // Tọa độ phòng/tường: relative to house origin (góc trái-trước)
  //   HW ≈ 8.9m (tự tính — nhà nằm gọn trong hình thang ở mọi vị trí z)
  //   HD = 14.7m
  //
  // Sơ đồ mặt bằng tầng 1 (nhìn từ trên):
  //
  //   x→  0          5.3    7.5  8.9
  //   z↓  ┌──────────────────────┐
  //   0   │   Phòng khách        │
  //  4.5  ├──────────┬────┬──────┤
  //       │ Bếp+Ăn  │Cầu │ WC  │
  //       │          │thang│chung│
  //  9.0  ├──────────┴────┴──────┤
  //       │  Ngủ master   │ WC  │
  //       │               │mstr │
  // 14.7  └───────────────┴──────┘
  //                     6.0
  floors: [
    {
      index:          1,
      wallHeight:     3.0,
      ceilingOpacity: 0.45,

      // ── Phòng: chỉ khai báo sàn + nhãn ────────────────────────────────────
      // Tường do partitions + exteriorOpenings đảm nhận (không vẽ trùng)
      rooms: [
        { id:'living',     name:'Phòng khách',     type:'room',  color:0xe8d5b0,
          x:0,   z:0,    w:8.9, d:4.5 },
        { id:'kitchen',    name:'Bếp + Ăn',         type:'room',  color:0xf4a460,
          x:0,   z:4.5,  w:5.3, d:4.5 },
        { id:'stair',      name:'Cầu thang',         type:'stair', color:0xcd853f, stepColor:0xb8733c, stepCount:12,
          x:5.3, z:4.5,  w:2.2, d:4.5 },
        { id:'wc_common',  name:'WC chung',           type:'room',  color:0x87ceeb,
          x:7.5, z:4.5,  w:1.4, d:4.5 },
        { id:'master_bed', name:'Ngủ master',         type:'room',  color:0x6495ed,
          x:0,   z:9.0,  w:6.0, d:5.7 },
        { id:'wc_master',  name:'WC master',          type:'room',  color:0x87ceeb,
          x:6.0, z:9.0,  w:2.9, d:5.7 },
      ],

      // ── Tường ngăn nội thất ─────────────────────────────────────────────
      // axis:'x' → tường chạy theo X tại z=at (giống tường ngang mặt bằng)
      // axis:'z' → tường chạy theo Z tại x=at (giống tường dọc mặt bằng)
      // start/end/openings.at: tọa độ nhà (house-relative)
      // type opening: 'door' | 'window' | 'opening' (không vẽ panel)
      partitions: [
        {
          // Tường ngang z=4.5: ngăn phòng khách / bếp-cầu thang-WC
          id:'p_z4.5', axis:'x', at:4.5, start:0, end:8.9,
          openings: [
            { type:'door', at:1.5, width:0.9, sillH:0, height:2.1,
              color:0xb8733c, opacity:0.85, label:'Cửa bếp' },
            { type:'door', at:5.6, width:0.9, sillH:0, height:2.1,
              color:0xb8733c, opacity:0.85, label:'Cửa cầu thang' },
          ]
        },
        {
          // Tường dọc x=5.3: ngăn bếp / cầu thang (không có cửa)
          id:'p_x5.3', axis:'z', at:5.3, start:4.5, end:9.0,
          openings: []
        },
        {
          // Tường dọc x=7.5: ngăn cầu thang / WC chung
          id:'p_x7.5', axis:'z', at:7.5, start:4.5, end:9.0,
          openings: [
            { type:'door', at:5.3, width:0.8, sillH:0, height:2.1,
              color:0xb8733c, opacity:0.85, label:'WC chung' },
          ]
        },
        {
          // Tường ngang z=9.0: ngăn bếp-cầu thang / ngủ master-WC master
          id:'p_z9.0', axis:'x', at:9.0, start:0, end:8.9,
          openings: [
            { type:'door',    at:1.5, width:0.9, sillH:0, height:2.1,
              color:0xb8733c, opacity:0.85, label:'Phòng ngủ' },
            { type:'opening', at:5.3, width:2.2, sillH:0, height:3.0 }, // thông cầu thang
          ]
        },
        {
          // Tường dọc x=6.0: ngăn phòng ngủ / WC master (en-suite)
          id:'p_x6.0', axis:'z', at:6.0, start:9.0, end:14.7,
          openings: [
            { type:'door', at:10.5, width:0.8, sillH:0, height:2.1,
              color:0xb8733c, opacity:0.85, label:'WC master' },
          ]
        },
      ],

      // ── Cửa + cửa sổ ngoại thất ─────────────────────────────────────────
      // wall: 'front'|'back'|'left'|'right'
      // at: vị trí dọc theo tường (house-relative)
      //   → X cho front/back  |  Z cho left/right
      exteriorOpenings: [
        // ─ Cửa đi ─
        { wall:'front', at:4.0, width:0.9, sillH:0,   height:2.2,
          color:0xcc4444, opacity:0.80, label:'🚪 Cửa chính' },
        { wall:'left',  at:7.0, width:0.9, sillH:0,   height:2.2,
          color:0xcc4444, opacity:0.80, label:'🚪 Cửa phụ (bếp)' },
        // ─ Cửa sổ mặt tiền (phòng khách) ─
        { wall:'front', at:1.5, width:1.4, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },
        { wall:'front', at:6.0, width:1.4, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },
        // ─ Cửa sổ tường trái ─
        { wall:'left',  at:2.0, width:1.4, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },  // phòng khách
        { wall:'left',  at:5.5, width:1.2, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },  // bếp
        { wall:'left',  at:10.5,width:1.2, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },  // ngủ master
        // ─ Cửa sổ mặt hậu ─
        { wall:'back',  at:1.5, width:1.5, sillH:0.9, height:1.1,
          color:0x88ccff, opacity:0.50 },  // ngủ master
        { wall:'back',  at:6.5, width:1.2, sillH:1.5, height:0.7,
          color:0x88ccff, opacity:0.50 },  // WC master
        // ─ Cửa sổ tường phải ─
        { wall:'right', at:6.0, width:0.8, sillH:1.5, height:0.7,
          color:0x88ccff, opacity:0.50 },  // WC chung
      ]
    },
    {
      index:          2,
      wallHeight:     2.8,
      ceilingOpacity: 0.65,
      rooms:            [],
      partitions:       [],
      exteriorOpenings: [
        { wall:'front', at:1.5, width:1.4, sillH:0.9, height:1.1, color:0x88ccff, opacity:0.50 },
        { wall:'front', at:6.0, width:1.4, sillH:0.9, height:1.1, color:0x88ccff, opacity:0.50 },
        { wall:'left',  at:2.0, width:1.4, sillH:0.9, height:1.1, color:0x88ccff, opacity:0.50 },
        { wall:'back',  at:2.0, width:1.5, sillH:0.9, height:1.1, color:0x88ccff, opacity:0.50 },
      ],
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

  // ── Items bổ sung (tọa độ hệ đất trước origin-shift) ─────────────────────
  // tree-short có thể đưa vào trees với trường type: 'tree-short'
  fishPonds: [],
  gates:     [],
  pillars:   [],

  // ── Camera ────────────────────────────────────────────────────────────────
  camera: {
    fov:  50,
    near: 0.1,
    far:  200
  }
};
