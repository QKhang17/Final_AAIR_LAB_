# AAIR Platform — System Architecture & Technical Blueprint

Tài liệu này quy chuẩn toàn bộ kiến trúc hệ thống, tổ chức mã nguồn, giải pháp xử lý nợ kiến trúc (Dual Architecture Debt) và lộ trình chuẩn hóa nền tảng **AAIR (Applied AI Research Laboratory)**.

---

## 1. Tổng quan Kiến trúc 3 Tầng (3-Tier Architecture)

Hệ thống AAIR được xây dựng theo mô hình phân tầng chặt chẽ giữa Giao diện người dùng, Tầng API nghiệp vụ, và Tầng lưu trữ dữ liệu:

```mermaid
graph TD
    subgraph Client Tier
        MPA["Production MPA (frontend/mpa/main/)<br/>34 HTML Pages + Vanilla JS + Jelly Key CSS<br/>Bundled via vite.config.js (:5173)"]
        SPA["React 19 SPA Prototype (frontend/prototype/src/)<br/>React 19 + JSX + React Router 7<br/>Isolated via vite.react.config.js (:5174)"]
    end

    subgraph Backend API Tier
        Gateway["Spring Boot 3.x (Java 21 LTS)<br/>Port :8080 | Context /api"]
        Security["Spring Security 6<br/>HttpOnly access cookie + CSRF + RBAC"]
        Services["Business Services<br/>Auth, Accounts, Document Storage, AI Jobs, Workspace"]
    end

    subgraph Storage & Infrastructure Tier
        DB[("PostgreSQL 15+<br/>aair_db · workflow · job queue · shared auth state")]
        Docs["PDF Storage<br/>PostgreSQL for local · private S3-compatible bucket for production"]
        SMTP["Google Workspace / SMTP Mailer"]
    end

    MPA -->|"Cookie-authenticated REST + CSRF token"| Gateway
    SPA -.->|"Prototype REST calls"| Gateway
    Gateway --> Security
    Security --> Services
    Services --> DB
    Services --> Docs
    Services --> SMTP
```

---

## 2. Giải quyết Nợ kiến trúc (Dual Architecture Debt Resolution)

Vite dùng `frontend/mpa/` làm root của giao diện production. URL `/main/HTML/...`,
`/main/JavaScript/...` và `/resource/...` giữ nguyên trong dev và bản build.
Prototype React dùng root `frontend/prototype/`.

Backend có các package `auth`, `accounts`, `documents`, `workflow`, `extraction`,
`config`, `dto`, `entity`, `repository`, `security`, `service`, `controller`, `util`
và `qa` dưới `vn.edu.aair`. Luồng quản trị nghiệp vụ hiện vẫn tập trung nhiều trong
`workflow.WorkspaceController` và `workflow.WorkspaceService`; extraction AI được xử lý
bởi `workflow.AiExtractionService`. Đây là điểm tập trung trách nhiệm cần tách dần theo
nghiệp vụ trước khi mở rộng thêm nhiều quy trình.

`DocumentStorage` xác thực PDF bằng signature và PDFBox. Local mặc định giữ byte trong
PostgreSQL; production yêu cầu bucket S3-compatible private qua `storage_key`. PDF cũ
trong `file_data` vẫn đọc được. Hàng đợi AI, giới hạn đăng nhập dùng chung và thu hồi
JWT dùng bảng PostgreSQL để nhiều backend instance cùng thấy trạng thái.

Các endpoint danh sách tài liệu và phiên có API phân trang server-side tại
`GET /api/documents/page` và `GET /api/sessions/page`; các endpoint cũ vẫn trả danh sách
đầy đủ để phục vụ dropdown và luồng tạo phiên hiện tại. Giao diện quản lý tài liệu/phiên
dùng các route phân trang.

SQL được phân thành `database/bootstrap/`, `database/patches/`, `database/admin/`
và `database/seed/qa/`. Test xuyên hệ thống nằm tại `tests/e2e/`.

### 2.1. Thực trạng trước tối ưu
* Thư mục `frontend/mpa/main/` chứa toàn bộ 34 trang HTML/JS/CSS đa trang đang vận hành thực tế.
* Thư mục `frontend/prototype/src/` chứa mã nguồn React 19 (JSX, Tailwind, React Router) được khởi tạo dở dang nhưng bị bỏ rơi, không nằm trong luồng build của `vite.config.js`, gây nhầm lẫn về kiến trúc và cản trở việc bảo trì.

### 2.2. Chiến lược xử lý & Cô lập luồng Build
Hệ thống đã thiết lập cấu hình song song và cô lập hoàn toàn giữa 2 luồng:

| Luồng | Cấu hình | Cổng dev | Lệnh chạy | Output Build | Mục đích |
|---|---|---|---|---|---|
| **Production MPA** | `frontend/vite.config.js` | `5173` | `npm run dev`<br/>`npm run build` | `frontend/dist/` | Đóng gói toàn bộ 34 trang của hệ thống đang chạy chính thức |
| **React Prototype** | `frontend/vite.react.config.js` | `5174` | `npm run dev:react-prototype`<br/>`npm run build:react-prototype` | `frontend/dist-react/` | Môi trường thử nghiệm module hóa và chuyển đổi dần sang SPA |

* `.gitignore` đã bổ sung `frontend/dist-react/` để tránh đưa file build thử nghiệm vào git.
* Kiểm thử tự động `npm test` kiểm tra các luồng MPA production bằng fixture.

---

## 3. Tiêu chuẩn Giao diện & Trải nghiệm (Jelly Key Design System)

Hệ thống tuân thủ nghiêm ngặt bộ tiêu chuẩn thiết kế Jelly Key:
1. **Bảng màu đồng nhất**:
   - `Primary Brand`: `#0099cc` (Normal), `#19a9d6` (Hover), `#008ab8` (Active / Selected).
   - `Header Gradient`: `linear-gradient(135deg, #0077a8 0%, #0099cc 50%, #00a8cc 100%)`.
   - `Action Button Accent`: Gradient xanh biển sâu `linear-gradient(135deg, #0d59c7 0%, #0099cc 100%)`.
2. **Skeleton Shimmer Loading**:
   - Thay thế hoàn toàn các thông báo `Loading tasks...` hay chữ tĩnh bằng component Skeleton chuyển động ánh sáng mượt mà (`.aair-skeleton-row`, `.aair-skeleton-shimmer-bar`, `keyframes: jellykey-skeleton-sweep`).
   - Tự động áp dụng trên các bảng biểu trung tâm: Tasks, Documents, Permissions, Users, Sessions.
3. **Phản hồi trạng thái (Feedback Loop)**:
   - Floating loading pill `.workspace-api-loading` hiển thị khi gửi các request ngầm.
   - Modal thông báo lỗi hoặc thành công theo chuẩn thiết kế không làm mất dữ liệu đã nhập trong form.

---

## 4. Bảo mật & Xác thực (Security Architecture)

1. **JWT cookie authentication**:
   - Access token nằm trong cookie `HttpOnly`; client chỉ giữ metadata phiên tối thiểu trong `sessionStorage`.
   - Thay đổi dữ liệu dùng CSRF token; cookie access được backend xóa và JWT JTI được lưu vào `jwt_revocations` khi logout.
   - `LoginRateLimiter` ghi cửa sổ đăng nhập vào PostgreSQL để các instance áp dụng cùng giới hạn.
2. **Atomic Workflows**:
   - Các nghiệp vụ tạo phiên (Session creation) được xử lý nguyên khối, rollback hoàn toàn nếu gặp lỗi và không sinh tác vụ rác.
3. **Audit Logging**:
   - Toàn bộ hành động quan trọng (đăng nhập, sửa nhãn, duyệt tài liệu, tạo người dùng) được ghi lại vào bảng `audit_logs`.

4. **Security headers**:
   - Backend và static frontend khai báo CSP, HSTS, chống nhúng frame, `nosniff` và Referrer Policy.
   - Frontend phát cả CSP enforcing và Report-Only. Hiện chưa cấu hình collector cho báo cáo CSP; cần thu thập lỗi trên staging trước khi siết thêm directive.

## 5. Giới hạn còn lại và thứ tự refactor

- `WorkspaceService` và `workspace.js` vẫn là các module lớn, chứa nhiều nghiệp vụ và cách dựng giao diện. Tách từng miền (tài liệu/phiên, task/review, analyst, quản trị) thành service hoặc module riêng trước khi mở rộng quy trình tương ứng.
- Chỉ màn hình quản lý tài liệu và phiên đã dùng phân trang từ DB. Danh sách task, người dùng, thuật ngữ và một số dashboard vẫn tải danh sách đầy đủ; ưu tiên chuyển task queue sang truy vấn có filter, sort và page server-side.
- `GET /api/documents` và `GET /api/sessions` vẫn giữ dạng danh sách đầy đủ để không phá luồng tích hợp hiện hữu. Nên chuyển các consumer sang page API trước khi áp giới hạn mặc định hoặc bỏ endpoint tương thích.
- PDF cũ tiếp tục được lưu trong PostgreSQL cho đến khi có migration sang bucket được xác nhận theo đúng môi trường đích. Tính năng upload PDF mới ở production dùng S3-compatible storage.
