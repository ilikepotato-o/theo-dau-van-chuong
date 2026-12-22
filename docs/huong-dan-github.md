# Hướng dẫn GitHub cho nhóm 3 người (Phần I)

Quy ước trong hướng dẫn: `TEN-GITHUB` là tên tài khoản GitHub của **Thành viên 1** (người tạo repository). Các lệnh gõ trong **Terminal** của VS Code (menu Terminal → New Terminal), hoặc Git Bash trên Windows.

## 1. Cài đặt (cả 3 người)

1. Tạo tài khoản tại <https://github.com> (nếu chưa có).
2. Cài Git: <https://git-scm.com/downloads> → bấm Next đến hết. Bản Windows có sẵn **Git Credential Manager**, lần đầu push sẽ mở trình duyệt để đăng nhập GitHub.
3. Kiểm tra và khai báo tên, email (email phải là email của tài khoản GitHub, nếu không GitHub sẽ không tính commit cho bạn):

```bash
git --version
git config --global user.name "Nguyễn Văn An"
git config --global user.email "email-dang-ky-github@gmail.com"
```

GitHub không nhận mật khẩu tài khoản khi push. Hãy đăng nhập qua cửa sổ trình duyệt mà Git mở ra, hoặc dùng Personal Access Token (Settings → Developer settings → Personal access tokens).

## 2. Thành viên 1 tạo repository và đẩy code lần đầu

1. Trên GitHub: nút **+** → **New repository** → tên `theo-dau-van-chuong` → chọn **Public** (GitHub Pages miễn phí chỉ chạy với repo Public) → KHÔNG tích "Add a README" (dự án đã có sẵn) → **Create repository**.
2. **Settings** → **Collaborators** → **Add people** → nhập tên GitHub của Thành viên 2 và 3. Hai bạn vào email bấm **Accept invitation**.
3. Giải nén file zip, mở thư mục trong VS Code, điền cấu hình Firebase (Phần H) rồi chạy:

```bash
git init
git add .
git commit -m "chore: khởi tạo dự án Theo dấu văn chương"
git branch -M main
git remote add origin https://github.com/TEN-GITHUB/theo-dau-van-chuong.git
git push -u origin main
```

## 3. Thành viên 2 và 3 lấy code về

```bash
git clone https://github.com/TEN-GITHUB/theo-dau-van-chuong.git
cd theo-dau-van-chuong
```

Sau đó mở thư mục `theo-dau-van-chuong` trong VS Code.

## 4. Quy trình làm việc hằng ngày (ai cũng làm giống nhau)

Không ai sửa trực tiếp trên nhánh `main`. Mỗi việc làm trên một nhánh riêng, xong thì tạo Pull Request để bạn khác xem rồi mới gộp vào `main`.

**Bước 1. Lấy code mới nhất và tạo nhánh**

```bash
git switch main
git pull
git switch -c feature/tv2-explore-loc-tinh
```

Tên nhánh: `feature/tv<số>-<việc>` cho tính năng, `fix/tv<số>-<lỗi>` cho sửa lỗi, `data/tv<số>-<nội dung>` cho dữ liệu.

**Bước 2. Sửa code, chạy thử bằng Live Server, rồi commit**

```bash
git status
git add explore.html js/pages/explore.js
git commit -m "feat(explore): thêm lọc theo tỉnh, thành"
```

Nên `git add` đúng file mình sửa, tránh `git add .` khi chưa xem `git status`. Commit nhỏ, mỗi commit một việc.

**Bước 3. Đẩy nhánh lên GitHub**

```bash
git push -u origin feature/tv2-explore-loc-tinh
```

**Bước 4. Tạo Pull Request (PR)**

Vào trang repo → bấm **Compare & pull request** → viết tiêu đề và mô tả đã làm gì, đã thử những gì → mục **Reviewers** chọn một bạn khác → **Create pull request**.

**Bước 5. Review và gộp**

Người được nhờ review mở thẻ **Files changed**, đọc code và chạy thử nếu cần. Ổn thì bấm **Approve**, rồi bấm **Merge pull request** → **Confirm merge** → **Delete branch**.

**Bước 6. Cả nhóm cập nhật lại**

```bash
git switch main
git pull
```

Gợi ý: vào **Settings** → **Branches** → **Add branch protection rule** (hoặc **Rulesets**) cho nhánh `main`, bật "Require a pull request before merging". Khi đó GitHub chặn việc push thẳng vào `main`.

## 5. Quy ước đặt tên commit

Dạng: `loại(phạm vi): mô tả ngắn bằng tiếng Việt`

| Loại | Dùng khi | Ví dụ |
|---|---|---|
| `feat` | Thêm chức năng | `feat(detail): thêm chấm sao cho cảm nhận` |
| `fix` | Sửa lỗi | `fix(login): sửa thông báo khi sai mật khẩu` |
| `style` | Sửa giao diện, CSS | `style(global): chỉnh khoảng cách thẻ trên điện thoại` |
| `data` | Thêm, sửa dữ liệu | `data(tv3): thêm 4 tác phẩm vùng Nam Bộ` |
| `docs` | Tài liệu, README | `docs: cập nhật hướng dẫn chạy thử` |
| `chore` | Việc lặt vặt, cấu hình | `chore: cập nhật .gitignore` |

## 6. Xử lý xung đột (conflict)

Xung đột xảy ra khi hai người sửa cùng một chỗ trong cùng một file, ví dụ cả TV1 và TV3 cùng sửa `css/global.css`.

**Cách xử lý** (người có PR bị báo "This branch has conflicts"):

```bash
git switch main
git pull
git switch feature/tv3-css-yeu-cau
git merge main
```

Git báo `CONFLICT (content): Merge conflict in css/global.css`. Mở file trong VS Code sẽ thấy:

```
<<<<<<< HEAD
.status { padding: 4px 10px; }
=======
.status { padding: 2px 8px; font-size: .8rem; }
>>>>>>> main
```

Phần trên `=======` là của bạn, phần dưới là bản đã có trên `main`. VS Code có nút **Accept Current / Accept Incoming / Accept Both**. Chọn hoặc sửa tay cho đúng, xóa hết các dòng `<<<<<<<`, `=======`, `>>>>>>>`, chạy thử lại, rồi:

```bash
git add css/global.css
git commit -m "fix: gộp xung đột global.css"
git push
```

**Cách tránh xung đột:**
- File dùng chung có người phụ trách (Phần A). Muốn sửa file của người khác thì báo trước trong nhóm.
- CSS riêng của trang nào thì thêm vào cuối mục tương ứng trong `global.css`, đừng sửa lan sang mục khác.
- Mỗi người nhập dữ liệu vào file `data/seed-tv<số>.json` của mình.
- `git pull` trên `main` mỗi khi bắt đầu làm; PR nhỏ và gộp sớm, đừng để nhánh sống quá vài ngày.

## 7. Đưa web lên GitHub Pages để có link demo

1. Repo → **Settings** → **Pages**.
2. **Build and deployment** → Source: **Deploy from a branch** → Branch: **main**, thư mục **/ (root)** → **Save**.
3. Đợi 1–3 phút (theo dõi ở thẻ **Actions**). Link web: `https://TEN-GITHUB.github.io/theo-dau-van-chuong/`
4. Mỗi lần gộp PR vào `main`, GitHub tự cập nhật lại trang.
5. Báo cho Firebase biết tên miền mới:
   - Firebase Console → **Authentication** → **Settings** → **Authorized domains** → **Add domain** → `TEN-GITHUB.github.io`.
   - Thêm `https://TEN-GITHUB.github.io/*` vào giới hạn API key (Phần H, mục 9).

File `.nojekyll` trong dự án báo GitHub Pages phục vụ nguyên các file, không xử lý thêm. Đừng xóa file này.

## 8. Lịch sử commit thể hiện đóng góp của từng người

Giảng viên có thể xem lịch sử commit để biết ai làm phần nào, nên:

- **Mỗi người tự commit và push code của mình từ máy mình**, bằng tài khoản của mình. Không gửi file qua Zalo cho một người push hộ.
- Dùng đúng email GitHub trong `git config` (mục 1), nếu không commit sẽ không hiện ảnh đại diện và không được tính.
- Xem thống kê: repo → **Insights** → **Contributors**. Có thể chụp màn hình trang này đưa vào báo cáo.
- Xem bằng lệnh:

```bash
git shortlog -sn                      # số commit của từng người
git log --oneline --author="Nguyễn Văn An"   # các commit của một người
```

## 9. Những thứ KHÔNG đưa lên GitHub

`.gitignore` đã chặn sẵn: thư mục `node_modules/`, file hệ thống (`.DS_Store`, `Thumbs.db`), file `.env` và file service account của Firebase (`*firebase-adminsdk*.json`). Trước khi commit, luôn xem `git status` để chắc không có file lạ.
