# Phiên gán nhãn và tài khoản

## Màn hình

- Manager → User Management → Create User để cấp tài khoản theo vai trò. Hệ thống gửi thông tin đăng nhập đến email đã nhập. Cần cấu hình SMTP trước khi tạo.
- Manager → Documents để tải PDF lên, sau đó Session → Create Session để chọn tài liệu, loại phiên, người phụ trách và hạn hoàn thành.
- Trong danh sách Session, chọn AI results để xem trạng thái xử lý và thử lại tài liệu bị lỗi.
- AI Labeler và Manual Labeler → Overview hiển thị công việc và Session history. Chọn View session để xem tài liệu và trạng thái của phiên cũ.
- Trong Task, mở Edit Definition rồi bôi đen văn bản trên PDF. Nội dung được điền vào Definition và hiển thị cạnh nguồn để đối chiếu. Chọn Save để lưu kết quả, hoặc Bỏ thay đổi để xóa bản nháp.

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
