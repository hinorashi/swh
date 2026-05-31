/**
 * config.override.js
 * Ghi đè các giá trị trong config.js mà không cần sửa trực tiếp file gốc.
 *
 * Cách dùng:
 *   - Chỉnh sửa object `overrides` bên dưới.
 *   - Chỉ cần khai báo đúng phần muốn override — phần còn lại giữ nguyên.
 *   - index.html import `config` từ file này thay vì từ config.js.
 */

import { config as _base } from './config.js';

// ── Deep merge ────────────────────────────────────────────────────────────────
// Gộp đệ quy: plain object thì merge, array thì thay thế hoàn toàn.
function deepMerge(target, source) {
  const out = Object.assign({}, target);
  for (const key of Object.keys(source)) {
    const sv = source[key];
    const tv = target[key];
    if (sv && typeof sv === 'object' && !Array.isArray(sv)
        && tv && typeof tv === 'object' && !Array.isArray(tv)) {
      out[key] = deepMerge(tv, sv);
    } else {
      out[key] = sv;
    }
  }
  return out;
}

// ── Khai báo overrides ────────────────────────────────────────────────────────
// Chỉ điền các trường muốn thay đổi. Comment ra nếu không dùng.
const overrides = {

  // Ví dụ: đổi màu nền + sương mù
  // scene: {
  //   background: 0x0d1b2a,
  //   fogNear: 30,
  //   fogFar: 60,
  // },

  // Ví dụ: thay đổi kích thước lô đất
  // land: {
  //   longSide: 14.0,
  //   shortSide: 11.5,
  //   depth: 18.0,
  //   margin: 1.2,
  // },

  // Ví dụ: đổi màu tường + độ dày
  // building: {
  //   wallColor: 0xf0ede0,
  //   wallThickness: 0.25,
  // },

  // Ví dụ: thêm cột trụ
  // pillars: [
  //   { x: 1.0, z: 1.0 },
  //   { x: 8.0, z: 1.0 },
  // ],

};

// ── Export config đã merge ────────────────────────────────────────────────────
export const config = deepMerge(_base, overrides);
