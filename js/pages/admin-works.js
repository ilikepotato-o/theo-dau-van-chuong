// ===== Quản trị tác phẩm (Thành viên 1): thêm, sửa, xóa tác phẩm; chỉ quản trị viên được vào =====
// Địa danh KHÔNG sửa ở đây: địa danh chỉ được thêm qua luồng gửi yêu cầu → quản trị viên duyệt.
import { db, collection, doc, addDoc, updateDoc, deleteDoc, serverTimestamp } from '../firebase-config.js';
import { fetchWorks } from '../data.js';
import { initLayout } from '../components/navbar.js';
import { requireAdmin } from '../auth-guard.js';
import { GENRES, PERIODS } from '../constants.js';
import { el, showState, toast, setBusy, showErrors, clearFieldErrors, fillSelect, readForm, fillForm, dataTable, errorMessage } from '../ui.js';
import { removeDiacritics, isSafeUrl, pageUrl } from '../utils.js';

const form = document.getElementById('work-form');
const tableBox = document.getElementById('table-box');
const saveBtn = document.getElementById('save-btn');
const cancelBtn = document.getElementById('cancel-btn');
let works = []; // danh sách tác phẩm đã tải về
let editingId = null; // null = đang thêm mới; có giá trị = id tác phẩm đang sửa
let session = null; // phiên đăng nhập của quản trị viên, dùng để ghi createdBy
const keyOf = (w) => removeDiacritics(`${w.title}|${w.author}`); // "Chí Phèo|Nam Cao" → "chi pheo|nam cao"

// Kiểm tra hợp lệ, gồm cả trùng "tên + tác giả" (so sánh không dấu, không phân biệt hoa thường)
function validate(data) {
  const errors = {};
  const duplicated = works.some((w) => w.id !== editingId && keyOf(w) === keyOf(data));
  if (duplicated) errors.title = 'Tác phẩm này của tác giả đã có trong danh sách.';
  if (!data.title) errors.title = 'Nhập tên tác phẩm.';
  if (!data.author) errors.author = 'Nhập tên tác giả.';
  if (!data.genre) errors.genre = 'Chọn thể loại.';
  if (!data.period) errors.period = 'Chọn giai đoạn.';
  const thisYear = new Date().getFullYear();
  const validYear = Number.isInteger(data.year) && data.year >= 1000 && data.year <= thisYear;
  if (data.year !== null && !validYear) errors.year = `Năm phải là số nguyên từ 1000 đến ${thisYear}.`;
  if (data.summary.length < 20) errors.summary = 'Tóm tắt cần ít nhất 20 ký tự.';
  if (data.coverUrl && !isSafeUrl(data.coverUrl)) errors.coverUrl = 'Link ảnh phải bắt đầu bằng https://';
  return showErrors(form, errors);
}

// Mỗi dòng của bảng: tên (dẫn tới trang chi tiết), thông tin và hai nút Sửa / Xóa
function rowCells(work) {
  const link = el('a', { href: pageUrl(`detail.html?id=${encodeURIComponent(work.id)}`) }, work.title);
  const actions = el('div', { className: 'row' },
    el('button', { className: 'btn btn-sm btn-outline', type: 'button', onclick: () => setMode(work) }, 'Sửa'),
    el('button', { className: 'btn btn-sm btn-danger', type: 'button', onclick: () => removeWork(work) }, 'Xóa'));
  return [link, work.author, work.year ?? '—', (work.places || []).length, work.featured ? '★' : '', actions];
}

// Vẽ bảng danh sách; chưa có tác phẩm thì hiện trạng thái Empty
function renderTable() {
  if (!works.length) return showState(tableBox, 'empty', 'Chưa có tác phẩm nào. Hãy thêm tác phẩm đầu tiên.');
  const headers = ['Tác phẩm', 'Tác giả', 'Năm', 'Địa danh', 'Nổi bật', 'Thao tác'];
  tableBox.replaceChildren(dataTable(headers, works.map(rowCells)));
}

// Chuyển form giữa hai chế độ: Thêm mới (work = null) và Sửa (đổ dữ liệu cũ của work vào form)
function setMode(work = null) {
  form.reset();
  clearFieldErrors(form);
  editingId = work ? work.id : null;
  if (work) fillForm(form, work);
  document.getElementById('form-title').textContent = work ? `Sửa: ${work.title}` : 'Thêm tác phẩm';
  cancelBtn.classList.toggle('hidden', !work);
  if (work) form.scrollIntoView({ behavior: 'smooth' });
}

// Lưu: đang sửa thì updateDoc (mảng places giữ nguyên), thêm mới thì addDoc với places rỗng
async function saveWork(event) {
  event.preventDefault();
  const data = readForm(form);
  if (!validate(data)) return;
  setBusy(saveBtn, true, 'Đang lưu…');
  try {
    const now = serverTimestamp(); // thời gian lấy theo máy chủ, không theo đồng hồ máy người dùng
    if (editingId) await updateDoc(doc(db, 'works', editingId), { ...data, updatedAt: now });
    else await addDoc(collection(db, 'works'), { ...data, places: [], createdBy: session.user.uid, createdAt: now, updatedAt: now });
    toast(editingId ? 'Đã cập nhật tác phẩm.' : 'Đã thêm tác phẩm.', 'success');
    setMode(null);
    await loadWorks();
  } catch (error) {
    toast(errorMessage(error), 'error');
  } finally {
    setBusy(saveBtn, false);
  }
}

// Xóa có hộp thoại xác nhận; xóa xong cập nhật bảng ngay, không cần tải lại trang
async function removeWork(work) {
  if (!confirm(`Xóa "${work.title}"? Các địa danh của tác phẩm cũng bị xóa theo. Không thể hoàn tác.`)) return;
  try {
    await deleteDoc(doc(db, 'works', work.id));
    works = works.filter((w) => w.id !== work.id);
    if (editingId === work.id) setMode(null);
    renderTable();
    toast('Đã xóa tác phẩm.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  }
}

async function loadWorks() {
  showState(tableBox, 'loading', 'Đang tải danh sách…');
  try {
    works = await fetchWorks(); // đã xếp theo bảng chữ cái tiếng Việt
    renderTable();
  } catch (error) {
    showState(tableBox, 'error', errorMessage(error), loadWorks);
  }
}

async function main() {
  await initLayout();
  session = await requireAdmin(); // không phải quản trị viên thì bị chuyển về trang chủ
  fillSelect(form.elements.genre, GENRES, 'Chọn thể loại');
  fillSelect(form.elements.period, PERIODS, 'Chọn giai đoạn');
  form.addEventListener('submit', saveWork);
  cancelBtn.addEventListener('click', () => setMode(null));
  loadWorks();
}
main();
