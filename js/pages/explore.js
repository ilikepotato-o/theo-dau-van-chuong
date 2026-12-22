// ===== Trang khám phá (Thành viên 2): bản đồ + danh sách, tìm kiếm không dấu, lọc, sắp xếp =====
import { initLayout } from '../components/navbar.js';
import { workCard } from '../components/work-card.js';
import { fetchWorks } from '../data.js';
import { GENRES, PERIODS, PROVINCES } from '../constants.js';
import { el, showState, fillSelect, errorMessage } from '../ui.js';
import { matchesKeyword, getParam, debounce } from '../utils.js';
import { createMap, addPlaceMarker, placePopup, fitToPoints } from '../map-helpers.js';

const form = document.getElementById('filters');
const listBox = document.getElementById('result-list');
const layout = document.getElementById('explore');
const map = createMap('explore-map');
const markerLayer = L.layerGroup().addTo(map); // nhóm điểm ghim: xóa và vẽ lại sau mỗi lần lọc
const firstMarker = new Map(); // id tác phẩm → điểm ghim đầu tiên, dùng cho nút "Xem trên bản đồ"
let works = [];

// Bước 1: lọc theo từ khóa (tìm cả trong tên địa danh) và 3 danh mục
function filterWorks(f) {
  return works.filter((w) => {
    const places = w.places || [];
    const text = [w.title, w.author, ...places.flatMap((p) => [p.storyName, p.realName, p.province])];
    return matchesKeyword(text, f.q)
      && (!f.period || w.period === f.period)
      && (!f.genre || w.genre === f.genre)
      && (!f.province || places.some((p) => p.province === f.province));
  });
}

// Bước 2: sắp xếp; tác phẩm không rõ năm luôn nằm cuối
function sortWorks(list, sort) {
  if (sort === 'year-asc') return list.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
  if (sort === 'year-desc') return list.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return list.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
}

// Bước 3: vẽ lại điểm ghim của các tác phẩm tìm được; trả về danh sách điểm đã vẽ
function renderMarkers(list, province) {
  markerLayer.clearLayers();
  firstMarker.clear();
  const points = [];
  for (const work of list) {
    for (const place of work.places || []) {
      if (province && place.province !== province) continue; // đang lọc tỉnh thì chỉ ghim địa danh của tỉnh đó
      const marker = addPlaceMarker(markerLayer, place, placePopup({ ...place, work }));
      if (!firstMarker.has(work.id)) firstMarker.set(work.id, marker);
      points.push(place);
    }
  }
  return points;
}

// Bước 4: vẽ danh sách thẻ, mỗi thẻ có nút "Xem trên bản đồ" nếu tác phẩm có địa danh
function renderList(list) {
  if (!list.length) return showState(listBox, 'empty', 'Không tìm thấy tác phẩm phù hợp. Hãy bỏ bớt bộ lọc.');
  listBox.replaceChildren(...list.map((work) => {
    const button = firstMarker.has(work.id)
      ? el('button', { className: 'btn btn-sm btn-outline', type: 'button', onclick: () => focusWork(work.id) }, 'Xem trên bản đồ')
      : null;
    return workCard(work, button);
  }));
}

// Chạy mỗi khi bộ lọc thay đổi
function update() {
  const f = Object.fromEntries(new FormData(form)); // { q, period, genre, province, sort }
  const list = sortWorks(filterWorks(f), f.sort);
  const points = renderMarkers(list, f.province);
  renderList(list);
  document.getElementById('summary').textContent = `Tìm thấy ${list.length} tác phẩm · ${points.length} địa danh`;
  fitToPoints(map, points, 8);
}

// Bay tới địa danh đầu tiên của tác phẩm và mở popup
function focusWork(id) {
  setView('map');
  const marker = firstMarker.get(id);
  map.setView(marker.getLatLng(), 9);
  marker.openPopup();
}

// Màn hình nhỏ: chỉ hiện Bản đồ hoặc Danh sách (CSS dựa vào data-view để ẩn/hiện)
function setView(view) {
  layout.dataset.view = view;
  document.querySelectorAll('[data-view-btn]').forEach((b) => b.classList.toggle('btn-outline', b.dataset.viewBtn !== view));
  map.invalidateSize(); // bản đồ vừa hiện lại cần đo lại kích thước khung
}

async function load() {
  showState(listBox, 'loading', 'Đang tải dữ liệu…');
  try {
    works = await fetchWorks();
    update();
  } catch (error) {
    showState(listBox, 'error', errorMessage(error), load);
  }
}

initLayout();
fillSelect(form.elements.period, PERIODS, 'Mọi giai đoạn');
fillSelect(form.elements.genre, GENRES, 'Mọi thể loại');
fillSelect(form.elements.province, PROVINCES, 'Mọi tỉnh, thành');
form.elements.q.value = getParam('q') || ''; // từ khóa gửi sang từ ô tìm kiếm ở trang chủ
form.addEventListener('input', debounce(update, 250)); // đợi người dùng ngừng gõ 0,25 giây
form.addEventListener('submit', (event) => event.preventDefault());
document.querySelectorAll('[data-view-btn]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.viewBtn)));
load();
