# Lớp Mình

Trang cho học sinh xem đề checkpoint (buổi 5 · 9 · 14 · Trial), slide, sản phẩm cuối khoá, tài nguyên môn học. Trang quản trị `#/admin`: đồng bộ lớp từ salary-tracker, giao đề theo lực học, sửa giao diện kiểu builder, báo cáo.

React 19 · Vite · Tailwind 4 · Motion · Lenis · canvas-confetti · Recharts · Firebase.

## Chạy

```
npm install
cp .env.example .env.local   # điền cấu hình Firebase CHUNG project với salary-tracker
npm run dev
```

Không có `.env.local` → chế độ demo (dữ liệu lưu trong trình duyệt).

## Firebase

1. Mở `firestore.hub.rules`, thay `OWNER_UID`, dán các khối `match` vào Rules hiện có của project salary-tracker → Publish.
2. Vào `#/admin`, đăng nhập tài khoản chủ → bấm **Đồng bộ từ Salary Tracker**. Lớp mới mặc định ẩn; bật “Hiện” để học sinh thấy.

## Deploy GitHub Pages

Thêm 6 biến trong `.env.example` vào Settings → Secrets → Actions, bật Pages = GitHub Actions, push lên `main`.
