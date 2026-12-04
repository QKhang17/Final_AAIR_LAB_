# Rà soát bảo mật AAIR Lab — 29/11/2026

Phạm vi là frontend production MPA, React prototype, Spring Boot, SQL PostgreSQL và cấu hình triển khai. Đây là rà soát chỉ đọc theo 17 nhóm của vibe-check, với bằng chứng từ mã nguồn, lockfile, artifact local và lịch sử Git. Không có URL staging/production được chỉ định cho lần này. Các kiểm tra HTTP, cấu hình hạ tầng và quyền thực tế của database chưa được xác minh.

## Kết quả theo 17 nhóm

| # | Nhóm | Kết quả và bằng chứng | Việc cần làm và tiêu chí xác minh |
|---|---|---|---|
| 1 | Secrets exposure | **Cao nếu credential còn hiệu lực.** File nguồn `application-ai-keys.yml` đã vắng, nhưng file cùng tên tồn tại trong `backend/.build/classes/` và `backend/.qa-build/cleanup-verification/classes/`. Mỗi file có một trường credential chứa giá trị chưa phân loại. Kiểm tra theo mẫu không xác nhận được nhà cung cấp hay hiệu lực. `backend/.env` tồn tại và được ignore, không đọc giá trị. Tìm mẫu giới hạn theo đường dẫn trong Git chưa xác nhận key thật. Gitleaks CI đã được khai báo, CLI local không có. Dockerfile backend có kiểm tra tên file bí mật trong JAR production. | Đối chiếu key tại nhà cung cấp, thu hồi nếu từng dùng thật và dọn đúng các build cũ sau khi build sạch. Kiểm tra JAR/image mới, CI scan toàn lịch sử với kết quả đã che giá trị, và cấu hình public của host. |
| 2 | Database access | **Cần xác minh triển khai.** Dùng PostgreSQL qua backend, không thấy Supabase/Firebase trong runtime được rà. `database/admin/grant_aair_app_privileges.sql` cấp DML cho role ứng dụng trên mọi bảng trong schema public và quyền thực thi function hiện có. Không áp tiêu chí `auth.uid()` của Supabase vào DB JDBC này. | Xác minh app role không là owner/superuser, DB giới hạn nguồn kết nối, các grant phù hợp danh sách bảng/function cần dùng, và môi trường thực chạy đúng role. |
| 3 | Authentication | **Có kiểm soát ở mã nguồn.** Spring filter kiểm tra JWT và tài khoản đang hoạt động trước handler. `SecurityConfig` chỉ miễn auth cho preflight, login và `/error`; QA cleanup có `@Profile("qa")`. Audit logs và sửa quyền có kiểm tra Admin tại service. | Kiểm thử HTTP 401/403 cho các nhóm route trên staging và xác nhận QA controller vắng trong profile production. |
| 4 | Access control | **Cao.** `WorkspaceService.aiResults()` có kiểm tra phạm vi task nhưng thiếu `TASKS/READ` cho Manager, khác `tasks()` và `task()`. `taskScope()` dùng ID người thực hiện đã xác thực, vai trò hoặc membership. Sửa/xóa tài liệu, prompt và quản lý session có kiểm tra sở hữu trong các luồng đã đối chiếu. `promptOptions()` chia sẻ prompt active cho labeler, cần xác nhận đây là chủ ý nghiệp vụ. | Thống nhất guard đọc task và kết quả AI. Test Manager bị tắt quyền đọc trên task thuộc phạm vi của mình, người ngoài phạm vi và người được phép. Rà tiếp ma trận đầy đủ theo vai trò trên staging. |
| 5 | Frontend secrets | **Trung bình.** Không xác nhận provider key trong frontend theo tìm mẫu. Bản `frontend/dist` hiện tại không có `.js.map`. MPA lưu JWT trong cả sessionStorage và localStorage, có thể đọc bằng JS cùng origin. `logout()` xóa token phía trình duyệt, chưa thấy revoke JWT ở backend. | Giảm tuổi token, xác định cơ chế thu hồi. Nếu chuyển cookie HttpOnly/Secure, thiết kế CSRF cùng lúc. Xác nhận source map không được host phát hành. |
| 6 | SSRF | **Chưa thấy luồng URL do người dùng chỉ định.** `AiExtractionService` dùng các API provider được định trước; người dùng chọn provider qua danh sách nội bộ. Đây là kết luận rà mã, không phải kiểm thử mạng. | Giữ allowlist đích nếu thêm import từ URL, kiểm tra DNS/IP và redirect ở luồng mới. |
| 7 | CSRF | **Phù hợp với cơ chế hiện tại theo mã nguồn.** API xác thực qua Bearer header, stateless và tắt CSRF. Không thấy cookie auth trong luồng đang dùng. | Khi đổi sang cookie auth, bổ sung bảo vệ CSRF và test cross-origin. Xác minh luồng đăng nhập ở môi trường deploy. |
| 8 | Security headers | **Trung bình.** Caddy và Spring khai báo các header chính. CSP production giới hạn origin, có hash cho inline handler, nhưng vẫn tin cậy Tailwind CDN và cdnjs trong script-src. Healthcheck backend gọi Actuator mà không có auth, trong khi security chain yêu cầu auth; Compose frontend đợi backend healthy. | Chuyển script phù hợp về tài nguyên nội bộ, siết CSP sau kiểm chứng. Sửa healthcheck theo nguyên tắc liveness tối thiểu bên trong mạng riêng và xác nhận Docker healthy. Đo header trên HTML, asset và API thật. |
| 9 | CORS | **Có allowlist theo mã nguồn.** `SecurityConfig` từ chối origin rỗng hoặc wildcard, giới hạn method/header. | Đối chiếu preflight với origin hợp lệ và không hợp lệ tại reverse proxy thực tế. |
| 10 | Rate limiting | **Cao.** `LoginRateLimiter` và `AiRateLimiter` có class nhưng không thấy caller trong luồng login hoặc chạy AI. Login không có limiter ứng dụng; chạy AI có thể phát sinh chi phí và giữ tài nguyên lâu. | Nối limiter ở backend, xác định IP qua proxy tin cậy và áp quota chạy AI theo user, task và giới hạn toàn hệ thống. Kiểm thử giới hạn và 429 trên QA. |
| 11 | SQL injection | **Chưa thấy trong luồng đã rà.** Tham số URL, tìm kiếm, ID và dữ liệu ghi dùng placeholder. Các mảnh SQL động đã kiểm tra được chọn từ nhánh nội bộ hoặc ID kiểu long của actor. | Duy trì parameter binding. Bổ sung test với đầu vào biên và rà lại từng query mới. |
| 12 | XSS | **Cần kiểm chứng thêm.** Vanilla JS còn các điểm render `innerHTML`. Các luồng kiểm tra có chỗ dùng `textContent`, ép kiểu số và escape HTML. Chưa xác nhận XSS trong MPA. React prototype có rủi ro riêng từ PDF.js cũ, xem nhóm 17. | Ưu tiên DOM API an toàn cho dữ liệu người dùng và regression test render dữ liệu dạng văn bản. |
| 13 | Payment webhooks | **Không áp dụng.** Không thấy Stripe hoặc payment handler trong backend và frontend ứng dụng được rà. | Đánh giá lại nếu có tích hợp thanh toán. |
| 14 | File uploads | **Trung bình.** PDF giới hạn 50 MB, có kiểm tra đuôi và magic bytes `%PDF-`, dùng endpoint tải xác thực với `attachment` và `nosniff`. Dữ liệu lưu PostgreSQL, tên gốc làm metadata. Header PDF không đủ xác nhận toàn bộ cấu trúc an toàn. | Kiểm tra sâu bằng parser ở bước nhận file, đặt giới hạn tài nguyên, và xem xét cô lập kho lưu trữ/preview. Kiểm thử file lỗi, file lớn và quyền truy cập PDF. |
| 15 | Error handling | **Trung bình.** Generic Java exception được log phía server và trả lỗi chung. Tuy nhiên `AiExtractionService.send()` ghép thông báo do provider trả vào lỗi API, và `GlobalExceptionHandler` gửi thông báo đó về client. | Trả mã lỗi ổn định và message chung cho provider error, log có che trường nhạy cảm. Kiểm tra Actuator, error response và debug endpoints trên staging. |
| 16 | Password hashing | **Có BCrypt.** `SecurityConfig.passwordEncoder()` cấu hình BCrypt cost 10, luồng tạo và đổi mật khẩu sử dụng encoder. Chưa xác minh dữ liệu hash của DB đang chạy. | Kiểm tra dữ liệu cũ bằng phép kiểm chỉ đếm theo loại hash, không in giá trị. Cân nhắc thay email gửi mật khẩu ban đầu bằng link kích hoạt một lần. |
| 17 | Dependencies | **Cao trong dev/test và React prototype.** `npm audit` báo ba package mức HIGH là `vite` 8.2.2, `undici` 7.29.0 và `source-map-js` 1.2.1, cả ba đánh dấu dev trong lockfile. Audit npm không bao phủ thư viện tải từ CDN. Prototype tải PDF.js 3.11.174 và không tắt `isEvalSupported`, thuộc phạm vi [CVE-2024-4367 của Mozilla](https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq). MPA dùng bản dự án 6.3.289, có `isEvalSupported: false` trong workspace viewer. Maven và image chưa có kết quả SCA cho lần này. | Nâng cấp lockfile dev/test theo advisory, thay PDF.js cũ trong prototype và kiểm tra build/PDF. Thêm quét Maven và container, lưu kết quả tách build-time khỏi production runtime. |

## Ưu tiên xử lý

Đối chiếu thêm bằng `npm audit --omit=dev` trả về 0 advisory cho cây npm production.
Con số này chỉ bao phủ lockfile npm, chưa bao phủ mã nhúng, CDN, Maven hay image.

1. Xác định và thu hồi credential cũ nếu còn hiệu lực. Kiểm chứng artifact triển khai sạch.
2. Bổ sung guard quyền Manager cho kết quả AI và nối rate-limit login/chạy AI, với regression tests.
3. Cập nhật dependencies đã phát hiện, thay PDF.js prototype và sửa cấu hình healthcheck trước khi triển khai.
4. Rà lifetime/revocation của JWT, lỗi provider, PDF upload và CSP.

## Phạm vi route đã kiểm tra ở mức cấu hình

Ba controller ứng dụng gồm Auth (login, me), Workspace (dashboard, profile, tài khoản, quyền, audit, tài liệu, phiên, task, thời gian làm việc, review, analysis, thuật ngữ, prompt và thống kê), và QA cleanup. Quy tắc filter áp chung cho controller và chỉ miễn các matcher nêu ở nhóm 3. Kiểm tra quyền ở mức đối tượng đã tập trung vào những luồng lấy ID tài liệu, task, session, prompt và nhật ký; kết quả chưa thay thế kiểm thử ma trận role/route trên môi trường thật.

## Bằng chứng chính

- [SecurityConfig](../../backend/src/main/java/vn/edu/aair/config/SecurityConfig.java) và [JWT filter](../../backend/src/main/java/vn/edu/aair/auth/JwtAuthenticationFilter.java)
- [WorkspaceService](../../backend/src/main/java/vn/edu/aair/workflow/WorkspaceService.java), [WorkspaceController](../../backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java) và [AI extraction](../../backend/src/main/java/vn/edu/aair/workflow/AiExtractionService.java)
- [Vite production](../../frontend/vite.config.js), [Caddy](../../deploy/Caddyfile), [backend Dockerfile](../../backend/Dockerfile) và [Compose production](../../docker-compose.prod.yml)
- [Lockfile frontend](../../frontend/package-lock.json), [React PDF viewer](../../frontend/prototype/src/pages/ResultAnalysisPage.jsx) và [MPA PDF viewer](../../frontend/mpa/resource/pdfjs/workspace-viewer.mjs)

Không sửa logic, không xoay key, không xóa artifact và không gửi yêu cầu quét đến hệ thống đang chạy trong lượt này.

## Bản vá sau rà soát

- Đã xóa hai bản sao cấu hình credential trong output build cũ và bỏ cơ chế nạp key từ classpath. Production tiếp tục dùng Docker secret. Việc thu hồi credential tại nhà cung cấp vẫn cần quản trị viên thực hiện.
- Đã kiểm tra `TASKS/READ` của Manager trước khi đọc kết quả AI. Login giới hạn theo IP và cặp IP/tài khoản. Run AI giới hạn theo người dùng và toàn tiến trình. Các bộ giới hạn hiện dùng bộ nhớ của một backend.
- Đăng xuất yêu cầu backend thu hồi token, mặc định JWT mới có hiệu lực một giờ. Revocation mất khi backend restart và chưa chia sẻ giữa nhiều replica. Token Bearer vẫn nằm trong storage của trình duyệt.
- Healthcheck đọc endpoint Actuator chỉ công bố trạng thái. Caddy chỉ proxy `/api/*`. Cần xác nhận đường đi của IP client và healthcheck trên cấu hình ingress thực tế.
- Cập nhật npm lockfile, pin dependencies npm runtime, bundle PDF.js cùng worker cục bộ trong React và bỏ cdnjs khỏi CSP của MPA. MPA vẫn dùng Tailwind CDN.
- Backend kiểm tra thêm cấu trúc PDF khi upload, trả lỗi chung khi provider AI lỗi và chỉ log tên provider cùng mã HTTP. Script cấp quyền mới liệt kê bảng AAIR, với quyền sử dụng sequence. Các grant cũ cần DBA kiểm tra riêng.
- Các mục còn mở gồm chuyển token sang cookie HttpOnly kèm CSRF, loại bỏ Tailwind CDN, đánh giá kho lưu trữ tài liệu riêng, SCA Maven/container và kiểm thử staging. Chưa thay đổi quyền DB đang chạy hay chạy quét live.
