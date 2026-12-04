# Database Access Security Report

## Status: MEDIUM

## Findings

- AAIR dùng PostgreSQL trực tiếp từ backend, không dùng Supabase/Firebase nên RLS policy không áp dụng trực tiếp.
- README và config không còn dùng fallback `postgres`; deployment phải cung cấp role ứng dụng riêng `DB_USERNAME=aair_app`.
- Schema scripts không định nghĩa database role least-privilege, `REVOKE` hoặc policy DB-level.
- Backend không mở database client-side; truy vấn đi qua Spring `JdbcTemplate`.

## What's at risk

Nếu credential backend bị lộ hoặc có bug authorization/SQL, tài khoản superuser có thể đọc/sửa/xóa toàn bộ database và schema, thay vì chỉ các bảng cần thiết.

## What's already secure

- Không thấy Supabase anon key/Firebase client database access.
- Các query nghiệp vụ chính dùng bind parameters.
- `ddl-auto: validate` tránh Hibernate tự ý sửa schema khi chạy.

## Recommendations

1. Tạo role PostgreSQL riêng cho runtime (`aair_app`), không có CREATEDB/CREATEROLE/SUPERUSER, và chỉ cấp quyền trên schema/table cần thiết.
2. Tách migration role và runtime role.
3. Giới hạn network access của PostgreSQL, bật TLS khi DB ở máy khác.
4. Duy trì application-level ownership checks và thêm integration tests với hai user/role.
