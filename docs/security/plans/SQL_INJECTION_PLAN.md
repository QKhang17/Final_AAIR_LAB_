# SQL Injection Fix Plan

## Changes

- Không thấy fix bắt buộc từ static audit.
- Giữ bind parameters và allowlist dynamic SQL fragments.

## New files

- SQL injection regression tests.

## Verification goals

- [ ] Search/filter với quote không gây lỗi SQL.
- [ ] Không có request input nối trực tiếp vào SQL.

## Manual verification (for the human)

- Test `' OR '1'='1` và `; DROP TABLE ...` ở các input database-backed.
