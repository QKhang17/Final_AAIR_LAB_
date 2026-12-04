# AAIR Security Audit Summary

Date: 2026-11-19

Scope: toàn bộ mã nguồn AAIR trong workspace, gồm Spring Boot backend, PostgreSQL scripts, Vite/static frontend, React prototype, cấu hình và dependency manifests. Live scan chỉ chạy trên frontend local `http://127.0.0.1:5173`; chưa có staging/production URL nên chưa xác minh được HSTS/CDN/headers thực tế.

## Results

| # | Category | Status | Report | Plan |
|---|---|---|---|---|
| 1 | SECRETS_EXPOSURE | HIGH* | [report](reports/SECRETS_EXPOSURE_REPORT.md) | [plan](plans/SECRETS_EXPOSURE_PLAN.md) |
| 2 | DATABASE_ACCESS | MEDIUM | [report](reports/DATABASE_ACCESS_REPORT.md) | [plan](plans/DATABASE_ACCESS_PLAN.md) |
| 3 | AUTH_MIDDLEWARE | PASS* | [report](reports/AUTH_MIDDLEWARE_REPORT.md) | [plan](plans/AUTH_MIDDLEWARE_PLAN.md) |
| 4 | ACCESS_CONTROL | PASS* | [report](reports/ACCESS_CONTROL_REPORT.md) | [plan](plans/ACCESS_CONTROL_PLAN.md) |
| 5 | FRONTEND_SECRETS | PASS* | [report](reports/FRONTEND_SECRETS_REPORT.md) | [plan](plans/FRONTEND_SECRETS_PLAN.md) |
| 6 | SSRF | PASS | [report](reports/SSRF_REPORT.md) | [plan](plans/SSRF_PLAN.md) |
| 7 | CSRF | PASS* | [report](reports/CSRF_REPORT.md) | [plan](plans/CSRF_PLAN.md) |
| 8 | SECURITY_HEADERS | PASS* | [report](reports/SECURITY_HEADERS_REPORT.md) | [plan](plans/SECURITY_HEADERS_PLAN.md) |
| 9 | CORS | PASS* | [report](reports/CORS_REPORT.md) | [plan](plans/CORS_PLAN.md) |
| 10 | RATE_LIMITING | MEDIUM* | [report](reports/RATE_LIMITING_REPORT.md) | [plan](plans/RATE_LIMITING_PLAN.md) |
| 11 | SQL_INJECTION | PASS | [report](reports/SQL_INJECTION_REPORT.md) | [plan](plans/SQL_INJECTION_PLAN.md) |
| 12 | XSS | PASS* | [report](reports/XSS_REPORT.md) | [plan](plans/XSS_PLAN.md) |
| 13 | PAYMENT_WEBHOOKS | N/A | [report](reports/PAYMENT_WEBHOOKS_REPORT.md) | [plan](plans/PAYMENT_WEBHOOKS_PLAN.md) |
| 14 | FILE_UPLOADS | PASS | [report](reports/FILE_UPLOADS_REPORT.md) | [plan](plans/FILE_UPLOADS_PLAN.md) |
| 15 | ERROR_HANDLING | PASS* | [report](reports/ERROR_HANDLING_REPORT.md) | [plan](plans/ERROR_HANDLING_PLAN.md) |
| 16 | PASSWORD_HASHING | PASS | [report](reports/PASSWORD_HASHING_REPORT.md) | [plan](plans/PASSWORD_HASHING_PLAN.md) |
| 17 | DEPENDENCIES | PASS* | [report](reports/DEPENDENCIES_REPORT.md) | [plan](plans/DEPENDENCIES_PLAN.md) |

`*` Đã sửa trong working tree nhưng cần integration/staging verification trước khi mở public.

## Executive assessment

AAIR hiện có nền tảng tốt ở JWT signature verification, BCrypt, parameterized SQL, CORS allowlist, server-side validation và row-scope cho phần lớn task/review workflow. Các lỗi HIGH ban đầu đã được xử lý trong working tree; trước khi public deploy vẫn phải kiểm tra staging và cấu hình vận hành:

1. Set `JWT_SECRET` ngẫu nhiên tối thiểu 32 bytes và `AUTH_COOKIE_SECURE=true` trên HTTPS.
2. Chỉ Admin được tạo/sửa tài khoản; Manager không thể nâng quyền Admin.
3. Result Analyst chỉ thấy task/document/session có membership phù hợp.
4. Access token dùng cookie HttpOnly; frontend không còn lưu JWT trong Web Storage và mọi request ghi dữ liệu dùng CSRF token.
5. Dữ liệu API trong các bảng/thẻ động được escape trước khi render.
6. Login có rate limit in-process; production nhiều instance cần Redis/shared store.
7. Backend và Vite/static hosting đang rollout CSP ở Report-Only; policy dùng hash cho inline legacy code và allowlist exact origin, không còn `unsafe-inline` trong `script-src`/bare `https:`. Chưa chuyển enforcing cho tới khi xử lý hết violation trên staging.
8. Cookie-auth request dùng `XSRF-TOKEN` + `X-XSRF-TOKEN`; CORS đã allow header này và giữ allowlist origin tường minh.
9. AI có quota 5 lần/user/15 phút; JWT có `jti`, revoke khi logout và thời hạn mặc định 1 giờ. Multi-instance vẫn cần Redis/shared store.

## Evidence and verification

- Local `vibe-check` sau sửa: 68 read-only requests; 1 FAIL có chủ đích vì chỉ có Report-Only CSP, 0 WARN, 11 PASS, 2 INFO. Trước rollout enforcing, scan này sẽ cần xác nhận CSP header thường xuất hiện trở lại.
- `main/JavaScript/resultAnalysisViewAll.js` không còn đưa lỗi từ API vào `innerHTML`; thông báo lỗi và nút Retry được tạo bằng DOM text/listener.
- `npm audit --omit=dev`: 0 vulnerability production.
- Frontend tests: 143/143 pass.
- Frontend production build: pass; Vite vẫn in các cảnh báo cũ về classic `<script>` trong HTML.
- Backend đã thêm `mvn -Psecurity verify` với OWASP Dependency Check; cần chạy trong CI bằng JDK 21.
- `gitleaks`, `semgrep`, `pip-audit` không có trong môi trường nên chưa chạy.
- Backend Maven compile chưa xác nhận đầy đủ vì máy hiện chỉ có JDK 17 trong khi project yêu cầu Java 21; compile tạm target 17 chỉ còn lỗi `List.getFirst()` vốn yêu cầu Java 21. Cần chạy `mvn test` bằng JDK 21.

## Critical issues

- Credential provider từng nằm trong `backend/src/main/resources/application-ai-keys.yml`; file đã được loại khỏi classpath và cấu hình chuyển sang environment/mounted secret file. Các key cũ vẫn phải revoke/rotate ngay. Không in giá trị key trong báo cáo.
- JWT fallback đã bị loại bỏ; backend fail-fast nếu thiếu secret hoặc secret ngắn hơn 32 bytes.
- Frontend local không serve secret paths, nhưng đây không loại trừ rò rỉ trong backend artifact, CI hoặc Git history.

## Remaining manual verification

- Cung cấp staging/production URL và API URL để chạy live scan ngoài local.
- Dùng hai tài khoản khác vai trò để kiểm thử Manager→Admin, Result Analyst→document/task khác scope và reviewer cross-session.
- Kiểm tra cookie/token trong DevTools sau khi chọn cơ chế lưu session mới; xác nhận logout làm token cũ bị từ chối.
- Kiểm thử production asset, `/.env`, `/.git/config`, backup paths, directory listing và headers từ CDN.
