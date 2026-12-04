# Frontend Secrets Fix Plan

## Changes

- `main/JavaScript/api.js` và `frontend/src/context/AuthContext.jsx` — bỏ lưu JWT trong local/session storage nếu chuyển cookie/BFF.
- Backend auth — phát hành HttpOnly Secure SameSite cookie hoặc opaque session.

## New files

- Optional auth integration tests and cookie policy config.

## Verification goals

- [ ] Không còn access token trong Web Storage.
- [ ] Cookie có HttpOnly, Secure, SameSite.
- [ ] Source maps production trả 404.

## Manual verification (for the human)

- Kiểm tra DevTools Application/Network và thử XSS payload sau migration.
