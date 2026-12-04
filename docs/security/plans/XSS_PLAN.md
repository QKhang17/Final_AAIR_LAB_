# XSS Fix Plan

## Changes

- `main/JavaScript/workspace.js` — thay toàn bộ API-data `innerHTML` bằng DOM text nodes hoặc escape helper.
- Rich text fields — sanitize bằng allowlist nếu thật sự cần markup.

## New files

- XSS regression tests cho document/session/term/label/audit fields.

## Verification goals

- [ ] API payload chứa `<img src=x onerror=alert(1)>` chỉ hiển thị text.
- [ ] Không còn raw user data trong `innerHTML`.

## Manual verification (for the human)

- Dùng hai role để kiểm tra stored payload trên dashboard, task, audit log và terminology.
