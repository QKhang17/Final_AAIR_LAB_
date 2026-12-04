# Secrets Exposure Fix Plan

## Changes

- `backend/src/main/resources/application.yml` — bỏ fallback JWT secret và validate độ dài/ngẫu nhiên.
- Deployment/CI secret config — inject JWT/DB/SMTP/AI keys từ secret manager.

## New files

- Optional secret-scanning CI job.

## Verification goals

- [ ] Thiếu `JWT_SECRET` làm startup fail.
- [ ] `git ls-files` không có active secret file.
- [ ] Gitleaks scan history không có leak.
- [ ] Production routes không serve `.env`, `.git`, dumps hoặc keys.

## Manual verification (for the human)

- Rotate any key từng được chia sẻ ngoài máy local.
- Kiểm tra secret manager và deployment logs.
