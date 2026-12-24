"""Inventory forms, dialogs, tabs and prototype components without executing app code."""
from html.parser import HTMLParser
from pathlib import Path
import re

root = Path(__file__).resolve().parents[2]
out = ['# Biểu mẫu, hộp thoại và thành phần', '', 'Kiểm kê tĩnh. Việc xác nhận từng thao tác nằm trong checklist chính và checklist điều khiển.', '', '## MPA', '', '| Nguồn | Thành phần | Kết quả UI riêng |', '|---|---|---|']
class Surfaces(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs); role=a.get('role',''); classes=a.get('class','').lower()
        if tag in ('form','dialog','details') or role in ('dialog','tab','tablist','tabpanel','menu','menuitem') or ('modal' in (a.get('id','') or '').lower() and tag in ('div','section')):
            self.rows.append((self.getpos()[0],tag,role,a.get('id','')))
for p in sorted((root/'frontend/mpa/main/HTML').rglob('*.html')):
    parser=Surfaces();parser.feed(p.read_text(encoding='utf-8-sig'))
    for n,tag,role,ident in parser.rows:
        out.append(f'| `{p.relative_to(root).as_posix()}:{n}` | {tag} {role} `{ident}` | BLOCKED · xem các mẫu đã chạy trong checklist chính |')
out += ['', '## React prototype', '', '| Nguồn | Thành phần được khai báo | Kết quả |', '|---|---|---|']
for p in sorted((root/'frontend/prototype/src').rglob('*')):
    if p.suffix not in ('.jsx','.js'):continue
    for n,line in enumerate(p.read_text(encoding='utf-8-sig').splitlines(),1):
        if re.search(r'^(?:export (?:default )?)?function [A-Z]\w*|^export (?:const|function) (?:AuthProvider|useAuth)|<Route\b',line.strip()):
            out.append(f'| `{p.relative_to(root).as_posix()}:{n}` | `{line.strip().replace("|", "/")[:100]}` | BLOCKED · đăng nhập prototype lỗi 403 |')
(root/'docs/audit/SYSTEM_AUDIT_SURFACES.md').write_text('\n'.join(out)+'\n',encoding='utf-8')
