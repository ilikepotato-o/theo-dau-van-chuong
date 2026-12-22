// ===== Trang chủ (Thành viên 1): tác phẩm nổi bật và địa danh tiêu biểu lấy từ Firestore =====
import { db, collection, query, where, limit, getDocs } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { workCard } from '../components/work-card.js';
import { el, showState, errorMessage } from '../ui.js';
import { flattenPlaces, pageUrl } from '../utils.js';
import { listOf } from '../data.js';
import { createMap, addPlaceMarker, placePopup } from '../map-helpers.js';

const worksBox = document.getElementById('featured-works');
const placesBox = document.getElementById('featured-places');
const map = createMap('home-map');

// Bước 1: truy vấn tối đa 6 tác phẩm có featured == true
async function fetchFeatured() {
  const q = query(collection(db, 'works'), where('featured', '==', true), limit(6));
  const snapshot = await getDocs(q);
  return listOf(snapshot); // [{ id, ...dữ liệu }]
}

// Bước 2: vẽ thẻ tác phẩm (thẻ dùng chung với trang khám phá)
function renderWorks(works) {
  if (!works.length) return showState(worksBox, 'empty', 'Chưa có tác phẩm nổi bật.');
  worksBox.replaceChildren(...works.map((work) => workCard(work)));
}

// Một dòng địa danh: tên trong truyện, tỉnh hiện nay và liên kết tới tác phẩm
function placeItem(place) {
  const href = pageUrl(`detail.html?id=${encodeURIComponent(place.work.id)}`);
  return el('li', { className: 'place-item' },
    el('strong', {}, place.storyName),
    el('span', { className: 'muted' }, ` · ${place.province}`),
    el('div', {}, 'Trong ', el('a', { href }, place.work.title)));
}

// Bước 3: tách địa danh từ các tác phẩm nổi bật, hiện danh sách và ghim lên bản đồ nhỏ
function renderPlaces(works) {
  const places = flattenPlaces(works).slice(0, 8);
  if (!places.length) {
    placesBox.replaceChildren(el('li', { className: 'muted' }, 'Chưa có địa danh.'));
    return;
  }
  placesBox.replaceChildren(...places.map(placeItem));
  places.forEach((place) => addPlaceMarker(map, place, placePopup(place))); // giữ khung nhìn cả nước
}

// Tải dữ liệu, có xử lý trạng thái Loading / Error; lỗi thì hiện nút "Thử lại"
async function loadData() {
  showState(worksBox, 'loading', 'Đang tải tác phẩm…');
  try {
    const works = await fetchFeatured();
    renderWorks(works);
    renderPlaces(works);
  } catch (error) {
    showState(worksBox, 'error', errorMessage(error), loadData);
  }
}

initLayout(); // navbar tự đổi nút Đăng nhập / Đăng xuất theo phiên Firebase Auth
loadData();
