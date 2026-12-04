# SQL Injection Security Report

## Status: PASS

## Findings

- Các input như search, status, IDs, role, feature và action được truyền qua `?` bind parameters.
- Dynamic SQL chủ yếu là scope nội bộ từ role/actor ID hoặc table name cố định (`ai_labeler_results`/`manual_labeler_results`).
- Search query tại `WorkspaceService.java:652-659` bind cả hai LIKE arguments.

## What's at risk

Chưa thấy SQL injection trực tiếp qua request input. Dynamic SQL cần regression test khi thêm tính năng.

## What's already secure

- Không thấy f-string/template SQL chứa raw request field.
- Role/feature/action được allowlist trước khi dùng.

## Recommendations

Giữ nguyên JdbcTemplate bind parameters; thêm Semgrep/CodeQL rule cấm nối request input vào SQL và integration fuzz cho search/filter.
