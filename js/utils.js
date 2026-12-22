// ===== Hàm tiện ích thuần JavaScript, không phụ thuộc Firebase hay giao diện (Thành viên 2) =====
import { VN_BOUNDS } from './constants.js';

// Gốc website = thư mục cha của js/. Tính từ vị trí file này nên đúng cả ở trang admin/ lẫn GitHub Pages.
const ROOT = new URL('../', import.meta.url);

// Tạo đường dẫn đầy đủ tới một trang: pageUrl('login.html')
export function pageUrl(path) {
  return new URL(path, ROOT).href;
}

// Bỏ dấu tiếng Việt và chữ hoa để tìm kiếm: "Chí Phèo" → "chi pheo"
export function removeDiacritics(text = '') {
  return String(text)
    .normalize('NFD') // tách chữ và dấu: "ế" → "e" + dấu mũ + dấu sắc
    .replace(/[̀-ͯ]/g, '') // xóa các ký tự dấu
    .replace(/đ/g, 'd').replace(/Đ/g, 'D') // chữ đ không tách được dấu nên đổi riêng
    .toLowerCase()
    .trim();
}

// Mọi từ trong từ khóa đều phải xuất hiện trong các trường: ("nam cao", ["Chí Phèo", "Nam Cao"]) → true
export function matchesKeyword(fields, keyword) {
  const words = removeDiacritics(keyword).split(/\s+/).filter(Boolean);
  const text = removeDiacritics(fields.filter(Boolean).join(' '));
  return words.every((word) => text.includes(word));
}

// Khoảng cách (km) giữa hai điểm {lat, lng} trên mặt cầu Trái Đất theo công thức Haversine
export function haversineKm(a, b) {
  const R = 6371; // bán kính Trái Đất (km)
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Escape ký tự HTML. Chỉ dùng khi buộc phải ghép chuỗi HTML; bình thường dùng el() trong ui.js
export function escapeHtml(text = '') {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (ch) => map[ch]);
}

// Đọc tham số trên URL: detail.html?id=chi-pheo → getParam('id') trả về 'chi-pheo'
export function getParam(name) {
  return new URLSearchParams(location.search).get(name);
}

// Đổi Timestamp của Firestore (hoặc Date) thành ngày kiểu Việt Nam: 12/12/2026
export function formatDate(value) {
  if (!value) return '';
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Chỉ gọi hàm khi người dùng ngừng gõ một khoảng thời gian (giảm số lần xử lý)
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Chỉ chấp nhận link https để tránh link "javascript:" độc hại
export function isSafeUrl(url) {
  return /^https:\/\/\S+$/i.test(url || '');
}

export function isInVietnam(lat, lng) {
  const b = VN_BOUNDS;
  return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
}

// Gộp địa danh của nhiều tác phẩm thành một danh sách phẳng; mỗi địa danh nhớ tác phẩm của nó
export function flattenPlaces(works) {
  return works.flatMap((work) => (work.places || []).map((place, index) => ({ ...place, index, work })));
}

// Chỉ chuyển hướng tới địa chỉ cùng tên miền với website, chống lỗ hổng Open Redirect
export function safeRedirect(target, fallback = 'index.html') {
  try {
    const url = new URL(target, location.href);
    if (url.origin === location.origin) return location.assign(url.href);
  } catch {
    // địa chỉ không hợp lệ thì dùng trang mặc định
  }
  location.assign(pageUrl(fallback));
}
