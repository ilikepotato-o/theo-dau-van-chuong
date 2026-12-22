// ===== Trang đăng nhập (Thành viên 1): kiểm tra form bằng JS rồi gọi Firebase Auth =====
import { auth, db, signInWithEmailAndPassword, doc, getDoc } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { authErrorMessage } from '../auth-errors.js';
import { setFieldError, clearFieldErrors, setBusy } from '../ui.js';
import { getParam, safeRedirect, isValidEmail } from '../utils.js';

const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('submit-btn');
const alertBox = document.getElementById('form-alert');
let submitting = false; // đang gửi form thì không tự chuyển trang

// Bước 1: kiểm tra dữ liệu trước khi gửi lên Firebase; trả về true nếu hợp lệ
function validate(email, password) {
  clearFieldErrors(form);
  let ok = true;
  if (!email) {
    setFieldError(emailInput, 'Vui lòng nhập email.');
    ok = false;
  } else if (!isValidEmail(email)) {
    setFieldError(emailInput, 'Email không đúng định dạng, ví dụ: ten@gmail.com');
    ok = false;
  }
  if (!password) {
    setFieldError(passwordInput, 'Vui lòng nhập mật khẩu.');
    ok = false;
  }
  return ok;
}

// Bước 3: điều hướng. Có ?next= thì quay lại trang trước đó; không có thì
// quản trị viên vào trang quản trị, người dùng thường về trang chủ.
async function redirectAfterLogin(user) {
  const next = getParam('next');
  if (next) return safeRedirect(next); // chỉ cho phép địa chỉ cùng website
  const snap = await getDoc(doc(db, 'users', user.uid));
  const isAdmin = snap.exists() && snap.data().role === 'admin';
  safeRedirect(isAdmin ? 'admin/works.html' : 'index.html');
}

// Bước 2: gửi form → gọi signInWithEmailAndPassword
form.addEventListener('submit', async (event) => {
  event.preventDefault(); // chặn trình duyệt tải lại trang
  alertBox.textContent = '';
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  if (!validate(email, password)) return;

  submitting = true;
  setBusy(submitBtn, true, 'Đang đăng nhập…');
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await redirectAfterLogin(credential.user);
  } catch (error) {
    alertBox.textContent = authErrorMessage(error); // ví dụ: "Email hoặc mật khẩu không đúng."
    submitting = false;
    setBusy(submitBtn, false);
  }
});

// Đã đăng nhập sẵn thì không cần ở lại trang này
initLayout().then(({ user }) => {
  if (user && !submitting) safeRedirect('index.html');
});
