# Lớp Mình

Trang cho học sinh xem đề checkpoint (buổi 5 · 9 · 14 · Trial), slide, sản phẩm cuối khoá, tài nguyên môn học. Trang quản trị `#/admin`: đồng bộ lớp từ salary-tracker, giao đề theo lực học, sửa giao diện kiểu builder, báo cáo.

React 19 · Vite · Tailwind 4 · Motion · Lenis · canvas-confetti · Recharts · Firebase.

## Chạy

```
npm install
cp .env.example .env.local   # điền 2 cấu hình: project Lớp Mình + project salary-tracker
npm run dev
```

Không có `.env.local` → chế độ demo (dữ liệu lưu trong trình duyệt).

## Firebase (2 project)

- **Project Lớp Mình (mới):** bật Authentication Email/Password, tạo tài khoản admin, bật Firestore, dán `firestore.hub.rules` (thay `OWNER_UID` bằng UID admin project này) → Publish.
- **Project salary-tracker:** không sửa gì. Chỉ bị đọc khi bấm **Đồng bộ** (số lớp + 1 lượt đọc/lần).
- Admin dùng cùng email/mật khẩu ở 2 project thì đăng nhập 1 lần là đồng bộ được; khác thì web hỏi đăng nhập Salary Tracker khi đồng bộ.
- Lớp mới đồng bộ về mặc định ẩn; bật “Hiện” để học sinh thấy.

## Deploy GitHub Pages

Cần [GitHub CLI](https://cli.github.com) và đã `gh auth login`. Điền `.env.local` xong rồi chạy:

```
npm run github:publish
```

Lệnh tự: tạo repo `lop-minh` (đổi tên: `REPO_NAME=ten-khac npm run github:publish`), nạp secrets từ `.env.local`, bật Pages = GitHub Actions, push. Các lần sau chỉ cần `git push` (hoặc chạy lại lệnh trên). Đổi `.env.local` thì chạy `npm run github:secrets`.

Sau lần đầu: Firebase Console → Authentication → Settings → Authorized domains → thêm `congnc-mindx.github.io` cho cả 2 project.

Workflow: push `main` → kiểm tra secrets → build → deploy. Pull request chỉ build để kiểm tra, không deploy. Dùng HashRouter + `base: "./"` nên không lỗi 404 khi tải lại trang, đổi tên repo vẫn chạy.
