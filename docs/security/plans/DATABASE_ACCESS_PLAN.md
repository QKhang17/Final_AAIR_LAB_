# Database Access Fix Plan

## Changes

- Database deployment scripts — tạo runtime role least-privilege, không dùng `postgres`.
- Backend deployment config — dùng runtime role và TLS DB connection.

## New files

- Optional role/migration SQL script.

## Verification goals

- [ ] Runtime role không có CREATE/DROP trên schema.
- [ ] Runtime role chỉ có CRUD cần thiết.
- [ ] Database không public internet.

## Manual verification (for the human)

- Kiểm tra `\du`, `\dp` và firewall/security group trên PostgreSQL.
