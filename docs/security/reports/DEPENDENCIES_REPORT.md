# Dependencies Security Report

## Status: MITIGATED (CI execution pending)

## Findings

- `npm audit --omit=dev --json`: 0 production vulnerabilities; lockfile có commit trong repository.
- `frontend/package.json` và root lockfile đã pin exact versions, không còn `^`/`~` ở direct dependencies.
- Backend có profile `security` dùng OWASP Dependency Check `12.1.0`, fail build từ CVSS 7; cần chạy `mvn -Psecurity verify` bằng JDK 21 trong CI.
- `gitleaks`, `semgrep`, `pip-audit` không được cài nên không có kết quả tương ứng.

## What's at risk

Backend report chưa được tạo trong môi trường hiện tại; CI phải chạy profile security định kỳ và lưu artifact report.

## What's already secure

- npm lockfile tồn tại.
- Tên package đều là package phổ biến từ registry chính thức trong manifest/lockfile.

## Recommendations

Giữ exact versions, chạy `npm audit --omit=dev` và `mvn -Psecurity verify` trong CI, rồi review lockfile/report thay đổi.
