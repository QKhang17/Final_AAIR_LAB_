# Access Control Fix Plan

## Changes

- `WorkspaceService.documents/document` — áp dụng Result Analyst task/session scope, bỏ `1=1`.
- `WorkspaceService.analystCompletion/completeAnalysis` — chỉ query và complete tasks accessible với actor hiện tại.

## New files

- Cross-user IDOR integration tests.

## Verification goals

- [ ] Analyst A không đọc PDF/task/session của Analyst B.
- [ ] `completeAnalysis` không thay đổi task ngoài scope.
- [ ] Đổi mọi ID trong URL/body không vượt qua ownership check.

## Manual verification (for the human)

- Tạo hai analyst và hai session; replay request với ID chéo.
