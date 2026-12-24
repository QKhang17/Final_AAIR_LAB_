"""Build the audit checklist from recorded evidence. Does not modify application code."""
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / 'docs/audit'
load = lambda name: json.loads((DIR / name).read_text(encoding='utf-8-sig'))
api = load('api-results.json')
cross = load('cross-role-results.json')
browser = load('browser-results.json')
security = load('security-results.json')
mutation = load('mutation-results.json')
extra = load('permissions-workflow-results.json')
inventory = (DIR / 'SYSTEM_AUDIT_INVENTORY.md').read_text(encoding='utf-8')
roles = ['ADMIN', 'MANAGER', 'USER', 'MANUAL_LABELER', 'AI_LABELER', 'REVIEWER', 'RESULT_ANALYST', 'TERMINOLOGY']
routes = re.findall(r'^\| (GET|POST|PUT|PATCH|DELETE) \| `(/api[^`]*)` \| `([^`]*)` \| `([^`]*)` \|', inventory, re.M)

def matches(pattern, actual):
    actual = actual.split('?')[0]
    pattern = pattern.removeprefix('/api')
    regex = ''.join('[^/]+' if part.startswith('{') else re.escape(part) for part in re.split(r'(\{[^}]+\})', pattern))
    return re.fullmatch(regex, actual) is not None

def clean(s):
    return str(s or '').replace('|', '\\|').replace('\n', ' ').replace('\r', '')

def status(pass_value):
    return 'PASS' if pass_value is True else 'FAIL' if pass_value is False else 'BLOCKED'

def write(path, lines):
    path.write_text('\n'.join(lines) + '\n', encoding='utf-8')

def evidence_counts():
    return Counter(status(x.get('pass')) for x in api if not x.get('observation')) + Counter(status(x.get('pass')) for x in cross if not x.get('fixture')) + Counter(status(x.get('pass')) for x in browser['results'] if x.get('check') != 'fragment') + Counter(status(x.get('pass')) for x in security)

controls = ['# Kiểm tra từng điều khiển giao diện', '', 'Nguồn đầy đủ và dòng mã nằm trong [bản đồ](SYSTEM_AUDIT_INVENTORY.md). BLOCKED nghĩa là chưa thực hiện riêng thao tác này qua giao diện. Việc mở trang hoặc gọi API không xác minh nút tương ứng. Các mẫu đã thao tác được ghi riêng trong `browser-results.json`.', '']
screen_section = inventory.split('## HTTP endpoint mappings')[0]
screen = ''
opened_controls = {
    'Admin/ManagerManagement.html': 198,
    'Manager/DocumentManagement.html': 198,
    'Manager/Session.html': 255,
    'Manager/UserManagement.html': 86,
    'User/AILabeling/Prompt.html': 217,
}
for line in screen_section.splitlines():
    if line.startswith('### '):
        screen = line[4:]
        controls += ['', '## ' + screen, '', '| Dòng | Điều khiển | Kết quả |', '|---:|---|---|']
    elif re.match(r'^\| \d+ \|', line):
        parts = [p.strip() for p in line.strip('|').split('|')]
        tested = any(path in screen and int(parts[0]) == number for path,number in opened_controls.items())
        result = 'PASS · mở biểu mẫu hoặc kích hoạt chọn tệp' if tested else 'BLOCKED · chưa kiểm tra riêng qua UI'
        controls.append(f'| {parts[0]} | {clean(" · ".join(parts[1:4]))} | {result} |')
controls += ['', '## Điểm tạo điều khiển động', '', '| Nguồn | Kết quả |', '|---|---|']
dynamic = inventory.split('## Dynamic UI events and controls')[1].split('## Backend services')[0]
for line in dynamic.splitlines():
    if line.startswith('| ') and not re.match(r'^\| [-: ]+\|', line) and ' | ' in line and not line.startswith('| File'):
        if re.search(r'`[^`]+`', line):
            controls.append('| ' + clean(line.strip('|').strip()) + ' | BLOCKED · cần dữ liệu và thao tác UI tương ứng |')
write(DIR / 'SYSTEM_AUDIT_CONTROL_CHECKLIST.md', controls)

lines = ['# SYSTEM AUDIT CHECKLIST', '', 'Phạm vi là working tree tại thời điểm kiểm tra. Bản đồ tĩnh gồm MPA, backend và schema trong [inventory](docs/audit/SYSTEM_AUDIT_INVENTORY.md). [Danh sách từng điều khiển](docs/audit/SYSTEM_AUDIT_CONTROL_CHECKLIST.md) ghi rõ các thao tác chưa thực hiện. Xem thêm [biểu mẫu và thành phần](docs/audit/SYSTEM_AUDIT_SURFACES.md), [luồng nghiệp vụ](docs/audit/SYSTEM_AUDIT_WORKFLOWS.md) và [bản sao Source_code](docs/audit/SYSTEM_AUDIT_SNAPSHOT.md). React prototype được kiểm kê riêng bên dưới.', '', 'PASS chỉ áp dụng cho phép kiểm tra đã ghi. FAIL là kết quả lệch kỳ vọng. BLOCKED là chưa kiểm chứng hoặc thiếu dịch vụ. HTTP quan sát không tự chứng minh quyền truy cập là đúng.', '', '## Vai trò × chức năng', '', 'Mỗi ô là HTTP GET thực tế với tài khoản QA. Dấu `—` nghĩa là chưa có phép đo tương ứng. Tham chiếu [api-results.json](docs/audit/api-results.json).', '']
features = [('Tổng quan','/dashboard'),('Tài khoản','/users'),('Quyền ADMIN','/permissions'),('Tài liệu','/documents'),('Phiên','/sessions'),('Công việc','/tasks'),('Duyệt','/review-cases'),('Thuật ngữ','/terms'),('Prompt','/prompts'),('Thống kê','/statistics')]
lines += ['| Vai trò | ' + ' | '.join(f[0] for f in features) + ' |', '|---|' + '---:|'*len(features)]
for role in ['GUEST'] + roles + ['MANUAL_2']:
    cells = []
    for _, path in features:
        found = [x for x in api if x.get('role') == role and x.get('method') == 'GET' and x.get('path','').split('?')[0] == path and (x.get('observation') or role == 'GUEST')]
        cells.append(str(found[0]['status']) if found else '—')
    lines.append('| ' + role + ' | ' + ' | '.join(cells) + ' |')
lines += ['', 'MANUAL_2 là tài khoản thứ hai cùng vai trò. Các phép thử quyền ghi và truy cập đối tượng nằm ở phần API và luồng liên vai trò.', '', '## Màn hình MPA', '', '| Màn hình | Vai trò | Kết quả | Bằng chứng |', '|---|---|---|---|']
for x in browser['results']:
    if x.get('check') == 'UI navigation':
        lines.append(f"| `{clean(x.get('requestedPath') or x.get('path'))}` | {x['role']} | {status(x.get('pass'))} | URL `{clean(x.get('path'))}`, {x.get('controls','—')} điều khiển hiển thị |")
    elif x.get('check') == 'fragment':
        lines.append(f"| `{clean(x.get('path'))}` | {x['role']} | BLOCKED | {clean(x.get('blocked'))} |")
lines += ['', '### Thao tác UI đã chạy', '', '| Vai trò | Trang | Kiểm tra | Kết quả |', '|---|---|---|---|']
for x in browser['results']:
    if x.get('check') not in ('UI navigation','fragment'):
        lines.append(f"| {x.get('role')} | `{clean(x.get('path') or 'đăng nhập')}` | {clean(x.get('check'))} {clean(x.get('label'))} | {status(x.get('pass'))} |")
lines += ['', 'Console/network: [browser-results.json](docs/audit/browser-results.json). Mở URL trực tiếp không xác minh toàn bộ hành vi của mọi liên kết. Kiểm tra responsive, bàn phím, OCR, hộp thoại sửa và xuất file chưa được chạy toàn diện.', '', '### React prototype', '', 'Nguồn `frontend/prototype/src/App.jsx:15–55`. Build PASS. Chrome đăng nhập `/login` FAIL HTTP 403 do thiếu CSRF, [bằng chứng](docs/audit/prototype-results.json). Các trang bảo vệ chưa thể xác minh qua đăng nhập của prototype.', '']
prototype = ['/', '/login', '/home', '*', '/admin', '/manager', '/user/terminology', '/user/result-analysis', '/user/ai-labeling', '/user/manual-labeling', '/user/manual-review']
prototype += [p + '/data' for p in prototype[4:]] + ['/user/result-analysis/analysis']
lines += ['| Route | Kết quả |', '|---|---|']
for p in prototype:
    lines.append(f"| `{p}` | {'FAIL · đăng nhập' if p == '/login' else 'BLOCKED · chưa kiểm tra UI theo vai trò'} |")
lines += ['', '## API và quyền truy cập', '', 'Cột khách là kiểm tra chặn 401. Cột nghiệp vụ ghi số lần gọi có bằng chứng và mã HTTP. Các lần GET quan sát theo vai trò nằm trong JSON, không mặc định là PASS.', '', '| Endpoint | Khách | Nghiệp vụ đã chạy | Vị trí |', '|---|---|---|---|']
for method, path, _, source in routes:
    guest = [x for x in api if x.get('name') == 'guest protected endpoint' and x.get('method') == method and matches(path,x.get('path',''))]
    used = [x for x in api + cross + extra if x.get('method') == method and matches(path,x.get('path','')) and x.get('pass') is True and x.get('role') != 'GUEST' and not x.get('observation')]
    g = status(guest[0].get('pass')) if guest else 'BLOCKED · không thuộc phép thử 401'
    u = ', '.join(str(s) for s in sorted({x.get('status') for x in used if x.get('status') is not None}))
    lines.append(f"| `{method} {path}` | {g} | {str(len(used)) + ' lần, HTTP ' + u if used else 'BLOCKED · chưa có ca nghiệp vụ'} | `{source}` |")
lines += ['', '### Thử dữ liệu rỗng cho API ghi', '', 'HTTP thực tế với JSON `{}` và ID giả trên DB cô lập. Đây là quan sát xử lý đầu vào, chưa xác minh quyền ghi với payload hợp lệ cho mọi vai trò. HTTP 500 là FAIL. HTTP 200 của phân tích cần xét trạng thái dữ liệu hiện có.', '', '| API | ' + ' | '.join(roles) + ' |', '|---|' + '---:|'*len(roles)]
for method, path in dict.fromkeys((x['method'],x['template']) for x in mutation):
    cells=[str(next(x['status'] for x in mutation if x['method']==method and x['template']==path and x['role']==role)) for role in roles]
    lines.append('| `'+method+' '+path+'` | '+' | '.join(cells)+' |')
lines += ['', 'Chi tiết [mutation-results.json](docs/audit/mutation-results.json). POST `/documents` với JSON nhận 500 ở cả 8 vai trò. Các API chưa được kiểm tra bằng dữ liệu hợp lệ được đánh dấu BLOCKED ở bảng API trên.', '', '## Luồng liên vai trò và trường hợp biên', '', '| Luồng | Kết quả | Bằng chứng / giới hạn |', '|---|---|---|',
          '| Đăng nhập 8 vai trò, tài khoản thứ hai | PASS | `api-results.json`, `browser-results.json` |',
          '| Quản trị tạo, chặn trùng, vô hiệu hóa tài khoản và tải lại | PASS | `api-results.json` |',
          '| Thuật ngữ tạo/sửa/tải lại/xóa | PASS | `api-results.json` |',
          '| Prompt tạo/sửa/tải lại/xóa | PASS | `api-results.json` |',
          '| Quản lý tải PDF, sửa, tải xuống, tìm kiếm/phân trang | PASS | `cross-role-results.json` |',
          '| Quản lý tạo phiên, hai người gán nhãn lưu nháp/nhãn, gửi, người duyệt hoàn tất | PASS có điều kiện | `cross-role-results.json`, dữ liệu AI được nạp bằng fixture |',
          '| Nhãn AI gửi, phân tích đối chiếu và hoàn tất | PASS có điều kiện | `cross-role-results.json`, kết quả AI dùng fixture |',
          '| Phiên thủ công không có kết quả AI | FAIL | HTTP 409 khi bắt đầu dù chọn NONE, `cross-role-results.json` |',
          '| Gọi Gemini thực tế và OCR trên PDF scan | BLOCKED | Không có thông tin xác thực dịch vụ và bộ tài liệu OCR kiểm chứng |',
          '| Khách gọi API và quyền ghi thấp hơn | PASS | 71 endpoint chặn 401, cập nhật quyền/tài khoản chặn 403, `security-results.json` |',
          '| Quyền đọc cấu hình ADMIN | FAIL | 5 vai trò nhận 200, `api-results.json` |',
          '| CSRF, cookie, logout, token bị thu hồi, PDF sai magic | PASS | `security-results.json`, cookie Secure chưa bật trong HTTP dev |',
          '| Giới hạn đăng nhập sai | FAIL | 58 lần đăng nhập đúng tiếp theo rồi 429, `security-results.json` |',
          '| Mất mạng, mọi nút xuất/nhập, điều chỉnh vùng PDF, khôi phục nháp qua đăng nhập lại trên UI | BLOCKED | Chưa có ca browser đầy đủ cho từng biến thể |',
          '| Khởi tạo PostgreSQL sạch | FAIL | Bootstrap lỗi search_path, thiếu outbox, đã xác minh trên DB cô lập |',
          '| Đồng bộ mật khẩu local-seed | FAIL | 19/19 tài khoản hiện có đổi hash, còn 1 hash duy nhất, `seed-results.json` |',
          '| Đăng nhập React prototype | FAIL | `prototype-results.json`, HTTP 403 |',
          '| Đăng nhập thành công liên tục | FAIL | Hạn mức IP tăng cả khi thành công |',
          '| Kết nối email thực, lưu trữ triển khai, jobs nhà cung cấp | BLOCKED | SMTP dùng sink, không có môi trường triển khai và dịch vụ bên ngoài |',
          '| Từ chối và gửi lại sau duyệt, khôi phục toàn bộ trạng thái lỗi | BLOCKED | Chưa có ca chạy đủ mọi nhánh |',
          '| Cập nhật quyền, đổi mật khẩu, đo thời gian và xóa phiên có quyền | PASS | 37 bước, `permissions-workflow-results.json` |',
          '', '## Build và kiểm thử', '', '| Hạng mục | Kết quả | Bằng chứng |', '|---|---|---|',
          '| Backend Maven | PASS | 150 tests, 0 lỗi |', '| Frontend tests | PASS | 176 tests |',
          '| Build MPA và React | PASS | Vite production build |', '| Typecheck | PASS có giới hạn | tsconfig chỉ bao phủ TS/TSX prototype; ứng dụng chủ yếu là JS/JSX |',
          '| Lint | BLOCKED | Không có script lint trong package.json |', '', '## Tổng số phép kiểm tra có kết luận', '']
counts = evidence_counts()
lines += [f"API, cross-role, browser và security có {sum(counts.values())} phép kiểm tra có kết luận với PASS {counts['PASS']}, FAIL {counts['FAIL']}, BLOCKED {counts['BLOCKED']}. Không tính 270 quan sát GET, các fixture, build và kiểm tra thủ công chưa chạy. Xem bảng luồng phía trên để biết các giới hạn.", '', 'Báo cáo lỗi và phương án xử lý ở [SYSTEM_AUDIT_REPORT.md](SYSTEM_AUDIT_REPORT.md).']
write(ROOT / 'SYSTEM_AUDIT_CHECKLIST.md', lines)
print('Checklist generated:', len(routes), 'API mappings;', dict(counts))
