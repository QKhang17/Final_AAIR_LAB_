# Auth Middleware Security Report

## Status: MITIGATED (staging verification pending)

## Findings

- `SecurityConfig.java:51-55` yêu cầu authentication cho mọi route trừ login, OPTIONS và `/error`.
- JWT filter verify signature/expiry và tải user active trước khi set `SecurityContext`.
- Role/permission enforcement nằm trong service, nên một endpoint mới có thể bị quên check.
- `WorkspaceService.createUser()` và `updateUser()` hiện chỉ yêu cầu `ADMIN`; Manager không còn tạo/promote tài khoản Admin.
- `permissions()` hiện yêu cầu `ADMIN` hoặc `MANAGER` trước khi đọc permission matrix.

## What's at risk

Hai đường leo thang quyền trên đã được chặn trong working tree. Cần chạy integration test với Manager, USER và ADMIN trên staging.

## What's already secure

- Unauthenticated requests vào API protected bị trả 401.
- JWT validation chạy trước handler.
- Admin-only permission mutation (`updatePermissions`, `userPermissions`) có role check.

## Recommendations

1. Tách policy: chỉ Admin được tạo/sửa role Admin; Manager chỉ quản lý đối tượng được cho phép.
2. Dùng method-level authorization (`@PreAuthorize`) hoặc policy service trung tâm thay vì check rải rác.
3. Bắt buộc role check trước `requirePermission()` ở mọi endpoint quản trị.
4. Thêm integration tests cho từng controller route với unauthenticated, USER, MANAGER và ADMIN.
