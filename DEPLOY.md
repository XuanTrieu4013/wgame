# Hướng dẫn Deploy WGAME lên Production (0đ, KHÔNG cần thẻ ngân hàng)

Hệ thống dùng **Vercel (Free)** + **Supabase Database & Storage (Free 1GB, đã tạo sẵn)** — chỉ cần đúng **4 biến môi trường** là chạy online ngay!

---

## Bước 1: Lấy khóa Supabase (`service_role`)
Project `wgame-portal` (`ebwiqhckrvcluqipilja`) đã được tạo sẵn ở Singapore, đã chạy đủ 10 bảng SQL và đã tạo sẵn bucket Storage `wgame-builds`.
1. Mở: https://supabase.com/dashboard/project/ebwiqhckrvcluqipilja/settings/api
2. Copy mục **`service_role`** (secret).

---

## Bước 2: Đẩy mã nguồn lên GitHub
Tạo 1 repository trống trên [github.com/new](https://github.com/new), rồi chạy trong thư mục `WGAME`:
```powershell
git remote add origin https://github.com/<ten-github-cua-ban>/<ten-repo>.git
git push -u origin main
```

---

## Bước 3: Deploy lên Vercel (chỉ cần 4 biến môi trường)
1. Vào [vercel.com](https://vercel.com) → **Add New → Project** → chọn repo GitHub vừa đẩy.
2. Trong mục **Environment Variables**, thêm đúng 4 biến sau:
   - `SESSION_SECRET` = `<chuỗi ngẫu nhiên dài ít nhất 32 ký tự>`
   - `ADMIN_EMAIL` = `xuantrieu652@gmail.com` *(hoặc email bạn muốn làm Admin)*
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://ebwiqhckrvcluqipilja.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = `<khóa service_role vừa copy ở Bước 1>`
3. Bấm **Deploy**!

---

## Bước 4: Đăng nhập Admin & Đăng game Unity đầu tiên
1. Mở link Vercel vừa deploy → vào `/auth` → **Đăng ký** tài khoản mới bằng đúng email đã điền ở `ADMIN_EMAIL`.
2. Hệ thống tự động cấp quyền **Admin Studio** cho bạn.
3. Vào `/admin/games/new` → kéo thả file `.zip` bản build Unity WebGL → bấm **Xuất bản Game**!

*(Sau này khi web đông người chơi và cần hơn 1GB lưu trữ, bạn chỉ cần thêm các biến `STORAGE_DRIVER=r2` + `R2_*` để chuyển sang Cloudflare R2 mà không phải sửa code.)*
