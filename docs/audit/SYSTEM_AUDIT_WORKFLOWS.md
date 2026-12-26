# Danh mục luồng nghiệp vụ

Các kết quả chỉ áp dụng cho bước và môi trường ghi trong cột bằng chứng. Các mục BLOCKED cần chạy tiếp. Kiểm tra HTTP và thao tác UI được phân biệt trong checklist chính.

| Vai trò | Luồng | Kết quả | Bằng chứng |
|---|---|---|---|
| Guest | Mở trang công khai và chuyển đến đăng nhập | PASS | `browser-results.json` |
| Guest / USER | Mở trực tiếp URL quản trị, quản lý và task khác vai trò | PASS | Chrome chuyển về đăng nhập hoặc dashboard, `route-guard-results.json` |
| Guest | Gọi endpoint bảo vệ với CSRF hợp lệ | PASS | 71 HTTP 401, `api-results.json` |
| Guest | Đăng nhập sai, thiếu CSRF | PASS | 401, 403, `security-results.json` |
| Tất cả | Đăng nhập và mở màn hình theo vai trò | PASS | 8 vai trò, `browser-results.json` |
| USER | Đăng xuất và sử dụng lại cookie bị thu hồi | PASS | 204 rồi 401, `security-results.json` |
| USER | Đổi mật khẩu, đăng nhập lại, khôi phục | PASS | `permissions-workflow-results.json` |
| ADMIN | Tạo tài khoản, chặn trùng, vô hiệu hóa, tải lại | PASS | `api-results.json` |
| ADMIN | Cập nhật quyền vai trò, kiểm tra tác dụng và khôi phục | PASS | MANAGER / DOCUMENTS READ, 200 → 403 → 200, `permissions-workflow-results.json` |
| ADMIN | Cập nhật quyền cá nhân, kiểm tra tác dụng và khôi phục | PASS | MANAGER / DOCUMENTS READ, `permissions-workflow-results.json` |
| ADMIN | Xem log và màn hình giám sát | PASS | Mở màn hình, `browser-results.json`; chi tiết bộ lọc từng nút BLOCKED |
| ADMIN | Cấp mọi tổ hợp quyền, hoàn tác quyền, đổi vai trò và kích hoạt lại tài khoản | BLOCKED | Chưa chạy đủ tổ hợp và nhánh UI |
| MANAGER | Tạo và sửa tài liệu, tải xuống, tìm kiếm và phân trang | PASS | `cross-role-results.json` |
| MANAGER | Gửi file có magic bytes sai | PASS | HTTP 400, `security-results.json` |
| MANAGER | Tạo phiên MANUAL và AI, danh sách và tìm kiếm | PASS | `cross-role-results.json` |
| MANAGER | Chuyển ACTIVE lần nữa | PASS | HTTP 409 theo hợp đồng hiện tại, `cross-role-results.json` |
| MANAGER | Sửa thành viên trước hạn | PASS | HTTP 409, `permissions-workflow-results.json` |
| MANAGER | Xóa phiên và tài liệu khi có quyền DELETE | PASS | Cấp quyền tạm, xóa rồi khôi phục quyền, `permissions-workflow-results.json` |
| MANAGER | Đóng phiên đã hoàn tất | PASS | HTTP 200, `cross-role-results.json` |
| MANAGER | Tạo phiên không chọn tài liệu, trùng người, quá hạn, hủy và sửa thành viên sau hạn | BLOCKED | Chưa chạy đủ từng biến thể |
| MANAGER | Xem thống kê và xuất báo cáo | BLOCKED | Đã mở màn hình, chưa xác minh tệp xuất |
| MANUAL_LABELER | Bắt đầu phiên NONE khi AI chưa hoàn tất | FAIL | HTTP 409, `cross-role-results.json` |
| MANUAL_LABELER | Hai tài khoản lưu nháp, mở lại, lưu nhãn và gửi | PASS | AI dùng fixture, `cross-role-results.json` |
| MANUAL_LABELER | Truy cập task của người khác | PASS | HTTP 403, `cross-role-results.json` |
| MANUAL_LABELER | Bắt đầu, heartbeat, kết thúc đo thời gian | BLOCKED | Mới kiểm tra cùng API bằng AI_LABELER |
| MANUAL_LABELER | Chọn chữ, OCR PDF scan, chỉnh vùng, tìm nhiều kết quả, lưu và khôi phục qua đăng nhập lại | BLOCKED | Chưa có bộ kiểm thử UI đầy đủ |
| AI_LABELER | Tạo, sửa, tải lại, xóa prompt | PASS | `api-results.json` |
| AI_LABELER | Nhận task, lưu nhãn và gửi | PASS | Hai kết quả AI được nạp từ fixture, `cross-role-results.json` |
| AI_LABELER | Bắt đầu, heartbeat, kết thúc đo thời gian | PASS | `permissions-workflow-results.json` |
| AI_LABELER | Gọi AI thật, retry, kiểm tra giới hạn và chi phí | BLOCKED | Không có khóa nhà cung cấp |
| REVIEWER | Mở case, chọn nguồn khác biệt và hoàn tất | PASS | `cross-role-results.json` |
| REVIEWER | Từ chối, phản hồi và gửi lại qua UI | BLOCKED | Chưa chạy đủ vòng đời |
| RESULT_ANALYST | Đọc kết quả duyệt, so sánh hai lượt AI, hoàn tất | PASS | `cross-role-results.json`, dùng fixture |
| RESULT_ANALYST | Yêu cầu chạy lại và kiểm tra kết quả nhà cung cấp | BLOCKED | Cần dịch vụ AI thật |
| TERMINOLOGY | Tạo, sửa, tải lại, xóa thuật ngữ | PASS | `api-results.json` |
| TERMINOLOGY | Nhập CSV, kiểm tra lỗi từng dòng và xuất dữ liệu | BLOCKED | Chưa xác minh tệp và các nhánh UI |
| USER | Xem dashboard, kiểm tra truy cập tài liệu ngoài quyền | PASS | UI và HTTP 403, `browser-results.json`, `cross-role-results.json` |
| Nhiều vai trò | Đọc ma trận quyền ADMIN từ vai trò thấp | FAIL | 5 vai trò nhận 200, `api-results.json` |
| Nhiều vai trò | Gửi JSON đến endpoint upload multipart | FAIL | 8 HTTP 500, `mutation-results.json` |
| Nhiều vai trò | Nhập rỗng và ID giả trên API ghi | FAIL | 312 quan sát, gồm 8 HTTP 500 và 1 HTTP 200 cần xét ngữ cảnh, `mutation-results.json` |
| Nhiều vai trò | Mạng gián đoạn, tải lại khi đang lưu, chống gửi trùng | BLOCKED | Chưa mô phỏng đủ lỗi mạng và tranh chấp |
| Nhiều vai trò | Kiểm tra trên màn hình nhỏ và thao tác bàn phím toàn bộ | BLOCKED | Chưa chạy bộ kiểm thử responsive và accessibility đầy đủ |
| Hệ thống | Bootstrap DB sạch và khởi động worker | FAIL | `runtime-results.md` |
| Hệ thống | Chế độ local-seed và mật khẩu hiện có | FAIL | `seed-results.json` |
| Hệ thống | SMTP thật, S3 thật, AI thật | BLOCKED | Chưa có dịch vụ và thông tin xác thực |
| Source_code / ADMIN | Đăng nhập và mở 5 màn hình Admin trên bản riêng | PASS | `snapshot-results.json` |
| Source_code / Backend | Maven test bản riêng | FAIL | 140 tests, 1 failure và 2 errors tại `LocalSchemaCompatibilityInitializerTest` |
