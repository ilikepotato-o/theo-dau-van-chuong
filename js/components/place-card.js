// ===== Khối thông tin một địa danh, dùng ở trang chi tiết và trang duyệt yêu cầu (Thành viên 2) =====
import { el } from '../ui.js';

// place: { storyName, realName, province, fictional, accuracy, excerpt, source }
// extra: phần tử thêm vào cuối khối (không bắt buộc), ví dụ các nút Duyệt / Từ chối
export function placeCard(place, extra = null) {
  const approx = place.accuracy === 'approx' ? ' · vị trí ước lượng' : '';
  const info = `Nguyên mẫu: ${place.realName || 'chưa xác định'} · Nay thuộc: ${place.province}${approx}`;
  return el('div', { className: 'panel' },
    el('h3', {}, place.storyName, ' ', place.fictional ? el('span', { className: 'badge' }, 'Tên hư cấu') : null),
    el('p', { className: 'muted' }, info),
    place.excerpt ? el('blockquote', {}, place.excerpt) : null,
    el('small', { className: 'muted' }, `Nguồn: ${place.source}`),
    extra);
}
