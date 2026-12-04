# Error Handling Security Report

## Status: LOW

## Findings

- `GlobalExceptionHandler` trả generic message cho exception bất ngờ và log stack trace server-side.
- Validation trả field-level details nhưng không trả stack trace/SQL/file path.
- Actuator được cấu hình `enabled-by-default: false`; chỉ health được bật, `show-details: never`, và `/actuator/**` yêu cầu role ADMIN.
- Local frontend scan không thấy debug/API-doc endpoint hoặc nội dung error leak.

## What's at risk

Nếu reverse proxy tự expose actuator hoặc thay đổi cấu hình, health/config/metrics vẫn có thể bị lộ; cần giữ policy ở lớp host.

## What's already secure

- Generic 500 response được dùng cho exception chưa xử lý.
- JWT parse errors bị clear security context và không trả exception chi tiết.

## Recommendations

Giữ chỉ `/actuator/health`, bảo vệ endpoint bằng auth/network policy, tắt debug production, và test 404/403 cho docs/actuator/config paths.
