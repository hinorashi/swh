/**
 * builder.js — Declarative scene builder
 * Đọc config object và tạo toàn bộ scene Three.js.
 * Không chứa giá trị hardcoded; mọi thứ lấy từ config.
 */

import * as THREE from 'three';

// ── Primitives ──────────────────────────────────────────────────────────────

function makeBox(w, h, d, color, x, y, z, opacity = 1) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite:  opacity >= 1
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow    = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLabel(text, x, y, z) {
  const cv  = document.createElement('canvas');
  cv.width  = 256; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.roundRect(2, 2, 252, 60, 8);
  ctx.fill();
  ctx.fillStyle    = '#fff';
  ctx.font         = 'bold 20px Arial';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const mat    = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(3.2, 0.85, 1);
  return sprite;
}

function makeAxisLabel(text, hexColor, x, y, z) {
  const cv  = document.createElement('canvas');
  cv.width  = 128; cv.height = 52;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = hexColor;
  ctx.font         = 'bold 28px Arial';
  ctx.textAlign    = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 4, 26);
  const mat    = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(2.4, 1.0, 1);
  return sprite;
}

// ── Khoảng đất ──────────────────────────────────────────────────────────────

function buildLand(scene, land) {
  const { longSide, shortSide, depth, color, borderColor } = land;
  // Flip: cạnh ngắn ở mặt tiền (z=0), cạnh dài lùi về phía sau (z=depth)
  const shape = new THREE.Shape();
  shape.moveTo(0,         0);
  shape.lineTo(shortSide, 0);
  shape.lineTo(longSide,  depth);
  shape.lineTo(0,         depth);
  shape.closePath();

  // originAtBack: dịch toàn bộ đất về z âm để (0,0,0) = góc vuông + cạnh dài
  const zShift = land.originAtBack ? -land.depth : 0;

  const geo  = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geo,
    new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, -0.02, zShift);
  mesh.receiveShadow = true;
  scene.add(mesh);

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: borderColor })
  );
  border.rotation.x = Math.PI / 2;
  border.position.set(0, 0.01, zShift);
  scene.add(border);
}

// ── Wall run (tường đoạn với openings) ──────────────────────────────────────
/**
 * Vẽ một dải tường theo một trục, với các lỗ mở (cửa / cửa sổ).
 *
 * axis   : 'x' → tường chạy dọc theo X tại z = wAt   (tường ngang mặt bằng)
 *          'z' → tường chạy dọc theo Z tại x = wAt   (tường dọc mặt bằng)
 * wStart : tọa độ bắt đầu (world, theo trục tường)
 * wEnd   : tọa độ kết thúc (world, theo trục tường)
 * wAt    : tọa độ mặt gần (world, theo trục vuông góc)
 * wallT  : độ dày tường
 * wallH  : chiều cao tường
 * baseY  : Y đáy tường (world)
 * color  : màu tường
 * openings: [{ at, width, sillH, height, type, color, opacity, label }]
 *   - at/width : tọa độ world dọc theo trục tường
 *   - type     : 'door' | 'window' | 'opening' (không vẽ panel)
 */
function buildWallRun(scene, { axis, wStart, wEnd, wAt, wallT, wallH, baseY, color, openings = [] }) {
  const sorted = [...openings].sort((a, b) => a.at - b.at);

  // Vẽ một đoạn tường: chạy từ s, dài len, từ yOff lên h
  function seg(s, len, yOff, h) {
    if (len < 0.003 || h < 0.003) return;
    let cx, cz, bw, bd;
    if (axis === 'x') {
      cx = s + len / 2;  cz = wAt + wallT / 2;
      bw = len;          bd = wallT;
    } else {
      cx = wAt + wallT / 2;  cz = s + len / 2;
      bw = wallT;            bd = len;
    }
    scene.add(makeBox(bw, h, bd, color, cx, baseY + yOff + h / 2, cz));
  }

  let cursor = wStart;

  for (const op of sorted) {
    // Đoạn tường trước lỗ
    seg(cursor, op.at - cursor, 0, wallH);

    const sill = op.sillH ?? 0;
    // Bậu cửa sổ (phần dưới lỗ)
    if (sill > 0.003) seg(op.at, op.width, 0, sill);
    // Lanh tô (phần trên lỗ)
    const headH = wallH - sill - op.height;
    if (headH > 0.003) seg(op.at, op.width, sill + op.height, headH);

    // Panel cửa / kính (trừ kiểu 'opening')
    if (op.type !== 'opening') {
      let pcx, pcz, pw, pd;
      if (axis === 'x') {
        pcx = op.at + op.width / 2;  pcz = wAt + wallT / 2;
        pw  = op.width;              pd  = wallT;
      } else {
        pcx = wAt + wallT / 2;       pcz = op.at + op.width / 2;
        pw  = wallT;                 pd  = op.width;
      }
      const pY = baseY + sill + op.height / 2;
      scene.add(makeBox(pw, op.height, pd,
        op.color ?? 0x88ccff, pcx, pY, pcz, op.opacity ?? 0.55));

      if (op.label) {
        scene.add(makeLabel(op.label, pcx, baseY + wallH + 0.3, pcz));
      }
    }

    cursor = op.at + op.width;
  }

  // Phần tường còn lại sau lỗ cuối
  seg(cursor, wEnd - cursor, 0, wallH);
}

// ── Tường ngoài 4 mặt ────────────────────────────────────────────────────────
/**
 * Vẽ 4 tường ngoài nhà với openings từ config.
 * exteriorOpenings: [{ wall:'front'|'back'|'left'|'right', at, width, sillH, height, ... }]
 * at: house-relative (X cho front/back, Z cho left/right)
 */
function buildExteriorWalls(scene, ox, oz, HW, HD, baseY, wallH, wallT, wallColor, openings = []) {
  const byWall = { front: [], back: [], left: [], right: [] };
  for (const op of openings) {
    if (byWall[op.wall]) byWall[op.wall].push(op);
  }

  // Chuyển at từ house-relative sang world coords
  function toWorld(op, wall) {
    const at = (wall === 'front' || wall === 'back') ? ox + op.at : oz + op.at;
    return { ...op, at, type: op.type ?? (op.sillH > 0 ? 'window' : 'door') };
  }

  // Mặt tiền (z = oz, tường chạy theo X)
  buildWallRun(scene, {
    axis:'x', wStart:ox, wEnd:ox+HW, wAt:oz,
    wallT, wallH, baseY, color:wallColor,
    openings: byWall.front.map(op => toWorld(op, 'front'))
  });
  // Mặt hậu (z = oz+HD, tường chạy theo X)
  buildWallRun(scene, {
    axis:'x', wStart:ox, wEnd:ox+HW, wAt:oz+HD-wallT,
    wallT, wallH, baseY, color:wallColor,
    openings: byWall.back.map(op => toWorld(op, 'back'))
  });
  // Tường trái (x = ox, tường chạy theo Z)
  buildWallRun(scene, {
    axis:'z', wStart:oz, wEnd:oz+HD, wAt:ox,
    wallT, wallH, baseY, color:wallColor,
    openings: byWall.left.map(op => toWorld(op, 'left'))
  });
  // Tường phải (x = ox+HW, tường chạy theo Z)
  buildWallRun(scene, {
    axis:'z', wStart:oz, wEnd:oz+HD, wAt:ox+HW-wallT,
    wallT, wallH, baseY, color:wallColor,
    openings: byWall.right.map(op => toWorld(op, 'right'))
  });
}

// ── Tường ngăn nội thất ──────────────────────────────────────────────────────
function buildPartitions(scene, partitions, ox, oz, baseY, wallH, wallT, wallColor) {
  for (const p of partitions) {
    // Tọa độ world cho at (mặt gần tường) và start/end (dọc theo tường)
    const wAt    = p.axis === 'x' ? oz + p.at    : ox + p.at;
    const wStart = p.axis === 'x' ? ox + p.start : oz + p.start;
    const wEnd   = p.axis === 'x' ? ox + p.end   : oz + p.end;

    // Chuyển opening.at từ house-relative sang world
    const worldOps = (p.openings ?? []).map(op => ({
      ...op,
      at: p.axis === 'x' ? ox + op.at : oz + op.at
    }));

    buildWallRun(scene, {
      axis: p.axis, wStart, wEnd, wAt,
      wallT, wallH, baseY,
      color: p.color ?? wallColor,
      openings: worldOps
    });
  }
}

// ── Phòng (sàn màu + label) ──────────────────────────────────────────────────
function buildRoom(scene, room, ox, oz, baseY, wallH) {
  const rx = ox + room.x, rz = oz + room.z;
  scene.add(makeBox(room.w, 0.05, room.d, room.color,
    rx + room.w / 2, baseY + 0.025, rz + room.d / 2));
  scene.add(makeLabel(room.name,
    rx + room.w / 2, baseY + wallH * 0.45, rz + room.d / 2));
}

// ── Cầu thang (bậc thang, không có tường cạnh - do partitions đảm nhận) ────
function buildStair(scene, room, ox, oz, baseY, wallH, totalRise) {
  const rx = ox + room.x, rz = oz + room.z;
  const { w, d, color, stepColor, stepCount } = room;

  scene.add(makeBox(w, 0.05, d, color,
    rx + w / 2, baseY + 0.025, rz + d / 2));

  const stepD = d / stepCount;
  const rise  = totalRise ?? wallH;
  for (let i = 0; i < stepCount; i++) {
    const h = rise * (i + 1) / stepCount;
    scene.add(makeBox(w - 0.1, h, stepD - 0.02, stepColor,
      rx + w / 2, baseY + h / 2,
      rz + stepD * i + stepD / 2));
  }
  scene.add(makeLabel(room.name,
    rx + w / 2, baseY + wallH * 0.45, rz + d / 2));
}

// ── Cây xanh (config) — local-origin, kéo thả được ──────────────────────────
function buildTreeGroup(g) {
  g.add(makeBox(0.2, 1.5, 0.2, 0x8B4513, 0, 0.75, 0));
  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 1.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x228B22 })
  );
  crown.position.set(0, 2.2, 0);
  crown.castShadow = true;
  g.add(crown);
}

// ── Drag-and-drop: đối tượng đặt thêm vào scene ─────────────────────────────
// Tất cả drop* đều xây tại tọa độ LOCAL (0,y,0).
// Vị trí world = group.position.set(x, 0, z) → kéo thả chỉ cần đổi group.position.

function dropTreeTall(g) {
  g.add(makeBox(0.22, 2.2, 0.22, 0x6b3d1e, 0, 1.1, 0));
  for (const [r, h, cy, col] of [
    [1.3, 2.8, 2.8, 0x1a5c1a],
    [0.9, 2.2, 4.0, 0x2e8b2e],
  ]) {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 8),
      new THREE.MeshLambertMaterial({ color: col })
    );
    m.position.set(0, cy, 0);
    m.castShadow = true;
    g.add(m);
  }
}

function dropTreeShort(g) {
  for (const [r, cy, col] of [
    [0.55, 0.5,  0x3a8a3a],
    [0.38, 1.0,  0x4aaa44],
  ]) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 8, 6),
      new THREE.MeshLambertMaterial({ color: col })
    );
    m.position.set(0, cy, 0);
    m.castShadow = true;
    g.add(m);
  }
}

function dropFishPond(g) {
  const W = 2.4, D = 1.6, rimH = 0.28, rimT = 0.18;
  const rc = 0x999999;
  g.add(makeBox(W,    rimH, rimT, rc,  0,            rimH/2, -D/2 + rimT/2));
  g.add(makeBox(W,    rimH, rimT, rc,  0,            rimH/2,  D/2 - rimT/2));
  g.add(makeBox(rimT, rimH, D,   rc, -W/2 + rimT/2, rimH/2,  0));
  g.add(makeBox(rimT, rimH, D,   rc,  W/2 - rimT/2, rimH/2,  0));
  g.add(makeBox(W, 0.08, D, 0x888888, 0, 0.04, 0));
  g.add(makeBox(W - rimT*2, 0.2, D - rimT*2, 0x1a7acc, 0, rimH - 0.04, 0, 0.75));
}

function dropGate(g) {
  const pCol = 0xd4c4a8, dCol = 0x7a4c22, barCol = 0x5a3010;
  const pH = 2.8, pW = 0.4, half = 1.3;
  g.add(makeBox(pW, pH, pW, pCol, -half - pW/2, pH/2, 0));
  g.add(makeBox(pW, pH, pW, pCol,  half + pW/2, pH/2, 0));
  g.add(makeBox(half*2 + pW*2, 0.22, 0.32, pCol, 0, pH + 0.11, 0));
  g.add(makeBox(half - 0.05, 2.2, 0.07, dCol, -half/2, 1.1, 0));
  g.add(makeBox(half - 0.05, 2.2, 0.07, dCol,  half/2, 1.1, 0));
  for (const y of [0.45, 1.05, 1.75]) {
    g.add(makeBox(half - 0.05, 0.07, 0.12, barCol, -half/2, y, 0));
    g.add(makeBox(half - 0.05, 0.07, 0.12, barCol,  half/2, y, 0));
  }
}

function dropPillar(g) {
  const col = 0xddd4c0;
  g.add(makeBox(0.55, 0.18, 0.55, col, 0, 0.09, 0));
  g.add(makeBox(0.32, 2.6,  0.32, col, 0, 1.47, 0));
  g.add(makeBox(0.55, 0.18, 0.55, col, 0, 2.78, 0));
}

/**
 * Đặt một đối tượng vào scene tại (x, z).
 * group.position = world coords → kéo thả chỉ cần đổi group.position.x/z.
 */
export function placeObject(scene, type, x, z) {
  const g = new THREE.Group();
  g.userData.placedType = type;
  g.position.set(x, 0, z);
  switch (type) {
    case 'tree-tall':  dropTreeTall(g);  break;
    case 'tree-short': dropTreeShort(g); break;
    case 'fish-pond':  dropFishPond(g);  break;
    case 'gate':       dropGate(g);      break;
    case 'pillar':     dropPillar(g);    break;
    default: return null;
  }
  scene.add(g);
  return g;
}

// ── Flip nhà theo trục Z (đảo front/back) ────────────────────────────────────
/**
 * Trả về floors mới với tọa độ Z-relative bị mirror quanh HD/2.
 * Dùng khi building.flipZ = true (cửa chính hướng về cạnh z = depth thay vì z = 0).
 */
function flipHouseZ(floors, HD) {
  return floors.map(floor => ({
    ...floor,

    rooms: floor.rooms.map(r => ({ ...r, z: HD - r.z - r.d })),

    partitions: (floor.partitions ?? []).map(p => {
      if (p.axis === 'x') {
        // Tường chạy theo X tại house-z = at → flip at; start/end là X, opening.at là X → giữ
        return { ...p, at: HD - p.at };
      } else {
        // Tường chạy theo Z tại house-x = at → at giữ; start/end là Z → flip; opening.at là Z → flip
        return {
          ...p,
          start:    HD - p.end,
          end:      HD - p.start,
          openings: (p.openings ?? []).map(op => ({ ...op, at: HD - op.at - op.width }))
        };
      }
    }),

    exteriorOpenings: (floor.exteriorOpenings ?? []).map(op => {
      if (op.wall === 'front') return { ...op, wall: 'back'  };
      if (op.wall === 'back')  return { ...op, wall: 'front' };
      // left / right: at là dọc theo Z → flip
      return { ...op, at: HD - op.at - op.width };
    })
  }));
}

// ── Main entry ───────────────────────────────────────────────────────────────
/**
 * buildScene(scene, config) — build toàn bộ từ config.
 * Trả về { cx, cz, HW, HD } để index.html setup camera.
 */
export function buildScene(scene, config) {
  const { land, building, floors: rawFloors, trees, scene: sc } = config;

  // ── Tính kích thước nhà an toàn ──
  const zFront      = land.margin;
  const xRightFront = land.shortSide + (land.longSide - land.shortSide) / land.depth * zFront;
  const HW = Math.floor((xRightFront - 2 * land.margin) * 10) / 10;
  const HD = land.depth - 2 * land.margin;
  const ox = land.margin;

  // zShift: dịch gốc tọa độ về góc vuông + cạnh dài
  const zShift = land.originAtBack ? -land.depth : 0;
  const oz     = land.margin + zShift;

  // ── Flip nhà nếu cần ──
  const floors = building.flipZ ? flipHouseZ(rawFloors, HD) : rawFloors;

  // ── Y đáy sàn từng tầng ──
  const floorBaseYs = [];
  let acc = 0;
  for (const fl of floors) {
    floorBaseYs.push(acc);
    acc += building.floorThickness + fl.wallHeight + 0.2;
  }

  // ── Đất ──
  buildLand(scene, land);

  // ── Sân / đường vào (phía cửa chính) ──
  const driveZ = building.flipZ
    ? oz + HD + land.margin / 2   // phía cạnh dài
    : oz - land.margin / 2;       // phía cạnh ngắn
  scene.add(makeBox(2.0, 0.05, land.margin, 0xaaaaaa, ox + HW / 2, 0.025, driveZ));

  // ── Ánh sáng ──
  scene.add(new THREE.AmbientLight(sc.ambient.color, sc.ambient.intensity));
  const sun = new THREE.DirectionalLight(sc.sun.color, sc.sun.intensity);
  sun.position.set(sc.sun.position.x, sc.sun.position.y, sc.sun.position.z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left:-25, right:25, top:25, bottom:-25, near:1, far:80 });
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(
    sc.hemisphere.sky, sc.hemisphere.ground, sc.hemisphere.intensity));

  // ── Tầng ──
  floors.forEach((floor, fi) => {
    const fbY   = floorBaseYs[fi];
    const baseY = fbY + building.floorThickness;
    const wallH = floor.wallHeight;
    const wallT = building.wallThickness;
    const isTop = fi === floors.length - 1;

    const nextBaseY = fi + 1 < floors.length
      ? floorBaseYs[fi + 1] + building.floorThickness
      : null;

    // Sàn tầng
    scene.add(makeBox(HW, building.floorThickness, HD, building.floorColor,
      ox + HW / 2, fbY + building.floorThickness / 2, oz + HD / 2));

    // Phòng (chỉ sàn màu + label)
    floor.rooms.forEach(room => {
      if (room.type === 'stair') {
        const rise = nextBaseY ? nextBaseY - baseY : wallH;
        buildStair(scene, room, ox, oz, baseY, wallH, rise);
      } else {
        buildRoom(scene, room, ox, oz, baseY, wallH);
      }
    });

    // Tường ngoài 4 mặt (với cửa & cửa sổ ngoại thất)
    buildExteriorWalls(scene, ox, oz, HW, HD, baseY, wallH, wallT,
      building.wallColor, floor.exteriorOpenings ?? []);

    // Tường ngăn nội thất
    buildPartitions(scene, floor.partitions ?? [], ox, oz, baseY, wallH, wallT,
      building.wallColor);

    // Label tầng trống
    if (floor.rooms.length === 0 && floor.label) {
      scene.add(makeLabel(floor.label,
        ox + HW / 2, baseY + wallH * 0.5, oz + HD / 2));
    }

    // Trần / mái
    const roofColor = isTop ? 0x887766 : 0xaaaaaa;
    scene.add(makeBox(HW + 0.4, 0.2, HD + 0.4, roofColor,
      ox + HW / 2, baseY + wallH + 0.1, oz + HD / 2, floor.ceilingOpacity));
  });

  // ── Cây (config) — hỗ trợ tree-tall (mặc định) + tree-short ──────────────
  const configGroups = [];
  trees.forEach((t, i) => {
    const treeType = t.type ?? 'tree-tall';
    const g = placeObject(scene, treeType, t.x, t.z + zShift);
    if (g) {
      g.userData.configId = `config-tree-${i}`;
      configGroups.push({ id: `config-tree-${i}`, group: g, type: treeType });
    }
  });

  // ── Bể cá, cổng, cột — mỗi loại từ mảng riêng trong config ───────────────
  const ITEM_KEYS = { fishPonds: 'fish-pond', gates: 'gate', pillars: 'pillar' };
  Object.entries(ITEM_KEYS).forEach(([key, type]) => {
    (config[key] ?? []).forEach((item, i) => {
      const g = placeObject(scene, type, item.x, item.z + zShift);
      if (g) {
        const id = `config-${key}-${i}`;
        g.userData.configId = id;
        configGroups.push({ id, group: g, type });
      }
    });
  });

  // ── Lưới + Axes tại gốc tọa độ (0,0,0) = góc vuông cạnh dài ──
  const grid = new THREE.GridHelper(
    sc.gridSize, sc.gridDivisions, sc.gridColorCenter, sc.gridColorGrid);
  grid.position.set(land.longSide / 2, -0.01, land.depth / 2 + zShift);
  scene.add(grid);

  const axLen = 4;
  const axes  = new THREE.AxesHelper(axLen);
  axes.position.set(0, 0, 0);
  scene.add(axes);
  scene.add(makeAxisLabel('X →',  '#ff5555',  axLen + 0.4, 0.5, 0));
  scene.add(makeAxisLabel('Y ↑',  '#55ff55',  0.4, axLen + 0.6, 0));
  scene.add(makeAxisLabel('Z ↙',  '#5599ff',  0.4, 0.5, -(axLen + 0.4)));

  return { cx: ox + HW / 2, cz: oz + HD / 2, HW, HD, oz, zShift, configGroups };
}
