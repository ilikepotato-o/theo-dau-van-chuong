// ===== Lớp nền bản đồ tiếng Việt (Thành viên 2) =====
// Dùng bản đồ vector miễn phí của OpenFreeMap (không cần API key), vẽ bằng thư viện MapLibre
// và gắn vào Leaflet qua plugin maplibre-gl-leaflet. Mọi nhãn được đổi sang tên tiếng Việt.
// Nếu không tải được (mất mạng, trình duyệt không hỗ trợ WebGL…), tự quay về nền OpenStreetMap dạng ảnh.
import { el } from './ui.js';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'; // có thể đổi: positron (nhạt), bright (tươi)
const ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> '
  + '<a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> '
  + 'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

// Thư viện nạp khi cần, kèm mã SRI: trình duyệt từ chối chạy nếu file trên CDN bị sửa
const LIBRARIES = [
  ['link', 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css', 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK'],
  ['script', 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js', 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF'],
  ['script', 'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js', 'sha384-tXYNKOHx4T02jMP7YYCtBxPIv1B5gaA5mcVPBzqMp6d7VzWzxJgI2aWF/nJLrQdS'],
];

// Ưu tiên tên tiếng Việt (name:vi); không có thì dùng tên viết bằng chữ Latin, cuối cùng là tên gốc
const VIETNAMESE_NAME = ['coalesce', ['get', 'name:vi'], ['get', 'name:latin'], ['get', 'name']];

let librariesPromise = null; // nhiều bản đồ trên cùng trang chỉ nạp thư viện một lần

// Nạp lần lượt từng file (plugin phải chạy sau MapLibre)
function loadLibraries() {
  librariesPromise ??= LIBRARIES.reduce((chain, [tag, url, integrity]) => chain.then(() => new Promise((resolve, reject) => {
    const attrs = tag === 'link' ? { rel: 'stylesheet', href: url } : { src: url };
    document.head.append(el(tag, { ...attrs, integrity, crossOrigin: 'anonymous', onload: resolve, onerror: reject }));
  })), Promise.resolve());
  return librariesPromise;
}

// Nền dự phòng: ảnh bản đồ OpenStreetMap như trước
function addRasterBase(map) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
}

// Đổi chữ của mọi lớp nhãn có hiển thị tên (bỏ qua số nhà, số hiệu đường)
function useVietnameseNames(glMap) {
  for (const layer of glMap.getStyle().layers) {
    const field = JSON.stringify(layer.layout?.['text-field'] ?? '');
    if (layer.type === 'symbol' && field.includes('name')) glMap.setLayoutProperty(layer.id, 'text-field', VIETNAMESE_NAME);
  }
}

// Gắn lớp nền tiếng Việt vào bản đồ Leaflet. Chạy nền (không chặn trang): điểm ghim vẫn hiện ngay.
export async function addVietnameseBasemap(map) {
  let styleReady = false;
  let fellBack = false;
  const fallBack = (layer) => {
    if (fellBack) return;
    fellBack = true;
    if (layer) map.removeLayer(layer);
    addRasterBase(map);
  };
  try {
    await loadLibraries();
    const layer = L.maplibreGL({ style: STYLE_URL, attributionControl: { customAttribution: ATTRIBUTION } }).addTo(map);
    const glMap = layer.getMaplibreMap();
    glMap.once('style.load', () => {
      styleReady = true;
      useVietnameseNames(glMap);
    });
    glMap.on('error', () => { if (!styleReady) fallBack(layer); }); // chỉ quay về nền cũ khi chưa tải được kiểu bản đồ
  } catch {
    fallBack(null);
  }
}
