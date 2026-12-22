# Theo dấu văn chương

**Đề tài:** Xây dựng website bản đồ văn học Việt Nam: tra cứu tác phẩm theo địa danh

Website gắn mỗi tác phẩm văn học Việt Nam với các địa danh trên bản đồ. Người dùng khám phá văn học theo không gian, xem chi tiết tác phẩm, viết cảm nhận, lưu tác phẩm vào "Hành trình văn học" của mình và gửi đề xuất địa danh mới. Quản trị viên duyệt đề xuất trước khi địa danh hiện lên bản đồ.

**Link demo:** https://TEN-GITHUB.github.io/theo-dau-van-chuong/

## Thành viên và phân công

| Thành viên | Họ tên | Trang phụ trách | Phần dùng chung |
|---|---|---|---|
| TV1 – Giao diện & Xác thực | [Họ tên] | `index.html`, `login.html`, `register.html`, `admin/works.html` | `global.css`, `firebase-config.js`, `navbar.js`, `work-card.js`, `auth-errors.js`, `tools/seed.html` |
| TV2 – Nghiệp vụ chính | [Họ tên] | `explore.html`, `detail.html`, `favorites.html` | `utils.js`, `ui.js`, `map-helpers.js`, `basemap.js`, `data.js`, `place-card.js` |
| TV3 – Cá nhân & CRUD | [Họ tên] | `profile.html`, `manage.html`, `create-edit.html`, `admin/requests.html` | `auth-guard.js`, `constants.js`, `firestore.rules` |

## Chức năng chính

- Bản đồ nền tiếng Việt (tên nước, tỉnh, sông, biển ưu tiên tên tiếng Việt), có cờ và nhãn quần đảo Hoàng Sa, Trường Sa thuộc Việt Nam, nhãn Biển Đông.
- Tìm kiếm không dấu (gõ "chi pheo" ra "Chí Phèo"), lọc theo giai đoạn, thể loại, tỉnh/thành; sắp xếp theo tên hoặc năm.
- Mỗi địa danh tách "tên trong truyện" và "nguyên mẫu ngoài đời", ghi tỉnh theo 34 đơn vị hành chính từ 1/7/2025.
- Đăng ký, đăng nhập bằng Firebase Authentication; Route Guard cho trang cần đăng nhập và trang quản trị.
- Cảm nhận và chấm sao (mỗi người một cảm nhận cho mỗi tác phẩm), hành trình văn học có tính quãng đường bằng công thức Haversine.
- Luồng đề xuất: người dùng gửi yêu cầu → quản trị viên duyệt hoặc từ chối kèm lý do → địa danh hiện trên bản đồ.
- Bảo mật: Firestore Security Rules, chống XSS (không dùng `innerHTML` với dữ liệu người dùng), chống Open Redirect, mật khẩu do Firebase quản lý.

## Công nghệ

HTML, CSS, JavaScript thuần (ES Modules) · Firebase Authentication · Cloud Firestore · Leaflet + MapLibre (nền vector OpenFreeMap, tự quay về OpenStreetMap khi lỗi) · Nominatim (gợi ý tên địa phương) · GitHub Pages.

## Chạy thử trên máy

1. Làm theo `docs/huong-dan-firebase.md` để tạo project Firebase và điền `js/firebase-config.js`.
2. Mở thư mục bằng VS Code → chuột phải `index.html` → **Open with Live Server**. Không mở trực tiếp file HTML (xem lý do trong hướng dẫn).
3. Nạp dữ liệu mẫu theo `docs/huong-dan-du-lieu.md`.

## Cấu trúc thư mục

```
├── *.html                9 trang chính
├── admin/                2 trang quản trị
├── tools/seed.html       công cụ nạp dữ liệu mẫu
├── css/global.css        CSS dùng chung
├── js/
│   ├── firebase-config.js, auth-guard.js, utils.js, ui.js, map-helpers.js, basemap.js, data.js, constants.js, auth-errors.js
│   ├── components/       navbar, thẻ tác phẩm, khối địa danh
│   ├── pages/            JS riêng của từng trang
│   └── tools/            JS của công cụ nạp dữ liệu
├── data/                 dữ liệu mẫu (mỗi thành viên một file)
├── docs/                 hướng dẫn Firebase, GitHub, dữ liệu
└── firestore.rules       Security Rules
```

## Nguồn dữ liệu

- Bản đồ nền: [OpenFreeMap](https://openfreemap.org) © [OpenMapTiles](https://www.openmaptiles.org/), dữ liệu © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Trích đoạn tác phẩm ghi nguồn ngay dưới mỗi đoạn trích; tóm tắt do nhóm tự viết.
