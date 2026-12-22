// ===== Danh mục dùng chung (Thành viên 3) =====
// Gom một chỗ để mọi trang dùng cùng một cách viết, tránh "Huế" ở trang này, "TP Huế" ở trang khác.

export const GENRES = ['Truyện ngắn', 'Tiểu thuyết', 'Thơ', 'Kí – tùy bút', 'Kịch', 'Văn học dân gian'];

// Xếp theo thứ tự thời gian để bộ lọc hiển thị đúng trình tự lịch sử văn học
export const PERIODS = ['Văn học trung đại', 'Đầu thế kỷ XX – 1945', '1945 – 1975', 'Sau 1975'];

// 34 tỉnh, thành phố theo đơn vị hành chính từ ngày 1/7/2025
export const PROVINCES = [
  'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Cần Thơ', 'Đà Nẵng', 'Đắk Lắk', 'Điện Biên',
  'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Nội', 'Hà Tĩnh', 'Hải Phòng', 'Huế', 'Hưng Yên',
  'Khánh Hòa', 'Lai Châu', 'Lạng Sơn', 'Lào Cai', 'Lâm Đồng', 'Nghệ An', 'Ninh Bình', 'Phú Thọ',
  'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh', 'Thái Nguyên', 'Thanh Hóa',
  'TP. Hồ Chí Minh', 'Tuyên Quang', 'Vĩnh Long',
];

// Khung tọa độ hợp lệ: bao trọn đất liền, Hoàng Sa và Trường Sa
export const VN_BOUNDS = { minLat: 6, maxLat: 24, minLng: 102, maxLng: 118 };

// Trạng thái của một yêu cầu thêm địa danh
export const REQUEST_STATUS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Bị từ chối' };

export const EXCERPT_MAX = 1000; // số ký tự tối đa của một trích đoạn
export const REVIEW_MAX = 500; // số ký tự tối đa của một cảm nhận
