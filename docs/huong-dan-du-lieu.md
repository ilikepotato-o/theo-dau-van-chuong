# Hướng dẫn nhập dữ liệu (Phần G)

## 1. Các file dữ liệu

| File | Ai sửa | Nội dung |
|---|---|---|
| `data/seed.json` | Cả nhóm (sửa chung, báo nhau trước khi sửa) | 10 tác phẩm mẫu trong SGK Ngữ văn |
| `data/seed-tv1.json` | Chỉ Thành viên 1 | 10 tác phẩm vùng Bắc Bộ và Đông Bắc |
| `data/seed-tv2.json` | Chỉ Thành viên 2 | 10 tác phẩm vùng Tây Bắc, Việt Bắc và Bắc Trung Bộ |
| `data/seed-tv3.json` | Chỉ Thành viên 3 | 10 tác phẩm vùng Nam Trung Bộ, Tây Nguyên và Nam Bộ |

Mỗi người một file nên khi gộp code trên GitHub sẽ không bị xung đột. Chia theo vùng để không nhập trùng tác phẩm. Đầu mỗi file có danh sách gợi ý tác phẩm để tìm hiểu; nhóm tự kiểm chứng bối cảnh trước khi nhập.

## 2. Việc phải làm với 10 tác phẩm mẫu

10 tác phẩm trong `seed.json` đã có tên, tác giả, năm, thể loại, giai đoạn và tóm tắt (nhóm tự viết lại cho hay hơn nếu muốn). Còn thiếu 3 thứ, công cụ nạp sẽ hiện thành **cảnh báo**:

1. **Trích đoạn** (`excerpt`): chép đúng từ SGK hoặc sách in, tối đa 1000 ký tự, nên chọn đoạn tả chính địa danh đó.
2. **Nguồn** (`source`): thay dòng `CẦN BỔ SUNG...` bằng tên sách, nhà xuất bản, năm, trang. Ví dụ: `Ngữ văn 11, tập 1, NXB Giáo dục Việt Nam, 2020, tr. 144`.
3. **Tọa độ** (`lat`, `lng`): mọi tọa độ mẫu đều là ước lượng (`"accuracy": "approx"`). Kiểm chứng xong thì đổi thành `"exact"`. Với địa danh hư cấu không có nguyên mẫu rõ ràng thì giữ `approx`.

Các trường `_kiemChung` là ghi chú riêng cho nhóm, công cụ nạp tự bỏ qua.

## 3. Cách lấy tọa độ

- **Google Maps:** chuột phải vào vị trí → bấm dòng số đầu tiên (ví dụ `20.5212, 106.1003`) để sao chép. Số trước là `lat` (vĩ độ), số sau là `lng` (kinh độ).
- **OpenStreetMap:** chuột phải → "Hiển thị địa chỉ"; tọa độ hiện ở thanh bên trái.
- Lấy 4 đến 6 chữ số sau dấu chấm là đủ chính xác.
- `province` phải là tên tỉnh MỚI (34 tỉnh, thành từ 1/7/2025), viết đúng như trong `js/constants.js`. Ví dụ Lý Nhân (Hà Nam cũ) → `Ninh Bình`; Mai Châu (Hòa Bình cũ) → `Phú Thọ`.

## 4. Mẫu một tác phẩm

```json
{
  "id": "ten-khong-dau",
  "title": "Tên tác phẩm",
  "author": "Tác giả",
  "genre": "Truyện ngắn",
  "period": "1945 – 1975",
  "year": 1960,
  "summary": "3 đến 6 câu tóm tắt do nhóm tự viết.",
  "coverUrl": "",
  "inTextbook": true,
  "featured": false,
  "places": [
    {
      "storyName": "tên địa danh trong tác phẩm",
      "realName": "nguyên mẫu ngoài đời, để rỗng nếu chưa rõ",
      "province": "Hà Nội",
      "lat": 21.0285,
      "lng": 105.8542,
      "fictional": false,
      "accuracy": "exact",
      "excerpt": "Trích đoạn chép từ sách.",
      "source": "Tên sách, NXB, năm, trang"
    }
  ]
}
```

Lưu ý cú pháp JSON: các tác phẩm trong mảng `works` cách nhau bằng dấu phẩy, phần tử cuối cùng KHÔNG có dấu phẩy. Chuỗi dùng dấu nháy kép `"`. Nếu sai cú pháp, công cụ nạp sẽ báo đúng tên file bị lỗi. VS Code cũng gạch đỏ chỗ sai.

## 5. Nạp vào Firestore

1. Chạy web bằng Live Server, đăng nhập bằng tài khoản quản trị.
2. Mở `tools/seed.html` (gõ thẳng địa chỉ, công cụ không có trên menu).
3. Bấm **1. Đọc và kiểm tra**. Sửa hết cột **Lỗi** (chữ đỏ) thì nút nạp mới mở. Cột **Cảnh báo** vẫn cho nạp, nhưng phải xử lý hết trước khi nộp bài.
4. Bấm **2. Nạp vào Firestore**.

Nạp lại sẽ GHI ĐÈ tác phẩm cùng `id`, kể cả các địa danh đã được duyệt qua yêu cầu. Vì vậy, sau khi bắt đầu duyệt yêu cầu thật, đừng nạp lại tác phẩm đó nữa (hoặc chép địa danh đã duyệt vào file JSON trước).

## 6. Nguyên tắc trích dẫn

- Chỉ trích đoạn ngắn (vài câu đến một đoạn), đủ để minh họa địa danh, luôn ghi nguồn.
- Không bịa trích đoạn, không chép từ trang web không rõ nguồn gốc.
- Tóm tắt do nhóm tự viết bằng lời của mình.
