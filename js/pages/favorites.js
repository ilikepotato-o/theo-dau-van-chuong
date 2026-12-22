// ===== Hành trình văn học (Thành viên 2): danh sách đã lưu theo UID, đổi thứ tự, xóa, thống kê =====
import { db, collection, doc, getDocs, deleteDoc, writeBatch } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { requireAuth } from '../auth-guard.js';
import { fetchWorks, listOf } from '../data.js';
import { el, showState, toast, errorMessage } from '../ui.js';
import { haversineKm, pageUrl } from '../utils.js';
import { createMap, addPlaceMarker, placePopup, fitToPoints, drawRoute } from '../map-helpers.js';

const listBox = document.getElementById('journey-list');
const statsBox = document.getElementById('stats');
const map = createMap('journey-map');
const layer = L.layerGroup().addTo(map); // điểm ghim + đường nối, xóa và vẽ lại sau mỗi thay đổi
let uid = null;
let items = []; // [{ id, order, title, work }] đã xếp theo order tăng dần
const favoriteDoc = (workId) => doc(db, 'users', uid, 'favorites', workId);

// Tính chỉ số tổng hợp: tổng quãng đường (Haversine giữa các điểm liên tiếp), số tỉnh, số giai đoạn
function computeStats(points) {
  let distance = 0;
  for (let i = 1; i < points.length; i++) distance += haversineKm(points[i - 1], points[i]);
  const provinces = new Set(points.map((p) => p.province));
  const periods = new Set(items.filter((item) => item.work).map((item) => item.work.period));
  return [['Tác phẩm', items.length], ['Quãng đường', `${Math.round(distance).toLocaleString('vi-VN')} km`],
    ['Tỉnh, thành đi qua', provinces.size], ['Giai đoạn văn học', periods.size]];
}

// Vẽ lại toàn bộ: bản đồ, thống kê, danh sách. Gọi ngay sau mỗi thay đổi để DOM luôn khớp dữ liệu.
function render() {
  const points = items.flatMap((item) => (item.work?.places || []).map((place) => ({ ...place, work: item.work })));
  layer.clearLayers();
  points.forEach((p) => addPlaceMarker(layer, p, placePopup(p)));
  if (points.length > 1) drawRoute(layer, points);
  fitToPoints(map, points, 8);
  statsBox.replaceChildren(...computeStats(points).map(([label, value]) => el('div', { className: 'stat' }, el('strong', {}, value), label)));
  if (!items.length) return showState(listBox, 'empty', 'Hành trình còn trống. Mở một tác phẩm và bấm "Lưu vào hành trình".');
  listBox.replaceChildren(...items.map(itemRow));
}

// Một dòng: số thứ tự, tên tác phẩm, nút lên / xuống / xóa
function itemRow(item, index) {
  const button = (label, aria, onclick, disabled = false) =>
    el('button', { className: 'btn btn-sm btn-outline', type: 'button', 'aria-label': aria, onclick, disabled }, label);
  const title = item.work
    ? el('a', { href: pageUrl(`detail.html?id=${encodeURIComponent(item.id)}`) }, item.work.title)
    : el('span', { className: 'muted' }, `${item.title} (tác phẩm đã bị xóa)`);
  const info = item.work ? `${item.work.author} · ${(item.work.places || []).length} địa danh` : '';
  return el('li', { className: 'journey-item' },
    el('span', { className: 'journey-no' }, index + 1), el('div', {}, title, el('div', { className: 'muted' }, info)),
    el('div', { className: 'row' },
      button('↑', 'Đưa lên trên', () => move(index, -1), index === 0),
      button('↓', 'Đưa xuống dưới', () => move(index, 1), index === items.length - 1),
      button('✕', 'Bỏ khỏi hành trình', () => remove(item))));
}

// Đổi chỗ 2 mục kề nhau: hoán đổi order, vẽ lại ngay, rồi ghi cả 2 document bằng writeBatch
// (batch bảo đảm 2 lệnh ghi cùng thành công hoặc cùng thất bại, không bị lệch thứ tự)
async function move(index, step) {
  const a = items[index];
  const b = items[index + step];
  [a.order, b.order] = [b.order, a.order];
  [items[index], items[index + step]] = [b, a];
  render();
  try {
    const batch = writeBatch(db);
    batch.update(favoriteDoc(a.id), { order: a.order });
    batch.update(favoriteDoc(b.id), { order: b.order });
    await batch.commit();
  } catch (error) {
    toast(errorMessage(error), 'error');
    await load(); // lỗi thì tải lại dữ liệu thật từ Firestore
  }
}

async function remove(item) {
  if (!confirm(`Bỏ "${item.work?.title ?? item.title}" khỏi hành trình?`)) return;
  try {
    await deleteDoc(favoriteDoc(item.id));
    items = items.filter((i) => i !== item);
    render(); // cập nhật DOM ngay, không tải lại trang
    toast('Đã bỏ khỏi hành trình.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  }
}

// Tải song song danh sách đã lưu và toàn bộ tác phẩm, rồi ghép theo id
async function load() {
  showState(listBox, 'loading', 'Đang tải hành trình…');
  try {
    const [favoriteSnap, works] = await Promise.all([getDocs(collection(db, 'users', uid, 'favorites')), fetchWorks()]);
    const workById = new Map(works.map((w) => [w.id, w]));
    items = listOf(favoriteSnap).map((f) => ({ ...f, work: workById.get(f.id) })).sort((a, b) => a.order - b.order);
    render();
  } catch (error) {
    showState(listBox, 'error', errorMessage(error), load);
  }
}

async function main() {
  await initLayout();
  const session = await requireAuth(); // Route Guard: chưa đăng nhập thì chuyển về login.html
  uid = session.user.uid;
  load();
}
main();
