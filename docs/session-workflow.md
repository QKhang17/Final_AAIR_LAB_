# Phiên gán nhãn và tài khoản

## Màn hình

- Manager → User Management → Create User để cấp tài khoản theo vai trò. Hệ thống gửi thông tin đăng nhập đến email đã nhập. Cần cấu hình SMTP trước khi tạo.
- Manager → Documents để tải PDF lên, sau đó Session → Create Session để chọn tài liệu, loại phiên, người phụ trách và hạn hoàn thành.
- Trong danh sách Session, chọn AI results để xem trạng thái xử lý và thử lại tài liệu bị lỗi.
- Trong danh sách Session, biểu tượng sửa mở Edit Session để đổi tên, mô tả, hạn hoàn thành và thay người khi phiên chưa đóng. Việc chưa duyệt (giá trị đã lưu, bản nháp, việc đã nộp) chuyển sang người mới; kết quả đã duyệt vẫn ghi tên người đã làm. Người bị thay được trả về trạng thái rảnh. Không thay được người gán nhãn khi AI đang xử lý tài liệu của họ.
- Export trong danh sách Session tải kết quả đã duyệt ra Excel (tổng hợp và chi tiết) hoặc CSV. Phiên Manual lấy giá trị cuối của Reviewer, phiên AI lấy giá trị đã nộp và được Result Analyst hoàn tất. Tài liệu chưa duyệt vẫn được liệt kê nhưng để trống. Hệ thống không tự quy đổi đơn vị: giá trị kiểu "5 triệu" được giữ dạng chữ.
- AI Labeler và Manual Labeler → Overview hiển thị công việc và Session history. Chọn View session để xem tài liệu và trạng thái của phiên cũ.
- Trong Task, mở Edit Definition rồi bôi đen văn bản trên PDF. Nội dung được điền vào Definition và hiển thị cạnh nguồn để đối chiếu. Chọn Save để lưu kết quả, hoặc Bỏ thay đổi để xóa bản nháp.

## Mật khẩu

- Khi quên mật khẩu, người dùng nhờ Manager hoặc Admin bấm Send new password trong User Management. Hệ thống gửi mật khẩu tạm qua email; nếu gửi lỗi, mật khẩu cũ vẫn dùng được. Chỉ Admin cấp lại được cho tài khoản Admin.
- Tài khoản mới tạo hoặc vừa được cấp lại phải đặt mật khẩu riêng ở lần đăng nhập đầu trước khi dùng các chức năng khác.
- Mọi vai trò đổi mật khẩu tại menu tài khoản → Change password. Mỗi lần đổi hoặc cấp lại sẽ đăng xuất các phiên đăng nhập khác của tài khoản.
- Liên kết đăng nhập trong email lấy từ địa chỉ đầu tiên của cấu hình `app.cors.allowed-origin`.

## Xử lý và lưu trữ

Khi tạo phiên, backend xếp hàng xử lý AI theo từng tài liệu. Hai người gán nhãn Manual dùng chung kết quả AI của tài liệu trong phiên. Tác vụ có trạng thái chờ hoặc lỗi chưa thể sửa. Manager có thể thử lại tác vụ lỗi từ AI results.

Bản nháp được lưu dưới `backend/intermediate-results/task-{id}/user-{id}.json` khi chạy backend từ thư mục `backend`. Có thể đổi thư mục bằng `RESULT_DRAFT_DIRECTORY`. Bản nháp được khôi phục sau khi mở lại phiên đăng nhập và được xóa khi Save hoặc bỏ thay đổi.

## Tiêu chí

Nguồn tiêu chí song ngữ là `backend/src/main/resources/criteria/financial-report-bilingual.md`. Tệp chứa quy tắc, tên và định nghĩa. Giữ nguyên cấu trúc bảng để giao diện đọc tên tiếng Anh và tiếng Việt. Backend ghép nội dung vào mọi prompt trích xuất.

Khi chạy bản đóng gói, đặt `EXTRACTION_CRITERIA_FILE` thành đường dẫn tệp tiêu chí bên ngoài để sửa trực tiếp mà không cần build lại. Backend đọc lại tệp khi sử dụng.

## Vận hành

Tạo tài khoản thực cần tên người dùng, email và vai trò. Bộ tài khoản thử nghiệm không còn tự tạo ở profile mặc định. Việc cấp tài khoản gửi email thật qua SMTP.

Chạy `npm test`, `npm run typecheck`, `npm run build` trong `frontend` và `mvn test` trong `backend` để kiểm tra tự động. Các kiểm thử này dùng dữ liệu mô phỏng. Kiểm thử trực tiếp với PostgreSQL, SMTP và nhà cung cấp AI cần cấu hình dịch vụ tương ứng.
# Deleting a session

In **Manager → Session**, use the delete icon on a session and confirm. The Manager must own the session and have the `SESSIONS:DELETE` permission. An administrator can enable this permission in Permission Management. Existing permission settings are preserved.

Deletion removes the session, its tasks, associated results and active draft files. Uploaded documents and user accounts remain. Audit records and previously exported draft history are retained. Restart the backend after updating the code to make the endpoint available.
