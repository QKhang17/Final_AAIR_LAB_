# BÁO CÁO THỰC TẬP TỐT NGHIỆP

## Xây dựng và hoàn thiện phân hệ giao diện quản trị cho nền tảng AAIR

**Sinh viên thực hiện:** Nguyễn Đặng Quốc Khang  
**MSSV:** 2351010094  
**Lớp:** DH23SE01C  
**Ngành:** Khoa học Máy tính Chất lượng cao  
**Trường:** Trường Đại học Mở Thành phố Hồ Chí Minh  
**Đơn vị thực tập:** Công ty TNHH Thương mại Dịch vụ Cổng Việt  
**Thời gian thực tập:** 05/10/2026 – 11/12/2026  
**Giảng viên hướng dẫn:** TS. Huỳnh Hữu Nghĩa

> **Ghi chú biên tập:** Báo cáo này được viết dựa trên mã nguồn hiện có trong thư mục `main/`, `frontend/`, `backend/` và `database/`. Những thông tin nội bộ không được xác minh bằng tài liệu công khai được giữ dưới dạng `[Sinh viên bổ sung: ...]`. Các vị trí hình ảnh cũng được đánh dấu để sinh viên chèn ảnh chụp thực tế trước khi nộp.

## LỜI CẢM ƠN

Em xin gửi lời cảm ơn chân thành đến Ban Giám hiệu, các thầy cô Khoa Công nghệ Thông tin và các thầy cô Trường Đại học Mở Thành phố Hồ Chí Minh đã trang bị cho em nền tảng kiến thức trong suốt quá trình học tập. Những kiến thức về lập trình Web, công nghệ phần mềm, cơ sở dữ liệu, phân tích thiết kế hệ thống và bảo mật ứng dụng là cơ sở để em tiếp cận công việc phát triển phần mềm trong môi trường thực tế.

Em đặc biệt cảm ơn thầy TS. Huỳnh Hữu Nghĩa đã hướng dẫn, góp ý và hỗ trợ em trong quá trình xây dựng báo cáo thực tập tốt nghiệp. Những nhận xét của thầy giúp em nhìn nhận rõ hơn mối liên hệ giữa kiến thức lý thuyết và các yêu cầu cụ thể của một dự án phần mềm.

Em cũng xin cảm ơn Công ty TNHH Thương mại Dịch vụ Cổng Việt cùng các anh chị trong nhóm dự án đã tạo điều kiện để em tham gia vào quá trình phát triển hệ thống AAIR. Trong thời gian thực tập, em có cơ hội đọc hiểu mã nguồn, phân tích nghiệp vụ, xây dựng giao diện, tích hợp API và kiểm thử các luồng quản trị. Đây là những trải nghiệm thực tế có ý nghĩa đối với quá trình học tập và định hướng nghề nghiệp của em.

Do thời gian thực tập và kinh nghiệm thực tế còn hạn chế, báo cáo khó tránh khỏi thiếu sót. Em kính mong nhận được ý kiến đóng góp của thầy cô và các anh chị để tiếp tục hoàn thiện kiến thức cũng như kỹ năng chuyên môn.

**Sinh viên thực hiện**  
Nguyễn Đặng Quốc Khang

## 4. MỤC LỤC

### 4.1. Mục lục nội dung

1. Lời cảm ơn  
2. Mục lục  
3. Danh mục bảng biểu  
4. Danh mục hình ảnh  
5. Nội dung báo cáo  
   5.a. Lịch làm việc tại nơi thực tập  
   5.b. Giới thiệu về tổ chức của nơi thực tập  
   5.c. Nội dung nhiệm vụ chính được giao  
   5.d. Nội dung các công việc và kết quả đạt được  
   5.e. Kết quả đạt được qua đợt thực tập  
6. Phụ lục

### 4.2. Danh mục bảng biểu

| Mã bảng | Tên bảng |
|---|---|
| Bảng 5.a.1 | Thông tin thời gian và hình thức làm việc |
| Bảng 5.a.2 | Kế hoạch và nhật ký thực tập trong 10 tuần |
| Bảng 5.b.1 | Thông tin pháp lý công khai của doanh nghiệp |
| Bảng 5.b.2 | Các lĩnh vực kinh doanh được ghi nhận từ nguồn công khai |
| Bảng 5.b.3 | Các nhóm vai trò tham gia dự án |
| Bảng 5.c.1 | Phạm vi công việc và sản phẩm đầu ra |
| Bảng 5.c.2 | Yêu cầu chức năng của phân hệ Admin |
| Bảng 5.c.3 | Yêu cầu phi chức năng |
| Bảng 5.c.4 | Công nghệ, thư viện và công cụ sử dụng |
| Bảng 5.d.1 | Các luồng build trong kiến trúc hiện tại |
| Bảng 5.d.2 | Các route Frontend theo vai trò |
| Bảng 5.d.3 | Các endpoint chính của phân hệ Admin |
| Bảng 5.d.4 | Các trạng thái giao diện và cách xử lý |
| Bảng 5.d.5 | Các vấn đề kỹ thuật và giải pháp |
| Bảng 5.d.6 | Bảng kiểm thử các luồng quan trọng |
| Bảng 6.2.1 | Danh sách API Endpoint của hệ thống |
| Bảng 6.3.1 | Thuật ngữ chuyên ngành và từ viết tắt |

### 4.3. Danh mục hình ảnh

| Mã hình | Tên hình |
|---|---|
| Hình 5.c.1 | Bối cảnh tổng thể của hệ thống AAIR |
| Hình 5.d.1 | Kiến trúc ba tầng của hệ thống |
| Hình 5.d.2 | Cây thư mục các thành phần giao diện |
| Hình 5.d.3 | Luồng xác thực và bảo vệ route |
| Hình 5.d.4 | Dashboard của quản trị viên |
| Hình 5.d.5 | Màn hình quản lý người dùng |
| Hình 5.d.6 | Màn hình quản lý quyền |
| Hình 5.d.7 | Màn hình nhật ký hệ thống |
| Hình 5.d.8 | Màn hình theo dõi hoạt động quản trị |
| Hình 5.d.9 | Trạng thái loading và skeleton |
| Hình 5.d.10 | Trạng thái lỗi khi API không phản hồi |
| Hình 5.d.11 | Kết quả kiểm thử điều hướng theo vai trò |

## 5. NỘI DUNG BÁO CÁO

## 5.a. Lịch làm việc tại nơi thực tập

### 5.a.1. Thông tin thời gian và hình thức làm việc

Đợt thực tập tốt nghiệp được thực hiện trong 10 tuần, từ ngày 05/10/2026 đến ngày 11/12/2026. Sinh viên làm việc từ 08:00 đến 17:00, từ thứ Hai đến thứ Sáu hằng tuần. Hình thức làm việc được tổ chức kết hợp giữa onsite và remote tùy theo yêu cầu công việc, lịch phối hợp và điều kiện triển khai của nhóm dự án.

| Nội dung | Thông tin |
|---|---|
| Thời gian thực tập | 05/10/2026 – 11/12/2026 |
| Khung giờ làm việc | 08:00 – 17:00 |
| Ngày làm việc | Thứ Hai đến thứ Sáu |
| Hình thức | Kết hợp onsite và remote |
| Trao đổi công việc | Thông qua công cụ làm việc chung của công ty |
| Họp tiến độ | Một lần mỗi tuần |
| Công cụ cụ thể | `[Sinh viên bổ sung: tên công cụ được công ty sử dụng]` |

Trong quá trình làm việc, sinh viên có trách nhiệm tuân thủ quy định của công ty, bảo mật thông tin dự án, không chia sẻ mã nguồn hoặc dữ liệu nội bộ ra bên ngoài khi chưa được phép. Các thay đổi liên quan đến tài khoản, quyền truy cập, dữ liệu tài liệu và nhật ký hệ thống phải được thực hiện theo phạm vi đã thống nhất với người hướng dẫn.

### 5.a.2. Quy trình quản lý công việc

Quy trình làm việc được tổ chức theo chu kỳ gồm tiếp nhận yêu cầu, phân tích, triển khai, kiểm thử, báo cáo và điều chỉnh. Trước khi bắt đầu một nhiệm vụ, sinh viên cần xác định rõ mục tiêu, phạm vi, dữ liệu đầu vào, kết quả đầu ra và các thành phần mã nguồn có thể bị ảnh hưởng.

Đối với một chức năng giao diện, quy trình thông thường gồm các bước:

1. Đọc yêu cầu và xác định vai trò được phép sử dụng chức năng.
2. Kiểm tra màn hình, route và thành phần liên quan trong mã nguồn.
3. Đối chiếu endpoint Backend, HTTP method và cấu trúc payload.
4. Xây dựng hoặc điều chỉnh giao diện.
5. Xử lý loading, empty, error và dữ liệu trả về không đầy đủ.
6. Kiểm thử với tài khoản có quyền và tài khoản không có quyền.
7. Ghi nhận kết quả và các vấn đề còn tồn tại.
8. Báo cáo trong buổi họp tiến độ hằng tuần.

Phân hệ Admin có ảnh hưởng trực tiếp đến hoạt động toàn hệ thống nên việc quản lý công việc cần chú ý đến khả năng tương thích với các vai trò khác. Chẳng hạn, khi thay đổi cấu trúc hiển thị danh sách người dùng, cần bảo đảm Manager vẫn có thể xem danh sách người dùng phù hợp cho mục đích phân công, trong khi quyền tạo hoặc khóa tài khoản chỉ thuộc về Admin.

### 5.a.3. Kế hoạch và nhật ký thực tập trong 10 tuần

| Tuần | Thời gian | Nội dung công việc chi tiết | Kết quả / sản phẩm đầu ra | Trạng thái |
|---|---|---|---|---|
| 1 | 05/10 – 09/10/2026 | Làm quen môi trường, tìm hiểu hệ thống AAIR, quy trình tài liệu, tác vụ, gán nhãn và kiểm duyệt. Khảo sát cấu trúc `main`, `frontend`, `backend` và `database`. | Xác định phạm vi dự án, nhóm người dùng và các câu hỏi nghiệp vụ cần làm rõ. | Theo kế hoạch |
| 2 | 12/10 – 16/10/2026 | Phân tích vai trò Admin, Manager, Labeler, Reviewer, Result Analyst và Terminology. Xác định yêu cầu Dashboard, tài khoản, quyền và nhật ký. | Danh sách yêu cầu chức năng và sơ đồ luồng truy cập ban đầu. | Theo kế hoạch |
| 3 | 19/10 – 23/10/2026 | Khảo sát kiến trúc Frontend, API client, cookie JWT, CSRF, route guard và các endpoint quản trị. | Bảng endpoint và mô tả luồng dữ liệu Frontend–Backend. | Theo kế hoạch |
| 4 | 26/10 – 30/10/2026 | Hoàn thiện Dashboard Admin, KPI, bộ lọc thời gian, bảng hoạt động và các liên kết điều hướng. | Dashboard sử dụng dữ liệu API, không phụ thuộc số liệu giả lập. | Theo kế hoạch |
| 5 | 02/11 – 06/11/2026 | Xây dựng chức năng quản lý người dùng: tải danh sách, tìm kiếm, lọc, sắp xếp, tạo, sửa vai trò và kích hoạt/khóa tài khoản. | Màn hình Users kết nối API và xử lý các trạng thái chính. | Theo kế hoạch |
| 6 | 09/11 – 13/11/2026 | Xây dựng màn hình Permission Management, chọn vai trò và chỉnh sửa ma trận quyền. | Màn hình phân quyền và luồng lưu thay đổi quyền. | Theo kế hoạch |
| 7 | 16/11 – 20/11/2026 | Hoàn thiện Audit Logs, tìm kiếm, lọc theo tài nguyên/hành động, phân trang và xem chi tiết bản ghi. | Màn hình nhật ký quản trị có thể truy vấn dữ liệu thật. | Đang thực hiện |
| 8 | 23/11 – 27/11/2026 | Rà soát giao diện, skeleton loading, thông báo lỗi, responsive layout và điều hướng giữa các trang Admin. | Giao diện thống nhất, hạn chế chớp dữ liệu cũ và trạng thái không xác định. | Theo kế hoạch |
| 9 | 30/11 – 04/12/2026 | Kiểm thử đăng nhập, role guard, quản lý user, quyền, audit logs và các phản hồi 401/403. | Bảng Test Case, danh sách lỗi và kết quả kiểm thử lại. | Theo kế hoạch |
| 10 | 07/12 – 11/12/2026 | Rà soát mã nguồn, kiểm tra dữ liệu hardcoded, cập nhật tài liệu API, chuẩn bị demo và hoàn thiện báo cáo. | Phiên bản bàn giao, tài liệu kỹ thuật và báo cáo thực tập. | Theo kế hoạch |

> `[Sinh viên bổ sung: Cập nhật trạng thái thực tế của từng tuần theo nhật ký được công ty xác nhận]`

## 5.b. Giới thiệu về tổ chức của nơi thực tập

### 5.b.1. Thông tin pháp lý công khai

Công ty TNHH Thương mại Dịch vụ Cổng Việt là đơn vị tiếp nhận sinh viên thực tập. Theo các nguồn tra cứu doanh nghiệp công khai, công ty có tên tiếng Anh là CONG VIET SERVICE TRADING COMPANY LIMITED, mã số thuế 0306071174, được ghi nhận hoạt động từ năm 2008 và có địa chỉ công khai tại 791/23/25/11 Trần Xuân Soạn, phường Tân Hưng, Thành phố Hồ Chí Minh. Người đại diện theo pháp luật được ghi nhận là ông Trần Quốc Trường.

| Nội dung | Thông tin công khai |
|---|---|
| Tên doanh nghiệp | Công ty TNHH Thương mại Dịch vụ Cổng Việt |
| Tên tiếng Anh | CONG VIET SERVICE TRADING COMPANY LIMITED |
| Mã số thuế | 0306071174 |
| Ngày hoạt động được ghi nhận | 20/10/2008 |
| Địa chỉ | 791/23/25/11 Trần Xuân Soạn, phường Tân Hưng, Thành phố Hồ Chí Minh |
| Người đại diện | Trần Quốc Trường |
| Loại hình | Công ty trách nhiệm hữu hạn hai thành viên trở lên ngoài nhà nước |
| Website được liệt kê | www.congviet.com.vn |

Các thông tin này được dùng ở mức giới thiệu doanh nghiệp. Trước khi nộp báo cáo, sinh viên nên đối chiếu với giấy chứng nhận đăng ký doanh nghiệp hoặc thông tin được công ty xác nhận, vì dữ liệu trên các cổng tra cứu thương mại có thể được cập nhật ở các thời điểm khác nhau.

### 5.b.2. Lịch sử hình thành và lĩnh vực kinh doanh

Thông tin công khai cho thấy doanh nghiệp bắt đầu hoạt động từ năm 2008. Tuy nhiên, các nguồn công khai chưa cung cấp đầy đủ lịch sử hình thành, các mốc mở rộng hoạt động, số lượng dự án hoặc các thay đổi trong cơ cấu tổ chức. Báo cáo không suy diễn những nội dung này.

Các cơ sở dữ liệu công khai cũng có sự khác nhau khi mô tả ngành nghề chính. Một nguồn ghi nhận ngành nghề chính liên quan đến xuất bản hoặc sản xuất phần mềm, trong khi nguồn khác ghi nhận nhóm bán buôn máy móc, thiết bị và phụ tùng máy. Danh sách ngành nghề được liệt kê còn bao gồm lập trình máy tính, tư vấn máy tính và quản trị hệ thống, xử lý dữ liệu, thiết lập cổng thông tin, bán buôn máy tính và phần mềm, bán buôn thiết bị điện tử và viễn thông.

Vì vậy, cách trình bày thận trọng là công ty có đăng ký nhiều nhóm ngành liên quan đến thương mại, dịch vụ công nghệ thông tin, phần mềm và thiết bị máy tính. Không nên khẳng định một ngành nghề duy nhất là hoạt động thực tế cốt lõi nếu chưa có xác nhận từ doanh nghiệp.

`[Sinh viên bổ sung: Các mốc lịch sử hình thành và phát triển do doanh nghiệp xác nhận]`

`[Sinh viên bổ sung: Ngành nghề hoặc sản phẩm đang được doanh nghiệp ưu tiên tại thời điểm thực tập]`

### 5.b.3. Sản phẩm, dịch vụ và định hướng phát triển

Các ngành nghề công khai gợi ý rằng doanh nghiệp có khả năng tham gia vào các nhóm hoạt động như phát triển phần mềm, cung cấp dịch vụ công nghệ thông tin, xử lý dữ liệu, kinh doanh thiết bị máy tính và thiết bị điện tử. Tuy nhiên, ngành nghề đăng ký không đồng nghĩa với danh sách sản phẩm đang được thương mại hóa.

Trong phạm vi đợt thực tập, hệ thống AAIR là nền tảng phần mềm được sử dụng làm đối tượng khảo sát và phát triển. Hệ thống hỗ trợ quản lý tài liệu PDF, tạo phiên làm việc, phân công tác vụ gán nhãn, ghi nhận nhãn thủ công hoặc nhãn do AI hỗ trợ, kiểm duyệt kết quả và phân tích kết quả. Phân hệ Admin cung cấp góc nhìn quản trị về tài khoản, quyền truy cập và nhật ký hoạt động.

Các thông tin về khách hàng, thị trường, doanh thu, số lượng người dùng và định hướng thương mại của hệ thống chưa được công bố trong phạm vi tài liệu được cung cấp. Do đó, báo cáo chỉ phân tích hệ thống ở góc độ kỹ thuật và đào tạo nghề nghiệp.

`[Sinh viên bổ sung: Tên sản phẩm hoặc nền tảng chính của công ty]`  
`[Sinh viên bổ sung: Đối tượng khách hàng hoặc nhóm người dùng]`  
`[Sinh viên bổ sung: Định hướng phát triển sản phẩm được phép công bố]`

### 5.b.4. Cơ cấu tổ chức và các bộ phận liên quan

Không có nguồn công khai đủ tin cậy để xác định sơ đồ tổ chức nội bộ, số lượng nhân sự hoặc tên trưởng các bộ phận của công ty. Trong báo cáo, cơ cấu dưới đây được trình bày theo chức năng phối hợp cần thiết của dự án, không phải sơ đồ tổ chức chính thức.

| Nhóm vai trò | Chức năng trong dự án |
|---|---|
| Người phụ trách dự án | Xác định mục tiêu, phạm vi và ưu tiên công việc |
| Người hướng dẫn | Giải thích nghiệp vụ, giao việc và phản hồi kết quả |
| Phân tích nghiệp vụ | Làm rõ vai trò, quy trình và yêu cầu |
| Frontend | Xây dựng giao diện, điều hướng và tích hợp API |
| Backend | Xây dựng API, nghiệp vụ, xác thực và phân quyền |
| Cơ sở dữ liệu | Thiết kế bảng, quan hệ và truy vấn dữ liệu |
| Kiểm thử | Chuẩn bị Test Case và xác nhận kết quả |
| Sinh viên thực tập | Thực hiện nhiệm vụ Frontend Admin và lập tài liệu |

`[Sinh viên bổ sung: Sơ đồ tổ chức chính thức của đơn vị thực tập]`  
`[Sinh viên bổ sung: Tên bộ phận trực tiếp hướng dẫn]`  
`[Sinh viên bổ sung: Tên và chức danh người hướng dẫn tại doanh nghiệp]`

### 5.b.5. Vị trí thực tập của sinh viên

Sinh viên đảm nhiệm vị trí phát triển Frontend với phạm vi chính là phân hệ Giao diện Quản trị. Công việc tập trung vào ba nhóm màn hình: Dashboard quản trị, quản lý tài khoản người dùng và vai trò/quyền hạn, cùng với nhật ký hoạt động hệ thống.

Mã nguồn hiện tại có hai luồng giao diện. Luồng `main/` là bộ giao diện HTML/CSS/JavaScript đa trang được cấu hình build chính trong `frontend/vite.config.js`. Luồng `frontend/src/` chứa một prototype React 19 được cô lập bằng `vite.react.config.js`, chạy ở cổng riêng và build vào `dist-react`. Vì vậy, khi mô tả kết quả thực tập cần ghi rõ màn hình nào thuộc luồng giao diện đang vận hành và màn hình nào thuộc prototype React.

Trong luồng giao diện chính, các trang Admin gồm `Dashboard.html`, `ManagerManagement.html`, `PermissionManagement.html`, `LogView.html` và mẫu `SystemMonitoring.html`. JavaScript dùng chung trong `main/JavaScript/workspace.js` tải dữ liệu từ API, thay thế dữ liệu mẫu ban đầu, xử lý bảng, modal, bộ lọc và trạng thái loading. Đây là phần triển khai có phạm vi quản trị đầy đủ hơn so với prototype React.

## 5.c. Nội dung nhiệm vụ chính được giao

### 5.c.1. Bối cảnh bài toán

AAIR là hệ thống hỗ trợ quản lý và phân tích tài liệu tài chính có các quy trình liên tiếp: tải tài liệu PDF, tạo phiên làm việc, phân công tác vụ, gán nhãn, kiểm duyệt và phân tích kết quả. Mỗi quy trình có thể được thực hiện bởi một vai trò khác nhau. Khi số lượng tài liệu và người dùng tăng, hệ thống cần một phân hệ quản trị để kiểm soát tài khoản, vai trò, quyền truy cập và các hoạt động nhạy cảm.

Nếu không có giao diện quản trị, việc quản lý tài khoản phải thực hiện trực tiếp ở cơ sở dữ liệu hoặc thông qua các thao tác kỹ thuật rời rạc. Cách làm này làm tăng nguy cơ sai sót và khiến người quản trị khó theo dõi lịch sử. Phân hệ Admin giải quyết vấn đề bằng cách cung cấp giao diện tập trung, trong đó dữ liệu được lấy từ API có xác thực và được hiển thị theo quyền của người dùng.

### 5.c.2. Vai trò của phân hệ Admin

Phân hệ Admin có bốn vai trò chính:

1. **Quản lý tài khoản:** xem danh sách, tạo tài khoản, sửa vai trò và kích hoạt hoặc khóa tài khoản.
2. **Quản lý quyền:** xem ma trận quyền theo vai trò, bật hoặc tắt quyền đọc, ghi, thực thi và xóa đối với các tính năng được cho phép.
3. **Theo dõi hoạt động:** xem audit log, tìm kiếm, lọc theo người dùng, tài nguyên và hành động, đồng thời xem chi tiết bản ghi.
4. **Theo dõi tổng quan:** xem KPI và các hoạt động quản trị gần đây trên Dashboard.

Mã nguồn Backend cung cấp các API như `GET /api/users`, `POST /api/users`, `PUT /api/users/{id}`, `GET /api/roles`, `GET /api/permissions`, `PUT /api/permissions/{role}` và `GET /api/audit-logs`. Giao diện chính trong `main/` đã kết nối các endpoint này. Prototype React hiện có route Admin và màn hình dữ liệu cơ bản, nhưng chưa phản ánh đầy đủ toàn bộ ma trận quyền và giao diện nhật ký nâng cao.

### 5.c.3. Phạm vi công việc và sản phẩm đầu ra

| Nhóm công việc | Phạm vi thực hiện | Sản phẩm đầu ra |
|---|---|---|
| Khảo sát | Đọc cấu trúc dự án, route, API và cơ sở dữ liệu | Tài liệu khảo sát và sơ đồ luồng |
| Dashboard | Hiển thị KPI, hoạt động và bộ lọc thời gian | Màn hình Dashboard Admin |
| Người dùng | Tải, tìm kiếm, sắp xếp, tạo, sửa, kích hoạt/khóa | Màn hình Users và biểu mẫu modal |
| Phân quyền | Chọn vai trò, xem ma trận quyền, lưu thay đổi | Màn hình Permission Management |
| Nhật ký | Tải, tìm kiếm, lọc, phân trang, xem chi tiết | Màn hình Audit Logs |
| Bảo mật giao diện | Kiểm tra phiên, role directory và redirect | Luồng guard và phản hồi lỗi |
| Kiểm thử | Viết Test Case, kiểm thử API và giao diện | Bảng kết quả kiểm thử |
| Tài liệu | Mô tả kiến trúc, API và hướng dẫn sử dụng | Báo cáo và phụ lục kỹ thuật |

### 5.c.4. Yêu cầu chức năng

**FR-01 — Xác thực người dùng.** Hệ thống phải cho phép người dùng đăng nhập bằng tài khoản hợp lệ. Sau khi đăng nhập, Backend đặt access token trong cookie và trả về thông tin không nhạy cảm của người dùng.

**FR-02 — Bảo vệ trang Admin.** Chỉ người dùng có vai trò `ADMIN` mới được truy cập các màn hình quản trị. Nếu chưa đăng nhập, người dùng phải được chuyển về trang đăng nhập. Nếu đăng nhập nhưng không có quyền, hệ thống phải chuyển về trang phù hợp với vai trò hiện tại.

**FR-03 — Xem danh sách người dùng.** Admin có thể xem username, email, role, trạng thái và thời điểm tạo tài khoản.

**FR-04 — Tạo người dùng.** Admin có thể tạo người dùng mới bằng username, email và role. Backend có thể sinh mật khẩu ngẫu nhiên và gửi thông tin đăng nhập qua email theo cấu hình hệ thống.

**FR-05 — Cập nhật người dùng.** Admin có thể thay đổi role hoặc trạng thái hoạt động của người dùng. Không cho phép người dùng tự khóa tài khoản của chính mình qua giao diện.

**FR-06 — Xem vai trò và quyền.** Admin có thể tải danh sách vai trò, chọn một vai trò và xem các feature cùng hành động `READ`, `WRITE`, `EXECUTE`, `DELETE`.

**FR-07 — Cập nhật quyền.** Admin có thể thay đổi các quyền được phép chỉnh sửa và gửi danh sách thay đổi đến Backend.

**FR-08 — Xem nhật ký.** Admin có thể xem thời gian, người dùng, tài nguyên, mã tài nguyên, hành động và chi tiết của bản ghi audit.

**FR-09 — Tìm kiếm và lọc.** Người dùng có thể tìm kiếm theo nội dung bản ghi hoặc lọc theo tài nguyên, hành động và khoảng thời gian.

**FR-10 — Xử lý phản hồi.** Giao diện phải hiển thị trạng thái đang tải, không có dữ liệu, lỗi API và kết quả thao tác thành công.

### 5.c.5. Yêu cầu phi chức năng

| Mã | Yêu cầu | Cách đáp ứng |
|---|---|---|
| NFR-01 | Bảo mật | Cookie HttpOnly, Secure ở môi trường production, SameSite=Lax, CSRF token và JWT revocation |
| NFR-02 | Phân quyền | Backend xác thực quyền; Frontend chỉ hỗ trợ điều hướng và ẩn/khóa thao tác phù hợp |
| NFR-03 | Hiệu năng | Tải dữ liệu theo API, phân trang audit log, không giữ dữ liệu cũ khi đổi màn hình |
| NFR-04 | Khả năng sử dụng | Layout thống nhất, bảng có tìm kiếm/lọc, modal có thông báo lỗi rõ ràng |
| NFR-05 | Khả năng bảo trì | Tách API client, hàm dùng chung, cấu hình role và hàm render bảng |
| NFR-06 | Tính nhất quán dữ liệu | Sau thao tác tạo/sửa, tải lại danh sách từ API thay vì tự đoán dữ liệu mới |
| NFR-07 | Khả năng kiểm thử | Có test tự động cho API client, role guard và các workflow chính |

### 5.c.6. Công nghệ, thư viện và công cụ

| Thành phần | Công nghệ | Lý do sử dụng |
|---|---|---|
| Giao diện chính | HTML, CSS, JavaScript, Vite | Phục vụ bộ giao diện đa trang hiện tại |
| Prototype giao diện | React 19, React Router 7, Vite | Thử nghiệm tổ chức giao diện theo component và SPA |
| Backend | Spring Boot 3.5, Java 21 | Xây dựng REST API và nghiệp vụ phía máy chủ |
| Bảo mật | Spring Security, JWT, BCrypt, CSRF | Xác thực, phân quyền và bảo vệ request thay đổi dữ liệu |
| Cơ sở dữ liệu | PostgreSQL | Lưu tài khoản, tài liệu, tác vụ, quyền và audit log |
| ORM / truy vấn | Spring Data JPA và JDBC | Kết nối cơ sở dữ liệu và thực thi nghiệp vụ |
| Tài liệu PDF | Apache PDFBox, pdfjs-dist | Đọc dữ liệu PDF phía Backend và hiển thị phía Frontend |
| Kiểm thử | Node Test, JSDOM, Spring Boot Test | Kiểm tra API client, DOM workflow và dịch vụ Backend |
| Quản lý mã nguồn | Git | Theo dõi thay đổi, nhánh và phối hợp nhóm |
| Công cụ kiểm tra API | Postman/Swagger theo môi trường | Kiểm tra endpoint và payload |

## 5.d. Nội dung các công việc và kết quả đạt được

### 5.d.1. Kiến trúc Frontend và tổ chức mã nguồn

#### 5.d.1.1. Kiến trúc hai luồng giao diện

Khảo sát mã nguồn cho thấy hệ thống hiện có hai luồng giao diện. Luồng thứ nhất nằm trong thư mục `main/`, bao gồm các trang HTML, CSS và JavaScript đang được cấu hình trong `frontend/vite.config.js`. Luồng thứ hai nằm trong `frontend/src/`, là prototype React được chạy bằng `vite.react.config.js` ở cổng 5174 và build vào `dist-react`.

Luồng chính có tính chất MPA. Mỗi nhóm người dùng có một thư mục HTML riêng, chẳng hạn `main/HTML/Admin`, `main/HTML/Manager` và `main/HTML/User`. JavaScript dùng chung `main/JavaScript/workspace.js` nhận diện tên trang hiện tại, gọi API tương ứng và cập nhật nội dung DOM.

Prototype React có cấu trúc component hóa hơn, gồm `App.jsx`, `pages`, `components`, `context`, `hooks`, `services` và `config`. Tuy nhiên, README của dự án xác định `main/` là giao diện được sử dụng trực tiếp, còn `frontend/src/` là prototype. Vì vậy, trong báo cáo cần phân biệt “giao diện triển khai chính” và “prototype React”, tránh khẳng định React prototype là luồng production nếu chưa có quyết định chuyển đổi chính thức.

| Luồng | Cấu hình | Cổng | Mục đích |
|---|---|---:|---|
| Production MPA | `frontend/vite.config.js` | 5173 | Đóng gói các trang trong `main/` |
| React Prototype | `frontend/vite.react.config.js` | 5174 | Thử nghiệm SPA và component React |

#### 5.d.1.2. Tổ chức mã nguồn Admin

Các thành phần chính của Admin gồm:

```text
main/
├── HTML/Admin/
│   ├── Dashboard.html
│   ├── ManagerManagement.html
│   ├── PermissionManagement.html
│   ├── LogView.html
│   ├── SystemMonitoring.html
│   └── Task.html
├── JavaScript/
│   ├── api.js
│   ├── workspace.js
│   ├── permissionManagement.js
│   └── adminLogView.js
└── Style/
    ├── adminKpiLayout.css
    ├── adminLogView.css
    ├── dashboardKpi.css
    └── jellykeyDesignSystem.css

backend/
└── src/main/java/vn/edu/aair/
    ├── controller/
    ├── service/
    ├── security/
    ├── config/
    ├── dto/
    └── entity/

database/
├── create_users_table.sql
├── create_role_permissions.sql
└── add_user_permissions_and_terminology_audit.sql
```

`workspace.js` đóng vai trò điều phối giao diện dữ liệu. Tệp này chứa các hàm `usersPage`, `permissionsPage`, `logsPage` và `dashboardPage`, trong đó mỗi hàm tải dữ liệu thông qua hàm `request`, sau đó cập nhật bảng hoặc các thẻ KPI.

#### 5.d.1.3. Xác thực, route guard và redirect

API client trong `main/JavaScript/api.js` sử dụng `credentials: 'include'`, do đó trình duyệt tự gửi cookie xác thực đến Backend. Access token không được lưu vào `localStorage` hoặc `sessionStorage`; chỉ thông tin hiển thị không nhạy cảm như username và role được lưu tạm trong session storage.

Hàm `guard()` gọi `GET /auth/me` để xác minh phiên hiện tại. Sau khi nhận người dùng, hàm kiểm tra role có tồn tại trong thư mục role hay không và kiểm tra URL hiện tại có thuộc thư mục được phép hay không. Nếu không hợp lệ, người dùng được chuyển về trang đăng nhập hoặc dashboard tương ứng.

Ở prototype React, `ProtectedRoute` thực hiện kiểm tra tương tự ở phía giao diện. Component này chuyển người dùng chưa đăng nhập về `/login`, đồng thời chuyển người dùng sai role về route được cấu hình trong `roles.js`. Tuy nhiên, đây chỉ là lớp hỗ trợ trải nghiệm; quyền thực tế vẫn phải được kiểm tra ở Backend.

#### 5.d.1.4. Cơ chế gọi API và CSRF

Với request GET, API client gửi request kèm cookie. Với request POST, PUT, PATCH hoặc DELETE, client lấy cookie `XSRF-TOKEN` và gửi lại giá trị trong header `X-XSRF-TOKEN`. Nếu request nhận phản hồi 401, client xóa thông tin phiên hiển thị và chuyển người dùng về trang đăng nhập.

Đoạn mã rút gọn thể hiện cơ chế này:

```javascript
async function request(path, options = {}) {
  const requestInit = { ...options, credentials: 'include' }
  const method = String(requestInit.method || 'GET').toUpperCase()
  const token = csrfToken()

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && token) {
    requestInit.headers = {
      ...requestInit.headers,
      'X-XSRF-TOKEN': token,
    }
  }

  const response = await fetch(base + path, requestInit)
  if (!response.ok) throw new Error('Request failed')
  return (await response.json()).data
}
```

Ở Backend, `SecurityConfig` bật CSRF repository dạng cookie, CORS với origin cụ thể, HSTS, X-Frame-Options, X-Content-Type-Options và Referrer-Policy. Các endpoint chưa xác thực bị trả về 401; các endpoint bị từ chối quyền bị trả về 403.

### 5.d.2. Thiết kế giao diện và luồng thao tác

#### 5.d.2.1. Dashboard Admin

Dashboard Admin có thanh điều hướng cố định ở phía trên, bao gồm logo AAIR Lab, liên kết Dashboard, Users, Permission, Audit Logs và System Monitoring trong mẫu giao diện. Nội dung chính bao gồm thanh chào mừng, bộ lọc thời gian, nút làm mới, nhóm KPI và khu vực hoạt động quản trị.

Các KPI được cập nhật từ dữ liệu API thay vì giữ số liệu mẫu. Trong quá trình tải, giao diện hiển thị loading overlay hoặc skeleton. Khi dữ liệu không có, các khu vực tương ứng hiển thị “No data available” thay vì hiển thị số liệu giả.

> [Hình 5.d.4: Chèn ảnh Dashboard Admin; khoanh vùng thanh điều hướng, nhóm KPI, bộ lọc thời gian và bảng hoạt động gần đây.]

#### 5.d.2.2. Quản lý người dùng

Màn hình Users hiển thị bảng người dùng với các cột username, email, role, status, created time và actions. Người dùng có thể tìm kiếm, sắp xếp và lọc. Với Admin hoặc Manager, danh sách được tải từ `/users`; các vai trò chỉ cần xem người được phân công có thể dùng `/assignees`.

Modal tạo người dùng gồm username, email Gmail và role. Khi chỉnh sửa, username và email được khóa để tránh thay đổi định danh tài khoản, trong khi role và trạng thái có thể được cập nhật theo quyền. Nút deactivate của chính tài khoản đang đăng nhập bị vô hiệu hóa.

> [Hình 5.d.5: Chèn ảnh màn hình quản lý người dùng; khoanh vùng thanh tìm kiếm, bộ lọc role/status, nút tạo tài khoản và các nút edit/deactivate.]

#### 5.d.2.3. Quản lý quyền

Màn hình Permission Management tải danh sách role và user. Người quản trị chọn một role để xem ma trận quyền. Mỗi feature có các cột READ, WRITE, EXECUTE và DELETE. Checkbox chỉ được mở đối với các feature mà role hiện tại có thể chỉnh sửa. Những thay đổi được giữ tạm trong một `Map`, sau đó gửi gộp qua một request PUT.

> [Hình 5.d.6: Chèn ảnh màn hình Permission Management; khoanh vùng danh sách role, ma trận quyền và nút Save Changes.]

#### 5.d.2.4. Nhật ký hệ thống

Màn hình Audit Logs tải dữ liệu từ `/audit-logs`, hiển thị timestamp, username, resource, resource ID, action và details. Người dùng có thể tìm kiếm theo toàn bộ nội dung bản ghi hoặc lọc theo resource type và action. Chức năng phân trang tải trang kế tiếp từ API khi người dùng nhấn nút điều hướng.

Khi chọn View, giao diện mở drawer và hiển thị JSON chi tiết của bản ghi bằng `textContent`, qua đó tránh chèn trực tiếp nội dung chưa được kiểm soát vào HTML.

> [Hình 5.d.7: Chèn ảnh màn hình Audit Logs; khoanh vùng bộ lọc, bảng log, nút View và drawer chi tiết.]

### 5.d.3. Chi tiết triển khai chức năng quản trị

#### 5.d.3.1. Dashboard và dữ liệu KPI

Dashboard gọi `GET /api/dashboard`. Backend quyết định dữ liệu nào được trả về dựa trên role của người dùng. Với Admin, dữ liệu có thể bao gồm tổng số tài khoản, số tài khoản đang hoạt động, số audit event và số security alert.

Trong Frontend, dữ liệu được chuyển thành các thẻ KPI. Nếu response rỗng, hệ thống hiển thị dấu gạch ngang hoặc trạng thái không có dữ liệu. Khi có audit log, các bản ghi được chuyển đổi thành cấu trúc trung gian gồm thời gian, người dùng, vai trò, tài nguyên, mã tài nguyên, hành động và chi tiết.

#### 5.d.3.2. Quản lý người dùng

Các API chính:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/users` | Lấy danh sách người dùng cho Admin |
| GET | `/api/roles` | Lấy danh sách role |
| POST | `/api/users` | Tạo tài khoản mới |
| PUT | `/api/users/{id}` | Cập nhật role hoặc trạng thái |
| GET | `/api/assignees` | Lấy danh sách người có thể được phân công |

Payload tạo người dùng có dạng khái quát:

```json
{
  "username": "manager02",
  "email": "manager02@example.com",
  "role": "MANAGER"
}
```

Payload cập nhật người dùng:

```json
{
  "role": "MANAGER",
  "active": true
}
```

Sau khi thao tác thành công, giao diện gọi lại API danh sách thay vì tự nối bản ghi vào bảng. Cách làm này giúp dữ liệu hiển thị phản ánh trạng thái cuối cùng do Backend lưu, đồng thời tránh sai khác giữa dữ liệu cục bộ và dữ liệu cơ sở dữ liệu.

#### 5.d.3.3. Phân quyền theo vai trò

Các API chính:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/roles` | Lấy danh sách vai trò |
| GET | `/api/permissions?role=ADMIN` | Lấy ma trận quyền của role |
| PUT | `/api/permissions/{role}` | Lưu danh sách thay đổi quyền |
| GET | `/api/permissions/users/{id}` | Lấy quyền theo người dùng |
| PUT | `/api/permissions/users/{id}` | Cập nhật quyền theo người dùng |

Payload cập nhật quyền:

```json
{
  "permissions": [
    { "feature": "USER_MANAGEMENT", "action": "READ", "enabled": true },
    { "feature": "AUDIT_LOGS", "action": "WRITE", "enabled": false }
  ]
}
```

Giao diện chỉ cho Admin chỉnh sửa các feature thuộc phạm vi được cho phép. Khi thay đổi checkbox, dữ liệu không gửi ngay từng dòng mà được lưu vào `Map` theo khóa `feature:action`. Khi nhấn Save Changes, các thay đổi được chuyển thành mảng và gửi một lần đến Backend. Cách này giảm số lượng request và giúp người dùng có thể kiểm tra nhiều thay đổi trước khi xác nhận.

#### 5.d.3.4. Nhật ký hoạt động

Endpoint `GET /api/audit-logs` hỗ trợ tham số `page`. Màn hình LogView tải trang đầu tiên và có thể tải trang tiếp theo khi người dùng nhấn nút điều hướng. Bộ lọc được xây dựng dựa trên các giá trị resource type và action thực tế trong dữ liệu trả về.

Các nhóm hành động được hiển thị gồm tạo mới, cập nhật, xóa, đăng nhập, đăng xuất, khóa tài khoản, đăng nhập thất bại, xuất dữ liệu và một số hành động nghiệp vụ khác. Khi không có nội dung chi tiết, giao diện dùng mô tả tổng quát theo loại hành động.

#### 5.d.3.5. Xử lý trạng thái loading, empty và error

Giao diện chính ẩn nội dung bảng trong thời gian tải, đặt `aria-busy=true` và hiển thị loading overlay. Các bảng được thay thế tạm thời bằng skeleton rows. Khi request hoàn tất, dữ liệu thật được đưa vào bảng. Nếu request thất bại, nội dung chính được thay bằng thông báo lỗi và nút Retry.

| Trạng thái | Cách hiển thị |
|---|---|
| Loading | Overlay hoặc skeleton row |
| Empty | Thông báo “No data available” |
| Lỗi API | Thông báo lỗi và nút Retry |
| 401 | Xóa phiên hiển thị và chuyển về đăng nhập |
| 403 | Hiển thị tài khoản không có quyền |
| Thành công | Đóng modal, tải lại bảng và hiển thị notice |

### 5.d.4. Các vấn đề kỹ thuật và cách giải quyết

#### 5.d.4.1. Dữ liệu cũ xuất hiện khi chuyển màn hình

Khi chuyển giữa các trang hoặc thay đổi bộ lọc, dữ liệu cũ có thể làm người dùng hiểu nhầm rằng request mới đã hoàn tất. Giải pháp là xóa dữ liệu cũ trước khi bắt đầu request, hiển thị skeleton và chỉ đưa dữ liệu mới vào DOM khi request thành công.

Ở prototype React, hook `useFetchData` sử dụng `requestId` để xác định request mới nhất. Nếu request cũ hoàn thành sau request mới, kết quả cũ không được ghi đè lên state hiện tại. Đây là cách kiểm soát race condition ở tầng giao diện.

#### 5.d.4.2. Đồng bộ cookie JWT và CSRF

Hệ thống không lưu access token vào web storage. Cookie HttpOnly giúp JavaScript không đọc được token, nhưng các request thay đổi dữ liệu vẫn cần CSRF token. API client vì vậy phải lấy `XSRF-TOKEN` và gửi trong header. Trường hợp cookie chưa tồn tại, client gọi endpoint `/auth/csrf` trước khi gửi POST, PUT, PATCH hoặc DELETE.

Vấn đề này cho thấy bảo mật không chỉ thuộc Backend. Nếu Frontend quên gửi `credentials: include` hoặc không gửi header CSRF, request hợp lệ cũng có thể bị từ chối. Việc kiểm thử cần bao gồm cả trường hợp cookie thiếu, phiên hết hạn và phản hồi 403.

#### 5.d.4.3. Dữ liệu trả về có nhiều dạng

Một số endpoint trả về mảng trực tiếp, trong khi Dashboard hoặc statistics có thể trả về object gồm nhiều nhóm dữ liệu. Hàm render bảng cần phân biệt hai trường hợp. Nếu dữ liệu là mảng, mỗi phần tử được hiển thị thành một dòng. Nếu dữ liệu là object, các mảng con được gắn thêm tên group hoặc chuyển thành cặp key-value.

Việc chuẩn hóa ở tầng giao diện giúp component bảng không bị phụ thuộc quá nhiều vào một cấu trúc response duy nhất. Tuy nhiên, về lâu dài nên thống nhất DTO và schema response ở Backend để giảm logic chuyển đổi phía client.

#### 5.d.4.4. Chênh lệch giữa template và dữ liệu thật

Các trang HTML ban đầu chứa template, KPI mẫu và một số liên kết cũ. Khi kết nối API, dữ liệu mẫu phải được thay bằng dữ liệu thật hoặc trạng thái “No data available”. Ngoài ra, mục System Monitoring được đánh dấu là retired trong logic workspace và có thể bị loại khỏi navigation.

Giải pháp là để JavaScript dùng chung kiểm soát việc thay thế nội dung sau khi `AAIR.guard()` xác minh người dùng. Cách này giữ lại layout trực quan nhưng không để số liệu mẫu tồn tại sau khi hệ thống đã kết nối API.

#### 5.d.4.5. Hạn chế của prototype React

Prototype React đã có route `/admin`, `ProtectedRoute`, `AuthContext`, Dashboard và màn hình dữ liệu. Tuy nhiên, cấu trúc `WorkspaceDataPage.jsx` hiện còn tổng quát, chủ yếu hiển thị bảng dựa trên `Object.keys` và form tạo dữ liệu. Màn hình này chưa thể hiện đầy đủ các thao tác chuyên biệt của Admin như ma trận quyền, drawer chi tiết log hoặc bộ lọc nâng cao.

Do đó, báo cáo phân biệt rõ kết quả của luồng MPA đang dùng và prototype React. Nếu doanh nghiệp yêu cầu chuyển toàn bộ Admin sang React, các công việc tiếp theo gồm tách component bảng, modal, permission matrix, audit drawer, schema validation và test UI.

### 5.d.5. Kiểm thử và đánh giá kết quả

#### 5.d.5.1. Phương pháp kiểm thử

Kiểm thử được thực hiện ở ba mức:

1. Kiểm thử tĩnh: đọc mã nguồn, kiểm tra route, endpoint và điều kiện role.
2. Kiểm thử tích hợp giao diện: chạy Frontend và Backend, thao tác bằng tài khoản có các vai trò khác nhau.
3. Kiểm thử tự động: sử dụng Node Test, JSDOM và Spring Boot Test cho API client, workflow và service.

Kết quả dưới đây là mẫu Test Case cần được cập nhật cột “Kết quả thực tế” sau khi sinh viên chạy trên môi trường thực tập.

| Mã TC | Chức năng | Bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Đánh giá |
|---|---|---|---|---|---|
| TC-ADM-01 | Đăng nhập Admin | Nhập username/password hợp lệ và nhấn Sign In | Tạo phiên, chuyển đến Dashboard Admin | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-02 | Chặn người chưa đăng nhập | Mở trực tiếp trang Admin khi chưa có cookie | Chuyển về trang đăng nhập | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-03 | Chặn sai role | Đăng nhập bằng Manager rồi mở URL Admin | Chuyển về dashboard Manager hoặc nhận 403 | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-04 | Tải Dashboard | Đăng nhập Admin và mở Dashboard | KPI tải từ API, không còn số liệu mẫu | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-05 | Tìm kiếm user | Nhập username vào ô Search | Bảng chỉ hiển thị dòng phù hợp | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-06 | Tạo user | Nhập username, email, role và lưu | Tạo tài khoản, tải lại danh sách, hiển thị notice | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-07 | Khóa user | Nhấn Deactivate trên tài khoản khác | Trạng thái đổi và bảng cập nhật | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-08 | Tự khóa tài khoản | Nhấn Deactivate trên tài khoản hiện tại | Nút bị khóa hoặc thao tác bị từ chối | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-09 | Ma trận quyền | Chọn role trong Permission Management | Tải đúng feature và checkbox | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-10 | Lưu quyền | Thay đổi checkbox rồi Save Changes | PUT request chứa danh sách thay đổi | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-11 | Lọc audit log | Chọn resource/action hoặc nhập từ khóa | Bảng lọc đúng bản ghi | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-12 | Xem chi tiết log | Nhấn View trên một bản ghi | Drawer hiển thị JSON chi tiết | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-13 | Phiên hết hạn | Xóa cookie rồi gọi API bảo vệ | Nhận 401 và chuyển đăng nhập | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-14 | CSRF | Gửi POST không có header CSRF | Backend từ chối request | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |
| TC-ADM-15 | Dữ liệu rỗng | API trả mảng rỗng | Hiển thị empty state, không lỗi JavaScript | `[Sinh viên cập nhật]` | `[Đạt/Không đạt]` |

## 5.e. Kết quả đạt được qua đợt thực tập

### 5.e.1. Những kiến thức lý thuyết đã được củng cố

Thông qua việc xây dựng phân hệ Admin, kiến thức về Công nghệ phần mềm được củng cố qua quy trình tiếp nhận yêu cầu, phân tích phạm vi, tổ chức mã nguồn, kiểm thử và bàn giao. Một chức năng giao diện không chỉ là phần hiển thị mà còn liên quan đến API, dữ liệu, quyền truy cập và các trường hợp lỗi.

Kiến thức Lập trình Web được áp dụng trong việc xây dựng giao diện HTML/CSS/JavaScript, sử dụng Fetch API, xử lý DOM, modal, bảng dữ liệu và event handler. Với prototype React, kiến thức về component, state, context, hook và routing được áp dụng để mô hình hóa giao diện theo hướng SPA.

Kiến thức Cơ sở dữ liệu được sử dụng khi đọc các bảng `users`, `role_permissions`, `audit_logs`, `documents`, `sessions` và `annotation_tasks`. Việc hiểu quan hệ giữa user, role, permission và audit event giúp sinh viên chọn đúng dữ liệu cần hiển thị và tránh đưa các trường nhạy cảm lên giao diện.

Kiến thức Phân tích thiết kế hệ thống được vận dụng trong việc xác định tác nhân, luồng đăng nhập, luồng quản lý tài khoản, luồng cập nhật quyền và luồng xem nhật ký. Sinh viên nhận thấy sơ đồ và mô hình dữ liệu chỉ có giá trị khi được đối chiếu với hành vi thực tế của hệ thống.

Kiến thức Bảo mật ứng dụng được củng cố qua JWT, cookie HttpOnly, SameSite, Secure, CSRF, CORS, RBAC, BCrypt và mã phản hồi 401/403. Đặc biệt, sinh viên hiểu rõ rằng kiểm tra quyền ở Frontend chỉ nhằm cải thiện trải nghiệm, còn Backend mới là nơi quyết định quyền truy cập.

### 5.e.2. Những kỹ năng thực hành đã được học thêm

Sinh viên được thực hành đọc một codebase có nhiều lớp công nghệ và hai luồng giao diện. Việc lần theo từ HTML đến JavaScript, từ API client đến Controller và Service giúp sinh viên hình thành phương pháp đọc mã nguồn theo luồng nghiệp vụ thay vì chỉ đọc từng tệp độc lập.

Kỹ năng tích hợp Frontend–Backend được cải thiện qua việc kiểm tra method, endpoint, payload, response, trạng thái HTTP và thông báo lỗi. Sinh viên học cách dùng DevTools để kiểm tra request, cookie, header CSRF và dữ liệu JSON.

Kỹ năng Git được củng cố qua việc tạo nhánh, ghi commit có ý nghĩa, đọc diff, xử lý xung đột và chuẩn bị thay đổi để người khác xem xét. `[Sinh viên bổ sung: Tên nhánh, pull request hoặc commit tiêu biểu]`.

Kỹ năng thiết kế UI/UX được rèn luyện qua việc chuẩn hóa thanh điều hướng, bảng dữ liệu, modal, bộ lọc, skeleton loading, empty state và error state. Sinh viên nhận thấy giao diện quản trị cần ưu tiên khả năng quét thông tin nhanh, thao tác chính xác và phản hồi rõ ràng hơn là chỉ tập trung vào hình thức.

### 5.e.3. Những kinh nghiệm thực tiễn đã tích lũy được

Kinh nghiệm quan trọng nhất là phải làm rõ yêu cầu trước khi triển khai. Một thuật ngữ như “quản lý người dùng” có thể bao gồm xem danh sách, tạo, sửa, khóa, phân quyền, gửi email và ghi log. Nếu không xác định phạm vi, sinh viên dễ triển khai thiếu hoặc vượt quá yêu cầu.

Sinh viên cũng học được cách báo cáo vấn đề theo hướng có bằng chứng. Thay vì chỉ nói “giao diện không chạy”, cần cung cấp route, request, status code, response, bước tái hiện và ảnh chụp DevTools. Cách mô tả này giúp người hướng dẫn hoặc đồng đội nhanh chóng xác định nguyên nhân.

Việc làm việc onsite kết hợp remote yêu cầu sinh viên chủ động quản lý thời gian và cập nhật tiến độ. Khi không ngồi cùng nhóm, việc ghi chú rõ trạng thái, câu hỏi và công việc tiếp theo trở nên cần thiết. Cuộc họp tiến độ hằng tuần giúp tổng hợp kết quả và điều chỉnh ưu tiên.

Cuối cùng, sinh viên nhận thức rõ rằng khả năng bảo trì quan trọng không kém việc hoàn thành chức năng. Một hàm dùng chung, một tên biến rõ nghĩa, một thông báo lỗi có ngữ cảnh hoặc một Test Case phù hợp đều giúp giảm chi phí sửa lỗi về sau.

## 6. PHỤ LỤC

### 6.1. Phụ lục A — Sơ đồ cây thư mục mã nguồn

```text
AAIR_FrontEnd/
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── components/
│   │   ├── config/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles.css
│   ├── tests/
│   ├── vite.config.js
│   ├── vite.react.config.js
│   └── package.json
├── main/
│   ├── HTML/
│   │   ├── Admin/
│   │   ├── Manager/
│   │   └── User/
│   ├── JavaScript/
│   │   ├── api.js
│   │   ├── workspace.js
│   │   ├── permissionManagement.js
│   │   └── adminLogView.js
│   └── Style/
├── backend/
│   └── src/main/java/vn/edu/aair/
│       ├── controller/
│       ├── service/
│       ├── security/
│       ├── config/
│       ├── dto/
│       └── entity/
├── database/
│   ├── create_database.sql
│   ├── create_users_table.sql
│   ├── create_role_permissions.sql
│   └── add_user_permissions_and_terminology_audit.sql
└── resource/
```

### 6.2. Phụ lục B — Bảng tổng hợp API Endpoint

| Nhóm | Method | Endpoint | Vai trò liên quan |
|---|---|---|---|
| Auth | POST | `/api/auth/login` | Công khai |
| Auth | POST | `/api/auth/logout` | Người dùng đã đăng nhập hoặc phiên hợp lệ |
| Auth | GET | `/api/auth/csrf` | Công khai |
| Auth | GET | `/api/auth/me` | Người dùng đã đăng nhập |
| Dashboard | GET | `/api/dashboard` | Người dùng đã đăng nhập |
| User | GET | `/api/users` | Admin, Manager theo phạm vi |
| User | GET | `/api/roles` | Admin |
| User | POST | `/api/users` | Admin |
| User | PUT | `/api/users/{id}` | Admin |
| User | GET | `/api/assignees` | Manager và vai trò cần phân công |
| Permission | GET | `/api/permissions?role={role}` | Admin |
| Permission | PUT | `/api/permissions/{role}` | Admin |
| Permission | GET | `/api/permissions/users/{id}` | Admin |
| Permission | PUT | `/api/permissions/users/{id}` | Admin |
| Audit | GET | `/api/audit-logs` | Admin |
| Document | GET | `/api/documents` | Manager, Labeler, Analyst theo phạm vi |
| Document | POST | `/api/documents` | Manager |
| Session | GET | `/api/sessions` | Manager |
| Session | POST | `/api/sessions` | Manager |
| Task | GET | `/api/tasks` | Theo vai trò và phạm vi |
| Task | POST | `/api/tasks/{id}/start` | Labeler được giao |
| Task | PUT | `/api/tasks/{id}/labels` | Labeler được giao |
| Task | POST | `/api/tasks/{id}/submit` | Labeler được giao |
| Task | POST | `/api/tasks/{id}/review` | Reviewer hợp lệ |
| Terminology | GET | `/api/terms` | Terminology, Admin |
| Terminology | POST | `/api/terms` | Terminology |
| Prompt | GET | `/api/prompts` | AI Labeler |
| Statistics | GET | `/api/statistics` | Manager, Result Analyst |

### 6.3. Phụ lục C — Thuật ngữ và từ viết tắt

| Thuật ngữ | Giải thích |
|---|---|
| Admin | Người quản trị hệ thống |
| API | Application Programming Interface, giao diện lập trình ứng dụng |
| Audit Log | Nhật ký ghi nhận hành động trong hệ thống |
| Backend | Thành phần xử lý nghiệp vụ phía máy chủ |
| Cookie HttpOnly | Cookie không cho phép JavaScript đọc trực tiếp |
| CSRF | Cross-Site Request Forgery, dạng tấn công giả mạo request |
| CORS | Cross-Origin Resource Sharing |
| Dashboard | Màn hình tổng quan và chỉ số chính |
| Frontend | Thành phần giao diện phía người dùng |
| JWT | JSON Web Token |
| KPI | Key Performance Indicator, chỉ số đánh giá chính |
| MPA | Multi-Page Application |
| RBAC | Role-Based Access Control, phân quyền dựa trên vai trò |
| React | Thư viện JavaScript xây dựng giao diện component |
| REST API | Phong cách thiết kế API dựa trên tài nguyên và HTTP method |
| SPA | Single-Page Application |
| Spring Boot | Framework Java dùng để xây dựng Backend |
| PostgreSQL | Hệ quản trị cơ sở dữ liệu quan hệ |
| ProtectedRoute | Thành phần kiểm soát route theo trạng thái đăng nhập và role |
| Loading State | Trạng thái giao diện khi đang chờ dữ liệu |
| Empty State | Trạng thái giao diện khi không có dữ liệu |
| Error State | Trạng thái giao diện khi thao tác hoặc request thất bại |

## TÀI LIỆU THAM KHẢO

1. Mã nguồn dự án AAIR, thư mục `main/`, `frontend/`, `backend/` và `database/`.
2. Công ty TNHH Thương mại Dịch vụ Cổng Việt, thông tin tra cứu mã số thuế và doanh nghiệp công khai: https://masothue.com/0306071174-cong-ty-tnhh-thuong-mai-dich-vu-cong-viet
3. Thông tin doanh nghiệp công khai: https://thuvienphapluat.vn/ma-so-thue/cong-ty-tnhh-thuong-mai-dich-vu-cong-viet-mst-0306071174.html
4. Tài liệu hướng dẫn và README của dự án AAIR.
5. Tài liệu Spring Security, Spring Boot, React, Vite và PostgreSQL được sử dụng trong quá trình phát triển.

## CÁC NỘI DUNG CẦN SINH VIÊN HOÀN THIỆN TRƯỚC KHI NỘP

- `[Sinh viên bổ sung: Tên công cụ trao đổi công việc]`.
- `[Sinh viên bổ sung: Tên người hướng dẫn tại doanh nghiệp]`.
- `[Sinh viên bổ sung: Tên phòng ban thực tập]`.
- `[Sinh viên bổ sung: Kết quả thực tế của từng tuần]`.
- `[Sinh viên bổ sung: Ảnh chụp các màn hình Admin]`.
- `[Sinh viên bổ sung: Kết quả Test Case thực tế]`.
- `[Sinh viên bổ sung: Commit, pull request hoặc minh chứng bàn giao nếu được phép công bố]`.
- Kiểm tra lại việc gọi hệ thống là React prototype hay giao diện MPA đang vận hành, sau đó thống nhất cách diễn đạt với người hướng dẫn.
