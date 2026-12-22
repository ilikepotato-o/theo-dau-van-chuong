// ===== Trang cá nhân (Thành viên 3): thông tin tài khoản, đổi tên hiển thị, thống kê dữ liệu của mình =====
import {
  auth, db, doc, updateDoc, updateProfile, collection, query, where, getDocs, getCountFromServer,
} from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { requireAuth } from '../auth-guard.js';
import { listOf } from '../data.js';
import { el, showState, toast, setBusy, showErrors, readForm, fillForm, errorMessage } from '../ui.js';
import { formatDate } from '../utils.js';

const form = document.getElementById('profile-form');
const statsBox = document.getElementById('stats');
let session = null;

// Thông tin tài khoản: email lấy từ Firebase Auth, vai trò và ngày tham gia lấy từ hồ sơ users/{uid}
function renderAccount() {
  const { user, profile } = session;
  document.getElementById('email').textContent = user.email;
  document.getElementById('role').textContent = profile?.role === 'admin' ? 'Quản trị viên' : 'Người dùng';
  document.getElementById('joined').textContent = formatDate(profile?.createdAt) || 'không rõ';
  fillForm(form, { displayName: profile?.displayName || user.displayName || '' });
}

// Truy vấn đếm / tổng hợp dữ liệu của riêng mình. Mọi truy vấn đều lọc theo uid của người đang đăng nhập.
async function loadStats() {
  showState(statsBox, 'loading', 'Đang tính thống kê…');
  const uid = session.user.uid;
  try {
    const [requestSnap, reviewSnap, favoriteCount] = await Promise.all([
      getDocs(query(collection(db, 'requests'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'reviews'), where('userId', '==', uid))),
      getCountFromServer(collection(db, 'users', uid, 'favorites')), // máy chủ chỉ trả về con số, không gửi từng document
    ]);
    const requests = listOf(requestSnap);
    const ratings = listOf(reviewSnap).map((r) => r.rating);
    const countBy = (status) => requests.filter((r) => r.status === status).length;
    const average = ratings.length ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length : null;
    const stats = [
      ['Yêu cầu đã gửi', requests.length],
      ['Đã được duyệt', countBy('approved')],
      ['Đang chờ duyệt', countBy('pending')],
      ['Cảm nhận đã viết', ratings.length],
      ['Điểm trung bình đã chấm', average === null ? '—' : `${average.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} ★`],
      ['Tác phẩm trong hành trình', favoriteCount.data().count],
    ];
    statsBox.replaceChildren(...stats.map(([label, value]) => el('div', { className: 'stat' }, el('strong', {}, value), label)));
  } catch (error) {
    showState(statsBox, 'error', errorMessage(error), loadStats);
  }
}

// Đổi tên hiển thị: cập nhật cả hồ sơ Firestore lẫn hồ sơ Firebase Auth.
// Security Rules chỉ cho sửa hồ sơ của chính mình và không cho đổi trường role.
async function saveProfile(event) {
  event.preventDefault();
  const { displayName } = readForm(form);
  const invalid = displayName.length < 2 || displayName.length > 50;
  if (!showErrors(form, invalid ? { displayName: 'Tên hiển thị cần từ 2 đến 50 ký tự.' } : {})) return;
  const button = document.getElementById('save-btn');
  setBusy(button, true, 'Đang lưu…');
  try {
    await updateDoc(doc(db, 'users', session.user.uid), { displayName });
    await updateProfile(auth.currentUser, { displayName });
    document.querySelector('.nav-user').textContent = displayName; // đổi luôn tên trên thanh điều hướng
    toast('Đã cập nhật tên hiển thị.', 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  } finally {
    setBusy(button, false);
  }
}

async function main() {
  await initLayout();
  session = await requireAuth(); // Route Guard dùng onAuthStateChanged: chưa đăng nhập thì về login.html
  renderAccount();
  form.addEventListener('submit', saveProfile);
  loadStats();
}
main();
