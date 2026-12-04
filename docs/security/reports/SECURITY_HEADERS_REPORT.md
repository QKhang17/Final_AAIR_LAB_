# Security Headers Security Report

## Status: VERIFIED LOCALLY (CSP enforcing); production/CDN verification pending

## Findings

Kiểm tra runtime local trên `http://127.0.0.1:5173` xác nhận response trả `Content-Security-Policy` **enforcing** (không phải `Content-Security-Policy-Report-Only`). Các header `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` và `Referrer-Policy: strict-origin-when-cross-origin` cũng có mặt.

- PASS: CSP enforcing có `default-src`, hash inline code, `object-src 'none'`, `base-uri`, `form-action`, `frame-ancestors`, và allowlist fetch exact.
- PASS: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` và static asset headers.
- HSTS bị bỏ qua vì target local HTTP.

Backend `SecurityConfig` và Vite/`_headers` đều đặt CSP enforcing. Caddy đọc policy sinh ra từ `dist/_headers` khi khởi động. Production/CDN vẫn cần được scan sau deploy vì proxy/CDN có thể ghi đè header.

## What's at risk

Rủi ro còn lại nằm ở cấu hình hosting/CDN: nếu header bị ghi đè hoặc không được gửi cho static files thì clickjacking, MIME sniffing và XSS impact sẽ tăng. HSTS/headers production còn chưa được xác minh.

## What's already secure

PDF route tự set `Cache-Control: no-store` và `X-Content-Type-Options`, nhưng đây không thay thế global/static headers.

## Recommendations

1. Giữ mirror headers ở reverse proxy/CDN cho static files và không đổi CSP thành report-only.
2. Đặt `VITE_API_BASE_URL` production là API origin cụ thể; không dùng bare `https:` hoặc wildcard.
3. Re-scan HTML, API và static asset trên staging/production sau mỗi thay đổi CSP.
4. Bật HSTS chỉ khi toàn bộ domain/subdomain production dùng HTTPS.
