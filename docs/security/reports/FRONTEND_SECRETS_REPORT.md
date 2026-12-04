# Frontend Secrets Security Report

## Status: MITIGATED (staging verification pending)

## Findings

- Access JWT không còn được trả về cho frontend hoặc lưu trong `localStorage`/`sessionStorage`; backend đặt nó trong HttpOnly cookie `AAIR_ACCESS`.
- Vite build không tạo public source maps; local scanner kiểm tra 2 script và không tìm thấy `.map`.
- Frontend chỉ thấy `VITE_API_BASE_URL`, không thấy provider secret/API key trong client source.

## What's at risk

Bất kỳ XSS nào trong origin AAIR có thể đọc JWT từ `localStorage` và gọi API như người dùng cho đến khi token hết hạn. Token còn tồn tại sau khi đóng browser vì có bản persistent trong `localStorage`.

## What's already secure

- AI provider keys chỉ được dùng trong backend.
- `VITE_API_BASE_URL` là URL, không phải secret.
- Production build hiện không phát hành source map.

## Recommendations

1. Xác minh cookie `AAIR_ACCESS` có `HttpOnly`, `Secure`, `SameSite=Lax` trên staging.
2. Kiểm thử logout và CSRF trên staging với request cross-origin.
3. Kiểm tra bundle sau mỗi build để bảo đảm không xuất hiện secret hoặc `.map`.
