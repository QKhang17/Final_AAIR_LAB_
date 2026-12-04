# Access Control Security Report

## Status: MITIGATED (staging verification pending)

## Findings

- `documents()`, `document()` và `analystCompletion()` hiện dùng cùng `taskScope(a)`; Result Analyst phải có membership trong session của AI task.
- `completeAnalysis()` dùng completion đã scope theo actor nên không còn nhận session/task ngoài phạm vi.
- Các task labeler, review case và manager-owned documents có nhiều ownership checks tốt hơn, nhưng coverage không nhất quán giữa các role.

## What's at risk

Các đường IDOR/BOLA đã được sửa trong working tree. Cần test đổi `documentId`, `taskId` và `sessionId` giữa hai analyst khác nhau trên staging.

## What's already secure

- `canReadTask()`/`writableTask()` kiểm tra assigned user hoặc session scope cho phần lớn thao tác task.
- Manager document/session/task dùng `owns()` hoặc `assigned_by`.
- Reviewer không được duyệt task của chính mình.

## Recommendations

1. Dùng một predicate scope duy nhất cho Result Analyst trong `documents`, `document`, `analystCompletion` và `completeAnalysis`.
2. Bắt buộc `session_members` hoặc explicit assignment trước khi trả PDF/AI result.
3. Không nhận `sessionId` tùy ý nếu analyst không là member của session đó.
4. Viết test matrix A/B: đổi document ID, task ID và session ID của user khác phải trả 403.
