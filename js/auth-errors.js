// ===== Đổi mã lỗi Firebase Auth thành thông báo tiếng Việt (Thành viên 1) =====
// Sai email và sai mật khẩu dùng CHUNG một câu, để kẻ xấu không dò được email nào đã đăng ký.
const MESSAGES = {
  'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.',
  'auth/wrong-password': 'Email hoặc mật khẩu không đúng.',
  'auth/user-not-found': 'Email hoặc mật khẩu không đúng.',
  'auth/invalid-email': 'Email không đúng định dạng.',
  'auth/missing-password': 'Vui lòng nhập mật khẩu.',
  'auth/user-disabled': 'Tài khoản này đã bị khóa. Hãy liên hệ quản trị viên.',
  'auth/too-many-requests': 'Bạn thử sai quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
  'auth/email-already-in-use': 'Email này đã được dùng để đăng ký tài khoản khác.',
  'auth/weak-password': 'Mật khẩu quá yếu, hãy dùng ít nhất 8 ký tự gồm cả chữ và số.',
  'auth/network-request-failed': 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  'auth/operation-not-allowed': 'Đăng nhập bằng email chưa được bật trong Firebase Console.',
};

export function authErrorMessage(error) {
  console.error(error); // vẫn in lỗi gốc ra Console để nhóm gỡ lỗi
  return MESSAGES[error?.code] || 'Có lỗi xảy ra, vui lòng thử lại.';
}
