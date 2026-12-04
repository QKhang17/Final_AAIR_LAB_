# CORS Security Report

## Status: MITIGATED (staging verification pending)

## Findings

- `SecurityConfig` uses an explicit `FRONTEND_ORIGIN` allowlist and rejects blank or wildcard origins; credentials are enabled deliberately for cookie auth.
- The allowed header list includes `Authorization`, `Content-Type`, and `X-XSRF-TOKEN` used by the cookie-auth frontend.

- `SecurityConfig.java:79-89` dùng một `allowed-origin` cấu hình, methods/headers được liệt kê rõ.
- Không thấy wildcard `*` trong CORS code.
- Local Vite scan báo foreign origins không được phép cho page và static asset.
- Chưa xác minh response production/CDN.

## What's at risk

Nếu production đặt `FRONTEND_ORIGIN=*` hoặc proxy tự thêm wildcard, kết quả code review không còn đại diện cho deployment.

## What's already secure

- Origin không phản chiếu tùy ý từ request.
- `Authorization`, `Content-Type` và `X-XSRF-TOKEN` được allowlist rõ.
- Methods không mở toàn bộ.

## Recommendations

Giữ `FRONTEND_ORIGIN` là origin cụ thể, reject `*`, và scan cả backend production với Origin lạ.
