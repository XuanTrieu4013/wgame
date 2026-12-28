# Hướng dẫn Deploy WGAME lên Production (Vercel + Supabase + Cloudflare R2)

Hệ thống đã tích hợp sẵn **Supabase PostgreSQL Adapter** và **Cloudflare R2 Presigned Upload** — chỉ cần làm theo 4 bước sau (~10 phút) là trang web chạy online hoàn toàn miễn phí!

---

## Bước 1: Tạo Database trên Supabase (Miễn phí)
1. Vào [supabase.com](https://supabase.com) → **New Project** (chọn Region gần Việt Nam như `Singapore`).
2. Vào mục **SQL Editor** → tạo query mới → dán toàn bộ nội dung file `supabase/schema.sql` và bấm **Run**.
3. Vào **Project Settings → API** và lưu lại 2 giá trị:
   - `Project URL` → dùng cho `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key (secret) → dùng cho `SUPABASE_SERVICE_ROLE_KEY`

---

## Bước 2: Tạo Kho chứa Game trên Cloudflare R2 (Miễn phí băng thông tải ra)
1. Vào [dash.cloudflare.com](https://dash.cloudflare.com) → **R2 Object Storage** → **Create bucket** tên `wgame-builds`.
2. Trong tab **Settings** của bucket:
   - Bật **Public Development URL** (hoặc gắn Custom Domain như `cdn.tenmiencuaban.com`) → lưu lại URL cho `NEXT_PUBLIC_R2_PUBLIC_URL`.
   - Mục **CORS Policy** → dán cấu hình sau để trang Admin trên Vercel có thể upload file Unity `.zip` giải nén trực tiếp lên R2:
```json
[
  {
    "AllowedOrigins": [
      "https://*.vercel.app",
      "https://tenmiencuaban.com"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```
3. Quay lại trang R2 chính → **Manage R2 API Tokens → Create API Token** (chọn quyền **Object Read & Write** cho bucket `wgame-builds`) → lưu lại:
   - `Account ID` → `R2_ACCOUNT_ID`
   - `Access Key ID` → `R2_ACCESS_KEY_ID`
   - `Secret Access Key` → `R2_SECRET_ACCESS_KEY`

---

## Bước 3: Đẩy mã nguồn lên GitHub & Deploy lên Vercel
1. Khởi tạo Git và đẩy thư mục `WGAME` lên 1 repository trên GitHub:
```powershell
git init
git add .
git commit -m "Initial WGAME Unity WebGL Portal"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```
2. Vào [vercel.com](https://vercel.com) → **Add New → Project** → chọn repository GitHub vừa đẩy.
3. Trong mục **Environment Variables**, thêm đầy đủ các biến sau:
   - `SESSION_SECRET`: chuỗi ngẫu nhiên dài (ít nhất 32 ký tự)
   - `ADMIN_EMAIL`: email của bạn (tài khoản đăng ký bằng email này sẽ **tự động là Admin**)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `STORAGE_DRIVER` = `r2`
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_NAME` = `wgame-builds`
   - `NEXT_PUBLIC_R2_PUBLIC_URL`
4. Bấm **Deploy**!

---

## Bước 4: Đăng nhập Admin & Đăng game Unity đầu tiên
1. Mở link Vercel vừa deploy → vào `/auth` → **Đăng ký** tài khoản mới bằng đúng email đã điền ở `ADMIN_EMAIL`.
2. Hệ thống tự động cấp quyền **Admin Studio** cho bạn!
3. Vào `/admin/games/new` → kéo thả file `.zip` bản build Unity WebGL → bấm **Xuất bản Game**.
