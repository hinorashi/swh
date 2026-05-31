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
  mesh.castShadow   = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLabel(text, x, y, z) {
  const cv  = document.createElement('canvas');
  cv.width  = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.roundRect(2, 2, 252, 60, 8);
  ctx.fill();
  ctx.fillStyle    = '#fff';
  ctx.font         = 'bold 22px Arial';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const mat    = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(3.5, 0.9, 1);
  return sprite;
}

// ── Section builders ────────────────────────────────────────────────────────

/** Vẽ khoảng đất hình thang + viền */
function buildLand(scene, land) {
  const { longSide, shortSide, depth, color, borderColor } = land;
  const shape = new THREE.Shape();
  shape.moveTo(0,         0);
  shape.lineTo(longSide,  0);
  shape.lineTo(shortSide, depth);
  shape.lineTo(0,         depth);
  shape.closePath();

  const geo  = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  mesh.rotation.x    = -Math.PI / 2;
  mesh.position.y    = -0.02;
  mesh.receiveShadow = true;
  scene.add(mesh);

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: borderColor })
  );
  border.rotation.x = -Math.PI / 2;
  border.position.y = 0.01;
  scene.add(border);
}

/**
 * Vẽ 4 tường bao quanh hình chữ nhật (ox, oz) × (w × d).
 * baseY: tọa độ Y đáy tường.
 */
function buildWallBox(scene, ox, oz, w, d, baseY, wallH, wallT, wallColor) {
  const cy = baseY + wallH / 2;
  scene.add(makeBox(w,     wallH, wallT, wallColor, ox + w / 2,        cy, oz + wallT / 2));
  scene.add(makeBox(w,     wallH, wallT, wallColor, ox + w / 2,        cy, oz + d - wallT / 2));
  scene.add(makeBox(wallT, wallH, d,    wallColor, ox + wallT / 2,     cy, oz + d / 2));
  scene.add(makeBox(wallT, wallH, d,    wallColor, ox + w - wallT / 2, cy, oz + d / 2));
}

/** Vẽ một phòng: sàn màu + 4 tường + label */
function buildRoom(scene, room, ox, oz, baseY, wallH, wallT, wallColor) {
  const rx = ox + room.x;
  const rz = oz + room.z;
  scene.add(makeBox(room.w, 0.05, room.d, room.color,
    rx + room.w / 2, baseY + 0.025, rz + room.d / 2));
  buildWallBox(scene, rx, rz, room.w, room.d, baseY, wallH, wallT, wallColor);
  scene.add(makeLabel(room.name, rx + room.w / 2, baseY + wallH + 0.5, rz + room.d / 2));
}

/**
 * Vẽ cầu thang: bệ sàn + các bậc leo từ baseY lên nextFloorBaseY + 2 tường cạnh.
 * nextFloorBaseY: đáy sàn tầng tiếp theo (để bậc cuối chạm đúng tầng 2).
 */
function buildStair(scene, room, ox, oz, baseY, wallH, wallT, wallColor, nextFloorBaseY) {
  const rx = ox + room.x;
  const rz = oz + room.z;
  const { w, d, color, stepColor, stepCount } = room;

  // Bệ sàn
  scene.add(makeBox(w, 0.08, d, color, rx + w / 2, baseY + 0.04, rz + d / 2));

  // Bậc thang — leo từ baseY đến tầng tiếp theo
  const totalRise = (nextFloorBaseY ?? baseY + wallH) - baseY;
  const stepD     = d / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const h = totalRise * (i + 1) / stepCount;
    scene.add(makeBox(
      w - 0.1, h, stepD - 0.02, stepColor,
      rx + w / 2,
      baseY + h / 2,
      rz + stepD * i + stepD / 2
    ));
  }

  // Tường hai bên lan can
  scene.add(makeBox(wallT, wallH, d, wallColor, rx + wallT / 2,     baseY + wallH / 2, rz + d / 2));
  scene.add(makeBox(wallT, wallH, d, wallColor, rx + w - wallT / 2, baseY + wallH / 2, rz + d / 2));

  scene.add(makeLabel(room.name, rx + w / 2, baseY + wallH + 0.5, rz + d / 2));
}

/** Vẽ cửa (hình hộp bán trong suốt) + label nổi */
function buildDoor(scene, door, ox, oz, floorY) {
  const wx = ox + door.x + door.width / 2;
  const wz = oz + door.z;
  scene.add(makeBox(door.width, door.height, 0.1, door.color,
    wx, floorY + door.height / 2, wz + 0.05, door.opacity));
  if (door.label) {
    scene.add(makeLabel(door.label, wx, floorY + door.height + 0.4, wz - 0.5));
  }
}

/** Vẽ cây (thân + tán nón) */
function buildTree(scene, x, z) {
  scene.add(makeBox(0.2, 1.5, 0.2, 0x8B4513, x, 0.75, z));
  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 1.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x228B22 })
  );
  crown.position.set(x, 2.2, z);
  crown.castShadow = true;
  scene.add(crown);
}

// ── Main entry ──────────────────────────────────────────────────────────────

/**
 * buildScene(scene, config) — build toàn bộ từ config.
 * Trả về { cx, cz, HW, HD } để index.html setup camera.
 */
export function buildScene(scene, config) {
  const { land, building, floors, trees, scene: sc } = config;

  // Kích thước nhà (tính từ lô đất và margin)
  const HW = land.longSide - 2 * land.margin;
  const HD = land.depth    - 2 * land.margin;
  const ox = land.margin;   // house origin X
  const oz = land.margin;   // house origin Z

  // Pre-compute baseY đáy sàn từng tầng
  // floorBaseYs[i] = Y đáy sàn (chưa cộng floorThickness) tầng thứ i
  const floorBaseYs = [];
  let acc = 0;
  for (const fl of floors) {
    floorBaseYs.push(acc);
    acc += building.floorThickness + fl.wallHeight + 0.2; // +0.2: khe trần
  }

  // ── Đất ──
  buildLand(scene, land);

  // ── Đường / sân trước ──
  scene.add(makeBox(2.5, 0.05, land.margin, 0xaaaaaa,
    ox + HW / 2, 0.025, land.margin / 2));

  // ── Ánh sáng ──
  const ambient = new THREE.AmbientLight(sc.ambient.color, sc.ambient.intensity);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(sc.sun.color, sc.sun.intensity);
  sun.position.set(sc.sun.position.x, sc.sun.position.y, sc.sun.position.z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left   = -25; sun.shadow.camera.right = 25;
  sun.shadow.camera.top    =  25; sun.shadow.camera.bottom = -25;
  sun.shadow.camera.near   =   1; sun.shadow.camera.far   =  80;
  scene.add(sun);

  scene.add(new THREE.HemisphereLight(sc.hemisphere.sky, sc.hemisphere.ground, sc.hemisphere.intensity));

  // ── Tầng ──
  floors.forEach((floor, fi) => {
    const fbY   = floorBaseYs[fi];
    const baseY = fbY + building.floorThickness;
    const wallH = floor.wallHeight;
    const wallT = building.wallThickness;
    const isTop = fi === floors.length - 1;

    // baseY đáy sàn tầng kế (để cầu thang leo đúng)
    const nextBaseY = fi + 1 < floors.length
      ? floorBaseYs[fi + 1] + building.floorThickness
      : null;

    // Sàn tầng
    scene.add(makeBox(HW, building.floorThickness, HD, building.floorColor,
      ox + HW / 2, fbY + building.floorThickness / 2, oz + HD / 2));

    // Phòng
    floor.rooms.forEach(room => {
      if (room.type === 'stair') {
        buildStair(scene, room, ox, oz, baseY, wallH, wallT, building.wallColor, nextBaseY);
      } else {
        buildRoom(scene, room, ox, oz, baseY, wallH, wallT, building.wallColor);
      }
    });

    // Cửa
    (floor.doors ?? []).forEach(door => buildDoor(scene, door, ox, oz, baseY));

    // Tường ngoài toàn tầng
    const outerWallColor = floor.rooms.length > 0 ? building.wallColor : 0xc8c4b4;
    buildWallBox(scene, ox, oz, HW, HD, baseY, wallH, wallT, outerWallColor);

    // Label tầng trống
    if (floor.rooms.length === 0 && floor.label) {
      scene.add(makeLabel(floor.label, ox + HW / 2, baseY + wallH + 0.5, oz + HD / 2));
    }

    // Trần / mái
    const roofColor = isTop ? 0x887766 : 0xaaaaaa;
    scene.add(makeBox(HW + 0.4, 0.2, HD + 0.4, roofColor,
      ox + HW / 2, baseY + wallH + 0.1, oz + HD / 2, floor.ceilingOpacity));
  });

  // ── Cây ──
  trees.forEach(t => buildTree(scene, t.x, t.z));

  // ── Lưới + Axes ──
  const grid = new THREE.GridHelper(sc.gridSize, sc.gridDivisions, sc.gridColorCenter, sc.gridColorGrid);
  grid.position.set(land.longSide / 2, -0.01, land.depth / 2);
  scene.add(grid);

  const axes = new THREE.AxesHelper(3);
  axes.position.set(-1, 0, -1);
  scene.add(axes);

  return { cx: ox + HW / 2, cz: oz + HD / 2, HW, HD };
}
