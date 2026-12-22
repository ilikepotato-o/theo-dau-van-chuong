// ===== Gửi / sửa yêu cầu thêm địa danh (Thành viên 3). Có ?id= thì là chế độ Sửa (updateDoc), không có thì Thêm (addDoc) =====
import { db, collection, doc, getDoc, addDoc, updateDoc, serverTimestamp } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { requireAuth } from '../auth-guard.js';
import { fetchWorks } from '../data.js';
import { PROVINCES, EXCERPT_MAX } from '../constants.js';
import { el, showState, toast, setBusy, showErrors, readForm, fillForm, fillSelect, errorMessage } from '../ui.js';
import { getParam, isInVietnam, haversineKm, removeDiacritics, safeRedirect } from '../utils.js';
import { createMap, enableLocationPicker } from '../map-helpers.js';

const form = document.getElementById('request-form');
const hint = document.getElementById('geo-hint');
const submitBtn = document.getElementById('submit-btn');
const requestId = getParam('id');
const map = createMap('picker-map');
let session = null, works = [], lastGeoCall = 0; // lastGeoCall: thời điểm gọi Nominatim gần nhất

// Bấm hoặc kéo ghim trên bản đồ → điền tọa độ vào form → gợi ý tên địa phương
const setPosition = enableLocationPicker(map, (lat, lng) => {
  form.elements.lat.value = lat;
  form.elements.lng.value = lng;
  suggestPlace(lat, lng);
});

// Gọi Public REST API Nominatim (OpenStreetMap) bằng fetch() để đổi tọa độ thành tên địa phương.
// Điều khoản của Nominatim cho tối đa 1 yêu cầu/giây, nên bỏ qua các lần bấm quá nhanh.
async function suggestPlace(lat, lng) {
  if (Date.now() - lastGeoCall < 1000) return;
  lastGeoCall = Date.now();
  hint.textContent = 'Đang tìm tên địa phương…';
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=vi&lat=${lat}&lon=${lng}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    hint.textContent = data.display_name ? `Gợi ý: ${data.display_name}` : 'Không tìm thấy tên địa phương.';
    // Bản đồ có thể vẫn ghi tên tỉnh cũ (trước 1/7/2025): chỉ tự chọn khi khớp 1 trong 34 tỉnh, thành mới
    const state = removeDiacritics(data.address?.state || data.address?.city || '');
    const province = PROVINCES.find((p) => state && state.endsWith(removeDiacritics(p).replace('tp. ', '')));
    if (province && !form.elements.province.value) form.elements.province.value = province;
  } catch {
    hint.textContent = 'Không lấy được gợi ý, bạn hãy tự nhập tên địa phương.';
  }
}

// Kiểm tra hợp lệ trước khi lưu, gồm cả chống trùng: tác phẩm đã có địa danh cách điểm này dưới 1 km
function validate(data) {
  const errors = {};
  const work = works.find((w) => w.id === data.workId);
  if (!work) errors.workId = 'Chọn tác phẩm.';
  if (!data.storyName) errors.storyName = 'Nhập tên địa danh như trong tác phẩm.';
  if (!data.province) errors.province = 'Chọn tỉnh, thành hiện nay.';
  if (!isInVietnam(data.lat, data.lng)) errors.lat = 'Tọa độ phải trong khoảng 6–24° vĩ Bắc, 102–118° kinh Đông.';
  const near = isInVietnam(data.lat, data.lng) && (work?.places || []).find((p) => haversineKm(p, data) < 1);
  if (near) errors.lat = `Tác phẩm đã có địa danh "${near.storyName}" cách điểm này chưa tới 1 km.`;
  if (data.excerpt.length > EXCERPT_MAX) errors.excerpt = `Trích đoạn tối đa ${EXCERPT_MAX} ký tự.`;
  if (!data.source) errors.source = 'Ghi rõ nguồn: tên sách, nhà xuất bản, năm, trang.';
  return showErrors(form, errors);
}

// Chế độ Sửa: chỉ sửa được yêu cầu của chính mình và còn đang chờ duyệt
async function loadRequest() {
  const snap = await getDoc(doc(db, 'requests', requestId));
  const request = snap.exists() ? snap.data() : null;
  if (!request || request.userId !== session.user.uid || request.status !== 'pending') {
    form.classList.add('hidden');
    return showState(document.getElementById('page-state'), 'error', 'Không sửa được: yêu cầu không tồn tại, không phải của bạn hoặc đã được xử lý.');
  }
  fillForm(form, { ...request.place, workId: request.workId, note: request.note });
  setPosition(request.place.lat, request.place.lng, false); // đặt ghim, không gọi gợi ý lại
  map.setView([request.place.lat, request.place.lng], 9);
  document.getElementById('page-title').textContent = 'Sửa yêu cầu thêm địa danh';
  submitBtn.textContent = 'Lưu thay đổi';
}

// Các trường chỉ ghi khi tạo mới: người gửi và trạng thái ban đầu 'pending' (Security Rules bắt buộc như vậy)
const newRequestMeta = () => ({ userId: session.user.uid, userName: session.profile?.displayName || session.user.email,
  status: 'pending', rejectReason: '', reviewedBy: null, reviewedAt: null, createdAt: serverTimestamp() });

async function submit(event) {
  event.preventDefault();
  const data = readForm(form);
  if (!validate(data)) return;
  const { workId, note, ...place } = data; // các trường còn lại chính là thông tin địa danh
  const payload = { workId, workTitle: works.find((w) => w.id === workId).title, place, note, updatedAt: serverTimestamp() };
  setBusy(submitBtn, true, 'Đang gửi…');
  try {
    if (requestId) await updateDoc(doc(db, 'requests', requestId), payload); // sửa: trạng thái vẫn là 'pending'
    else await addDoc(collection(db, 'requests'), { ...payload, ...newRequestMeta() });
    safeRedirect('manage.html');
  } catch (error) {
    toast(errorMessage(error), 'error');
    setBusy(submitBtn, false);
  }
}

// Gõ tọa độ bằng tay thì ghim trên bản đồ di chuyển theo
function syncMarker() {
  const { lat, lng } = readForm(form);
  if (isInVietnam(lat, lng)) setPosition(lat, lng, false);
}

async function main() {
  await initLayout();
  session = await requireAuth();
  fillSelect(form.elements.province, PROVINCES, 'Chọn tỉnh, thành');
  try {
    works = await fetchWorks();
    const options = works.map((w) => el('option', { value: w.id }, `${w.title} – ${w.author}`));
    form.elements.workId.replaceChildren(el('option', { value: '' }, 'Chọn tác phẩm'), ...options);
    form.elements.workId.value = getParam('workId') || ''; // đến từ nút "Đề xuất thêm địa danh" ở trang chi tiết
    if (requestId) await loadRequest();
  } catch (error) {
    showState(document.getElementById('page-state'), 'error', errorMessage(error), () => location.reload());
  }
}

form.addEventListener('submit', submit);
['lat', 'lng'].forEach((name) => form.elements[name].addEventListener('change', syncMarker));
main();
