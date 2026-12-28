# WGAME — Cổng Game Unity WebGL

Trang web đăng tải và chơi game **Unity WebGL** (<100MB) với:
- **Khu vực Người chơi:** Hỗ trợ cả **Khách vãng lai** (chơi ngay) và **Người chơi đăng nhập** (Yêu thích, Lịch sử đã chơi, Bình luận & Chấm điểm, Bảng xếp hạng, Cloud Save).
- **Khu vực Quản trị (`/admin`):** Quản lý kho game, kéo thả file `.zip` Unity WebGL (tự giải nén trên trình duyệt, tự gắn đúng header `.br` / `.gz` / `application/wasm`), kiểm duyệt bình luận & điểm số.
- **Unity WebGL Bridge SDK (`unity-sdk/`):** Gắn vào project Unity để đồng bộ Leaderboard và Cloud Save.

## Chạy thử trên máy (Local)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

### Tài khoản thử nghiệm mặc định (Local Mode)
- **Admin:** `admin@wgame.local` / `admin123`
- **Người chơi:** `player@wgame.local` / `player123`

## Đưa lên mạng (Production: Vercel + Supabase + Cloudflare R2)
1. Tạo project trên **Supabase** và chạy file SQL tại `supabase/schema.sql`.
2. Tạo bucket trên **Cloudflare R2**, bật Public Access (hoặc gắn custom domain) và cấu hình CORS cho phép `PUT` từ tên miền trang web của bạn.
3. Sao chép `.env.example` thành `.env.local` (hoặc cấu hình trên Vercel Environment Variables) với các khóa Supabase và R2.
