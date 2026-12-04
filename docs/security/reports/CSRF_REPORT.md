# CSRF Security Report

## Status: MITIGATED (staging verification pending)

## Findings

- API hiện dùng access cookie HttpOnly; bearer header chỉ còn là compatibility path cho client gọi thủ công.
- Spring Security CSRF protection đã bật bằng `CookieCsrfTokenRepository`; frontend lấy token từ `/api/auth/csrf` và gửi `X-XSRF-TOKEN` cho mọi request ghi dữ liệu.

## What's at risk

CSRF được kiểm soát bằng token kép; CSP production đã chuyển sang hash cho inline legacy code và không còn `unsafe-inline`.

## What's already secure

- Session policy là `STATELESS`.
- Không thấy state-changing GET endpoint trong controller hiện tại.

## Current mitigation

- Spring Security CSRF protection dùng `CookieCsrfTokenRepository`.
- Frontend gọi `GET /api/auth/csrf`, đọc cookie hoặc token phản hồi và gửi header `X-XSRF-TOKEN` cho request thay đổi dữ liệu.
- Access cookie vẫn HttpOnly; `AUTH_COOKIE_SAMESITE` mặc định `Lax`, có thể đặt `None` chỉ khi production dùng HTTPS.
- `SecurityConfig` đã cho phép `X-XSRF-TOKEN` trong CORS `allowedHeaders`; request ghi dữ liệu cross-origin có thể hoàn tất preflight.

## Recommendations

Test cross-origin POST/PUT/PATCH/DELETE trên staging và kiểm tra cookie flags trong DevTools; không tắt lại `csrf()` khi dùng access cookie.
