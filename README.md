# AAIR Platform

Giao diện sử dụng trực tiếp các trang HTML/CSS hiện có trong `frontend/mpa/main/`.

- `frontend/mpa/`: giao diện chính. Đường dẫn public vẫn là `/main/HTML/...` và `/resource/...`.
- `frontend/prototype/`: giao diện React thử nghiệm với cấu hình build riêng.
- `backend/`: Spring Boot, Java 21, JPA, Spring Security, JWT và PostgreSQL.
- `database/bootstrap/create_database.sql`: tạo database `aair_db`.
- `database/patches/legacy/create_users_table.sql`: tạo bảng `users` (không chèn tài khoản mẫu).
- `docs/api-login-note.txt`: tài liệu tham số vào/ra của API đăng nhập.
- `frontend/mpa/main/HTML/`, `frontend/mpa/main/Style/`: giao diện đang sử dụng.
- `frontend/mpa/main/JavaScript/api.js`: đăng nhập, token, kiểm tra phiên và quyền truy cập trang.
- `frontend/mpa/main/JavaScript/workspace.js`: nối API vào các bảng, thẻ số liệu, modal và ô nhãn hiện có.
- `frontend/mpa/resource/`: tài nguyên giao diện gốc.
- `backend/src/main/java/vn/edu/aair/`: package theo nghiệp vụ, gồm xác thực, tài khoản, tài liệu và quy trình gắn nhãn.
- `database/`: SQL cài mới, patch, quản trị và seed QA. Xem [hướng dẫn triển khai](deploy/README.md) để chọn đúng quy trình.
- `scripts/assets/`: công cụ tạo tài nguyên. `tests/e2e/` chứa bộ kiểm thử hệ thống.
- `docs/`: [kiến trúc](docs/architecture.md), [hướng dẫn QA](docs/qa-runbook.md) và hồ sơ bảo mật.

## 1. Chuẩn bị PostgreSQL bằng pgAdmin 4

1. Mở pgAdmin 4 và kết nối PostgreSQL server.
2. Chọn database `postgres`, mở **Query Tool**, chạy `database/bootstrap/create_database.sql` một lần để tạo `aair_db`.
3. Refresh mục **Databases**, chọn `aair_db` rồi mở **Query Tool**.
4. Nếu muốn tạo `admin01` ngay khi import, đặt hash BCrypt trong phiên pgAdmin theo [hướng dẫn triển khai](deploy/README.md#first-deployment).
5. Với database rỗng, chạy `database/bootstrap/aair_full_schema_pgadmin.sql` trong cùng phiên pgAdmin. Đây cũng là schema dùng cho QA và triển khai.

Backend kết nối tới PostgreSQL server; pgAdmin 4 chỉ là giao diện để quản trị server đó. Schema mới có thêm hàng đợi AI, trạng thái giới hạn đăng nhập dùng chung và danh sách JWT bị thu hồi dùng chung.

Với database hiện có, trước khi chạy phiên bản mới hãy sao lưu rồi chạy các patch tương ứng trong `database/patches/`: `add_review_final_source_page.sql`, `add_shared_auth_state.sql`, `add_ai_extraction_jobs.sql`, `add_document_object_storage.sql`, `add_manual_session_ai.sql` và `add_password_reset.sql`. Không chạy các patch cũ trùng chức năng nếu database đã có schema mới.

Session MANUAL mới tự chạy Gemini khi được tạo. Cấu hình `GEMINI_API_KEY` ở backend. Manager xem trạng thái và chạy lại tài liệu lỗi trong **Quản lý session → Kết quả AI**. Session vẫn ở trạng thái DRAFT cho đến khi Manager bắt đầu.

## 2. Chạy backend bằng Java 21 LTS

Mở PowerShell tại thư mục dự án:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/aair_db"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "MAT_KHAU_POSTGRES_CUA_BAN"
$env:JWT_SECRET = "THAY_BANG_CHUOI_BI_MAT_TOI_THIEU_32_KY_TU"
$env:MAIL_USERNAME = "sender@example.com"
$env:MAIL_PASSWORD = "MAT_KHAU_UNG_DUNG_GMAIL"
$env:MAIL_FROM = "sender@example.com"
cd backend
mvn spring-boot:run
```

`MAIL_PASSWORD` là App Password của tài khoản Gmail gửi thư, không phải mật khẩu
đăng nhập Gmail thông thường. Nếu chưa cấu hình SMTP hoặc gửi mail thất bại, API tạo
user sẽ rollback và không để lại tài khoản thiếu email thông báo.

Backend chạy tại `http://localhost:8080`. Hibernate đang để `ddl-auto: validate`, vì vậy
backend chỉ kiểm tra cấu trúc và không tự ý sửa bảng bạn tạo trong pgAdmin.

Bản nháp kết quả chưa bấm **Save** được lưu thành tệp JSON riêng theo tác vụ và người dùng tại
`backend/intermediate-results/` khi chạy theo hướng dẫn trên. Đặt biến server-side
`RESULT_DRAFT_DIRECTORY` đến một thư mục riêng tư trên ổ đĩa bền vững trước khi triển khai;
không phục vụ thư mục này qua web và không đưa tệp bản nháp vào Git. Bản nháp gán nhãn thủ công
cũ trong cơ sở dữ liệu vẫn được đọc và sẽ được ghi thành tệp khi người dùng sửa tiếp.

Định nghĩa 25 chỉ tiêu và quy tắc trích xuất Việt–Anh nằm trong
`backend/src/main/resources/criteria/financial-report-bilingual.md`. Sửa tiêu chí tại tệp này;
backend ghép nội dung đó vào mọi prompt trích xuất sau khi build lại ứng dụng.

Môi trường local mặc định lưu nội dung PDF trong PostgreSQL để có thể chạy ngay. Production bắt buộc dùng bucket S3-compatible riêng và HTTPS. Cấu hình server-side bằng `DOCUMENT_STORAGE_PROVIDER=s3`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY` và `S3_SECRET_KEY`; bật path-style nếu nhà cung cấp yêu cầu bằng `S3_PATH_STYLE_ACCESS=true`. Bucket phải ở chế độ private. PDF cũ trong `file_data` vẫn đọc được và được giữ làm bản khôi phục; file mới dùng `storage_key` UUID. Chuyển PDF cũ sang bucket cần thực hiện theo quy trình migration riêng sau khi xác định bucket đích.

## API nghiệp vụ và phân quyền

Trong giao diện trình duyệt, access token được giữ trong cookie `HttpOnly`; client gửi cookie tự động và kèm CSRF token cho request ghi dữ liệu. Tích hợp API bên ngoài có thể gửi `Authorization: Bearer <accessToken>`.

| Nhóm API | Vai trò được phép | Endpoint chính |
|---|---|---|
| Hồ sơ, dashboard | Mọi user đã đăng nhập | `GET /api/profile`, `PUT /api/profile/password`, `GET /api/dashboard` |
| Người dùng, nhật ký | Admin | `GET/POST /api/users`, `PUT /api/users/{id}`, `GET /api/audit-logs` |
| Tài liệu, phiên, phân công | Manager | `GET/POST /api/documents`, `GET/POST /api/sessions`, `PUT /api/sessions/{id}`, `GET /api/sessions/{id}/export?format=xlsx\|csv`, `PUT /api/sessions/{id}/members`, `PATCH /api/sessions/{id}/status`, `POST /api/tasks` |
| Nhãn | AI Labeler hoặc Manual Labeler được giao task | `GET /api/tasks`, `POST /api/tasks/{id}/start`, `PUT /api/tasks/{id}/labels`, `POST /api/tasks/{id}/submit` |
| Trích xuất AI | AI Labeler, Manual Labeler hoặc Analyst có quyền với task | `POST /api/tasks/{id}/run-ai` trả job ID; theo dõi bằng `GET /api/tasks/{id}/ai-jobs/{jobId}` |
| Kiểm duyệt | Reviewer trong phiên được phân công | `POST /api/tasks/{id}/review` |
| Phân tích | Result Analyst | `GET /api/tasks`, `GET /api/statistics` |
| Thuật ngữ | Terminology | `GET/POST /api/terms`, `PUT/DELETE /api/terms/{id}` |
| Prompt | AI Labeler | `GET/POST /api/prompts`, `PUT/DELETE /api/prompts/{id}` |

Manager chỉ quản lý tài liệu, phiên và task do chính mình tạo. Labeler chỉ ghi nhãn cho task
được giao. Reviewer chỉ xem task thuộc phiên có tên mình trong `session_members`, và không thể
duyệt task của chính mình. Quy trình trạng thái task là `PENDING`/`REJECTED` → `IN_PROGRESS` →
`SUBMITTED` → `APPROVED` hoặc `REJECTED`.

Các trang `Dashboard.html` dùng API theo vai trò; `ViewAll.html` mở `Task.html?id=<ID>`.
Đăng nhập tại `/main/HTML/Home/signIn.html` sẽ mở dashboard HTML tương ứng.
Bấm tên tài khoản trên thanh đầu trang để đăng xuất.

`GET /api/documents/page?page=0&size=10&search=...` và
`GET /api/sessions/page?page=0&size=10&status=ACTIVE&search=...` trả `{items,page,size,totalItems,totalPages,summary}`.
`size` được giới hạn từ 1 đến 100. Hai màn hình quản lý tài liệu và phiên dùng phân trang
server-side; `/api/documents` và `/api/sessions` vẫn trả danh sách đầy đủ cho các luồng
tạo phiên hiện tại. Các danh sách task và một số màn hình tổng hợp vẫn cần chuyển sang
phân trang DB ở đợt tiếp theo.

### Chức năng trên giao diện gốc

- **Admin:** xem tài khoản trực tiếp từ PostgreSQL; tạo user với Gmail và mật khẩu ngẫu nhiên
  được sinh ở backend; gửi tên đăng nhập và mật khẩu qua email; tự làm mới bảng sau khi tạo;
  sửa vai trò/khóa tài khoản và xem nhật ký.
- **Manager:** quản lý tài khoản người dùng tương tự Admin; chọn và tải nhiều file PDF trong một lần (tối đa 50 MB mỗi file). Local lưu file trong PostgreSQL; production lưu vào bucket S3-compatible private. Sửa tên/xóa/tải tài liệu; tạo phiên với tài liệu PDF, thành viên và ngày hết hạn bắt buộc theo `dd/mm/yyyy`. Mỗi tài liệu tạo một tác vụ cho mỗi labeler được chọn đúng vai trò. Chọn reviewer làm thành viên để họ có quyền duyệt. Bấm Start chuyển phiên sang ACTIVE; Close chỉ thành công khi tất cả tác vụ đã duyệt. Nút edit sửa thành viên, Tasks xuất danh sách phân công.

Với cơ sở dữ liệu đã tồn tại, sao lưu và đối chiếu schema trước khi áp dụng các script nâng cấp phù hợp. Dump đầy đủ chỉ dành cho database rỗng. Các script `create_users_table.sql` và `create_feature_schema.sql` là schema cũ và không đủ cho backend hiện tại.
Nếu bản cài hiện tại có 19 bảng theo dump cũ, áp dụng `database/patches/add_user_permissions_and_terminology_audit.sql` để bổ sung bảng quyền cá nhân và nhật ký thuật ngữ.
- **Labeler:** mở tác vụ được giao, xem tài liệu thật, sửa trực tiếp Term/Definition. Add Label thêm nhãn; xóa cả hai ô để bỏ nhãn. Save lưu qua API; Submit Task lưu rồi nộp. Mở tác vụ không tự chuyển trạng thái; lần lưu đầu tiên bắt đầu tác vụ.
- **Reviewer:** so sánh hai bản nhãn Manual, lưu giá trị cuối cùng và trang nguồn tùy chọn, sau đó hoàn tất review.
- **Result Analyst:** so sánh kết quả AI với kết quả review Manual cuối cùng của session Manual mới nhất cho đúng tài liệu. Nếu session mới nhất chưa review xong, giao diện báo chưa có kết quả Manual và không lấy session cũ.
- **Terminology:** tạo/sửa/xóa, tìm kiếm, lọc và nhập CSV có cột `term,definition,category,status`. Nhập CSV dừng và báo số dòng đã lưu khi gặp lỗi.
- **AI Labeler / Session:** tải phiên và tác vụ được phân công từ API, lọc theo phiên/trạng thái, mở PDF bằng API có JWT, bắt đầu, lưu nhãn và nộp tác vụ.
- **AI Labeler / Prompt:** tải danh sách và tạo/sửa, bật/tắt, xóa mẫu prompt qua API.

API chạy AI dùng hàng đợi PostgreSQL, trạng thái PENDING/RUNNING/COMPLETED/FAILED và tối đa ba lần thử cho lỗi tạm thời. Giới hạn đăng nhập và thu hồi JWT được lưu trong PostgreSQL để các instance chia sẻ cùng trạng thái. Model B của Analyst dùng kết quả Manual đã review cuối cùng trong session Manual mới nhất; nếu session mới nhất chưa có kết quả review thì trả trạng thái chưa có kết quả Manual, không lấy dữ liệu từ session cũ.
Admin và Manager có thể cấp và khóa tài khoản theo quyền được cấp. Chỉ Admin được quản lý tài khoản Admin. Xem hướng dẫn màn hình và cấu hình tại [docs/session-workflow.md](docs/session-workflow.md).

## 3. Chạy giao diện main

Mở terminal thứ hai tại thư mục dự án:

```powershell
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173` (tự chuyển đến trang Home trong `main`). Không mở bằng `file://`. Frontend mặc định gọi API tại
`http://localhost:8080/api`. Có thể sao chép `frontend/.env.example` thành
`frontend/.env` để đổi URL API.

## 4. Build và test

```powershell
cd frontend
npm test
npm run build

cd ..\backend
mvn test
```

Xem chi tiết request/response, mã lỗi và ví dụ gọi API trong `docs/api-login-note.txt`.

Build xuất toàn bộ trang gốc và tài nguyên vào `frontend/dist`; chạy `npm run preview` để xem bản build. Nếu preview ở cổng 4173, đặt `FRONTEND_ORIGIN=http://localhost:4173` cho backend. Kiểm tra tự động dùng dữ liệu mô phỏng, không ghi vào PostgreSQL.
