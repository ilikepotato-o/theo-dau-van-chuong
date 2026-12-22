// ===== Thẻ hiển thị một tác phẩm, dùng ở trang chủ và trang khám phá (Thành viên 1) =====
import { el } from '../ui.js';
import { pageUrl, isSafeUrl } from '../utils.js';

// work: { id, title, author, year, period, coverUrl, places }
// extra: phần tử thêm vào cuối thẻ (không bắt buộc), ví dụ nút "Xem trên bản đồ"
export function workCard(work, extra = null) {
  const href = pageUrl(`detail.html?id=${encodeURIComponent(work.id)}`);
  const cover = isSafeUrl(work.coverUrl)
    ? el('img', { className: 'card-cover', src: work.coverUrl, alt: `Bìa ${work.title}`, loading: 'lazy' })
    : el('div', { className: 'card-cover card-cover-empty' }, work.title.charAt(0)); // không có ảnh: hiện chữ cái đầu
  const placeCount = (work.places || []).length;
  const body = el('div', { className: 'card-body' },
    el('h3', { className: 'card-title' }, work.title),
    el('p', { className: 'card-meta' }, `${work.author} · ${work.year ?? 'Không rõ năm'}`),
    el('span', { className: 'badge' }, work.period),
    el('p', { className: 'card-meta' }, `${placeCount} địa danh`));
  // Nút phụ đặt ngoài thẻ <a> vì HTML không cho đặt nút bấm bên trong liên kết
  return el('article', { className: 'card' }, el('a', { className: 'card-link', href }, cover, body),
    extra ? el('div', { className: 'card-actions' }, extra) : null);
}
