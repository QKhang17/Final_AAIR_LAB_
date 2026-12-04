# Auth Middleware Fix Plan

## Changes

- `WorkspaceService.createUser/updateUser` — chỉ Admin được thao tác role Admin; Manager không thể promote Admin.
- `WorkspaceService.permissions` — yêu cầu role quản trị trước khi đọc permission matrix.
- Controller/security layer — thêm method-level authorization hoặc policy tests.

## New files

- Integration tests cho route matrix.

## Verification goals

- [ ] Manager tạo/update Admin trả 403.
- [ ] USER/labeler đọc permission management trả 403.
- [ ] Mọi protected route không có token trả 401.

## Manual verification (for the human)

- Test bằng tài khoản Manager và Admin thật trên staging.
