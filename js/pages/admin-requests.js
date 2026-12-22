// ===== Duyệt yêu cầu (Thành viên 3): xem vị trí, Duyệt (ghi địa danh vào tác phẩm) hoặc Từ chối kèm lý do =====
import { db, collection, doc, getDocs, updateDoc, writeBatch, arrayUnion, serverTimestamp } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { placeCard } from '../components/place-card.js';
import { requireAdmin } from '../auth-guard.js';
import { listOf } from '../data.js';
import { REQUEST_STATUS } from '../constants.js';
import { el, showState, toast, errorMessage } from '../ui.js';
import { formatDate } from '../utils.js';
import { createMap, addPlaceMarker, placePopup } from '../map-helpers.js';

const listBox = document.getElementById('request-list');
const statusSelect = document.getElementById('status-filter');
const map = createMap('review-map');
const layer = L.layerGroup().addTo(map); // chỉ chứa điểm ghim của yêu cầu đang xem
let session = null;
let requests = [];

// Trường ghi lại ai duyệt, lúc nào (dùng chung cho Duyệt và Từ chối)
const reviewed = (status, rejectReason = '') => ({
  status, rejectReason, reviewedBy: session.user.uid, reviewedAt: serverTimestamp(), updatedAt: serverTimestamp(),
});

function showOnMap(request) {
  layer.clearLayers();
  addPlaceMarker(layer, request.place, placePopup(request.place)).openPopup();
  map.setView([request.place.lat, request.place.lng], 10);
  map.getContainer().scrollIntoView({ behavior: 'smooth', block: 'nearest' }); // màn hình nhỏ: cuộn tới bản đồ
}

// Một yêu cầu = khối địa danh dùng chung (place-card) + thông tin người gửi + các nút thao tác
function requestCard(r) {
  const button = (label, cls, onclick) => el('button', { className: `btn btn-sm ${cls}`, type: 'button', onclick }, label);
  const actions = el('div', { className: 'row' },
    el('span', { className: `status status-${r.status}` }, REQUEST_STATUS[r.status]),
    button('Xem vị trí', 'btn-outline', () => showOnMap(r)));
  if (r.status === 'pending') actions.append(button('Duyệt', '', () => approve(r)), button('Từ chối', 'btn-danger', () => reject(r)));
  const meta = `Tác phẩm: ${r.workTitle} · Người gửi: ${r.userName} · Ngày gửi: ${formatDate(r.createdAt)} · Tọa độ: ${r.place.lat}, ${r.place.lng}`;
  return placeCard(r.place, el('div', {},
    el('p', { className: 'muted' }, meta),
    r.note ? el('p', {}, `Lời nhắn: ${r.note}`) : null,
    r.rejectReason ? el('p', {}, `Lý do từ chối: ${r.rejectReason}`) : null,
    actions));
}

function render() {
  const pending = requests.filter((r) => r.status === 'pending').length;
  document.getElementById('summary').textContent = `${pending} yêu cầu đang chờ duyệt`;
  const rows = requests.filter((r) => !statusSelect.value || r.status === statusSelect.value);
  if (!rows.length) return showState(listBox, 'empty', 'Không có yêu cầu nào ở trạng thái này.');
  listBox.replaceChildren(...rows.map(requestCard));
}

// Duyệt: trong MỘT batch, thêm địa danh vào mảng places của tác phẩm VÀ đổi trạng thái yêu cầu.
// Batch bảo đảm không có chuyện địa danh đã lên bản đồ mà yêu cầu vẫn "chờ duyệt", hoặc ngược lại.
async function approve(r) {
  if (!confirm(`Duyệt "${r.place.storyName}" cho tác phẩm "${r.workTitle}"? Địa danh sẽ hiện ngay trên bản đồ.`)) return;
  try {
    const place = { ...r.place, requestId: r.id, addedBy: r.userId };
    const batch = writeBatch(db);
    batch.update(doc(db, 'works', r.workId), { places: arrayUnion(place), updatedAt: serverTimestamp() });
    batch.update(doc(db, 'requests', r.id), reviewed('approved'));
    await batch.commit();
    r.status = 'approved';
    render();
    toast('Đã duyệt. Địa danh đã hiện trên bản đồ.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error'); // ví dụ tác phẩm đã bị xóa → "Dữ liệu không tồn tại…"
  }
}

// Từ chối: bắt buộc ghi lý do để người gửi biết cần sửa gì
async function reject(r) {
  const reason = prompt(`Lý do từ chối "${r.place.storyName}" (người gửi sẽ thấy lý do này):`);
  if (reason === null) return; // bấm Hủy
  if (reason.trim().length < 5) return toast('Lý do cần ít nhất 5 ký tự.', 'error');
  try {
    await updateDoc(doc(db, 'requests', r.id), reviewed('rejected', reason.trim()));
    Object.assign(r, { status: 'rejected', rejectReason: reason.trim() });
    render();
    toast('Đã từ chối yêu cầu.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  }
}

// Tải mọi yêu cầu (chỉ quản trị viên được đọc hết); yêu cầu chờ duyệt lên đầu, cũ trước mới sau
async function load() {
  showState(listBox, 'loading', 'Đang tải yêu cầu…');
  try {
    const rank = (r) => (r.status === 'pending' ? 0 : 1);
    requests = listOf(await getDocs(collection(db, 'requests')))
      .sort((a, b) => rank(a) - rank(b) || (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0));
    render();
  } catch (error) {
    showState(listBox, 'error', errorMessage(error), load);
  }
}

async function main() {
  await initLayout();
  session = await requireAdmin();
  statusSelect.append(...Object.entries(REQUEST_STATUS).map(([value, label]) => el('option', { value }, label)));
  statusSelect.value = 'pending'; // mặc định chỉ hiện yêu cầu cần xử lý
  statusSelect.addEventListener('change', render);
  load();
}
main();
