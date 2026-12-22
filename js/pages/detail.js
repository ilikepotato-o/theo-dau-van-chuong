// ===== Trang chi tiết (Thành viên 2): đọc ?id=, hiện tác phẩm, lưu hành trình, viết cảm nhận =====
import { db, doc, getDoc, getDocs, setDoc, deleteDoc, collection, query, where, serverTimestamp } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { loginUrl } from '../auth-guard.js';
import { fetchWork, listOf } from '../data.js';
import { REVIEW_MAX } from '../constants.js';
import { placeCard } from '../components/place-card.js';
import { el, showState, toast, setBusy, showErrors, readForm, fillForm, errorMessage } from '../ui.js';
import { getParam, formatDate, pageUrl } from '../utils.js';
import { createMap, addPlaceMarker, placePopup, fitToPoints } from '../map-helpers.js';

const $ = (id) => document.getElementById(id);
const workId = getParam('id'); // detail.html?id=chi-pheo → 'chi-pheo'
const reviewForm = $('review-form');
let session = null, work = null, favoriteRef = null, myReview = null; // myReview: cảm nhận cũ của mình (nếu có)

// Bước 1: điền thông tin vào các thẻ có data-field, rồi vẽ bản đồ nhỏ và danh sách địa danh
function renderWork() {
  document.querySelectorAll('[data-field]').forEach((node) => { node.textContent = work[node.dataset.field] ?? 'Không rõ'; });
  $('textbook').classList.toggle('hidden', !work.inTextbook);
  $('suggest-link').href = pageUrl(`create-edit.html?workId=${encodeURIComponent(work.id)}`);
  $('work').classList.remove('hidden');
  const places = work.places || [];
  const map = createMap('detail-map'); // tạo sau khi khung đã hiện để Leaflet đo đúng kích thước
  places.forEach((place) => addPlaceMarker(map, place, placePopup(place)));
  fitToPoints(map, places, 8);
  if (!places.length) return showState($('place-list'), 'empty', 'Tác phẩm chưa có địa danh. Hãy đề xuất thêm!');
  $('place-list').replaceChildren(...places.map((place) => placeCard(place))); // khối địa danh dùng chung
}

// Bước 2: nút "Lưu vào hành trình" bật/tắt; chưa đăng nhập thì chuyển sang trang đăng nhập
function setSaved(saved) {
  $('save-btn').dataset.saved = saved ? 'yes' : '';
  $('save-btn').textContent = saved ? '✓ Đã lưu (bấm để bỏ)' : 'Lưu vào hành trình';
}

async function toggleSave() {
  if (!favoriteRef) return location.assign(loginUrl());
  const saved = $('save-btn').dataset.saved === 'yes';
  try {
    if (saved) await deleteDoc(favoriteRef);
    else await setDoc(favoriteRef, { workId, title: work.title, order: Date.now(), addedAt: serverTimestamp() });
    setSaved(!saved);
    toast(saved ? 'Đã bỏ khỏi hành trình.' : 'Đã lưu vào hành trình.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  }
}

// Bước 3: tải cảm nhận của tác phẩm, tính điểm trung bình, điền sẵn cảm nhận cũ của mình
async function loadReviews() {
  const snapshot = await getDocs(query(collection(db, 'reviews'), where('workId', '==', workId)));
  const reviews = listOf(snapshot).sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);
  $('rating-avg').textContent = reviews.length ? `· ${average.toFixed(1)}/5 ★ (${reviews.length} lượt)` : '';
  myReview = reviews.find((r) => r.userId === session.user?.uid) || null;
  if (myReview) fillForm(reviewForm, { rating: String(myReview.rating), content: myReview.content });
  if (!reviews.length) return showState($('review-list'), 'empty', 'Chưa có cảm nhận nào. Hãy là người đầu tiên!');
  $('review-list').replaceChildren(...reviews.map((r) => el('div', { className: 'panel' },
    el('strong', {}, `${'★'.repeat(r.rating)} ${r.userName}`),
    el('small', { className: 'muted' }, r.updatedAt ? ` · ${formatDate(r.updatedAt)}` : ''),
    el('p', {}, r.content))));
}

// Bước 4: gửi cảm nhận. Mã document = workId_uid nên mỗi người chỉ có 1 cảm nhận; gửi lại là cập nhật.
async function submitReview(event) {
  event.preventDefault();
  const data = readForm(reviewForm);
  const rating = Number(data.rating);
  const errors = {};
  if (!(rating >= 1 && rating <= 5)) errors.rating = 'Hãy chọn số sao từ 1 đến 5.';
  if (data.content.length < 10 || data.content.length > REVIEW_MAX) errors.content = `Cảm nhận cần từ 10 đến ${REVIEW_MAX} ký tự.`;
  if (!showErrors(reviewForm, errors)) return;
  setBusy($('review-btn'), true, 'Đang gửi…');
  try {
    const userName = session.profile?.displayName || session.user.email;
    const review = { workId, userId: session.user.uid, userName, rating, content: data.content, updatedAt: serverTimestamp() };
    if (!myReview) review.createdAt = serverTimestamp();
    await setDoc(doc(db, 'reviews', `${workId}_${session.user.uid}`), review, { merge: true });
    toast('Đã lưu cảm nhận của bạn.', 'success');
    await loadReviews();
  } catch (error) {
    toast(errorMessage(error), 'error');
  } finally {
    setBusy($('review-btn'), false);
  }
}

async function main() {
  session = await initLayout();
  if (!workId) return showState($('page-state'), 'error', 'Đường dẫn thiếu mã tác phẩm (?id=…).');
  showState($('page-state'), 'loading', 'Đang tải tác phẩm…');
  try {
    work = await fetchWork(workId);
    if (!work) return showState($('page-state'), 'empty', 'Không tìm thấy tác phẩm. Có thể tác phẩm đã bị xóa.');
    $('page-state').replaceChildren();
    renderWork();
    if (session.user) {
      favoriteRef = doc(db, 'users', session.user.uid, 'favorites', workId);
      setSaved((await getDoc(favoriteRef)).exists());
    }
    $('login-link').href = loginUrl();
    await loadReviews();
  } catch (error) {
    showState($('page-state'), 'error', errorMessage(error), () => location.reload());
  }
}

$('save-btn').addEventListener('click', toggleSave);
reviewForm.addEventListener('submit', submitReview);
main();
