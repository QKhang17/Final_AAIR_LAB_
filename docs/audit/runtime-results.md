# Bằng chứng runtime

- PostgreSQL 18, cluster tạm ở `127.0.0.1:55439`, Spring Boot ở `127.0.0.1:18080`, Vite MPA ở `localhost:5174`. SMTP dùng sink cục bộ. Không dùng DB ứng dụng hiện có.
- Chạy bootstrap với `psql -v ON_ERROR_STOP=1`. Kết quả `aair_full_schema_pgadmin.sql:1814: ERROR: no schema has been selected to create in` tại `CREATE TABLE IF NOT EXISTS manual_session_ai_jobs`.
- Sau khi chạy phần cuối với `search_path=public`, scheduler ghi `relation "manual_result_history_outbox" does not exist`. Áp dụng `backend/src/main/resources/db/manual-result-history.sql` trên cluster thử để tiếp tục kiểm tra.
- Actuator health trả 503 khi chưa có SMTP và 200 sau khi cấu hình sink. Không gửi email ra ngoài.
- Maven test hoàn tất 150 tests, 0 failures/errors/skipped. Frontend `npm test` hoàn tất 176 tests. `npm run typecheck` và hai build Vite hoàn tất thành công. `npm run lint` không có script.
- `tests/e2e/complete-system.test.mjs` dừng ở `PATCH /sessions/1/status` với 409 và thông báo `Only DRAFT → ACTIVE → CLOSED transitions are allowed`. Kịch bản audit thay thế kiểm tra phần tiếp theo với fixture AI.
- `permissions-workflow-results.json` ghi 37 bước PASS, gồm thay đổi/khôi phục quyền và mật khẩu, theo dõi thời gian, xóa phiên và tài liệu với quyền DELETE.
- `prototype-results.json`, `security-results.json`, `seed-results.json`, `mutation-results.json`, `browser-results.json` chứa các bằng chứng còn lại. Các JSON không chứa mật khẩu hoặc token.
- Bản nộp Admin trong `Source_code/` build frontend thành công. Maven chạy 140 tests, 1 failure và 2 errors tại `LocalSchemaCompatibilityInitializerTest`. Chrome đăng nhập ADMIN và mở 5 màn hình với backend riêng của bản này, xem `snapshot-results.json`.
