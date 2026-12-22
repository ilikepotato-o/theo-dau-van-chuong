// ===== Phiên đăng nhập và Route Guard (Thành viên 3) =====
import { auth, db, onAuthStateChanged, signOut, doc, getDoc } from './firebase-config.js';
import { pageUrl } from './utils.js';

let sessionPromise = null;

// Lấy phiên hiện tại: { user, profile }. Chưa đăng nhập thì user = null.
// Firebase cần chút thời gian để khôi phục phiên đã lưu, nên phải chờ onAuthStateChanged báo lần đầu.
// Kết quả được lưu lại (cache) để navbar và trang dùng chung, chỉ đọc Firestore một lần.
export function getSession() {
  if (!sessionPromise) {
    sessionPromise = new Promise((resolve) => {
      const stop = onAuthStateChanged(auth, async (user) => {
        stop(); // chỉ cần lần báo đầu tiên
        if (!user) return resolve({ user: null, profile: null });
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          resolve({ user, profile: snap.exists() ? snap.data() : null });
        } catch {
          resolve({ user, profile: null });
        }
      });
    });
  }
  return sessionPromise;
}

// Đường dẫn tới trang đăng nhập, kèm ?next= để đăng nhập xong quay lại đúng trang đang xem
export function loginUrl() {
  return pageUrl(`login.html?next=${encodeURIComponent(location.pathname + location.search)}`);
}

// Promise không bao giờ xong: dùng để dừng hẳn code của trang trong lúc trình duyệt chuyển trang
const STOP = () => new Promise(() => {});

// Route Guard: chưa đăng nhập thì chuyển về login.html, kèm ?next= để đăng nhập xong quay lại đúng trang
export async function requireAuth() {
  const session = await getSession();
  if (!session.user) {
    location.replace(loginUrl());
    return STOP();
  }
  return session;
}

// Chỉ quản trị viên mới ở lại trang. Lưu ý: đây chỉ là lớp giao diện,
// lớp bảo vệ thật nằm ở Security Rules trên máy chủ (người dùng thường gọi API cũng bị từ chối).
export async function requireAdmin() {
  const session = await requireAuth();
  if (!isAdmin(session)) {
    location.replace(pageUrl('index.html'));
    return STOP();
  }
  return session;
}

export function isAdmin(session) {
  return session?.profile?.role === 'admin';
}

export async function logout() {
  await signOut(auth);
  location.assign(pageUrl('index.html'));
}
