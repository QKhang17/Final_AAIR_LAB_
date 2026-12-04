# Security Headers Fix Plan

## Changes

- `SecurityConfig.java` — thêm global CSP, frame protection, nosniff, referrer policy và HSTS theo environment.
- Hosting/CDN config — mirror headers cho static files.

## New files

- Hosting header config nếu provider yêu cầu.

## Verification goals

- [ ] HTML và static asset đều có 5 header chính.
- [ ] CSP có `default-src`, `object-src 'none'`, `base-uri`, `form-action`, `frame-ancestors`.
- [ ] App chạy không CSP violation trên core flows.

## Manual verification (for the human)

- Xác nhận mọi subdomain HTTPS trước khi bật HSTS preload.
