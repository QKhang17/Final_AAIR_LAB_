"""Compare the bundled Source_code copy to the root without exposing file contents."""
from pathlib import Path
import hashlib

root=Path(__file__).resolve().parents[2]
copy=root/'Source_code'
digest=lambda p:hashlib.sha256(p.read_bytes()).digest()
same=0;different=[];missing=[]
for p in sorted(x for x in copy.rglob('*') if x.is_file()):
    relative=p.relative_to(copy);target=root/relative
    if not target.is_file():missing.append(relative.as_posix())
    elif digest(p)==digest(target):same+=1
    else:different.append(relative.as_posix())
lines=['# Bản sao Source_code','',f'{same} tệp giống, {len(different)} tệp khác, {len(missing)} tệp không có ở gốc.','',
       'Đây là bản nộp Admin riêng. Đã build frontend, chạy Maven test và kiểm tra đăng nhập cùng 5 màn hình Admin trên backend của bản này. Xem [snapshot-results.json](snapshot-results.json). Các thao tác chi tiết trên từng tệp chưa được xác minh.','',
       '| Tệp | So sánh | Kiểm thử bản sao |','|---|---|---|']
lines += [f'| `{p}` | Khác | BLOCKED · chưa xác nhận bản sao được triển khai |' for p in different]
lines += [f'| `{p}` | Thiếu ở gốc | BLOCKED |' for p in missing]
(root/'docs/audit/SYSTEM_AUDIT_SNAPSHOT.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
