// ===== Yêu cầu của tôi (Thành viên 3): bảng yêu cầu do chính mình tạo, tìm nhanh, sửa, hủy =====
import { db, collection, doc, query, where, getDocs, deleteDoc } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { requireAuth } from '../auth-guard.js';
import { listOf } from '../data.js';
import { REQUEST_STATUS } from '../constants.js';
import { el, showState, toast, dataTable, errorMessage } from '../ui.js';
import { matchesKeyword, formatDate, pageUrl, debounce } from '../utils.js';

const tableBox = document.getElementById('table-box');
const searchInput = document.getElementById('search');
const statusSelect = document.getElementById('status-filter');
let uid = null;
let requests = []; // yêu cầu của mình, mới nhất lên đầu

// Nhãn trạng thái có màu; bị từ chối thì hiện kèm lý do để người gửi biết cần sửa gì
function statusCell(request) {
  const badge = el('span', { className: `status status-${request.status}` }, REQUEST_STATUS[request.status]);
  if (request.status !== 'rejected') return badge;
  return el('div', {}, badge, el('div', { className: 'muted' }, `Lý do: ${request.rejectReason || 'không ghi'}`));
}

// Chỉ yêu cầu đang chờ duyệt mới có nút Sửa / Hủy (Security Rules ở máy chủ cũng kiểm tra lại điều này)
function actionCell(request) {
  if (request.status !== 'pending') return '—';
  const editUrl = pageUrl(`create-edit.html?id=${encodeURIComponent(request.id)}`);
  return el('div', { className: 'row' },
    el('a', { className: 'btn btn-sm btn-outline', href: editUrl }, 'Sửa'),
    el('button', { className: 'btn btn-sm btn-danger', type: 'button', onclick: () => cancelRequest(request) }, 'Hủy'));
}

// Vẽ bảng theo ô tìm kiếm (không dấu) và bộ lọc trạng thái
function render() {
  if (!requests.length) return showState(tableBox, 'empty', 'Bạn chưa gửi yêu cầu nào. Bấm "+ Gửi yêu cầu mới" để bắt đầu.');
  const status = statusSelect.value;
  const rows = requests.filter((r) => (!status || r.status === status)
    && matchesKeyword([r.workTitle, r.place.storyName, r.place.realName, r.place.province], searchInput.value));
  if (!rows.length) return showState(tableBox, 'empty', 'Không có yêu cầu phù hợp với bộ lọc.');
  const headers = ['Tác phẩm', 'Địa danh', 'Tỉnh, thành', 'Ngày gửi', 'Trạng thái', 'Thao tác'];
  const cells = (r) => [r.workTitle, r.place.storyName, r.place.province, formatDate(r.createdAt), statusCell(r), actionCell(r)];
  tableBox.replaceChildren(dataTable(headers, rows.map(cells)));
}

// Hủy = xóa yêu cầu (deleteDoc), có hộp thoại xác nhận; xóa xong cập nhật bảng ngay
async function cancelRequest(request) {
  if (!confirm(`Hủy yêu cầu thêm "${request.place.storyName}" cho tác phẩm "${request.workTitle}"?`)) return;
  try {
    await deleteDoc(doc(db, 'requests', request.id));
    requests = requests.filter((r) => r.id !== request.id);
    render();
    toast('Đã hủy yêu cầu.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  }
}

async function load() {
  showState(tableBox, 'loading', 'Đang tải yêu cầu…');
  try {
    // Chỉ lấy yêu cầu của chính mình: userId == uid. Thiếu điều kiện này, Security Rules sẽ từ chối truy vấn.
    const snapshot = await getDocs(query(collection(db, 'requests'), where('userId', '==', uid)));
    requests = listOf(snapshot).sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    render();
  } catch (error) {
    showState(tableBox, 'error', errorMessage(error), load);
  }
}

async function main() {
  await initLayout();
  uid = (await requireAuth()).user.uid;
  statusSelect.append(...Object.entries(REQUEST_STATUS).map(([value, label]) => el('option', { value }, label)));
  searchInput.addEventListener('input', debounce(render, 200));
  statusSelect.addEventListener('change', render);
  load();
}
main();
