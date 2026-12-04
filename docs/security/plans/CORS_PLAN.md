# CORS Fix Plan

## Changes

- `SecurityConfig.java` — reject wildcard `FRONTEND_ORIGIN` lúc startup.
- Deployment config — set explicit production origin.

## New files

- CORS integration tests.

## Verification goals

- [ ] Origin lạ không được phản chiếu.
- [ ] Production response không có `Access-Control-Allow-Origin: *`.

## Manual verification (for the human)

- Gửi request với `Origin: https://evil.example` tới HTML và API.
