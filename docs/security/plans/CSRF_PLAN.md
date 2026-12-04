# CSRF Fix Plan

## Changes

- Giữ bearer-only nếu đó là thiết kế chính thức.
- Nếu chuyển sang cookie, bật CSRF token và SameSite policy.

## New files

- Cross-origin state-changing request tests.

## Verification goals

- [ ] Bearer-only không có auth cookie.
- [ ] Cookie auth có CSRF protection trước POST/PUT/PATCH/DELETE.

## Manual verification (for the human)

- Replay cross-origin form POST trên staging.
