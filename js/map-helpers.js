// ===== Hàm dùng chung cho bản đồ Leaflet (Thành viên 2) =====
// Biến L có sẵn vì mỗi trang có bản đồ đều nạp leaflet.js bằng thẻ <script> trước file này.
import { el } from './ui.js';
import { pageUrl } from './utils.js';
import { addVietnameseBasemap } from './basemap.js';

// Khung nhìn mặc định: trọn lãnh thổ Việt Nam, gồm cả Hoàng Sa và Trường Sa
const VIETNAM_BOUNDS = [[8.0, 102.1], [23.4, 117.2]]; // chừa lề phải để nhãn Trường Sa không bị cắt khi bản đồ hẹp
const ISLANDS = [
  ['Quần đảo Hoàng Sa', 16.5, 112.0],
  ['Quần đảo Trường Sa', 10.0, 113.8],
];
const SEAS = [['Biển Đông', 13.2, 113.2, '1rem'], ['Vịnh Bắc Bộ', 19.4, 107.9, '.8rem']]; // tên biển theo cách gọi của Việt Nam, kèm cỡ chữ

// Tạo bản đồ trong thẻ có id cho trước, kèm lớp nền tiếng Việt và nhãn chủ quyền
export function createMap(elementId) {
  const map = L.map(elementId, { zoomSnap: 0.5, zoomControl: false }).fitBounds(VIETNAM_BOUNDS); // zoomSnap 0.5: cho phép mức zoom lẻ
  L.control.zoom({ zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ' }).addTo(map); // nút +/− với chú thích tiếng Việt
  addVietnameseBasemap(map); // nạp nền ở chế độ chạy nền; không cần chờ (xem basemap.js)
  addIslandLabels(map);
  return map;
}

// Lá cờ Việt Nam vẽ bằng SVG (nền đỏ, sao vàng 5 cánh, tỉ lệ 2:3), không cần file ảnh.
// Đổi kích thước cờ: sửa width="21" height="14" (giữ tỉ lệ 3:2).
const FLAG_SVG = '<svg width="21" height="14" viewBox="0 0 30 20" aria-hidden="true" style="display:block;margin:0 auto 2px">'
  + '<rect width="30" height="20" fill="#da251d" stroke="rgba(0,0,0,.25)"/>'
  + '<polygon fill="#ffff00" points="15,4 16.35,8.15 20.71,8.15 17.18,10.71 18.53,14.85 15,12.29 11.47,14.85 12.82,10.71 9.29,8.15 13.65,8.15"/></svg>';

// Nhãn hai quần đảo Hoàng Sa, Trường Sa thuộc Việt Nam (lá cờ đặt đúng tọa độ, tên nằm ngay dưới) và tên các vùng biển
// (nội dung cố định do nhóm viết, không lấy từ người dùng nên dùng chuỗi HTML được)
function addIslandLabels(map) {
  const addLabel = (html, lat, lng, size, anchor) => L.marker([lat, lng], {
    icon: L.divIcon({ className: 'sea-label', html, iconSize: size, iconAnchor: anchor }), interactive: false, keyboard: false,
  }).addTo(map);
  ISLANDS.forEach(([name, lat, lng]) => addLabel(`${FLAG_SVG}${name}<br>(Việt Nam)`, lat, lng, [150, 50], [75, 7]));
  SEAS.forEach(([name, lat, lng, size]) => addLabel(`<span style="font-size:${size};letter-spacing:.06em">${name}</span>`, lat, lng, [120, 20], [60, 10]));
}

// Biểu tượng điểm ghim: chấm đặc = tọa độ chính xác, chấm viền nét đứt = tọa độ ước lượng
export function placeIcon(accuracy) {
  const cls = accuracy === 'approx' ? 'pin pin-approx' : 'pin';
  return L.divIcon({ className: 'pin-icon', html: `<span class="${cls}"></span>`, iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -10] });
}

// Thêm một điểm ghim vào bản đồ (hoặc một layer); popup là phần tử DOM
export function addPlaceMarker(target, place, popup) {
  const marker = L.marker([place.lat, place.lng], { icon: placeIcon(place.accuracy), title: place.storyName });
  if (popup) marker.bindPopup(popup);
  return marker.addTo(target);
}

// Nội dung popup của một địa danh, dựng bằng el() để chống XSS
export function placePopup(place) {
  const box = el('div', { className: 'popup' },
    el('strong', {}, place.storyName),
    place.fictional ? el('span', { className: 'badge' }, 'Tên hư cấu') : null,
    place.realName ? el('span', {}, `Nguyên mẫu: ${place.realName}`) : null,
    el('span', { className: 'muted' }, `Nay thuộc: ${place.province}`),
    place.accuracy === 'approx' ? el('small', { className: 'muted' }, 'Vị trí ước lượng') : null);
  if (place.work) {
    const href = pageUrl(`detail.html?id=${encodeURIComponent(place.work.id)}`);
    box.append(el('a', { href }, `${place.work.title} – ${place.work.author}`));
  }
  return box;
}

// Thu phóng để thấy hết các điểm {lat, lng}
export function fitToPoints(map, points, maxZoom = 9) {
  if (!points.length) return;
  map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom });
}

// Bấm (hoặc kéo ghim) để chọn tọa độ. Trả về hàm setPosition để đặt ghim từ code (ví dụ khi sửa).
export function enableLocationPicker(map, onPick) {
  let marker = null;
  const round = (n) => Number(n.toFixed(6)); // 6 chữ số thập phân ≈ độ chính xác 0,1 m
  function setPosition(lat, lng, notify = true) {
    if (!marker) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        onPick(round(p.lat), round(p.lng));
      });
    } else {
      marker.setLatLng([lat, lng]);
    }
    if (notify) onPick(round(lat), round(lng));
  }
  map.on('click', (event) => setPosition(event.latlng.lat, event.latlng.lng));
  return setPosition;
}

// Vẽ đường nối các điểm theo thứ tự (dùng cho trang Hành trình văn học)
export function drawRoute(map, points) {
  return L.polyline(points.map((p) => [p.lat, p.lng]), { color: '#9b2c2c', weight: 3, dashArray: '6 6' }).addTo(map);
}
