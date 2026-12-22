# Hướng dẫn cài đặt Firebase và chạy thử (Phần H)

Thời gian: khoảng 30–45 phút. Chỉ **một người** (nên là Thành viên 3, người phụ trách Security Rules) tạo project, rồi mời hai người còn lại.

## 1. Tạo project

1. Vào <https://console.firebase.google.com>, đăng nhập bằng tài khoản Google.
2. Bấm **Create a project** (Tạo dự án), đặt tên `theo-dau-van-chuong`.
3. Bước Google Analytics: tắt đi (không cần cho bài này) → **Create project**.
4. Mời 2 bạn còn lại: biểu tượng bánh răng → **Users and permissions** → **Add member** → nhập email Gmail của bạn → vai trò **Editor**.

Giữ project ở gói **Spark (miễn phí)**, KHÔNG nâng lên gói Blaze. Gói Spark không gắn thẻ thanh toán nên dù có ai lạm dụng thì cũng không phát sinh tiền, chỉ bị giới hạn lượt đọc/ghi mỗi ngày (xem mục Usage trong Firestore). Với bài tập lớn, giới hạn này dư dùng.

## 2. Bật đăng nhập bằng email

1. Menu trái → **Build** → **Authentication** → **Get started**.
2. Thẻ **Sign-in method** → chọn **Email/Password** → bật công tắc đầu tiên (Email/Password) → **Save**.
   Không bật "Email link (passwordless sign-in)".

Nếu quên bước này, trang đăng ký sẽ báo: "Đăng nhập bằng email chưa được bật trong Firebase Console."

## 3. Tạo Cloud Firestore

1. **Build** → **Firestore Database** → **Create database**. Nếu được hỏi phiên bản (edition), chọn **Standard**.
2. Location: chọn **asia-southeast1 (Singapore)**, gần Việt Nam nhất. Vị trí này KHÔNG đổi được về sau.
3. Chọn **Start in production mode** (chặn mọi truy cập cho tới khi dán rules) → **Create**.

## 4. Dán Security Rules

1. Firestore Database → thẻ **Rules**.
2. Xóa hết nội dung có sẵn, dán toàn bộ file `firestore.rules` trong dự án → **Publish**.
3. Thử nhanh bằng **Rules Playground** (nút ngay trên khung soạn rules), theo bảng ở Phần B:
   - Simulation type `get`, đường dẫn `works/chi-pheo`, tắt Authenticated → **Allow**.
   - Simulation type `create`, đường dẫn `works/abc`, bật Authenticated, uid bất kỳ → **Deny**.
   - Simulation type `create`, đường dẫn `users/uid-test`, Authenticated với uid `uid-test`, dữ liệu `{"role": "admin"}` → **Deny**.

Mỗi lần sửa `firestore.rules` trong code thì phải dán lại và Publish; Firebase không tự đọc file trong repo.

## 5. Lấy cấu hình web và dán vào code

1. Biểu tượng bánh răng → **Project settings** → thẻ **General** → mục **Your apps** → bấm biểu tượng web `</>`.
2. App nickname: `theo-dau-van-chuong-web`. KHÔNG tích "Firebase Hosting" (nhóm dùng GitHub Pages) → **Register app**.
3. Firebase hiện đoạn `const firebaseConfig = { ... }`. Chép 6 dòng giá trị (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId) thay vào các chỗ `DAN_...` / `TEN-PROJECT` trong `js/firebase-config.js`.
4. Chỉ cần chép phần cấu hình. Dòng `import` trong đoạn mã Firebase hiện ra thì bỏ qua, vì `firebase-config.js` đã có sẵn.

## 6. Chạy thử bằng VS Code + Live Server

1. Cài VS Code, rồi cài extension **Live Server** (tác giả Ritwick Dey).
2. Mở thư mục dự án trong VS Code → chuột phải `index.html` → **Open with Live Server**.
3. Trình duyệt mở `http://127.0.0.1:5500/index.html`.

**Vì sao không bấm đúp mở thẳng file HTML?** Khi mở bằng `file:///...`, trình duyệt coi trang không có nguồn gốc (origin là `null`). Các file JavaScript dạng module (`<script type="module">`, `import ... from`) bắt buộc phải được tải qua máy chủ web theo chính sách CORS, nên trình duyệt chặn và Console báo lỗi kiểu *"Access to script ... from origin 'null' has been blocked by CORS policy"*. Live Server tạo một máy chủ web nhỏ trên máy để khắc phục việc này.

## 7. Tạo tài khoản quản trị

1. Mỗi thành viên mở `register.html`, tự đăng ký một tài khoản.
2. Vào Firebase Console → Firestore Database → thẻ **Data** → collection `users` → bấm vào document của từng người → sửa trường `role` từ `user` thành `admin` → **Update**.
3. Đăng xuất rồi đăng nhập lại trên web: menu sẽ hiện thêm "QL tác phẩm" và "Duyệt yêu cầu".

Trên website không có nút nào tự nâng quyền, và Security Rules chặn việc tự ghi `role: "admin"`. Firebase Console thì được phép vì đó là quyền của chủ project. Đây là một ý hay để trình bày khi bảo vệ.

## 8. Nạp dữ liệu mẫu

Đăng nhập tài khoản quản trị → mở `http://127.0.0.1:5500/tools/seed.html` → làm theo `docs/huong-dan-du-lieu.md`.

## 9. Về apiKey trong `firebase-config.js`

**apiKey của Firebase web không phải mật khẩu.** Nó chỉ cho Google biết trang web đang gọi tới project nào, và ai mở trang web cũng xem được key này trong mã nguồn trình duyệt. Vì vậy `firebase-config.js` vẫn được đưa lên GitHub, nếu không GitHub Pages sẽ không chạy. Dữ liệu được bảo vệ bằng:

1. **Security Rules:** ai cũng có key nhưng chỉ làm được những gì rules cho phép.
2. **Giới hạn key theo tên miền** (nên làm sau khi có link GitHub Pages):
   - Vào <https://console.cloud.google.com> → chọn đúng project → **APIs & Services** → **Credentials**.
   - Mở key có tên **Browser key (auto created by Firebase)**.
   - **Application restrictions** → **Websites** → thêm từng dòng:
     `http://127.0.0.1:5500/*`, `http://localhost:5500/*`, `https://TEN-GITHUB.github.io/*`
   - **Save**, đợi vài phút rồi thử lại web. Nếu đăng nhập báo lỗi key, kiểm tra lại đúng địa chỉ đang chạy đã có trong danh sách chưa.
3. **Gói Spark miễn phí:** không gắn thanh toán nên không thể phát sinh chi phí.

**Tuyệt đối không đưa lên GitHub:** file *service account* (tên kiểu `...-firebase-adminsdk-xxxxx.json`, tải ở Project settings → Service accounts). File đó chứa khóa riêng có toàn quyền và bỏ qua mọi Security Rules. Bài này không cần dùng tới file đó; `.gitignore` cũng đã chặn sẵn.

## 10. Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách sửa |
|---|---|---|
| Trang trắng, Console báo CORS / origin 'null' | Mở file trực tiếp | Dùng Live Server |
| "Bạn không có quyền thực hiện thao tác này." | Chưa Publish rules, hoặc tài khoản chưa là admin | Làm lại mục 4 và 7 |
| Console báo lỗi có chữ `api-key-not-valid` | Dán sai cấu hình | Chép lại mục 5 |
| Bản đồ không hiện | Mất mạng, hoặc khung bản đồ bị ẩn khi tạo | Kiểm tra mạng; xem Console |
| Đăng nhập được ở máy nhưng lỗi trên github.io | Thiếu tên miền ở giới hạn key | Thêm tên miền ở mục 9 |
