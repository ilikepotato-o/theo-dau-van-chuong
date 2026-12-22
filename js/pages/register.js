// ===== Trang đăng ký (Thành viên 1): tạo tài khoản Firebase Auth và hồ sơ trong Firestore =====
import {
  auth, db, createUserWithEmailAndPassword, updateProfile, doc, setDoc, serverTimestamp,
} from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { authErrorMessage } from '../auth-errors.js';
import { setFieldError, clearFieldErrors, setBusy } from '../ui.js';
import { isValidEmail, safeRedirect } from '../utils.js';

const form = document.getElementById('register-form');
const inputs = ['name', 'email', 'password', 'confirm'].map((id) => document.getElementById(id));
const [nameInput, emailInput, passwordInput, confirmInput] = inputs;
const submitBtn = document.getElementById('submit-btn');
const alertBox = document.getElementById('form-alert');
let submitting = false; // đang gửi form thì không tự chuyển trang

// Bước 1: kiểm tra từng ô; gom lỗi vào Map { ô nhập → câu thông báo }
function validate({ name, email, password, confirm }) {
  clearFieldErrors(form);
  const errors = new Map();
  if (name.length < 2) errors.set(nameInput, 'Họ tên cần ít nhất 2 ký tự.');
  if (!isValidEmail(email)) errors.set(emailInput, 'Email không đúng định dạng, ví dụ: ten@gmail.com');
  if (password.length < 8) errors.set(passwordInput, 'Mật khẩu cần ít nhất 8 ký tự.');
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.set(passwordInput, 'Mật khẩu cần có cả chữ cái và chữ số.');
  }
  if (confirm !== password) errors.set(confirmInput, 'Mật khẩu nhập lại không khớp.');
  errors.forEach((message, input) => setFieldError(input, message));
  return errors.size === 0;
}

// Bước 3: lưu hồ sơ vào users/{uid}. Vai trò luôn là 'user';
// Security Rules cũng chặn nếu ai đó cố gửi role 'admin' từ trình duyệt.
async function createProfile(user, name, email) {
  await updateProfile(user, { displayName: name });
  await setDoc(doc(db, 'users', user.uid), {
    displayName: name,
    email,
    role: 'user',
    createdAt: serverTimestamp(),
  });
}

// Bước 2: gửi form → tạo tài khoản → tạo hồ sơ → về trang chủ
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  alertBox.textContent = '';
  const data = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    password: passwordInput.value,
    confirm: confirmInput.value,
  };
  if (!validate(data)) return;

  submitting = true;
  setBusy(submitBtn, true, 'Đang tạo tài khoản…');
  try {
    const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
    await createProfile(credential.user, data.name, data.email);
    safeRedirect('index.html');
  } catch (error) {
    alertBox.textContent = authErrorMessage(error); // ví dụ: "Email này đã được dùng..."
    submitting = false;
    setBusy(submitBtn, false);
  }
});

// Đã đăng nhập sẵn thì không cần đăng ký
initLayout().then(({ user }) => {
  if (user && !submitting) safeRedirect('index.html');
});
